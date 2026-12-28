window.ItemPage=(()=>{
 const key='g1r.itemPreview.v1'
 const de=document.documentElement.lang==='de', t=(a,b)=>de?b:a
 const tr=x=>de?window.DE?.[x]||x:x
 const local=()=>window.RunStore?.local||localStorage
 const session=()=>window.RunStore?.session||sessionStorage
 function get(){
   try{
     const d=JSON.parse(session().getItem(key))
     return d&&typeof d==='object'&&!Array.isArray(d)?d:null
   }catch{return null}
 }
 function clear(){try{session().removeItem(key)}catch{}}
 function offer(root,data,pages,chapter){
   const b=document.createElement('button')
   b.type='button'
   b.textContent=t('Use on item pages in this tab and show NPC and quest progress','In diesem Tab für Gegenstände, Personen und Quests verwenden')
   root.append(b)
   b.onclick=()=>{
     const stats=data.stats, inventory=data.inventory.map(({slug,count,slot})=>({slug,count,slot,info:slot==='MainContainer'||slot==='Pouch'||slot==='QuickItems'?undefined:pages.get(slug)?.info}))
     try{
       session().setItem(key,JSON.stringify({extra:data.extra,questStates:data.questStates,story:data.story,stats,inventory,completed:data.completed,locks:data.locks,chapter,started:data.started,failed:data.failed,skills:data.skills,guilds:data.guilds,npcs:data.npcs}))
       b.textContent=t('Clear item and NPC preview including quests','Vorschau löschen')
       b.onclick=()=>{clear();b.remove();offer(root,data,pages,chapter)}
     }catch{b.textContent=t('Tab storage unavailable','Sitzungsspeicher nicht verfügbar')}
   }
 }
 function mount(p,art){
   const btn=art.querySelector('#compare-item')
   const read=()=>{try{const a=JSON.parse(local().getItem('g1r.compare')||'[]');return new Set(Array.isArray(a)?a.filter(s=>typeof s==='string'):[])}catch{return new Set()}}
   function render(){
     const selected=read().has(p.slug)
     btn.textContent=selected?t('Remove from comparison','Aus Vergleich entfernen'):t('Add to comparison','Zum Vergleich hinzufügen')
     btn.setAttribute('aria-pressed',String(selected))
   }
   if(btn)render()
   if(btn)btn.onclick=()=>{
     const set=read()
     if(set.has(p.slug))set.delete(p.slug);else set.add(p.slug)
     try{local().setItem('g1r.compare',JSON.stringify([...set]));render()}catch{btn.textContent=t('Storage unavailable','Speicher nicht verfügbar')}
   }
   const data=get(),limit=document.querySelector('#chapter')?.selectedIndex
   const shield=document.documentElement.classList.contains('safe-mode')
   const chapter=q=>Number(window.WIKI.pages.find(page=>page.slug===q)?.info.Chapter)||0
   const later=q=>limit&&chapter(q)>limit
   const status=q=>{
     const state=data?.questStates?.[q]
     if(state==='Running')return 'active'
     if(state==='Failed'||data?.failed?.includes?.(q))return 'failed'
     if(state==='Succeeded'||data?.completed?.includes?.(q))return 'done'
     try{if(local().getItem('g1r.done.'+q)==='true')return 'checked'}catch{}
     return ''
   }
   const hideUntilOpened=(el,label)=>{
     const wrap=document.createElement('details'), title=document.createElement('summary')
     title.textContent=label
     el.replaceWith(wrap)
     wrap.append(title,el)
   }
   const sale=art.querySelector('.sell-check')
   if(sale){
     window.WikiAnswers?.acquisition(p,art,sale,limit,shield,data)
     const add=text=>{const line=document.createElement('p');line.textContent=text;sale.querySelector('.item-plans').before(line)}
     const involved=sale.dataset.check.split(' ').filter(Boolean)
     const stateLabel={
       active:t('Active in save','Im Spiel aktiv'),done:t('Completed in save','Im Spiel abgeschlossen'),
       checked:t('Checked off','Abgehakt'),failed:t('Failed in save','Im Spiel gescheitert')
     }
     for(const line of sale.querySelectorAll('[data-use]')){
       const {use:q,amount}=line.dataset,state=status(q)
       const closed=state&&state!=='active'
       if(closed||shield||later(q))sale.querySelector('[href*="?needs="]')?.remove()
       if(later(q)){line.remove();continue}
       if(closed){
         line.replaceChildren(line.querySelector('[data-quest]'),' · '+stateLabel[state])
         line.classList.add('item-closed')
       }else{
         if(state)line.append(' · '+stateLabel[state])
         if(Array.isArray(data?.inventory)){
           const held=data.inventory.reduce((n,i)=>n+(i?.slug===p.slug?Number(i.count)||0:0),0)
           line.append(' · '+t('Held ','Im Inventar ')+held+'/'+amount)
         }
       }
       if(shield){
         const summary=t('Chapter ','Kapitel ')+chapter(q)+' · '+(closed?stateLabel[state]:amount+' ×'+(line.hasAttribute('data-choice')?t(' (optional or alternative)',' (optional oder Alternative)'):''))
         hideUntilOpened(line,summary+' · '+t('Show quest','Quest anzeigen'))
       }
     }
     if(sale.querySelectorAll('[data-use]').length<2)sale.querySelector('.item-shared')?.remove()
     if(involved.some(later))add(t('Some quest uses are hidden by your chapter limit.','Deine Kapitelgrenze blendet weitere Questziele aus.'))
     if(Array.isArray(data?.inventory)&&data.inventory.some(i=>i?.slug===p.slug&&['MeleeSlot','RangedSlot','ArmorSlot','RingLeft','RingRight','Amulet','TorchSlot'].includes(i.slot)))add(t('Equipped in your save.','In deinem Spielstand angelegt.'))
   }
   for(const el of art.querySelectorAll('[data-source-quest]')){
     if(later(el.dataset.sourceQuest))el.textContent=t('Source hidden by your chapter limit.','Die Quelle ist durch deine Kapitelgrenze ausgeblendet.')
     else if(shield)hideUntilOpened(el,t('Show quest source','Herkunft in der Quest anzeigen'))
   }
   if(limit){
     for(const el of art.querySelectorAll('.item-event'))hideUntilOpened(el,t('Story condition','Storybedingung'))
     for(const el of art.querySelectorAll('[data-objective]')){
       if(later(el.dataset.objective))el.textContent=t('Later quest','Spätere Quest')
       else if(shield)hideUntilOpened(el,t('Show quest details','Questdetails anzeigen'))
     }
   }
   for(const help of art.querySelectorAll('.quest-help')){
     if(limit&&+help.dataset.chapter>limit){help.remove();continue}
     if(limit)help.open=false
     if(shield)help.querySelector('summary').textContent=t('Show walkthrough','Lösung anzeigen')
     if(data?.questStates?.[help.dataset.for]==='Running'&&!limit)help.open=true
   }
   for(const a of art.querySelectorAll('[data-quest]')){
     if(a.closest('.sell-check'))continue
     if(limit&&+a.dataset.ch>limit)a.replaceWith(t('Later quest','Spätere Quest'))
     else if(shield&&!a.closest('details'))a.replaceWith(t('Quest in chapter ','Quest in Kapitel ')+a.dataset.ch)
     else if(Array.isArray(data?.completed)&&data.completed.includes(a.dataset.quest))a.append(t(' (completed)',' (abgeschlossen)'))
   }
   if(!data)return
   const inv=Array.isArray(data.inventory)?data.inventory:[],locks=Array.isArray(data.locks)?data.locks:[],stats=data.stats&&typeof data.stats==='object'?data.stats:{}
   const dest=art.querySelector('#item-profile')
   const line=x=>{const el=document.createElement('div');el.textContent=x;dest.append(el)}
   const count=s=>inv.reduce((n,i)=>i?.slug===s?n+(+i.count||0):n,0)
   line(t('Matched in save','Im Spielstand gefunden')+' · '+count(p.slug)+' × '+tr(p.title))
   const req=p.info.Requires?.match(/^(Strength|Dexterity) (\d+)$/)
   if(req&&stats[req[1]]!=null){
     const n=stats[req[1]]
     line(t('Base stat','Grundwert')+' · '+tr(req[1])+' '+n+' / '+req[2]+(n<+req[2]?t(' · short by ',' · es fehlen ')+(+req[2]-n):t(' · sufficient',' · ausreichend')))
   }
   const slots=({'Armor':['ArmorSlot'],'Bows and crossbows':['RangedSlot'],'One-handed weapons':['MeleeSlot'],'Two-handed weapons':['MeleeSlot']})[p.info.Category]||({Item_Ring:['RingLeft','RingRight'],Item_Amulet:['Amulet']})[p.slot]||[]
   for(const x of inv.filter(i=>i&&slots.includes(i.slot)&&i.info)){
     const name=window.WIKI.pages.find(q=>q.slug===x.slug)?.title
     const delta=[]
     for(const k of ['Damage','Protection','Bonus','Super armor']){
       const nums=obj=>Object.fromEntries((k==='Super armor'&&obj[k]?'Super armor '+obj[k]:obj[k]||'').split(', ').flatMap(v=>{const m=v.match(/^(.+?) ([+-]?\d+)$/);return m?[[m[1],+m[2]]]:[]}))
       const a=nums(p.info),b=nums(x.info)
       for(const stat of new Set([...Object.keys(a),...Object.keys(b)])){
         const d=(a[stat]||0)-(b[stat]||0)
         if(d)delta.push(tr(stat)+' '+(d>0?'+':'')+d)
       }
     }
     line(t('Equipped','Angelegt')+' · '+tr(name)+(delta.length?' → '+delta.join(', '):''))
   }
   for(const el of art.querySelectorAll('[data-need]')){
     const n=count(el.dataset.need),label=document.createElement('small')
     label.textContent=' ('+t('held ','vorhanden ')+n+'/'+el.dataset.n+')'
     el.append(label)
   }
   for(const el of art.querySelectorAll('[data-lock]'))if(locks.includes(el.dataset.lock))el.append(t(' (unlocked)',' (entriegelt)'))
   const remove=document.createElement('button')
   remove.type='button';remove.textContent=t('Clear item and NPC preview including quests','Vorschau löschen')
   remove.onclick=()=>{clear();location.reload()}
   dest.append(remove)
 }
 return {mount,offer,clear,get}
})()
