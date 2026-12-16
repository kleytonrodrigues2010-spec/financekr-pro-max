// 📍 Endereço em tempo real do lançamento — pedido do Kleyton em
// 15/12/2026: ao adicionar a despesa, aparecer produto, valor, data,
// hora da adição e endereço em tempo real, bem visível (ele não viu a
// versão anterior, que só mostrava bairro/cidade em letra pequena).
//
// Como funciona, sem rastreio contínuo:
// - a localização do celular é pedida só no momento de lançar (o iPhone
//   pede permissão uma vez); posição nova, sem reaproveitar posição velha;
// - para virar endereço (rua, bairro, cidade), as coordenadas são
//   consultadas em serviço público gratuito de nomes de lugares
//   (OpenStreetMap/Nominatim, com reserva no BigDataCloud);
// - o endereço fica salvo só no aparelho, junto do lançamento;
// - sem permissão/internet, o lançamento salva igual e ele escreve o
//   endereço na mão (campo visível na tela Lançar e ao editar).

export interface TxPlace {
  label: string
  lat?: number
  lng?: number
  accuracyM?: number
  source: 'gps' | 'manual'
  capturedAt: string
}

const AUTO_KEY = 'kr-local-automatico'
export const placeAutoEnabled = (): boolean => {
  try { return localStorage.getItem(AUTO_KEY) !== 'off' } catch { return true }
}
export const setPlaceAuto = (on: boolean) => {
  try { localStorage.setItem(AUTO_KEY, on ? 'on' : 'off') } catch { /* aparelho sem storage */ }
}

const round4 = (n: number) => Math.round(n * 10000) / 10000

/** Nome aproximado do lugar a partir da resposta do BigDataCloud. */
export function placeLabelFromGeocode(j: Record<string, unknown> | null | undefined): string {
  if (!j) return ''
  const s = (k: string) => (typeof j[k] === 'string' ? (j[k] as string).trim() : '')
  const bairro = s('locality')
  const cidade = s('city')
  const uf = s('principalSubdivisionCode').replace(/^BR-/, '') || s('principalSubdivision')
  const partes = [bairro, cidade && cidade !== bairro ? cidade : '', uf].filter(Boolean)
  return partes.join(' · ')
}

/** Endereço legível a partir do OpenStreetMap/Nominatim:
 *  "Rua Exemplo, 123 · Sapopemba · São Paulo · SP". Sem inventar número:
 *  só entra o que o serviço devolver. */
export function placeLabelFromNominatim(j: Record<string, unknown> | null | undefined): string {
  if (!j) return ''
  const a = (j.address && typeof j.address === 'object' ? j.address : {}) as Record<string, unknown>
  const s = (k: string) => (typeof a[k] === 'string' ? (a[k] as string).trim() : '')
  const rua = s('road') || s('pedestrian') || s('footway') || s('residential')
  const numero = s('house_number')
  const bairro = s('suburb') || s('neighbourhood') || s('city_district') || s('quarter')
  const cidade = s('city') || s('town') || s('municipality') || s('village')
  const ufRaw = s('state_code') || s('state')
  const uf = /^BR-[A-Z]{2}$/.test(ufRaw) ? ufRaw.replace(/^BR-/, '') : ufRaw
  const ruaNum = rua ? (numero ? `${rua}, ${numero}` : rua) : ''
  const partes = [ruaNum, bairro, cidade && cidade !== bairro ? cidade : '', uf].filter(Boolean)
  if (partes.length) return partes.join(' · ')
  const display = typeof j.display_name === 'string' ? j.display_name.trim() : ''
  return display ? display.split(',').slice(0, 4).join(',').trim() : ''
}

async function fetchJson(url: string, timeoutMs = 7000): Promise<Record<string, unknown> | null> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), timeoutMs)
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } })
    clearTimeout(t)
    if (!r.ok) return null
    return (await r.json()) as Record<string, unknown>
  } catch { return null }
}

export function neighborhoodLabelFromNominatim(j: Record<string, unknown> | null | undefined): string {
  if (!j) return ''
  const a = (j.address && typeof j.address === 'object' ? j.address : {}) as Record<string, unknown>
  const s = (k: string) => (typeof a[k] === 'string' ? (a[k] as string).trim() : '')
  const bairro = s('neighbourhood') || s('quarter')
  const distrito = s('suburb') || s('city_district')
  const cidade = s('city') || s('town') || s('municipality') || s('village')
  const ufRaw = s('state_code') || s('state')
  const uf = /^BR-[A-Z]{2}$/.test(ufRaw) ? ufRaw.replace(/^BR-/, '') : ufRaw
  const partes = [bairro, distrito !== bairro ? distrito : '', cidade, uf].filter(Boolean)
  return [...new Set(partes)].join(' · ')
}

