import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  AVISO_SEMANA_JOELHO, GUIA_SEMANA_INICIANTE, TREINO_SEMANA, ajustarDiaPorDor, clampDor,
  diaDeHoje, diaPorId, totalSeries, type DiaTreino, type ExercicioAjustado, type Movimento,
} from './treinoSemana'
import TreinoSocial from './TreinoSocial'
import { formatDuration, searchCacheKey, searchYoutube, youtubeEmbedUrl, youtubeSearchUrl, type YoutubeResult } from './videolite'

// 🏋️ Treino da semana Seg–Sex (peito+tríceps, costas+bíceps, pernas,
// ombro+abdômen, braços) — séries das imagens do Kleyton, linguagem de
// iniciante, GIF anatômico animado em SVG desenhado no app (sem imagem externa),
// vídeo do YouTube incorporado por busca e ajuste pela dor no joelho (0–10):
// na quarta, dor moderada troca o que força o joelho e dor alta vira
// recuperação leve. Para usar: importar e renderizar <TreinoSemana />.

const DOR_KEY = 'kr-treino-semana-dor'
const CHECKS_KEY = 'kr-treino-semana-checks'

function hojeISO(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// ─── 🎨 GIF anatômico animado (SVG + SMIL, sem imagem externa) ───────────
// Igual à referência: corpo cinza, equipamento escuro, músculo em vermelho
// e miniatura do movimento no círculo do canto.

const EQUIP = { stroke: '#20242a' } as const
const EQUIP_FILL = { fill: '#20242a' } as const

function L({ x1, y1, x2, y2, w = 7, equip, opacity, dash }: {
  x1: number; y1: number; x2: number; y2: number; w?: number; equip?: boolean; opacity?: number; dash?: string
}) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={w} strokeLinecap="round"
    stroke={equip ? undefined : '#8f979f'} style={equip ? EQUIP : undefined}
    opacity={opacity} strokeDasharray={dash} />
}

function Cabeca({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#c7ccd1" stroke="#8f979f" strokeWidth={2.5} />
      <circle cx={x + r * 0.35} cy={y - 1} r={1.4} fill="#555c63" />
    </g>
  )
}

/** Grupo que gira em volta de um ponto (articulação) — vai e volta. */
function Gira({ cx, cy, de, ate, dur = 1.8, begin, children }: {
  cx: number; cy: number; de: number; ate: number; dur?: number; begin?: string; children: ReactNode
}) {
  return (
    <g>
      <animateTransform attributeName="transform" type="rotate" dur={`${dur}s`} begin={begin}
        repeatCount="indefinite" values={`${de} ${cx} ${cy};${ate} ${cx} ${cy};${de} ${cx} ${cy}`}
        keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
      {children}
    </g>
  )
}

/** Grupo que sobe/desce (ou anda de lado) — vai e volta. */
function Desloca({ dx = 0, dy = 0, dur = 1.8, begin, children }: {
  dx?: number; dy?: number; dur?: number; begin?: string; children: ReactNode
}) {
  return (
    <g>
      <animateTransform attributeName="transform" type="translate" dur={`${dur}s`} begin={begin}
        repeatCount="indefinite" values={`0 0;${dx} ${dy};0 0`}
        keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
      {children}
    </g>
  )
}

