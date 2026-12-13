/** KR Rádio FM PRO MAX — catálogo São Paulo (lista do Kleyton, 13/12/2026).
 * Regra de ouro: nenhuma URL inventada. Só toca emissora com stream público
 * já validado (resposta de áudio testada em 13/12/2026); as demais ficam
 * "validação pendente" no catálogo e não tocam até o stream ser confirmado. */

export type RadioBand = 'FM estendido' | 'FM tradicional' | 'Comunitária' | 'Online'
export interface RadioStation {
  id: string; name: string; freq: string; city: string; band: RadioBand
  categories: string[]; url?: string; validated: boolean; custom?: boolean
}
export const RADIO_CATEGORIES = [
  '🤠 Sertanejo e popular', '🎸 Rock', '🎧 Pop, hits e eletrônica',
  '💿 Flashback e clássicos', '🙏 Gospel e louvores', '✝️ Católicas',
  '🕊️ Espiritualidade e bem-estar', '⚽ Futebol e esportes',
  '📰 Notícias e jornalismo', '🎼 Cultura, MPB e clássica',
  '🥁 Pagode, samba e black', '💰 Economia e negócios',
  '📡 Regionais e variadas', '🏘️ Comunitárias', '🌌 Online (SomaFM)',
] as const
const S = RADIO_CATEGORIES[0], R = RADIO_CATEGORIES[1], P = RADIO_CATEGORIES[2],
  F = RADIO_CATEGORIES[3], G = RADIO_CATEGORIES[4], C = RADIO_CATEGORIES[5],
  E = RADIO_CATEGORIES[6], ESP = RADIO_CATEGORIES[7], N = RADIO_CATEGORIES[8],
  CU = RADIO_CATEGORIES[9], PAG = RADIO_CATEGORIES[10], ECO = RADIO_CATEGORIES[11],
  REG = RADIO_CATEGORIES[12], COM = RADIO_CATEGORIES[13], ON = RADIO_CATEGORIES[14]

