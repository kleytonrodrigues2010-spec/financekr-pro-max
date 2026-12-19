import { useMemo, useState } from 'react'
import { TREINO_SEMANA } from './treinoSemana'
import { FigurinhaTreino } from './TreinoSemana'
import { diasDoMes, emptyTreinoSocial, isoDia, normalizeTreinoSocial, progressoExercicio, retrospectiva, trofeus, volumeSessao, type SerieRegistro, type TreinoSocialState } from './treinoSocial'

const KEY='kr-treino-social-v1'
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
function load():TreinoSocialState{try{return normalizeTreinoSocial(JSON.parse(localStorage.getItem(KEY)||'null'))}catch{return emptyTreinoSocial()}}
function hoje(){const d=new Date();return isoDia(d.getFullYear(),d.getMonth(),d.getDate())}
async function fotoReduzida(file:File):Promise<string>{return new Promise((res,rej)=>{const img=new Image();const url=URL.createObjectURL(file);img.onload=()=>{const c=document.createElement('canvas');const esc=Math.min(1,480/Math.max(img.width,img.height));c.width=Math.round(img.width*esc);c.height=Math.round(img.height*esc);c.getContext('2d')?.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.78))};img.onerror=rej;img.src=url})}

export default function TreinoSocial({notify}:{notify?:(m:string)=>void}){
 const [state,setState]=useState<TreinoSocialState>(load)
 const [aba,setAba]=useState<'calendario'|'exercicios'|'desafios'|'trofeus'>('calendario')
 const agora=new Date();const [ano,setAno]=useState(agora.getFullYear());const [mes,setMes]=useState(agora.getMonth())
 const [diaSel,setDiaSel]=useState(hoje());const [busca,setBusca]=useState('')
 const exercicios=useMemo(()=>TREINO_SEMANA.flatMap(d=>d.exercicios.map(e=>({...e,dia:d.curto}))),[])
 const [exId,setExId]=useState(exercicios[0]?.id||'');const ex=exercicios.find(e=>e.id===exId)||exercicios[0]
 const [series,setSeries]=useState<SerieRegistro[]>([{kg:0,reps:10},{kg:0,reps:10},{kg:0,reps:10}])
 const [novoDesafio,setNovoDesafio]=useState('');const [tipoNovo,setTipoNovo]=useState<'desafio'|'clube'>('desafio')
 const salvar=(next:TreinoSocialState,msg?:string)=>{setState(next);try{localStorage.setItem(KEY,JSON.stringify(next));if(msg)notify?.(msg)}catch{notify?.('⚠️ Foto/dados grandes demais para este aparelho. Tente uma foto menor.')}}
 const dia=state.dias[diaSel]||{data:diaSel,treinou:false,foto:'',nota:'',titulo:''}
 const mudarDia=(patch:Partial<typeof dia>)=>salvar({...state,dias:{...state.dias,[diaSel]:{...dia,...patch,data:diaSel}}})
 const retro=retrospectiva(state,ano);const listaTrofeus=trofeus(state);const progresso=ex?progressoExercicio(state.sessoes,ex.id):[]
 const maxKg=Math.max(1,...progresso.map(p=>p.kg))
 const compartilhar=async(texto:string)=>{try{if(navigator.share){await navigator.share({title:'FINANCEKR PRO — Treinos',text:texto});return}throw new Error()}catch{try{await navigator.clipboard.writeText(texto);notify?.('📋 Texto copiado para compartilhar.')}catch{notify?.(texto)}}}
 const navegarMes=(delta:number)=>{const d=new Date(ano,mes+delta,1);setAno(d.getFullYear());setMes(d.getMonth())}
 const cal=diasDoMes(ano,mes)
 const salvarSessao=()=>{if(!ex)return;const sessao={id:`${Date.now()}`,exercicioId:ex.id,nome:ex.nome,data:hoje(),series};salvar({...state,sessoes:[...state.sessoes,sessao],dias:{...state.dias,[hoje()]:{...(state.dias[hoje()]||{data:hoje(),foto:'',nota:'',titulo:''}),treinou:true}}},`✅ ${ex.nome} salvo: ${series.length} séries · volume ${volumeSessao(sessao)} kg`)}
 return <section aria-label="Treinos calendário desafios" style={{border:'1.5px solid rgba(0,200,83,.45)',borderRadius:16,padding:12,margin:'14px 0'}}>
  <style>{`.tsx-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}.tsx-day{min-height:58px;border-radius:14px;padding:4px;position:relative;overflow:hidden}.tsx-day img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.tsx-day span{position:relative;z-index:1;font-weight:900;text-shadow:0 1px 4px #000}.tsx-day.treinou{outline:3px solid #00c853}.tsx-input{width:100%;min-width:0;min-height:44px;font-size:16px}.tsx-card{border:1px solid rgba(128,128,128,.3);border-radius:14px;padding:10px}`}</style>
  <h3>📅 Treinos KR — calendário, fotos e desafios</h3>
  <p className="hint">Igual às imagens: foto no dia que treinou, retrospectiva, troféus, séries com kg e desafios. Tudo só neste aparelho.</p>
  <div className="music-chips" role="tablist">
   {([['calendario','📅 Calendário'],['exercicios','🏋️ Exercícios'],['desafios','🔥 Desafios/Clubes'],['trofeus','🏆 Troféus']] as const).map(([id,label])=><button key={id} role="tab" aria-selected={aba===id} className={aba===id?'music-chip active':'music-chip'} onClick={()=>setAba(id)}>{label}</button>)}
  </div>

  {aba==='calendario'&&<>
   <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}><button aria-label="Mês anterior" onClick={()=>navegarMes(-1)}>‹</button><b>{MESES[mes]} {ano}</b><button aria-label="Próximo mês" onClick={()=>navegarMes(1)}>›</button></div>
   <div className="tsx-grid" style={{marginTop:8}}>{['DOM','SEG','TER','QUA','QUI','SEX','SÁB'].map(d=><small key={d} style={{textAlign:'center'}}>{d}</small>)}
    {Array.from({length:cal.vazios}).map((_,i)=><span key={`v${i}`}/>)}
    {cal.dias.map(d=>{const iso=isoDia(ano,mes,d);const info=state.dias[iso];return <button key={iso} className={`tsx-day ${info?.treinou?'treinou':''}`} aria-label={`${d} de ${MESES[mes]}${info?.treinou?', treinou':''}`} onClick={()=>setDiaSel(iso)}>{info?.foto&&<img src={info.foto} alt=""/>}<span>{d}{info?.treinou?' ✓':''}</span></button>})}
   </div>
   <div className="tsx-card" style={{marginTop:10}}>
    <b>{diaSel.split('-').reverse().join('/')}</b>
    <label style={{display:'block',marginTop:8}}><input type="checkbox" checked={dia.treinou} onChange={e=>mudarDia({treinou:e.target.checked})}/> Treinei neste dia</label>
    <input className="tsx-input" placeholder="Título do treino (ex.: Costas e bíceps)" value={dia.titulo} onChange={e=>mudarDia({titulo:e.target.value})}/>
    <textarea className="tsx-input" placeholder="Nota do dia" value={dia.nota} onChange={e=>mudarDia({nota:e.target.value})}/>
    <label style={{display:'block',marginTop:8}}>📸 Foto do dia <input type="file" accept="image/*" onChange={async e=>{const f=e.target.files?.[0];if(f)mudarDia({foto:await fotoReduzida(f),treinou:true})}}/></label>
    {dia.foto&&<img src={dia.foto} alt="Foto do treino" style={{width:'100%',maxHeight:260,objectFit:'cover',borderRadius:12,marginTop:8}}/>}
    <button onClick={()=>void compartilhar(`🏋️ Treino ${diaSel.split('-').reverse().join('/')}${dia.titulo?`: ${dia.titulo}`:''} — FINANCEKR PRO`)}>↗ Compartilhar treino</button>
   </div>
   <div className="tsx-card" style={{marginTop:10}}><b>🎬 Retrospectiva {ano}</b><p>{retro.totalDias} dias treinados · {retro.fotos} fotos · {retro.totalSessoes} exercícios registrados · volume {retro.volume.toLocaleString('pt-BR')} kg</p>
   <p className="hint">Melhor mês: {MESES[retro.melhorMes]} ({retro.porMes[retro.melhorMes]} dias)</p>
   <div style={{display:'flex',gap:3,alignItems:'end',height:70}}>{retro.porMes.map((v,i)=><div key={i} title={`${MESES[i]}: ${v}`} style={{flex:1,height:`${Math.max(5,v/Math.max(1,...retro.porMes)*100)}%`,background:'#00c853',borderRadius:4}}/>)}</div>
   <button onClick={()=>void compartilhar(`🎬 Minha retrospectiva ${ano}: ${retro.totalDias} dias de treino no FINANCEKR PRO 💪`)}>↗ Compartilhar retrospectiva</button></div>
  </>}

  {aba==='exercicios'&&<>
   <input className="tsx-input" placeholder="🔎 Buscar exercício" value={busca} onChange={e=>setBusca(e.target.value)}/>
   <div style={{display:'grid',gap:6,margin:'10px 0',maxHeight:300,overflow:'auto'}}>
    {exercicios.filter(e=>`${e.nome} ${e.grupo}`.toLowerCase().includes(busca.toLowerCase())).map((e,i)=><button key={e.id} onClick={()=>{setExId(e.id);setSeries(Array.from({length:e.series},()=>({kg:0,reps:parseInt(e.reps)||10})))}} style={{textAlign:'left',display:'flex',gap:10,alignItems:'center'}}><FigurinhaTreino movimento={e.movimento} nome={e.nome}/><span>{i+1}. <b>{e.nome}</b><br/><small>{e.dia} · {e.grupo} · S{e.series} × R{e.reps}</small></span></button>)}
   </div>
   {ex&&<div className="tsx-card"><div style={{display:'flex',gap:10,alignItems:'center'}}><FigurinhaTreino movimento={ex.movimento} nome={ex.nome}/><div><b style={{fontSize:20}}>{ex.nome}</b><p className="hint">{ex.grupo} · meta {ex.dose}</p></div></div>
    <p><b>Séries {series.length}</b> · <b>Reps {series[series.length-1]?.reps||0}</b> · <b>Peso {series[series.length-1]?.kg||0} kg</b></p>
    {series.map((s,i)=><div key={i} style={{display:'grid',gridTemplateColumns:'36px 1fr 1fr auto',gap:6,alignItems:'center',marginBottom:6}}><b>{i+1}</b>
     <label style={{minWidth:0}}>kg<input className="tsx-input" type="number" min="0" step="0.5" value={s.kg} onChange={e=>setSeries(series.map((x,j)=>j===i?{...x,kg:Number(e.target.value)}:x))}/></label>
     <label style={{minWidth:0}}>reps<input className="tsx-input" type="number" min="0" value={s.reps} onChange={e=>setSeries(series.map((x,j)=>j===i?{...x,reps:Number(e.target.value)}:x))}/></label>
     <button aria-label={`Apagar série ${i+1}`} onClick={()=>setSeries(series.filter((_,j)=>j!==i))}>✖</button></div>)}
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button onClick={()=>setSeries([...series,{...(series[series.length-1]||{kg:0,reps:10})}])}>＋ Adicionar série</button><button className="primary" onClick={salvarSessao}>💾 Salvar execução</button></div>
    <h4>📈 Progresso de peso</h4>{progresso.length?<><p>Último maior peso: <b>{progresso[progresso.length-1].kg} kg</b>{progresso.length>1?` (${progresso[progresso.length-1].kg-progresso[0].kg>=0?'+':''}${progresso[progresso.length-1].kg-progresso[0].kg} kg)`:''}</p>
    <svg viewBox="0 0 300 110" style={{width:'100%',background:'rgba(0,200,83,.08)',borderRadius:12}} role="img" aria-label="Gráfico de progresso de peso"><polyline fill="none" stroke="#00c853" strokeWidth="4" points={progresso.map((p,i)=>`${20+i*(260/Math.max(1,progresso.length-1))},${95-(p.kg/maxKg)*75}`).join(' ')}/>{progresso.map((p,i)=><circle key={i} cx={20+i*(260/Math.max(1,progresso.length-1))} cy={95-(p.kg/maxKg)*75} r="5" fill="#00c853"/>)}</svg>
    <p className="hint">{progresso.map(p=>`${p.data.split('-').reverse().slice(0,2).join('/')}: ${p.kg}kg`).join(' · ')}</p></>:<p className="hint">Salve uma execução para o gráfico aparecer.</p>}
   </div>}
  </>}

  {aba==='desafios'&&<>
   <p className="hint">Desafios e clubes locais neste aparelho — sem conta e sem compartilhar seus dados.</p>
   <div style={{display:'grid',gap:8}}>{state.desafios.map(d=>{const feito=d.checkins.includes(hoje());return <div key={d.id} className="tsx-card"><b>{d.tipo==='clube'?'👥':'🔥'} {d.nome}</b><p>{d.checkins.length}/{d.metaDias} dias · {d.tipo}</p><div style={{height:8,background:'rgba(128,128,128,.25)',borderRadius:99}}><div style={{height:'100%',width:`${Math.min(100,d.checkins.length/d.metaDias*100)}%`,background:'#00c853',borderRadius:99}}/></div>
    <div style={{display:'flex',gap:8,marginTop:8,flexWrap:'wrap'}}><button disabled={feito} onClick={()=>salvar({...state,desafios:state.desafios.map(x=>x.id===d.id?{...x,inicio:x.inicio||hoje(),checkins:[...x.checkins,hoje()]}:x)},`🔥 Check-in feito em ${d.nome}`)}>{feito?'✅ Hoje feito':'＋ Check-in de hoje'}</button><button onClick={()=>void compartilhar(`${d.nome}: ${d.checkins.length}/${d.metaDias} dias no FINANCEKR PRO 🔥`)}>↗ Compartilhar</button></div></div>})}</div>
   <div className="tsx-card" style={{marginTop:10}}><b>Criar desafio/clube</b><input className="tsx-input" placeholder="Nome" value={novoDesafio} onChange={e=>setNovoDesafio(e.target.value)}/>
   <select className="tsx-input" value={tipoNovo} onChange={e=>setTipoNovo(e.target.value as 'desafio'|'clube')}><option value="desafio">Desafio</option><option value="clube">Clube</option></select>
   <button className="primary" disabled={!novoDesafio.trim()} onClick={()=>{salvar({...state,desafios:[...state.desafios,{id:`${Date.now()}`,nome:novoDesafio.trim(),tipo:tipoNovo,metaDias:30,inicio:hoje(),checkins:[],criadoPor:'Você'}]});setNovoDesafio('')}}>＋ Criar</button></div>
  </>}

  {aba==='trofeus'&&<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:8}}>{listaTrofeus.map(t=><div key={t.nome} className="tsx-card" style={{opacity:t.conquistado?1:.55,textAlign:'center'}}><div style={{fontSize:38}}>{t.icon}</div><b>{t.nome}</b><p>{Math.min(t.atual,t.meta)}/{t.meta}</p><p>{t.conquistado?'✅ Conquistado':'🔒 Em andamento'}</p></div>)}</div>}
 </section>
}
