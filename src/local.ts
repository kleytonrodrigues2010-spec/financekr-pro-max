// 📍 Local automático do lançamento — usa a localização do celular só no
// momento de lançar (permissão pedida uma vez pelo iPhone; sem rastreio
// contínuo). O lugar fica salvo só no aparelho, junto do lançamento.
// Para virar nome de bairro/cidade, as coordenadas arredondadas (~100 m)
// são consultadas num serviço público gratuito de nomes de lugares;
// desligando o automático, dá para escrever o lugar na mão.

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

const round3 = (n: number) => Math.round(n * 1000) / 1000

/** Nome aproximado do lugar a partir da resposta do serviço de nomes. */
export function placeLabelFromGeocode(j: Record<string, unknown> | null | undefined): string {
  if (!j) return ''
  const s = (k: string) => (typeof j[k] === 'string' ? (j[k] as string).trim() : '')
  const bairro = s('locality')
  const cidade = s('city')
  const uf = s('principalSubdivisionCode').replace(/^BR-/, '') || s('principalSubdivision')
  const partes = [bairro, cidade && cidade !== bairro ? cidade : '', uf].filter(Boolean)
  return partes.join(' · ')
}

async function reverseName(lat: number, lng: number): Promise<string> {
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 6000)
    const r = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=pt`,
      { signal: ctrl.signal },
    )
    clearTimeout(t)
    if (!r.ok) return ''
    return placeLabelFromGeocode(await r.json())
  } catch { return '' }
}

/**
 * Pega a localização atual do celular uma única vez (aceita posição de até
 * 5 min atrás, para ser rápido e não ficar ligando GPS toda hora).
 * Retorna null se não houver permissão/suporte — o lançamento salva igual,
 * e o lugar pode ser escrito na mão ao editar.
 */
export function capturePlace(): Promise<TxPlace | null> {
  if (!placeAutoEnabled()) return Promise.resolve(null)
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null)
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = round3(pos.coords.latitude)
        const lng = round3(pos.coords.longitude)
        const name = await reverseName(lat, lng)
        resolve({
          label: name || 'Localização do celular',
          lat, lng,
          accuracyM: Math.round(pos.coords.accuracy || 0) || undefined,
          source: 'gps',
          capturedAt: new Date().toISOString(),
        })
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 9000, maximumAge: 5 * 60 * 1000 },
    )
  })
}

/** "📍 Bairro · Cidade · SP · 14/12/2026 às 06:13" a partir do lançamento. */
export function placeLine(place: TxPlace | undefined, createdAt: string): string {
  const when = new Date(createdAt)
  const diaHora = Number.isNaN(when.getTime()) ? '' :
    when.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às')
  if (!place?.label) return diaHora ? `🕐 Lançado em ${diaHora}` : ''
  return `📍 ${place.label}${diaHora ? ` · ${diaHora}` : ''}`
}

/** Lançamentos novos que merecem carimbo de local (não importação em massa). */
export function freshTxsForPlace<T extends { id: string; type: string; createdAt: string; place?: TxPlace }>(
  prev: T[], next: T[], now = Date.now(),
): T[] {
  const known = new Set(prev.map((t) => t.id))
  const fresh = next.filter((t) => !known.has(t.id) && !t.place && t.type !== 'transferencia'
    && Math.abs(now - new Date(t.createdAt).getTime()) < 3 * 60 * 1000)
  return fresh.length <= 3 ? fresh : []
}