/** Streams públicos validados (teste de áudio 13/12/2026). Chave: freq|nome. */
const VALIDATED: Record<string, string> = {
  '92,5|Kiss FM': 'https://26593.live.streamtheworld.com/RADIO_KISSFM_ADP.aac',
  '100,9|Jovem Pan FM': 'https://stream.zeno.fm/c45wbq2us3buv',
  '96,1|Band FM': 'https://playerservices.streamtheworld.com/api/livestream-redirect/BANDFM_SPAAC',
  '98,5|Metropolitana FM': 'https://ice.fabricahost.com.br/metropolitana985sp',
  '89,1|89 FM A Rádio Rock': 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_89FM_ADP.aac',
  '101,7|Alpha FM': 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_ALPHAFM_ADP.aac',
  '100,1|TMC': 'https://playerservices.streamtheworld.com/api/livestream-redirect/RT_SPAAC.aac',
  '96,9|BandNews FM': 'https://playerservices.streamtheworld.com/api/livestream-redirect/BANDNEWSFM_SPAAC.m3u8',
  '90,5|CBN': 'https://playerservices.streamtheworld.com/api/livestream-redirect/CBN_SPAAC.aac',
  '92,9|Massa FM': 'https://stm01.virtualcast.com.br:8000/massasaopaulo',
  // Nativa FM 95,3 SP: stream público StreamTheWorld (mesma rede Band), validado 13/12/2026 (HLS AAC 64k, CORS *).
  '95,3|Nativa FM': 'https://playerservices.streamtheworld.com/api/livestream-redirect/NATIVA_SPAAC.m3u8',
  '91,3|Rádio Disney': 'https://playerservices.streamtheworld.com/api/livestream-redirect/DISNEY_BRA_SP_ADP.aac',
  '107,9|Eldorado FM': 'https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO_ELDORADOAAC.aac',
  '107,3|Rádio Bandeirantes': 'https://playerservices.streamtheworld.com/api/livestream-redirect/RadioBandeirantesAAC.m3u8',
}
type Row = [string, string, string, string[]] // freq, nome, cidade, categorias
const EXTENDIDO: Row[] = [
  ['76,7','Classic Pan','São Paulo',[F]],['77,1','Rádio Record','São Paulo',[S,N]],
  ['77,5','Rádio Capital','São Paulo',[ESP,N]],['77,9','Cultura Brasil','São Paulo',[CU]],
  ['79,1','Rádio DaCidade','Grande SP',[REG]],['79,5','Rádio São Paulo','São Paulo',[REG]],
  ['79,9','Nova Difusora','Grande SP',[REG]],['80,7','Super Rádio','São Paulo',[REG]],
  ['81,9','Rádio ABC','Grande ABC',[REG]],['82,3','Rádio Paulistana','São Paulo',[REG]],
  ['82,9','Melhor FM','Grande SP',[REG]],['83,3','Educadora FM','Interior SP',[CU]],
  ['83,7','Rádio Japi','Jundiaí',[REG]],['83,9','Rádio DaCidade Mogi','Mogi das Cruzes',[REG]],
  ['84,3','Super Rede Boa Vontade','São Paulo',[E]],['85,5','Rádio Boa Nova','São Paulo',[E]],
  ['85,7','Rádio Bandeirantes Campinas','Campinas',[ESP]],['85,9','Canção Nova','São Paulo',[C]],
  ['86,3','Rádio 86.3 FM','Grande SP',[REG]],['87,1','Rádio Nacional','São Paulo',[N,CU]],
]
const TRADICIONAL_1: Row[] = [
  ['87,5','Rádios comunitárias','São Paulo',[COM]],['88,1','Gazeta FM','São Paulo',[S]],
  ['88,5','Laser FM','São Paulo',[P]],['88,7','Rádio AD FM','São Paulo',[G]],
  ['89,1','89 FM A Rádio Rock','São Paulo',[R]],['89,3','Antena 1 São José dos Campos','São José dos Campos',[F]],
  ['89,7','Nova Brasil FM','São Paulo',[CU]],['89,9','Jovem Pan Serra Negra','Serra Negra',[P]],
  ['90,1','Rádio Gospel','São Paulo',[G]],['90,3','Ótima FM','São Paulo',[P]],
  ['90,5','CBN','São Paulo',[N,ESP,ECO]],['90,9','VIP FM','Grande SP',[REG]],
  ['91,3','Rádio Disney','São Paulo',[P]],['91,7','Rádio DaCidade Guarulhos','Guarulhos',[REG]],
  ['92,1','Feliz FM','São Paulo',[G]],['92,5','Kiss FM','São Paulo',[R]],
  ['92,7','Pleno FM','Grande SP',[G]],['92,9','Massa FM','São Paulo',[S]],
  ['93,3','Super Rádio','São Paulo',[REG]],['93,7','Rádio USP','São Paulo',[CU]],
  ['94,1','Rádio Atual','Grande SP',[REG]],['94,7','Antena 1','São Paulo',[F]],
  ['94,9','Mix FM Jambeiro','Jambeiro',[P]],['95,3','Nativa FM','São Paulo',[S]],
  ['95,7','Vibe Mundial','São Paulo',[E]],['96,1','Band FM','São Paulo',[S]],
  ['96,5','Rádio Z FM','Grande SP',[REG]],['96,9','BandNews FM','São Paulo',[N,ESP,ECO]],
  ['97,3','Deus é Amor','São Paulo',[G]],['97,7','Energia 97','São Paulo',[P,ESP]],
  ['98,1','Rádio Terra','Grande SP',[S]],['98,5','Metropolitana FM','São Paulo',[P]],
  ['98,9','Brasil de Fato','São Paulo',[N]],['99,1','Rádio DaCidade Itapevi','Itapevi',[REG]],
  ['99,5','Rede Aleluia','São Paulo',[G]],
]
const TRADICIONAL_2: Row[] = [
  ['100,1','TMC','São Paulo',[N,ECO]],['100,5','Deus é Amor Jacareí','Jacareí',[G]],
  ['100,7','Rádio Cidade Camanducaia','Camanducaia',[REG]],['100,9','Jovem Pan FM','São Paulo',[P,ESP]],
  ['101,3','Sara Brasil FM','São Paulo',[G]],['101,5','Rádio 101.5 FM','Grande SP',[REG]],
  ['101,7','Alpha FM','São Paulo',[F]],['102,1','Top FM','São Paulo',[S]],
  ['102,5','Rádio Imprensa','Grande SP',[REG]],['102,9','Mais FM','Grande SP',[REG]],
  ['103,3','Cultura FM','São Paulo',[CU]],['103,7','Hits FM','São Paulo',[P]],
  ['104,1','Estilo FM','São Paulo',[F]],['104,3','Dumont FM','Grande SP',[P]],
  ['104,7','Transcontinental FM','São Paulo',[PAG]],['105,1','Rádio 105 FM','São Paulo',[PAG,ESP]],
  ['105,7','Forbes Radio','São Paulo',[ECO]],['106,3','Mix FM','São Paulo',[P]],
  ['106,9','Ômega FM','Grande SP',[REG]],['107,3','Rádio Bandeirantes','São Paulo',[ESP,N]],
  ['107,5','Antena 1 Campinas','Campinas',[F]],['107,9','Eldorado FM','São Paulo',[F,CU]],
]
const COMUNITARIAS = ['Rádio Comunitária Tiradentes','Rádio Everest','Rádio Libertação','Águia Dourada FM',
  'Casa Verde FM','Cidadã FM','Rádio Cantareira','Rádio Comunitária Itaquera','Rádio Dalila FM','Rádio Imigrantes Diadema']