function Halter({ x, y, vertical }: { x: number; y: number; vertical?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})${vertical ? ' rotate(90)' : ''}`}>
      <line x1={-10} y1={0} x2={10} y2={0} strokeWidth={3} strokeLinecap="round" style={EQUIP} />
      <rect x={-12} y={-6} width={4} height={12} rx={1.5} style={EQUIP_FILL} />
      <rect x={8} y={-6} width={4} height={12} rx={1.5} style={EQUIP_FILL} />
    </g>
  )
}

function Barra({ x, y, meia = 24 }: { x: number; y: number; meia?: number }) {
  return (
    <g>
      <line x1={x - meia} y1={y} x2={x + meia} y2={y} strokeWidth={3.5} strokeLinecap="round" style={EQUIP} />
      <circle cx={x - meia} cy={y} r={7} fill="none" strokeWidth={3.5} style={EQUIP} />
      <circle cx={x + meia} cy={y} r={7} fill="none" strokeWidth={3.5} style={EQUIP} />
    </g>
  )
}

function Banco({ x = 16, y = 60, w = 72 }: { x?: number; y?: number; w?: number }) {
  return (
    <g opacity={0.75}>
      <L x1={x} y1={y} x2={x + w} y2={y} w={5} equip />
      <L x1={x + 8} y1={y} x2={x + 8} y2={82} w={4} equip />
      <L x1={x + w - 8} y1={y} x2={x + w - 8} y2={82} w={4} equip />
    </g>
  )
}

/** Corpo em pé: cabeça, tronco e pernas. Braços vêm de cada pose. */
function EmPe({ x = 52, ombroY = 24, quadrilY = 52 }: { x?: number; ombroY?: number; quadrilY?: number }) {
  return (
    <g>
      <Cabeca x={x} y={ombroY - 10} />
      <L x1={x} y1={ombroY} x2={x} y2={quadrilY} w={7} equip />
      <L x1={x} y1={quadrilY} x2={x - 9} y2={80} />
      <L x1={x} y1={quadrilY} x2={x + 9} y2={80} />
    </g>
  )
}

/** Deitado no banco (supino/crucifixo/testa): cabeça à esquerda. */
function Deitado({ inclinado }: { inclinado?: boolean }) {
  const ombro = inclinado ? { x: 38, y: 42 } : { x: 36, y: 52 }
  return (
    <g>
      <Banco y={inclinado ? 64 : 60} />
      {inclinado && <L x1={16} y1={64} x2={52} y2={46} w={5} equip opacity={0.75} />}
      <Cabeca x={ombro.x - 11} y={ombro.y - 4} />
      <L x1={ombro.x} y1={ombro.y} x2={76} y2={56} w={7} equip />
      <L x1={76} y1={56} x2={88} y2={64} />
      <L x1={88} y1={64} x2={88} y2={80} />
    </g>
  )
}

/** Sentado numa cadeira/máquina, olhando para a direita. */
function Sentado({ x = 44, quadrilY = 56 }: { x?: number; quadrilY?: number }) {
  return (
    <g>
      <L x1={x - 14} y1={quadrilY + 4} x2={x + 16} y2={quadrilY + 4} w={5} equip opacity={0.75} />
      <L x1={x - 10} y1={quadrilY + 4} x2={x - 10} y2={82} w={4} equip opacity={0.75} />
      <Cabeca x={x} y={quadrilY - 36} />
      <L x1={x} y1={quadrilY - 26} x2={x} y2={quadrilY} w={7} equip />
      <L x1={x} y1={quadrilY} x2={x + 20} y2={quadrilY + 2} />
      <L x1={x + 20} y1={quadrilY + 2} x2={x + 20} y2={80} />
    </g>
  )
}

/** Rosca em pé: antebraços girando no cotovelo (os dois juntos ou alternados). */
function PoseRosca({ alternada, martelo, inversa }: { alternada?: boolean; martelo?: boolean; inversa?: boolean }) {
  const braco = (ombroX: number, begin?: string, opacidade = 1) => (
    <g opacity={opacidade}>
      <L x1={ombroX} y1={26} x2={ombroX} y2={46} />
      <Gira cx={ombroX} cy={46} de={8} ate={-118} dur={alternada ? 1.6 : 1.8} begin={begin}>
        <L x1={ombroX} y1={46} x2={ombroX + 3} y2={63} />
        <Halter x={ombroX + 4} y={66} vertical={martelo} />
      </Gira>
    </g>
  )
  return (
    <g>
      <EmPe />
      {braco(46, alternada ? '-0.8s' : undefined, 0.45)}
      {braco(58)}
      {inversa && <L x1={46} y1={62} x2={70} y2={62} w={2.5} equip dash="3 3" opacity={0.7} />}
    </g>
  )
}

/** Polia alta: cabo + mãos descendo/voltando (tríceps corda/pulley). */
function PosePoliaAlta({ corda }: { corda?: boolean }) {
  return (
    <g>
      <L x1={86} y1={6} x2={86} y2={82} w={4} equip opacity={0.6} />
      <circle cx={86} cy={12} r={5} fill="none" strokeWidth={3} style={EQUIP} />
      <EmPe x={48} />
      <L x1={52} y1={28} x2={64} y2={42} />
      <line x1={86} y1={14} x2={72} y2={34} strokeWidth={2.5} style={EQUIP}>
        <animate attributeName="y2" values="34;58;34" dur="1.8s" repeatCount="indefinite" />
      </line>
      <Desloca dy={24}>
        <L x1={64} y1={42} x2={72} y2={34} />
        {corda
          ? <g><L x1={72} y1={34} x2={66} y2={46} w={3.5} equip /><L x1={72} y1={34} x2={79} y2={46} w={3.5} equip /></g>
          : <L x1={60} y1={34} x2={84} y2={34} w={4} equip />}
      </Desloca>
    </g>
  )
}

/** Mergulho (banco ou paralelas): corpo sobe e desce entre os apoios. */
function PoseMergulho({ paralelas }: { paralelas?: boolean }) {
  return (
    <g>
      {paralelas ? (
        <g opacity={0.8}>
          <L x1={34} y1={44} x2={86} y2={44} w={5} equip />
          <L x1={42} y1={44} x2={42} y2={82} w={4} equip />
          <L x1={78} y1={44} x2={78} y2={82} w={4} equip />
        </g>
      ) : <Banco x={18} y={52} w={52} />}
      <Desloca dy={9}>
        <Cabeca x={paralelas ? 60 : 66} y={18} />
        <L x1={paralelas ? 60 : 64} y1={27} x2={paralelas ? 60 : 62} y2={54} w={7} equip />
        <L x1={paralelas ? 60 : 62} y1={54} x2={paralelas ? 54 : 84} y2={paralelas ? 76 : 66} />
        <L x1={paralelas ? 60 : 62} y1={54} x2={paralelas ? 66 : 88} y2={paralelas ? 74 : 60} opacity={0.5} />
        <L x1={paralelas ? 60 : 64} y1={30} x2={paralelas ? 76 : 52} y2={44} />
        <L x1={paralelas ? 76 : 52} y1={44} x2={paralelas ? 76 : 44} y2={paralelas ? 44 : 52} />
      </Desloca>
    </g>
  )
}

function pose(movimento: Movimento): ReactNode {
  switch (movimento) {
    case 'supino-reto':
    case 'supino-inclinado': {
      const inclinado = movimento === 'supino-inclinado'
      const ombro = inclinado ? { x: 38, y: 42 } : { x: 36, y: 52 }
      return (
        <g>
          <Deitado inclinado={inclinado} />
          <Desloca dy={-16}>
            <L x1={ombro.x} y1={ombro.y} x2={ombro.x + 4} y2={ombro.y - 18} />
            <Barra x={ombro.x + 4} y={ombro.y - 20} />
          </Desloca>
        </g>
      )
    }
    case 'crucifixo':
      return (
        <g>
          <Deitado />
          <Gira cx={36} cy={52} de={-95} ate={-15}>
            <L x1={36} y1={52} x2={62} y2={52} opacity={0.45} />
            <Halter x={66} y={52} />
          </Gira>
          <Gira cx={36} cy={52} de={-80} ate={0}>
            <L x1={36} y1={52} x2={64} y2={52} />
            <Halter x={68} y={52} />
          </Gira>
        </g>
      )
    case 'triceps-testa':
      return (
        <g>
          <Deitado />
          <L x1={36} y1={52} x2={40} y2={34} />
          <Gira cx={40} cy={34} de={0} ate={-105}>
            <L x1={40} y1={34} x2={42} y2={16} />
            <Barra x={42} y={14} meia={18} />
          </Gira>
        </g>
      )
    case 'triceps-corda': return <PosePoliaAlta corda />
    case 'triceps-pulley': return <PosePoliaAlta />
    case 'mergulho-banco': return <PoseMergulho />
    case 'paralelas': return <PoseMergulho paralelas />
    case 'puxada':
      return (
        <g>
          <L x1={92} y1={6} x2={92} y2={82} w={4} equip opacity={0.6} />
          <line x1={92} y1={10} x2={56} y2={16} strokeWidth={2.5} style={EQUIP}>
            <animate attributeName="y2" values="16;34;16" dur="1.9s" repeatCount="indefinite" />
          </line>
          <Sentado x={48} />
          <Desloca dy={18} dur={1.9}>
            <L x1={48} y1={32} x2={40} y2={17} />
            <L x1={48} y1={32} x2={58} y2={17} opacity={0.55} />
            <L x1={28} y1={15} x2={84} y2={15} w={4} equip />
          </Desloca>
        </g>
      )
    case 'remada-baixa':
      return (
        <g>
          <L x1={104} y1={20} x2={104} y2={82} w={4} equip opacity={0.6} />
          <circle cx={104} cy={52} r={5} fill="none" strokeWidth={3} style={EQUIP} />
          <Sentado x={40} />
          <line x1={104} y1={52} x2={78} y2={48} strokeWidth={2.5} style={EQUIP}>
            <animate attributeName="x2" values="78;58;78" dur="1.8s" repeatCount="indefinite" />
          </line>
          <Desloca dx={-20}>
            <L x1={42} y1={34} x2={74} y2={48} />
            <L x1={74} y1={40} x2={74} y2={56} w={4} equip />
          </Desloca>
        </g>
      )
    case 'remada-unilateral':
      return (
        <g>
          <Banco x={14} y={52} w={62} />
          <Cabeca x={30} y={30} />
          <L x1={38} y1={34} x2={72} y2={40} w={7} equip />
          <L x1={40} y1={36} x2={34} y2={52} />
          <L x1={72} y1={40} x2={66} y2={52} />
          <L x1={66} y1={52} x2={66} y2={66} opacity={0.6} />
          <L x1={72} y1={40} x2={88} y2={64} />
          <L x1={88} y1={64} x2={88} y2={80} />
          <Desloca dy={-16}>
            <L x1={46} y1={36} x2={52} y2={62} />
            <Halter x={53} y={66} />
          </Desloca>
        </g>
      )
    case 'rosca-direta': return <PoseRosca />
    case 'rosca-martelo': return <PoseRosca martelo />
    case 'rosca-inversa': return <PoseRosca inversa />
    case 'rosca-alternada': return <PoseRosca alternada />
    case 'rosca-scott':
      return (
        <g>
          <Sentado x={38} />
          <L x1={52} y1={66} x2={76} y2={42} w={6} equip opacity={0.8} />
          <L x1={76} y1={42} x2={76} y2={82} w={4} equip opacity={0.6} />
          <L x1={40} y1={34} x2={62} y2={52} />
          <Gira cx={62} cy={52} de={55} ate={-55}>
            <L x1={62} y1={52} x2={84} y2={52} />
            <Barra x={88} y={52} meia={15} />
          </Gira>
        </g>
      )
    case 'rosca-concentrada':
      return (
        <g>
          <Sentado x={46} />
          <L x1={48} y1={34} x2={62} y2={54} />
          <Gira cx={62} cy={54} de={20} ate={-105}>
            <L x1={62} y1={54} x2={70} y2={70} />
            <Halter x={72} y={74} />
          </Gira>
        </g>
      )
    case 'agachamento':
      return (
        <g>
          <L x1={52} y1={56} x2={38} y2={68} />
          <L x1={38} y1={68} x2={40} y2={80} />
          <L x1={52} y1={56} x2={68} y2={66} opacity={0.55} />
          <L x1={68} y1={66} x2={68} y2={80} opacity={0.55} />
          <Desloca dy={8}>
            <Cabeca x={46} y={12} />
            <L x1={48} y1={21} x2={52} y2={52} w={7} equip />
            <Barra x={50} y={22} meia={27} />
            <L x1={48} y1={26} x2={34} y2={22} />
            <L x1={48} y1={26} x2={66} y2={22} opacity={0.55} />
          </Desloca>
        </g>
      )
    case 'agachamento-cadeira':
      return (
        <g>
          <L x1={30} y1={34} x2={30} y2={82} w={4} equip opacity={0.7} />
          <L x1={30} y1={58} x2={58} y2={58} w={5} equip opacity={0.7} />
          <L x1={54} y1={58} x2={54} y2={82} w={4} equip opacity={0.7} />
          <Desloca dy={10}>
            <Cabeca x={56} y={14} />
            <L x1={56} y1={23} x2={54} y2={50} w={7} equip />
            <L x1={54} y1={50} x2={72} y2={58} />
            <L x1={72} y1={58} x2={72} y2={78} />
            <L x1={56} y1={28} x2={76} y2={38} />
          </Desloca>
        </g>
      )
    case 'mini-agachamento-parede':
      return (
        <g>
          <L x1={26} y1={6} x2={26} y2={82} w={5} equip opacity={0.7} />
          <Desloca dy={3} dur={2.4}>
            <Cabeca x={40} y={16} />
            <L x1={38} y1={25} x2={34} y2={54} w={7} equip />
            <L x1={34} y1={54} x2={58} y2={58} />
            <L x1={58} y1={58} x2={58} y2={80} />
            <L x1={38} y1={30} x2={54} y2={44} />
          </Desloca>
        </g>
      )
    case 'leg-press':
      return (
        <g>
          <L x1={22} y1={82} x2={40} y2={44} w={6} equip opacity={0.7} />
          <Cabeca x={36} y={30} />
          <L x1={40} y1={38} x2={52} y2={58} w={7} equip />
          <L x1={42} y1={44} x2={34} y2={58} />
          <Desloca dx={12}>
            <L x1={52} y1={58} x2={74} y2={48} />
            <L x1={74} y1={48} x2={88} y2={52} opacity={0.6} />
            <L x1={90} y1={28} x2={90} y2={72} w={6} equip />
          </Desloca>
        </g>
      )
    case 'cadeira-extensora':
    case 'extensao-sentado':
      return (
        <g>
          <Sentado x={42} />
          {movimento === 'cadeira-extensora' && (
            <g opacity={0.7}>
              <L x1={92} y1={82} x2={92} y2={40} w={4} equip />
              <rect x={82} y={30} width={20} height={12} rx={3} style={EQUIP_FILL} />
            </g>
          )}
          <L x1={44} y1={34} x2={38} y2={54} />
          <Gira cx={62} cy={58} de={0} ate={-82}>
            <L x1={62} y1={58} x2={62} y2={80} />
            {movimento === 'cadeira-extensora' && <circle cx={66} cy={76} r={5} style={EQUIP_FILL} />}
          </Gira>
        </g>
      )
    case 'mesa-flexora':
      return (
        <g>
          <Banco x={14} y={56} w={78} />
          <Cabeca x={24} y={46} />
          <L x1={32} y1={50} x2={66} y2={52} w={7} equip />
          <L x1={34} y1={52} x2={26} y2={64} />
          <L x1={66} y1={52} x2={86} y2={54} />
          <Gira cx={86} cy={54} de={0} ate={-95}>
            <L x1={86} y1={54} x2={104} y2={56} />
            <circle cx={104} cy={50} r={5} style={EQUIP_FILL} />
          </Gira>
        </g>
      )
    case 'stiff':
      return (
        <g>
          <L x1={66} y1={50} x2={58} y2={80} />
          <L x1={66} y1={50} x2={76} y2={80} opacity={0.55} />
          <Gira cx={66} cy={50} de={0} ate={38}>
            <Cabeca x={66} y={12} />
            <L x1={66} y1={21} x2={66} y2={50} w={7} equip />
            <L x1={66} y1={27} x2={62} y2={54} />
            <Barra x={62} y={58} meia={22} />
          </Gira>
        </g>
      )
    case 'panturrilha':
      return (
        <g>
          <L x1={84} y1={20} x2={84} y2={82} w={4} equip opacity={0.6} />
          <Desloca dy={-7} dur={1.5}>
            <EmPe x={54} />
            <L x1={56} y1={28} x2={82} y2={34} />
            <circle cx={46} cy={66} r={5} style={EQUIP_FILL} opacity={0.85} />
            <circle cx={62} cy={66} r={5} style={EQUIP_FILL} opacity={0.6} />
          </Desloca>
          <L x1={36} y1={82} x2={72} y2={82} w={4} equip />
        </g>
      )
    case 'panturrilha-sentado':
      return (
        <g>
          <Sentado x={44} />
          <L x1={46} y1={34} x2={58} y2={52} />
          <Gira cx={64} cy={78} de={0} ate={-28} dur={1.5}>
            <L x1={64} y1={78} x2={80} y2={80} w={4} />
          </Gira>
        </g>
      )
    case 'desenvolvimento':
      return (
        <g>
          <EmPe />
          <Desloca dy={-15}>
            <L x1={50} y1={27} x2={36} y2={34} />
            <L x1={36} y1={34} x2={34} y2={20} />
            <Halter x={34} y={16} />
            <L x1={54} y1={27} x2={68} y2={34} opacity={0.6} />
            <L x1={68} y1={34} x2={70} y2={20} opacity={0.6} />
            <Halter x={70} y={16} />
          </Desloca>
        </g>
      )
    case 'elevacao-lateral':
      return (
        <g>
          <EmPe />
          <Gira cx={50} cy={27} de={12} ate={78}>
            <L x1={50} y1={27} x2={40} y2={50} />
            <Halter x={38} y={54} />
          </Gira>
          <Gira cx={54} cy={27} de={-12} ate={-78}>
            <L x1={54} y1={27} x2={64} y2={50} opacity={0.65} />
            <Halter x={66} y={54} />
          </Gira>
        </g>
      )
    case 'crucifixo-inverso':
      return (
        <g>
          <Cabeca x={36} y={30} />
          <L x1={44} y1={34} x2={72} y2={46} w={7} equip />
          <L x1={72} y1={46} x2={64} y2={80} />
          <L x1={72} y1={46} x2={82} y2={80} opacity={0.55} />
          <Gira cx={46} cy={36} de={0} ate={-62}>
            <L x1={46} y1={36} x2={50} y2={60} />
            <Halter x={51} y={64} />
          </Gira>
          <Gira cx={46} cy={36} de={0} ate={48}>
            <L x1={46} y1={36} x2={42} y2={60} opacity={0.5} />
            <Halter x={41} y={64} />
          </Gira>
        </g>
      )
    case 'abdominal-polia':
      return (
        <g>
          <L x1={96} y1={6} x2={96} y2={82} w={4} equip opacity={0.6} />
          <circle cx={96} cy={12} r={5} fill="none" strokeWidth={3} style={EQUIP} />
          <line x1={96} y1={14} x2={66} y2={26} strokeWidth={2.5} style={EQUIP}>
            <animate attributeName="x2" values="66;56;66" dur="1.9s" repeatCount="indefinite" />
            <animate attributeName="y2" values="26;42;26" dur="1.9s" repeatCount="indefinite" />
          </line>
          <L x1={52} y1={66} x2={52} y2={80} />
          <L x1={52} y1={80} x2={36} y2={80} />
          <Gira cx={52} cy={66} de={0} ate={34} dur={1.9}>
            <Cabeca x={54} y={24} />
            <L x1={54} y1={33} x2={52} y2={66} w={7} equip />
            <L x1={54} y1={38} x2={66} y2={26} />
          </Gira>
        </g>
      )
    case 'elevacao-pernas':
      return (
        <g>
          <L x1={24} y1={12} x2={96} y2={12} w={5} equip />
          <L x1={30} y1={12} x2={30} y2={82} w={3.5} equip opacity={0.5} />
          <L x1={90} y1={12} x2={90} y2={82} w={3.5} equip opacity={0.5} />
          <Cabeca x={60} y={30} />
          <L x1={60} y1={39} x2={60} y2={58} w={7} equip />
          <L x1={58} y1={42} x2={48} y2={14} />
          <L x1={62} y1={42} x2={72} y2={14} opacity={0.6} />
          <Gira cx={60} cy={58} de={0} ate={-58}>
            <L x1={60} y1={58} x2={56} y2={80} />
            <L x1={60} y1={58} x2={66} y2={79} opacity={0.55} />
          </Gira>
        </g>
      )
    case 'prancha':
      return (
        <g>
          <Cabeca x={28} y={44} />
          <Desloca dy={2} dur={2.6}>
            <L x1={36} y1={48} x2={82} y2={58} w={7} equip />
            <L x1={38} y1={50} x2={38} y2={70} />
            <L x1={38} y1={70} x2={52} y2={70} />
            <L x1={82} y1={58} x2={100} y2={76} />
            <L x1={82} y1={58} x2={96} y2={80} opacity={0.55} />
          </Desloca>
          <circle cx={58} cy={30} r={3.5} style={EQUIP_FILL}>
            <animate attributeName="opacity" values="1;0.2;1" dur="1s" repeatCount="indefinite" />
          </circle>
          <circle cx={70} cy={30} r={3.5} style={EQUIP_FILL}>
            <animate attributeName="opacity" values="0.2;1;0.2" dur="1s" repeatCount="indefinite" />
          </circle>
        </g>
      )
    case 'triceps-frances':
      return (
        <g>
          <EmPe />
          <L x1={54} y1={27} x2={66} y2={16} />
          <Gira cx={66} cy={16} de={0} ate={-88}>
            <L x1={66} y1={16} x2={66} y2={-2} />
            <Halter x={66} y={-5} />
          </Gira>
        </g>
      )
    case 'isometria-quadriceps':
      return (
        <g>
          <Banco x={12} y={66} w={92} />
          <Cabeca x={24} y={52} />
          <L x1={32} y1={58} x2={58} y2={60} w={7} equip />
          <L x1={58} y1={60} x2={96} y2={62} />
          <circle cx={70} cy={56} r={6} style={EQUIP_FILL}>
            <animate attributeName="r" values="5;8;5" dur="1.4s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.9;0.4;0.9" dur="1.4s" repeatCount="indefinite" />
          </circle>
          <L x1={34} y1={60} x2={28} y2={72} />
        </g>
      )
    case 'ponte-gluteo':
      return (
        <g>
          <Cabeca x={24} y={66} />
          <L x1={32} y1={70} x2={52} y2={72} w={7} equip />
          <L x1={34} y1={72} x2={22} y2={80} />
          <Desloca dy={-11}>
            <L x1={52} y1={72} x2={76} y2={62} />
          </Desloca>
          <L x1={76} y1={62} x2={76} y2={80} />
          <L x1={76} y1={80} x2={88} y2={80} w={4} />
        </g>
      )
    case 'elevacao-perna-reta':
      return (
        <g>
          <Banco x={12} y={66} w={92} />
          <Cabeca x={24} y={52} />
          <L x1={32} y1={58} x2={56} y2={60} w={7} equip />
          <L x1={56} y1={60} x2={72} y2={50} opacity={0.55} />
          <L x1={72} y1={50} x2={72} y2={66} opacity={0.55} />
          <Gira cx={56} cy={60} de={0} ate={-34}>
            <L x1={56} y1={60} x2={96} y2={62} />
          </Gira>
        </g>
      )
    case 'abducao-quadril':
      return (
        <g>
          <Banco x={12} y={68} w={92} />
          <Cabeca x={24} y={56} />
          <L x1={32} y1={62} x2={56} y2={64} w={7} equip />
          <L x1={56} y1={64} x2={96} y2={66} opacity={0.5} />
          <Gira cx={56} cy={62} de={0} ate={-30}>
            <L x1={56} y1={62} x2={96} y2={60} />
          </Gira>
          <L x1={34} y1={64} x2={30} y2={76} />
        </g>
      )
    default:
      return <PoseRosca />
  }
}


/** Músculo trabalhado em vermelho, igual ao GIF de referência. */
function MusculoVermelho({ movimento }: { movimento: Movimento }) {
  const vermelho = { fill: '#e5482e' } as const
  const claro = { stroke: '#ff8a70' } as const
  const grupo = (cx: number, cy: number, rx: number, ry: number, rot = 0) => (
    <g transform={`rotate(${rot} ${cx} ${cy})`} opacity={0.94}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} style={vermelho} />
      <path d={`M ${cx - rx * 0.65} ${cy} Q ${cx} ${cy - ry * 0.55} ${cx + rx * 0.65} ${cy}`} fill="none" strokeWidth={1.6} style={claro} />
      <path d={`M ${cx - rx * 0.55} ${cy + ry * 0.35} Q ${cx} ${cy - ry * 0.1} ${cx + rx * 0.55} ${cy + ry * 0.35}`} fill="none" strokeWidth={1.3} style={claro} />
    </g>
  )
  switch (movimento) {
    case 'supino-reto': case 'supino-inclinado': case 'crucifixo': return grupo(42, 48, 14, 8, -8)
    case 'triceps-corda': case 'triceps-pulley': case 'triceps-testa': case 'triceps-frances': case 'mergulho-banco': case 'paralelas': return grupo(57, 37, 6, 11, 18)
    case 'puxada': return <>{grupo(48, 43, 13, 17)}{grupo(38, 34, 6, 9, -24)}{grupo(59, 34, 6, 9, 24)}</>
    case 'remada-baixa': case 'remada-unilateral': return grupo(48, 42, 13, 15, 8)
    case 'rosca-direta': case 'rosca-martelo': case 'rosca-inversa': case 'rosca-alternada': case 'rosca-scott': case 'rosca-concentrada': return grupo(57, 37, 6, 10, -14)
    case 'agachamento': case 'agachamento-cadeira': case 'mini-agachamento-parede': case 'leg-press': case 'cadeira-extensora': case 'extensao-sentado': case 'isometria-quadriceps': return <>{grupo(52, 63, 13, 8, 18)}{grupo(68, 63, 11, 7, -14)}</>
    case 'mesa-flexora': case 'stiff': case 'elevacao-perna-reta': return grupo(70, 58, 13, 7, -18)
    case 'panturrilha': case 'panturrilha-sentado': return <>{grupo(47, 70, 5, 9)}{grupo(62, 70, 5, 9)}</>
    case 'desenvolvimento': case 'elevacao-lateral': case 'crucifixo-inverso': return <>{grupo(43, 29, 8, 6)}{grupo(62, 29, 8, 6)}</>
    case 'abdominal-polia': case 'elevacao-pernas': case 'prancha': return grupo(57, 47, 10, 13)
    case 'ponte-gluteo': case 'abducao-quadril': return grupo(58, 64, 12, 8, -12)
    default: return grupo(54, 42, 11, 13)
  }
}

export function FigurinhaTreino({ movimento, nome }: { movimento: Movimento; nome: string }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    // Respeita "reduzir movimento" do aparelho: pausa a animação SVG.
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) ref.current?.pauseAnimations()
  }, [])
  return (
    <svg ref={ref} className="ts-fig" viewBox="0 0 120 92" role="img"
      aria-label={`GIF anatômico animado mostrando o movimento e o músculo em vermelho: ${nome}`}>
      <rect x={1} y={1} width={118} height={90} rx={10} fill="#f7f7f5" />
      <line x1={6} y1={84} x2={114} y2={84} strokeWidth={3} strokeLinecap="round" opacity={0.35} style={EQUIP} />
      {pose(movimento)}
      <MusculoVermelho movimento={movimento} />
      <circle cx={18} cy={18} r={15} fill="#ffffff" stroke="#20242a" strokeWidth={2} />
      <clipPath id="kr-gif-mini"><circle cx={18} cy={18} r={13.5} /></clipPath>
      <g clipPath="url(#kr-gif-mini)" transform="translate(3 7) scale(0.25)">
        {pose(movimento)}
        <MusculoVermelho movimento={movimento} />
      </g>
    </svg>
  )
}

// ─── 🏋️ Tela do treino da semana ────────────────────────────────────────────

type Checks = Record<string, boolean[]>

function loadChecks(): Checks {
  try {
    const raw = JSON.parse(localStorage.getItem(CHECKS_KEY) || '{}') as { data?: string; checks?: Checks }
    return raw.data === hojeISO() && raw.checks ? raw.checks : {}
  } catch { return {} }
}

export default function TreinoSemana({ notify }: { notify?: (m: string) => void }) {
  const hoje = diaDeHoje()
  const [diaId, setDiaId] = useState<DiaTreino['id']>(hoje?.id || 'seg')
  const [dor, setDor] = useState<number>(() => {
    try { return clampDor(Number(localStorage.getItem(DOR_KEY)) || 0) } catch { return 0 }
  })
  const [checks, setChecks] = useState<Checks>(loadChecks)
  const [videoAberto, setVideoAberto] = useState<string | null>(null)
  const [resultados, setResultados] = useState<Record<string, YoutubeResult[]>>({})
  const [tocando, setTocando] = useState<Record<string, string>>({})
  const [buscando, setBuscando] = useState<string | null>(null)
  const [erroVideo, setErroVideo] = useState<Record<string, boolean>>({})
  const seq = useRef(0)

  const ajustado = ajustarDiaPorDor(diaPorId(diaId), dor)
  const chave = (e: ExercicioAjustado) => `${diaId}:${e.original.id}:${e.nome}`
  const seriesFeitas = ajustado.exercicios.reduce(
    (s, e) => s + (checks[chave(e)] || []).slice(0, e.series).filter(Boolean).length, 0)
  const seriesTotal = totalSeries(ajustado.exercicios)

  const mudarDor = (v: number) => {
    const d = clampDor(v)
    setDor(d)
    try { localStorage.setItem(DOR_KEY, String(d)) } catch { /* aparelho cheio */ }
  }

  const alternarSerie = (e: ExercicioAjustado, idx: number) => {
    const k = chave(e)
    const atual = Array.from({ length: e.series }, (_, i) => !!(checks[k] || [])[i])
    atual[idx] = !atual[idx]
    const next = { ...checks, [k]: atual }
    setChecks(next)
    try { localStorage.setItem(CHECKS_KEY, JSON.stringify({ data: hojeISO(), checks: next })) } catch { /* aparelho cheio */ }
    const feitas = ajustado.exercicios.reduce((s, ex) => {
      const lista = ex === e ? atual : (next[chave(ex)] || [])
      return s + lista.slice(0, ex.series).filter(Boolean).length
    }, 0)
    if (feitas === seriesTotal && seriesTotal > 0) {
      notify?.(`🏆 Treino de ${ajustado.dia.curto} (${ajustado.dia.titulo}) completo: ${seriesTotal} séries!`)
    }
  }

  const verVideo = async (e: ExercicioAjustado) => {
    const k = chave(e)
    if (videoAberto === k) { setVideoAberto(null); return }
    setVideoAberto(k)
    if (resultados[k]?.length) return
    try {
      const cached = JSON.parse(localStorage.getItem(searchCacheKey(e.buscaVideo)) || '[]') as YoutubeResult[]
      if (Array.isArray(cached) && cached.length) {
        setResultados((r) => ({ ...r, [k]: cached }))
        setTocando((t) => ({ ...t, [k]: cached[0].videoId }))
        return
      }
    } catch { /* sem reserva */ }
    const meu = ++seq.current
    setBuscando(k)
    try {
      const found = await searchYoutube(e.buscaVideo)
      if (seq.current !== meu) return
      if (found.length) {
        const lista = found.slice(0, 4)
        setResultados((r) => ({ ...r, [k]: lista }))
        setTocando((t) => ({ ...t, [k]: lista[0].videoId }))
        setErroVideo((er) => ({ ...er, [k]: false }))
        try { localStorage.setItem(searchCacheKey(e.buscaVideo), JSON.stringify(lista)) } catch { /* aparelho cheio */ }
      } else setErroVideo((er) => ({ ...er, [k]: true }))
    } catch {
      if (seq.current === meu) setErroVideo((er) => ({ ...er, [k]: true }))
    } finally {
      if (seq.current === meu) setBuscando(null)
    }
  }

  const corDor = ajustado.faixa === 'alta' ? '#ff5252' : ajustado.faixa === 'moderada' ? '#ffb300' : '#00c853'

  return (
    <div className="card">
      <style>{`
        .ts-fig{width:118px;height:91px;flex:0 0 auto;border-radius:10px;background:#f7f7f5}
        .ts-ex{display:flex;gap:12px;border-top:1px solid rgba(128,128,128,.25);padding:12px 0;flex-wrap:wrap}
        .ts-figbox{border:1.5px solid color-mix(in srgb,var(--accent,#00c853) 45%,transparent);border-radius:14px;
          padding:4px;background:color-mix(in srgb,var(--accent,#00c853) 8%,transparent)}
        .ts-serie{width:40px;height:40px;border-radius:50%;padding:0;font-weight:800}
        .ts-serie.feita{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;border:none}
        .ts-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:800;
          border:1.5px solid #ffb300;color:#ffb300;margin-left:6px;vertical-align:middle}
        .ts-badge.rec{border-color:#ff5252;color:#ff5252}
        @media (prefers-reduced-motion: reduce){.ts-fig{animation:none}}
      `}</style>

      <h3>🏋️ Treino da semana — Seg a Sex</h3>
      <p className="hint">
        Seg peito+tríceps · Ter costas+bíceps · Qua pernas · Qui ombro+abdômen · Sex braços.
        Cada exercício tem GIF anatômico com o músculo em vermelho, vídeo e séries para marcar. 🌱 Feito para iniciante: peso leve e técnica primeiro.
      </p>
      {!hoje && <p className="hint">😴 Hoje é fim de semana: descanso também é treino. Mostrando a segunda para você se preparar.</p>}

      <TreinoSocial notify={notify} />

      <details>
        <summary><b>🌱 Guia rápido de iniciante</b></summary>
        {GUIA_SEMANA_INICIANTE.map((g) => <p key={g} className="hint" style={{ margin: '4px 0' }}>{g}</p>)}
      </details>

      <div style={{ border: `1.5px solid ${corDor}`, borderRadius: 12, padding: '10px 12px', margin: '12px 0' }}>
        <p style={{ margin: '0 0 6px' }}>
          <b>🦵 Dor no joelho hoje: <span style={{ color: corDor }}>{dor}/10</span></b>{' '}
          <span className="hint">{ajustado.faixa === 'ok' ? '(0–3: plano normal)' : ajustado.faixa === 'moderada' ? '(4–6: pernas adaptadas)' : '(7–10: pernas viram recuperação)'}</span>
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button aria-label="Diminuir dor" onClick={() => mudarDor(dor - 1)} disabled={dor === 0}>−</button>
          <input type="range" min={0} max={10} step={1} value={dor} aria-label="Dor no joelho de 0 a 10"
            onChange={(ev) => mudarDor(Number(ev.target.value))} style={{ flex: 1, accentColor: corDor }} />
          <button aria-label="Aumentar dor" onClick={() => mudarDor(dor + 1)} disabled={dor === 10}>+</button>
        </div>
        <p className="hint" style={{ margin: '6px 0 0' }}>{ajustado.aviso}</p>
      </div>

      <div className="music-chips" role="tablist" aria-label="Dia do treino">
        {TREINO_SEMANA.map((d) => (
          <button key={d.id} role="tab" aria-selected={diaId === d.id}
            className={diaId === d.id ? 'music-chip active' : 'music-chip'}
            onClick={() => { setDiaId(d.id); setVideoAberto(null) }}>
            {d.emoji} {d.curto}{hoje?.id === d.id ? ' • hoje' : ''}
          </button>
        ))}
      </div>

      <p style={{ marginBottom: 2 }}>
        <b>{ajustado.dia.emoji} {ajustado.dia.dia} — {ajustado.dia.titulo}</b>
        {ajustado.recuperacao && <span className="ts-badge rec">recuperação do joelho</span>}
      </p>
      <p className="hint" style={{ margin: '2px 0' }}>{ajustado.dia.foco}</p>
      <p className="hint" style={{ margin: '2px 0' }}>🔥 Aquecimento: {ajustado.dia.aquecimento}</p>
      <p className="hint" style={{ margin: '2px 0' }}>
        ✅ Séries de hoje: <b>{seriesFeitas}/{seriesTotal}</b>
        {seriesFeitas === seriesTotal && seriesTotal > 0 ? ' — treino completo! 🏆' : ' — toque nos números para marcar cada série feita.'}
      </p>
      <div aria-hidden style={{ height: 8, borderRadius: 999, background: 'rgba(128,128,128,.25)', overflow: 'hidden', margin: '6px 0 2px' }}>
        <div style={{ height: '100%', width: `${seriesTotal ? (seriesFeitas / seriesTotal) * 100 : 0}%`,
          background: 'linear-gradient(90deg,var(--accent),var(--accent2))', transition: 'width .3s' }} />
      </div>

      {ajustado.exercicios.map((e) => {
        const k = chave(e)
        const lista = resultados[k] || []
        const videoId = tocando[k] || ''
        const feitas = checks[k] || []
        return (
          <div key={k} className="ts-ex">
            <div className="ts-figbox">
              <FigurinhaTreino movimento={e.movimento} nome={e.nome} />
            </div>
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <p style={{ margin: '0 0 2px' }}>
                <b>{e.nome}</b>
                {e.status === 'trocado' && <span className="ts-badge">🦵 alternativa segura</span>}
                {e.status === 'reduzido' && <span className="ts-badge">reduzido hoje</span>}
              </p>
              <p style={{ margin: '0 0 2px' }}>
                <b style={{ fontSize: 18 }}>{e.dose}</b>{' '}
                <span className="hint">{e.original.grupo} · descanso {e.original.descanso}</span>
              </p>
              {e.status !== 'normal' && (
                <p className="hint" style={{ margin: '2px 0' }}>
                  {e.motivo} No plano normal: {e.original.nome} {e.original.dose}.
                </p>
              )}
              <p className="hint" style={{ margin: '2px 0' }}>🎬 Movimento: {e.status === 'normal' ? e.original.descricaoMovimento : e.dica}</p>
              {e.status === 'normal' && <p className="hint" style={{ margin: '2px 0' }}>💡 {e.dica}</p>}
              <p className="hint" style={{ margin: '2px 0' }}>⚠️ Evite: {e.original.erro}</p>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '8px 0' }}>
                {Array.from({ length: e.series }, (_, i) => (
                  <button key={i} className={feitas[i] ? 'ts-serie feita' : 'ts-serie'}
                    aria-pressed={!!feitas[i]} aria-label={`Série ${i + 1} de ${e.nome}${feitas[i] ? ' feita' : ''}`}
                    onClick={() => alternarSerie(e, i)}>
                    {feitas[i] ? '✓' : i + 1}
                  </button>
                ))}
                <button className="primary" onClick={() => void verVideo(e)} aria-expanded={videoAberto === k}>
                  {videoAberto === k ? '✖ Fechar vídeo' : '▶️ Ver vídeo'}
                </button>
                <a href={youtubeSearchUrl(e.buscaVideo)} target="_blank" rel="noreferrer">Buscar no YouTube ↗</a>
              </div>

              {videoAberto === k && (
                <div>
                  {buscando === k && <p className="hint">🔎 Buscando vídeo de “{e.nome}” no YouTube…</p>}
                  {videoId && (
                    <iframe title={`Vídeo: ${e.nome}`} src={youtubeEmbedUrl(videoId, true)}
                      style={{ width: '100%', aspectRatio: '16/9', border: 0, borderRadius: 12 }}
                      allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                  )}
                  {lista.length > 1 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                      {lista.map((v) => (
                        <button key={v.videoId} onClick={() => setTocando((t) => ({ ...t, [k]: v.videoId }))}
                          aria-pressed={videoId === v.videoId} style={{ textAlign: 'left' }}>
                          ▶️ {v.title}{v.author ? ` — ${v.author}` : ''}{v.lengthSeconds ? ` (${formatDuration(v.lengthSeconds)})` : ''}
                        </button>
                      ))}
                    </div>
                  )}
                  {erroVideo[k] && !videoId && (
                    <p className="hint">
                      Não consegui carregar o vídeo aqui dentro agora. Toque em “Buscar no YouTube ↗” acima
                      para ver a execução de {e.nome} — a busca já vai pronta.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )
      })}

      <p className="hint" style={{ marginTop: 12 }}>{AVISO_SEMANA_JOELHO}</p>
    </div>
  )
}
