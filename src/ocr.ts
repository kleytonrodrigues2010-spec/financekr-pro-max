// Scanner Gasparzinho — OCR com pré-processamento e parser robusto.
// Regra de ouro: NUNCA mostrar texto bruto/código do OCR na tela.
// Se a leitura falhar, devolve resultado vazio e a UI abre o formulário
// manual pré-preenchido com o que der (ou vazio), com mensagem simples.

export interface ScannedItem { name: string; amountCents: number; dueDay?: number; dateISO?: string; category: string; confidence: 'alta' | 'baixa'; kind?: 'vale' }
export interface ScanResult { ok: boolean; items: ScannedItem[]; message: string }

const CATEGORY_HINTS: [RegExp, string][] = [
  // Vale da empresa ANTES de alimentação/gás: "vale almoço" não é gasto de comida,
  // é adiantamento que desconta no pagamento (Empresa → Vales).
  [/\bvale\b|vale[-\s]?almo|adiantamento|ultragaz/i, 'Trabalho'],
  [/netflix|spotify|assinatura|prime|hbo|disney/i, 'Assinaturas'],
  [/fibra|internet|claro|vivo|tim|celular|telefone/i, 'Contas'],
  [/enel|energia|luz|[aá]gua|sabesp|g[aá]s/i, 'Moradia'],
  [/obra|apartamento|entrada do ap|condom[ií]nio|financiamento/i, 'Apartamento'],
  [/cons[oó]rcio|ademicon/i, 'Investimentos'],
  [/cart[aã]o|fatura|caixa|santander|nubank|koin|shopee/i, 'Contas'],
  [/mercado|ifood|restaurante|lanche|padaria/i, 'Alimentação'],
  [/farm[aá]cia|sa[uú]de|cart[aã]o de todos|m[eé]dico/i, 'Saúde'],
  [/gasolina|uber|moto|transporte/i, 'Transporte'],
  [/pix|transfer[eê]ncia/i, 'Outros'],
]
export const suggestCategory = (name: string) =>
  CATEGORY_HINTS.find(([re]) => re.test(name))?.[1] || 'Outros'

/** Valor brasileiro: 1.900,00 / 1900 / 84,00 / R$ 35 — sem inventar. */
export function parseAmountBR(raw: string): number {
  const s = raw.replace(/r\$/gi, '').trim()
  const m = s.match(/(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d{1,3}(?:\.\d{3})+|\d+)/)
  if (!m) return 0
  const v = m[1].includes(',')
    ? parseFloat(m[1].replace(/\./g, '').replace(',', '.'))
    : parseFloat(m[1].replace(/\./g, ''))
  return Number.isFinite(v) && v > 0 && v < 1000000 ? Math.round(v * 100) : 0
}

const cleanName = (s: string) => s
  .replace(/r\$\s*[\d.,]+/gi, ' ')
  .replace(/\b\d{1,2}[/\-.]\d{1,2}([/\-.]\d{2,4})?\b/g, ' ')
  .replace(/[|•·_~^`"'\\<>{}[\]=+*#@]/g, ' ')
  .replace(/\s+/g, ' ').trim()
  .replace(/^[-–—:;,. ]+|[-–—:;,. ]+$/g, '')

/**
 * Parser de linhas (caderno, comprovante, fatura, Pix):
 * extrai nome + valor + dia/data por linha; ignora lixo sem valor
 * ou sem nome legível. Nunca inventa: sem valor claro, linha fora.
 */
export function parseScanText(text: string): ScannedItem[] {
  const items: ScannedItem[] = []
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (line.length < 3) continue
    // data completa dd/mm/aaaa ou dd/mm
    const dateM = line.match(/\b(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?\b/)
    // valor: prefere padrão com centavos; senão número solto no fim
    const isVale = /\bvale\b|vale[-\s]?almo|adiantamento/i.test(line)
    let moneyM = line.match(/r\$\s*([\d.]+,\d{2}|\d+)/i) || line.match(/([\d.]+,\d{2})\b/) || line.match(/\b(\d{2,6})\s*$/)
    if (!moneyM && isVale) {
      // Foto do vale (ex.: "@KR vale 35" / "35 vale almoço"): valor solto em
      // qualquer posição, ignorando a data. Antes isso não era reconhecido.
      const semData = line.replace(/\b\d{1,2}[/\-.]\d{1,2}([/\-.]\d{2,4})?\b/g, ' ')
      const nums = [...semData.matchAll(/\b(\d{1,3}(?:[.,]\d{2})?)\b/g)]
        .filter((m) => { const v = parseAmountBR(m[1]); return v >= 500 && v <= 100000 })
      if (nums.length) moneyM = nums[nums.length - 1]
    }
    if (!moneyM) continue
    const amountCents = parseAmountBR(moneyM[1])
    if (amountCents <= 0) continue
    let name = cleanName(line.replace(moneyM[0], ' '))
    // remove número solto residual no fim do nome
    name = name.replace(/\s+\d{1,2}$/, '').trim()
    const letters = (name.match(/[a-zà-ÿ]/gi) || []).length
    if (letters < 3) continue // lixo de OCR, não vira lançamento
    if (/^(lixo|texto|data|nome)$/i.test(name)) continue
    if (/^(valor|total|comprovante|transferencia|transferência)$/i.test(name)) name = 'Comprovante Pix'
    let dueDay: number | undefined; let dateISO: string | undefined
    if (dateM) {
      const d = Number(dateM[1]); const mo = Number(dateM[2])
      if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) {
        dueDay = d
        const year = dateM[3] ? (dateM[3].length === 2 ? 2000 + Number(dateM[3]) : Number(dateM[3])) : 2027
        dateISO = `${year}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      }
    } else {
      const dayM = line.match(/\bdia\s*(\d{1,2})\b/i) || line.match(/^\s*(\d{1,2})\s*[-–—]\s*/)
      if (dayM && Number(dayM[1]) >= 1 && Number(dayM[1]) <= 31) dueDay = Number(dayM[1])
    }
    if (isVale) name = /almo/i.test(line) ? 'Vale almoço — Empresa' : 'Vale — Empresa'
    items.push({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      amountCents, dueDay, dateISO,
      category: isVale ? 'Trabalho' : suggestCategory(name),
      confidence: moneyM[1].includes(',') && letters >= 5 ? 'alta' : 'baixa',
      ...(isVale ? { kind: 'vale' as const } : {}),
    })
  }
  // comprovante único: se muitas linhas, mantém as de maior valor primeiro? Não:
  // preserva ordem do documento, só remove duplicatas exatas.
  if (items.length === 0 && /\bvale\b/i.test(text)) {
    const semData = text.replace(/\b\d{1,2}[/\-.]\d{1,2}([/\-.]\d{2,4})?\b/g, ' ')
    const m = semData.match(/r\$\s*([\d.]+,\d{2}|\d+)/i) || semData.match(/\b(\d{1,3}(?:[.,]\d{2})?)\b/)
    const amountCents = m ? parseAmountBR(m[1]) : 0
    if (amountCents >= 500 && amountCents <= 100000) {
      items.push({ name: /almo/i.test(text) ? 'Vale almoço — Empresa' : 'Vale — Empresa', amountCents, category: 'Trabalho', confidence: 'baixa', kind: 'vale' })
    }
  }
  const seen = new Set<string>()
  return items.filter((i) => {
    const k = `${i.name.toLowerCase()}|${i.amountCents}|${i.dueDay || ''}`
    if (seen.has(k)) return false
    seen.add(k); return true
  }).slice(0, 30)
}

