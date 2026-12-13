import { describe, expect, it, vi } from 'vitest'
const started: number[] = []
class FakeCtx {
  state = 'suspended'; currentTime = 0; destination = {}; sampleRate = 44100
  resume() { this.state = 'running'; return Promise.resolve() }
  createOscillator() { return { type: '', frequency: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: (n: unknown) => n, start: () => started.push(1), stop: () => {} } }
  createGain() { return { gain: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: (n: unknown) => n } }
  createBuffer(_c: number, len: number) { return { getChannelData: () => new Float32Array(len) } }
  createBufferSource() { return { buffer: null, connect: (n: unknown) => n, start: () => started.push(1) } }
  createBiquadFilter() { return { type: '', frequency: { value: 0 }, connect: (n: unknown) => n } }
}
const store = new Map<string, string>()
vi.stubGlobal('window', { AudioContext: FakeCtx })
vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) })

describe('Super Mario Sound Engine 2027', () => {
  it('20 eventos disparam, volume inicial 25%, 5 pacotes', async () => {
    const m = await import('./sounds')
    expect(m.SOUND_EVENTS).toHaveLength(20)
    expect(m.SOUND_PACKS).toHaveLength(5)
    expect(m.DEFAULT_PREFS.volume).toBe(0.25)
    m.setSoundPrefs({ enabled: true, silent: false, volume: 0.25, disabled: {} })
    for (const ev of m.SOUND_EVENTS) {
      const before = started.length
      m.playSound(ev.id)
      await new Promise((r) => setTimeout(r, 10))
      expect(started.length, ev.id).toBeGreaterThan(before)
    }
    for (const pk of m.SOUND_PACKS) {
      m.setSoundPrefs({ pack: pk.id })
      const before = started.length
      m.playSound('pix-recebido')
      await new Promise((r) => setTimeout(r, 10))
      expect(started.length, pk.id).toBeGreaterThan(before)
    }
  })
  it('silencioso, desligado específico e volume zero calam; testar força', async () => {
    const m = await import('./sounds')
    const check = async (fn: () => void, shouldPlay: boolean) => {
      const before = started.length; fn()
      await new Promise((r) => setTimeout(r, 10))
      expect(started.length > before).toBe(shouldPlay)
    }
    m.setSoundPrefs({ silent: true }); await check(() => m.playSound('receita'), false)
    await check(() => m.playSound('receita', { force: true }), true)
    m.setSoundPrefs({ silent: false, disabled: { receita: true } })
    await check(() => m.playSound('receita'), false)
    await check(() => m.playSound('despesa'), true)
    m.setSoundPrefs({ disabled: {}, volume: 0 })
    await check(() => m.playSound('receita'), false)
    m.setSoundPrefs({ volume: 0.25, pack: 'mario' })
    expect(store.get('financekr-sound-prefs-v2')).toContain('mario')
  })
})
