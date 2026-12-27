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
   const sale=art.querySelector('.sell-check')
   if(sale){
     const pages=window.WIKI.pages
     const add=text=>{const line=document.createElement('p');line.textContent=text;sale.querySelector('a').before(line);return line}
     const involved=sale.dataset.check.split(' ').filter(Boolean)
     const visible=involved.filter(k=>!limit||Number(pages.find(q=>q.slug===k)?.info.Chapter)<=limit)
     const running=visible.filter(k=>data?.questStates?.[k]==='Running')
     if(running.length){
       const line=add(t('Used in an active quest.','Wird für eine laufende Quest gebraucht.'))
       for(const id of running){
         const q=pages.find(page=>page.slug===id)
         if(q)line.append(' · ',de?(q.de||tr(q.title)):q.title)
       }
     }
     else if(visible.length){
       const closed=visible.filter(k=>{
         if(data?.completed?.includes?.(k)||data?.failed?.includes?.(k)||['Succeeded','Failed'].includes(data?.questStates?.[k]))return true
         try{return local().getItem('g1r.done.'+k)==='true'}catch{return false}
       })
       if(closed.length)add(t('Linked quests finished or failed','Beendete oder gescheiterte Quests')+' · '+closed.length+' / '+visible.length)
     }
     if(visible.length<involved.length)add(t('Some quest uses are hidden by your chapter limit.','Deine Kapitelgrenze blendet weitere Questziele aus.'))
     if(Array.isArray(data?.inventory)&&data.inventory.some(i=>i?.slug===p.slug&&['MeleeSlot','RangedSlot','ArmorSlot','RingLeft','RingRight','Amulet','TorchSlot'].includes(i.slot)))add(t('Equipped in your save.','In deinem Spielstand angelegt.'))
   }
   for(const help of art.querySelectorAll('.quest-help')){
     if(limit&&+help.dataset.chapter>limit){help.remove();continue}
     if(limit)help.open=false
     if(data?.questStates?.[help.dataset.for]==='Running'&&!limit)help.open=true
   }
   for(const a of art.querySelectorAll('[data-quest]')){
     if(limit&&+a.dataset.ch>limit)a.replaceWith(t('Later quest','Spätere Quest'))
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