/** Pré-processamento: amplia, escala de cinza e contraste (ajuda foto de caderno). */
export function preprocessImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(2, 1600 / Math.max(img.width, 1))
        const w = Math.round(img.width * scale); const h = Math.round(img.height * scale)
        const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
        const ctx = canvas.getContext('2d'); if (!ctx) return resolve(dataUrl)
        ctx.drawImage(img, 0, 0, w, h)
        const px = ctx.getImageData(0, 0, w, h); const d = px.data
        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
          const v = Math.max(0, Math.min(255, (gray - 128) * 1.45 + 128))
          d[i] = d[i + 1] = d[i + 2] = v
        }
        ctx.putImageData(px, 0, 0)
        resolve(canvas.toDataURL('image/png'))
      } catch { resolve(dataUrl) }
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

/** Miniatura comprimida para anexar ao lançamento sem estourar o salvamento. */
export function shrinkImage(dataUrl: string, maxW = 800): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      try {
        const scale = Math.min(1, maxW / Math.max(img.width, 1))
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale); canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d'); if (!ctx) return resolve('')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.72))
      } catch { resolve('') }
    }
    img.onerror = () => resolve('')
    img.src = dataUrl
  })
}

declare global { interface Window { Tesseract?: { recognize: (img: string, lang: string, opts?: unknown) => Promise<{ data: { text: string } }> } } }

async function loadTesseract(): Promise<boolean> {
  if (window.Tesseract) return true
  return new Promise((resolve) => {
    const sc = document.createElement('script')
    sc.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js'
    sc.onload = () => resolve(Boolean(window.Tesseract))
    sc.onerror = () => resolve(false)
    document.head.appendChild(sc)
    setTimeout(() => resolve(Boolean(window.Tesseract)), 20000)
  })
}

/**
 * Lê a foto e devolve só itens estruturados (nome/valor/data).
 * Qualquer falha vira mensagem simples — o texto bruto nunca sai daqui.
 */
export async function scanImage(dataUrl: string): Promise<ScanResult> {
  const fail = (message: string): ScanResult => ({ ok: false, items: [], message })
  try {
    if (!(await loadTesseract())) {
      return fail('Não consegui carregar o leitor de foto agora (precisa de internet). Sem problema: preencha no formulário abaixo que eu salvo do mesmo jeito. 👻')
    }
    const prepared = await preprocessImage(dataUrl)
    const r = await window.Tesseract!.recognize(prepared, 'por', { tessedit_pageseg_mode: '6' })
    const items = parseScanText(r.data.text || '')
    if (items.length === 0) {
      return fail('Não consegui ler os valores dessa foto. Tente uma foto mais perto, com boa luz e sem tremida — ou preencha no formulário abaixo. 👻')
    }
    return { ok: true, items, message: `Li ${items.length} ${items.length === 1 ? 'item' : 'itens'} da foto. Confira nome, valor e vencimento antes de salvar. 👻` }
  } catch {
    return fail('A leitura da foto não funcionou desta vez. Preencha no formulário abaixo que eu salvo do mesmo jeito. 👻')
  }
}
