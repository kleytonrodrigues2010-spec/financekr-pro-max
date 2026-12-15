// ── QR Code Pix (BR Code / EMV) + gerador de QR próprio ────────────────────
// Pedido do Kleyton em 15/12/2026: QR de transferência Pix para baixar,
// a pessoa coloca o valor e manda — contas Mercado Pago, Nubank, Inter, PicPay, Caixa e Santander.
// As chaves Pix são digitadas por ele e ficam SÓ no aparelho (localStorage);
// nenhum valor/chave vai para o código público. O QR é gerado no aparelho,
// sem internet e sem biblioteca externa (byte mode, correção M, versões 1–10).

export const PIX_ACCOUNTS = [
  { id: 'mercado-pago', label: 'Mercado Pago', icon: '🩵' },
  { id: 'nubank', label: 'Nubank', icon: '💜' },
  { id: 'inter', label: 'Inter', icon: '🧡' },
  { id: 'picpay', label: 'PicPay', icon: '💚' },
  { id: 'caixa', label: 'Caixa', icon: '💙' },
  { id: 'santander', label: 'Santander', icon: '❤️' },
  { id: 'itau', label: 'Itaú', icon: '🟧' },
] as const
export type PixAccountId = (typeof PIX_ACCOUNTS)[number]['id']

export interface PixKeysImport {
  keys: Partial<Record<PixAccountId, string>>
  name?: string
  city?: string
}

const PIX_ALIASES: Record<string, PixAccountId> = {
  'mercado-pago': 'mercado-pago', 'mercadopago': 'mercado-pago', 'mercado pago': 'mercado-pago', mp: 'mercado-pago',
  nubank: 'nubank', nu: 'nubank', inter: 'inter', 'banco inter': 'inter',
  picpay: 'picpay', 'pic pay': 'picpay',
  caixa: 'caixa', 'caixa economica': 'caixa', cef: 'caixa',
  santander: 'santander', 'banco santander': 'santander',
  itau: 'itau', 'banco itau': 'itau',
}
const normAlias = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim()
const aliasId = (s: string): PixAccountId | undefined =>
  PIX_ALIASES[s.toLowerCase().trim()] || PIX_ALIASES[normAlias(s)] || PIX_ALIASES[normAlias(s).replace(/ /g, '')]

/** Chave válida para o BR Code: sem espaços nas pontas, até 77 caracteres,
 *  e nunca um texto-modelo ("COLE AQUI…") importado por engano. */
export function cleanPixKey(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  const key = raw.trim().replace(/^["']|["']$/g, '')
  if (!key || key.length > 77 || /\s/.test(key)) return ''
  if (/cole|sua[-_ ]?chave|exemplo|placeholder|xxxx/i.test(key)) return ''
  return key
}

/**
 * Importação privada das chaves (uma vez só; depois é um toque no banco).
 * Aceita o arquivo/código que a Pipa manda:
 *   {"app":"financekr-pix-import","nome":"…","cidade":"…",
 *    "chaves":{"mercado-pago":"…","nubank":"…","inter":"…","picpay":"…","caixa":"…","santander":"…"}}
 * ou linhas simples coladas:  "Nubank: chave" / "Inter = chave".
 * As chaves vão para o aparelho (localStorage) — nunca para o código público.
 */
export function parsePixKeysImport(text: string): PixKeysImport | null {
  const keys: Partial<Record<PixAccountId, string>> = {}
  let name: string | undefined; let city: string | undefined
  const put = (label: string, value: unknown) => {
    const id = aliasId(label); const key = cleanPixKey(value)
    if (id && key) keys[id] = key
  }
  try {
    const parsed = JSON.parse(text) as Record<string, unknown>
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const bag = (parsed.chaves || parsed.pixKeys || parsed.keys || parsed) as Record<string, unknown>
      if (bag && typeof bag === 'object') for (const [k, v] of Object.entries(bag)) put(k, v)
      if (typeof parsed.nome === 'string' && parsed.nome.trim()) name = parsed.nome.trim()
      if (typeof parsed.name === 'string' && parsed.name.trim()) name = parsed.name.trim()
      if (typeof parsed.cidade === 'string' && parsed.cidade.trim()) city = parsed.cidade.trim()
      if (typeof parsed.city === 'string' && parsed.city.trim()) city = parsed.city.trim()
    }
  } catch { /* não é JSON: tenta linhas "Banco: chave" abaixo */ }
  if (!Object.keys(keys).length) {
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*[-•*]?\s*([^:=]{2,30})\s*[:=]\s*(\S+)\s*$/)
      if (m) put(m[1], m[2])
    }
  }
  return Object.keys(keys).length ? { keys, name, city } : null
}

