// Use public pins only. The map can use a save without putting its position in the link.
;(() => {
 function mount(){
  const help=document.querySelector('#art .quest-help[data-for]')
  if (!help || help.closest('[hidden]') || document.getElementById('leg-options')) return
  const key=help.dataset.for, data=window.WikiQuestStops?.[key]
  const de=document.documentElement.lang==='de', t=(en,ger)=>de?ger:en
  const cap=Number(document.querySelector('#chapter')?.selectedIndex||0)
  if(!data || cap && +help.dataset.chapter>cap) return
  const choices=Object.entries(data.points).filter(([,v])=>!cap||v[4]<=cap)
  if(!choices.length)return
  const labels=new Map(choices.map(([id,v])=>[id,v[1+Number(de)]]))
  const story=choices.filter(([,v])=>v[3]==='story')
  for(const [id,[xy]] of story){
    for(const a of help.closest('.quest-page').querySelectorAll('a.qpin')){
      const u=new URL(a.href)
      if(!u.hash&&!u.searchParams.has('guide')&&u.searchParams.getAll('pin').length===1&&u.searchParams.get('pin')===id){
        u.hash='spot='+xy.join(',')
        a.href=u.href
      }
    }
  }
  function url(from,to,step){
    const target=new URL('map.html',document.baseURI)
    const s=target.searchParams
    if(de)s.set('lang','de')
    s.set('guide',key)
    if(step)s.set('step',step)
    if(from)s.set('startAt',from)
    s.set('walkTo',to)
    return target.href
  }
  for(const [num,options] of Object.entries(data.legs)){
    const row=help.querySelector('#guide-step-'+num)?.closest('li')
    if(!row||row.querySelector('.quest-leg'))continue
    for(const [from,to] of options){
      if(!labels.has(to)||from&&!labels.has(from))continue
      const a=document.createElement('a')
      a.href=url(from,to,num)
      a.className='quest-leg'
      a.textContent=(from?t('Route','Weg'):t('Directions to','Weg zu'))+' '+(from?labels.get(from)+' → ':'')+labels.get(to)
      row.append(a)
    }
  }
  const quick=document.querySelector('.quest-map')||help
  const box=document.createElement('details')
  box.id='leg-options'
  const summary=document.createElement('summary')
  summary.textContent=t('Directions between quest locations','Wege zwischen Questorten')
  box.append(summary)
  const make=(from)=>{
    const label=document.createElement('label')
    label.textContent=from?t('From','Von'):t('To','Nach')
    const s=document.createElement('select')
    if(from)s.add(new Option(t('Saved position or pick on map','Spielstand oder Karte'),''))
    for(const [k,name] of labels)s.add(new Option(name,k))
    label.append(s);box.append(label)
    return s
  }
  const from=make(true),to=make(false),link=document.createElement('a')
  link.textContent=t('Show directions','Route zeigen')
  const sync=()=>{
    if(from.value===to.value){
      const other=[...to.options].find(x=>x.value!==from.value)
      if(other)to.value=other.value
      else from.value=''
    }
    link.href=url(from.value,to.value)
  }
  from.onchange=sync
  to.onchange=()=>{if(to.value===from.value)from.value='';sync()}
  sync()
  box.append(link)
  const note=document.createElement('small')
  const hints=[]
  if(story.length)hints.push(t('Quest meeting points','Treffpunkte der Quest')+' · '+story.map(([id])=>labels.get(id)).join(', ')+'.')
  if(choices.some(([,v])=>v[3]==='npc'))hints.push(story.length?t('Other people are shown at noon on day one.','Andere Personen sind mittags am ersten Tag eingezeichnet.'):t('People are shown at noon on day one.','Personen sind mittags am ersten Tag eingezeichnet.'))
  if(choices.some(([,v])=>v[3]==='area'))hints.push(t('Place markers may lead to an entrance.','Ortsmarken können zum Eingang führen.'))
  note.textContent=hints.join(' ')
  box.append(note)
  quick.after(box)
  if(location.hash==='#leg-options'){
    for(let section=box;section;section=section.parentElement?.closest('details'))section.open=true
    requestAnimationFrame(()=>box.scrollIntoView({block:'center'}))
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true})
 else mount()
})()

