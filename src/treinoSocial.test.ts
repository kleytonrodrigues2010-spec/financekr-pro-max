import { describe, expect, it } from 'vitest'
import { diasDoMes, emptyTreinoSocial, progressoExercicio, retrospectiva, trofeus, volumeSessao } from './treinoSocial'
describe('Treinos calendário e desafios',()=>{
 it('calcula volume e progresso',()=>{const s={id:'1',exercicioId:'puxada',nome:'Puxada',data:'2026-12-16',series:[{kg:55,reps:10},{kg:60,reps:6}]};expect(volumeSessao(s)).toBe(910);expect(progressoExercicio([s],'puxada')[0].kg).toBe(60)})
 it('retrospectiva e troféus',()=>{const st=emptyTreinoSocial();st.dias['2026-12-16']={data:'2026-12-16',treinou:true,foto:'x',nota:'',titulo:''};expect(retrospectiva(st,2026).totalDias).toBe(1);expect(trofeus(st)[0].conquistado).toBe(true)})
 it('calendário dezembro',()=>{expect(diasDoMes(2026,11).dias).toHaveLength(31)})
})