/** Tipo da chave, para ele conferir sem mostrar a chave inteira na tela. */
export function pixKeyType(key: string): string {
  const k = key.trim()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(k)) return 'e-mail'
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(k)) return 'aleatória'
  const digits = k.replace(/\D/g, '')
  if (/^\+?\d[\d\s()-]*$/.test(k) && digits.length >= 12) return 'celular'
  if (digits.length === 11 && /^[\d.-]+$/.test(k)) return 'CPF'
  if (digits.length === 14 && /^[\d./-]+$/.test(k)) return 'CNPJ'
  return 'chave'
}

/** Versão mascarada da chave (conferir sem expor): k•••@gmail.com, •••7709… */
export function maskPixKey(key: string): string {
  const k = key.trim(); if (!k) return ''
  const type = pixKeyType(k)
  if (type === 'e-mail') { const [user, domain] = k.split('@'); return `${user.slice(0, 1)}•••@${domain}` }
  if (type === 'aleatória') return `${k.slice(0, 4)}•••${k.slice(-4)}`
  const digits = k.replace(/\D/g, '')
  if (type === 'celular' || type === 'CPF' || type === 'CNPJ') return `•••${digits.slice(-4)}`
  return k.length > 6 ? `${k.slice(0, 2)}•••${k.slice(-2)}` : '•••'
}

/** Remove acentos e limita o tamanho (regra do BR Code: nome ≤25, cidade ≤15). */
export const pixText = (s: string, max: number) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().slice(0, max) || 'KR'

const field = (id: string, value: string) => `${id}${String(value.length).padStart(2, '0')}${value}`

/** CRC16-CCITT (0xFFFF) do BR Code. */
export function crc16(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/**
 * Monta o "copia e cola" Pix. Sem valor = quem paga digita o valor no banco.
 * txid: só letras/números, até 25 (padrão '***' quando vazio, regra BCB).
 */
export function pixPayload(opts: {
  key: string; name: string; city: string; amountCents?: number; txid?: string; description?: string
}): string {
  const key = opts.key.trim()
  if (!key) return ''
  const mai = field('00', 'br.gov.bcb.pix') + field('01', key) +
    (opts.description?.trim() ? field('02', pixText(opts.description, 40)) : '')
  const txid = (opts.txid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***'
  let p = field('00', '01') + field('26', mai) + field('52', '0000') + field('53', '986')
  if (opts.amountCents && opts.amountCents > 0) p += field('54', (opts.amountCents / 100).toFixed(2))
  p += field('58', 'BR') + field('59', pixText(opts.name, 25)) + field('60', pixText(opts.city, 15))
  p += field('62', field('05', txid)) + '6304'
  return p + crc16(p)
}

// ── Gerador de QR (byte mode, EC nível M) ────────────────────────────────────
const EC_TABLE: Record<number, { ec: number; groups: [number, number][] }> = {
  1: { ec: 10, groups: [[1, 16]] }, 2: { ec: 16, groups: [[1, 28]] },
  3: { ec: 26, groups: [[1, 44]] }, 4: { ec: 18, groups: [[2, 32]] },
  5: { ec: 24, groups: [[2, 43]] }, 6: { ec: 16, groups: [[4, 27]] },
  7: { ec: 18, groups: [[4, 31]] }, 8: { ec: 22, groups: [[2, 38], [2, 39]] },
  9: { ec: 22, groups: [[3, 36], [2, 37]] }, 10: { ec: 26, groups: [[4, 43], [1, 44]] },
}
const ALIGN: Record<number, number[]> = {
  1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
  7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50],
}
const REMAINDER: Record<number, number> = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0 }

// GF(256) para Reed-Solomon
const EXP = new Array(512).fill(0); const LOG = new Array(256).fill(0)
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d }
for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]
const gfMul = (a: number, b: number) => (a && b ? EXP[LOG[a] + LOG[b]] : 0)

function rsDivisor(degree: number): number[] {
  const result = new Array(degree).fill(0); result[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root)
      if (j + 1 < result.length) result[j] ^= result[j + 1]
    }
    root = gfMul(root, 0x02)
  }
  return result
}
function rsRemainder(data: number[], divisor: number[]): number[] {
  const result = new Array(divisor.length).fill(0)
  for (const b of data) {
    const factor = b ^ result.shift()!
    result.push(0)
    divisor.forEach((coef, i) => { result[i] ^= gfMul(coef, factor) })
  }
  return result
}

const dataCapacity = (v: number) => EC_TABLE[v].groups.reduce((s, [n, d]) => s + n * d, 0)

/** Escolhe a menor versão (1–10) que cabe o texto em byte mode. -1 se não couber. */
export function qrVersionFor(text: string): number {
  const bytes = new TextEncoder().encode(text).length
  for (let v = 1; v <= 10; v++) {
    const headerBits = 4 + (v >= 10 ? 16 : 8)
    if (headerBits + bytes * 8 <= dataCapacity(v) * 8) return v
  }
  return -1
}