/** Validadas fora da lista de SP (online/outras cidades) — mantidas, sem duplicar. */
const EXTRAS: (Row & { url: string })[] = [
  Object.assign(['—','Mix FM Porto Alegre','Porto Alegre',[P]] as Row, { url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/MIXFM_POAAAC.aac' }),
  Object.assign(['—','NovaBrasil FM Maceió','Maceió',[CU]] as Row, { url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/NOVABRASIL_MACAAC.aac' }),
  Object.assign(['99,9','JB FM','Rio de Janeiro',[F]] as Row, { url: 'https://playerservices.streamtheworld.com/api/livestream-redirect/JBFMAAC1.aac' }),
  Object.assign(['96,5','Super Rádio Tupi','Rio de Janeiro',[ESP,N]] as Row, { url: 'https://8923.brasilstream.com.br/stream' }),
  Object.assign(['—','SomaFM Groove Salad','Online',[ON]] as Row, { url: 'https://ice1.somafm.com/groovesalad-128-mp3' }),
  Object.assign(['—','SomaFM Mission Control','Online',[ON]] as Row, { url: 'https://ice1.somafm.com/missioncontrol-128-mp3' }),
  Object.assign(['—','SomaFM Sonic Universe','Online',[ON]] as Row, { url: 'https://ice1.somafm.com/sonicuniverse-128-mp3' }),
  Object.assign(['—','SomaFM Fluid','Online',[ON]] as Row, { url: 'https://ice1.somafm.com/fluid-128-mp3' }),
  Object.assign(['—','SomaFM Lush','Online',[ON]] as Row, { url: 'https://ice1.somafm.com/lush-128-mp3' }),
  Object.assign(['—','SomaFM Secret Agent','Online',[ON]] as Row, { url: 'https://ice1.somafm.com/secretagent-128-mp3' }),
]
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
function build(rows: Row[], band: RadioBand): RadioStation[] {
  return rows.map(([freq, name, city, categories]) => {
    const url = VALIDATED[`${freq}|${name}`]
    return { id: `${slug(freq)}-${slug(name)}`, name, freq, city, band, categories, url, validated: Boolean(url) }
  })
}
export const RADIO_CATALOG: RadioStation[] = [
  ...build(EXTENDIDO, 'FM estendido'),
  ...build(TRADICIONAL_1, 'FM tradicional'),
  ...build(TRADICIONAL_2, 'FM tradicional'),
  ...COMUNITARIAS.map((name): RadioStation => ({
    id: `87-5-${slug(name)}`, name, freq: '87,5', city: 'São Paulo', band: 'Comunitária',
    categories: [COM], validated: false,
  })),
  ...EXTRAS.map(([freq, name, city, categories], i): RadioStation => ({
    id: `extra-${i}-${slug(name)}`, name, freq, city, band: 'Online', categories,
    url: EXTRAS[i].url, validated: true,
  })),
]
export const playableStations = (list: RadioStation[]) => list.filter((s) => s.validated && s.url)
export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export function filterStations(list: RadioStation[], q: string, category: string, band: string, favorites: string[], onlyFavorites: boolean) {
  const needle = norm(q.trim())
  return list.filter((s) =>
    (!onlyFavorites || favorites.includes(s.id)) &&
    (!category || s.categories.includes(category)) &&
    (!band || s.band === band) &&
    (!needle || norm(`${s.name} ${s.freq} ${s.city} ${s.categories.join(' ')}`).includes(needle)))
}
export type RadioCommand =
  | { type: 'play'; station: RadioStation }
  | { type: 'category'; category: string }
  | { type: 'volume'; delta: number }
  | { type: 'stop' } | { type: 'sleep'; minutes: number }
  | { type: 'favorites' } | { type: 'next' } | { type: 'unknown' }
/** Gasparzinho — comandos escritos de rádio (voz usa o mesmo texto quando houver). */
export function parseRadioCommand(text: string, list: RadioStation[]): RadioCommand {
  const t = norm(text)
  const sleep = t.match(/(?:pare|desligue|sleep|temporizador)[^\d]*(\d+)\s*min/)
  if (sleep) return { type: 'sleep', minutes: Number(sleep[1]) }
  if (/\b(pare|parar|desligue|desligar)\b.*\bradio\b|\bpare\b$/.test(t)) return { type: 'stop' }
  if (/favorit/.test(t)) return { type: 'favorites' }
  if (/aumente.*volume|volume.*(mais|alto)/.test(t)) return { type: 'volume', delta: 0.15 }
  if (/diminua.*volume|volume.*(menos|baixo)/.test(t)) return { type: 'volume', delta: -0.15 }
  if (/troque|proxima|outra radio/.test(t)) return { type: 'next' }
  const byFreq = t.match(/(\d{2,3})[.,](\d)/)
  if (byFreq) {
    const freq = `${byFreq[1]},${byFreq[2]}`
    const st = list.find((s) => s.freq === freq && s.validated) || list.find((s) => s.freq === freq)
    if (st) return { type: 'play', station: st }
  }
  const named = list.filter((s) => norm(s.name).length > 3 && t.includes(norm(s.name).replace(/^radio /, '')))
    .sort((a, b) => Number(b.validated) - Number(a.validated) || b.name.length - a.name.length)[0]
  if (named) return { type: 'play', station: named }
  const catWords: [RegExp, string][] = [
    [/sertanejo|sofrencia/, S], [/rock/, R], [/pop|hits|eletronica/, P],
    [/flashback|classicos|antigas/, F], [/louvor|gospel|evangelic/, G],
    [/catolic/, C], [/futebol|esporte/, ESP], [/noticia|jornalismo/, N],
    [/cultura|mpb|classica/, CU], [/pagode|samba/, PAG],
    [/investimento|economia|negocio/, ECO], [/comunitaria/, COM],
  ]
  for (const [re, category] of catWords) if (re.test(t)) return { type: 'category', category }
  return { type: 'unknown' }
}