async function reverseNeighborhood(lat: number, lng: number): Promise<string> {
  const osm = await fetchJson(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1&accept-language=pt-BR`,
  )
  const fromOsm = neighborhoodLabelFromNominatim(osm)
  if (fromOsm) return fromOsm
  const bdc = await fetchJson(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=pt`,
  )
  return placeLabelFromGeocode(bdc)
}

async function reverseAddress(lat: number, lng: number): Promise<string> {
  const osm = await fetchJson(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=pt-BR`,
  )
  const fromOsm = placeLabelFromNominatim(osm)
  if (fromOsm) return fromOsm
  const bdc = await fetchJson(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=pt`,
  )
  return placeLabelFromGeocode(bdc)
}

/**
 * Pega a localização atual do celular uma única vez, em tempo real
 * (posição nova, sem cache de minutos atrás). Retorna null se não houver
 * permissão/suporte — o lançamento salva igual, com endereço na mão.
 */
export function captureCurrentPlace(): Promise<TxPlace | null> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = round4(pos.coords.latitude)
        const lng = round4(pos.coords.longitude)
        const name = await reverseNeighborhood(lat, lng)
        resolve({
          label: name || 'Sua localização atual',
          lat, lng,
          accuracyM: Math.round(pos.coords.accuracy || 0) || undefined,
          source: 'gps',
          capturedAt: new Date().toISOString(),
        })
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    )
  })
}

export function capturePlace(): Promise<TxPlace | null> {
  if (!placeAutoEnabled()) return Promise.resolve(null)
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = round4(pos.coords.latitude)
        const lng = round4(pos.coords.longitude)
        const name = await reverseAddress(lat, lng)
        resolve({
          label: name || 'Localização atual do celular',
          lat, lng,
          accuracyM: Math.round(pos.coords.accuracy || 0) || undefined,
          source: 'gps',
          capturedAt: new Date().toISOString(),
        })
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    )
  })
}

/** "14/12/2026" e "06:13" a partir do momento em que foi lançado. */
export function launchedDateTime(createdAt: string): { date: string; time: string } {
  const when = new Date(createdAt)
  if (Number.isNaN(when.getTime())) return { date: '', time: '' }
  return {
    date: when.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    time: when.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  }
}

/** "📍 Rua · Bairro · Cidade · SP · 14/12/2026 às 06:13" do lançamento. */
export function placeLine(place: TxPlace | undefined, createdAt: string): string {
  const { date, time } = launchedDateTime(createdAt)
  const diaHora = date ? `${date}${time ? ` às ${time}` : ''}` : ''
  if (!place?.label) return diaHora ? `🕐 Lançado em ${diaHora}` : ''
  return `📍 ${place.label}${diaHora ? ` · ${diaHora}` : ''}`
}

/** Linhas bem visíveis da despesa: produto, valor, data, hora e endereço.
 *  Valor entra formatado por quem chama (brl) para não acoplar moeda aqui. */
export function expenseDetailLines(tx: {
  description: string; amountLabel: string; date: string; createdAt: string; place?: TxPlace
}): { product: string; amount: string; date: string; time: string; address: string } {
  const launched = launchedDateTime(tx.createdAt)
  const txDate = tx.date ? tx.date.split('-').reverse().join('/') : launched.date
  return {
    product: `🛒 Produto: ${tx.description}`,
    amount: `💰 Valor: ${tx.amountLabel}`,
    date: `📅 Data: ${txDate}`,
    time: `🕐 Hora da adição: ${launched.time || 'não registrada'}${launched.date && launched.date !== txDate ? ` (${launched.date})` : ''}`,
    address: tx.place?.label
      ? `📍 Endereço: ${tx.place.label}`
      : '📍 Endereço: não registrado — toque em Editar para escrever',
  }
}

/** Lançamentos novos que merecem carimbo de endereço (não importação em massa). */
export function freshTxsForPlace<T extends { id: string; type: string; createdAt: string; place?: TxPlace }>(
  prev: T[], next: T[], now = Date.now(),
): T[] {
  const known = new Set(prev.map((t) => t.id))
  const fresh = next.filter((t) => !known.has(t.id) && !t.place && t.type !== 'transferencia'
    && Math.abs(now - new Date(t.createdAt).getTime()) < 3 * 60 * 1000)
  return fresh.length <= 3 ? fresh : []
}