function encodeCodewords(text: string, version: number): number[] {
  const bytes = [...new TextEncoder().encode(text)]
  const bits: number[] = []
  const push = (val: number, len: number) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1) }
  push(0b0100, 4); push(bytes.length, version >= 10 ? 16 : 8)
  bytes.forEach((b) => push(b, 8))
  const capBits = dataCapacity(version) * 8
  push(0, Math.min(4, capBits - bits.length))
  while (bits.length % 8) bits.push(0)
  for (let pad = 0xec; bits.length < capBits; pad ^= 0xec ^ 0x11) push(pad, 8)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0))
  // blocos + correção + interleave
  const { ec, groups } = EC_TABLE[version]
  const divisor = rsDivisor(ec)
  const blocks: { data: number[]; ecc: number[] }[] = []
  let off = 0
  for (const [count, len] of groups) for (let i = 0; i < count; i++) {
    const block = data.slice(off, off + len); off += len
    blocks.push({ data: block, ecc: rsRemainder(block, divisor) })
  }
  const out: number[] = []
  const maxData = Math.max(...blocks.map((b) => b.data.length))
  for (let i = 0; i < maxData; i++) for (const b of blocks) if (i < b.data.length) out.push(b.data[i])
  for (let i = 0; i < ec; i++) for (const b of blocks) out.push(b.ecc[i])
  return out
}

/** Matriz do QR (true = módulo escuro), sem margem. null se o texto for grande demais. */
export function qrMatrix(text: string): boolean[][] | null {
  const version = qrVersionFor(text)
  if (version < 0) return null
  const size = version * 4 + 17
  const mod: (boolean | null)[][] = Array.from({ length: size }, () => new Array(size).fill(null))
  const func: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false))
  const set = (x: number, y: number, v: boolean) => {
    if (x >= 0 && x < size && y >= 0 && y < size) { mod[y][x] = v; func[y][x] = true }
  }
  const finder = (x0: number, y0: number) => {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
      const ring = Math.max(Math.abs(dx - 3), Math.abs(dy - 3))
      set(x0 + dx, y0 + dy, ring !== 2 && ring !== 4)
    }
  }
  finder(0, 0); finder(size - 7, 0); finder(0, size - 7)
  for (let i = 8; i < size - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0) }
  for (const cy of ALIGN[version]) for (const cx of ALIGN[version]) {
    if ((cx === 6 && cy === 6) || (cx === 6 && cy === size - 7) || (cx === size - 7 && cy === 6)) continue
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
      set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
  }
  set(8, size - 8, true) // módulo escuro
  // reserva formato (e versão, se >= 7)
  for (let i = 0; i < 9; i++) { if (mod[8][i] === null) set(i, 8, false); if (mod[i][8] === null) set(8, i, false) }
  for (let i = 0; i < 8; i++) { set(size - 1 - i, 8, false); set(8, size - 1 - i, false) }
  if (version >= 7) for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {
    set(size - 11 + j, i, false); set(i, size - 11 + j, false)
  }
  // dados em zigue-zague
  const codewords = encodeCodewords(text, version)
  const bits: number[] = []
  codewords.forEach((c) => { for (let i = 7; i >= 0; i--) bits.push((c >> i) & 1) })
  for (let i = 0; i < REMAINDER[version]; i++) bits.push(0)
  let bi = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j
      const upward = ((right + 1) & 2) === 0
      const y = upward ? size - 1 - vert : vert
      if (mod[y][x] === null) mod[y][x] = bi < bits.length ? bits[bi++] === 1 : false
    }
  }
  // máscara 0 (x+y par) + formato EC nível M (00)
  const masked = mod.map((row, y) => row.map((v, x) => (v === null ? false : v)))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++)
    if (!func[y][x] && (x + y) % 2 === 0) masked[y][x] = !masked[y][x]
  // bits de formato: EC M = 00, máscara 0 → dados 00000, BCH + máscara 0x5412
  let fmt = 0b00000 << 10
  let rem = fmt
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537)
  fmt = (fmt | (rem & 0x3ff)) ^ 0x5412
  const fmtBit = (i: number) => ((fmt >> i) & 1) === 1
  for (let i = 0; i <= 5; i++) masked[i][8] = fmtBit(i)
  masked[7][8] = fmtBit(6); masked[8][8] = fmtBit(7); masked[8][7] = fmtBit(8)
  for (let i = 9; i < 15; i++) masked[8][14 - i] = fmtBit(i)
  for (let i = 0; i < 8; i++) masked[8][size - 1 - i] = fmtBit(i)
  for (let i = 8; i < 15; i++) masked[size - 15 + i][8] = fmtBit(i)
  masked[size - 8][8] = true
  if (version >= 7) {
    const vinfo = ({ 7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3 } as Record<number, number>)[version]
    for (let i = 0; i < 18; i++) {
      const bit = ((vinfo >> i) & 1) === 1
      masked[Math.floor(i / 3)][size - 11 + (i % 3)] = bit
      masked[size - 11 + (i % 3)][Math.floor(i / 3)] = bit
    }
  }
  return masked
}

