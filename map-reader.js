// Loaded after Leaflet and map-tools.js. Keep the original marker objects and progress keys.
;(() => {
 'use strict'
 const $=s=>document.querySelector(s),t=localText
 const el=(tag,cls,label)=>{
   const n=document.createElement(tag)
   if(cls)n.className=cls
   if(label)n.textContent=label
   return n
 }
 const button=(label,fn,cls='')=>{
   const b=el('button',cls,label)
   b.type='button';b.onclick=fn
   return b
 }
 const titleOf=p=>germanMap&&(catalog[p[3]]?.de||window.DE?.[p[2]])||p[2]
 const label=s=>germanMap&&window.DE?.[s]||s
 const norm=s=>String(s||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ß/g,'ss').replace(/['’]/g,'').trim()
 const inputLabel=t('Search people, places and items','Personen, Orte und Gegenstände suchen')
 const quick=el('div','map-jump'),area=el('select'),scroller=$('#map-scroll')
 const toggle=$('#toggle'),head=aside.querySelector('header'),intro=head.querySelector('h1')
 const mapBox=$('#map'),hint=el('output','map-match-hint'),result=el('div','map-match')
 const placesList=globalPins.filter(p=>places.has(p[3])&&MAP.layers.find(l=>l.name==='Places')?.groups.some(g=>g.pts.includes(p)))
   .sort((a,b)=>titleOf(a).localeCompare(titleOf(b),germanMap?'de':'en'))
 let current=null,more=18
 const completed=a=>a.item&&hide.checked&&saved(a.id)
 const countLabel=n=>n+t(n===1?' spot':' spots',n===1?' Ort':' Orte')
 const key=a=>a.lay+'|'+(a.p[3]||a.grp)+'|'+a.p[2]
 const searchWords=p=>norm([p[2],catalog[p[3]]?.de,germanMap&&window.DE?.[p[2]]].filter(Boolean).join(' '))
 if(germanMap){
   // Popup details can combine a quantity, a story condition, regrowth and ownership.
   for(const a of all){
     if(!a.p[4])continue
     if(a.item)a.p[4]=a.p[4]
       .replace('owned: taking it is theft','Mitnehmen gilt als Diebstahl')
       .replace(/grows back after (\d+) days/,(_,n)=>n==='1'?'wächst nach einem Tag nach':'wächst nach '+n+' Tagen nach')
       .replace('after reading Chromanin','nach der Lektüre von Chromanin')
       .replace('once you find Caine','sobald du Caine findest')
       .replace('after the Free Mine is taken','nach der Einnahme der Freien Mine')
       .replace('after the Old Mine floods','nach der Überflutung der Alten Mine')
       .replace('after the camps split','nach der Spaltung der Lager')
       .replace('once the orcs hold the temple','sobald die Orks den Tempel besetzen')
       .replace('after the Fire Mages are killed','nach dem Tod der Feuermagier')
     if(a.lay==='Chests')a.p[4]=a.p[4].replace(/^Tier /,'Stufe ')
     if(/^[Nn]ear /.test(a.p[4])){
       const site=a.p[4].slice(5)
       a.p[4]='Nahe '+(catalog[globalPins.find(p=>p[2]===site)?.[3]]?.de||site)
     }
   }
 }
 const distance=(a,point)=>map.distance(point,ll(a.p))
 const hidden=()=>compactMap.matches&&aside.classList.contains('shut')
 function sync(){
   toggle.textContent=hidden()?t('Filters','Filter'):t('Close','Schließen')
   toggle.setAttribute('aria-expanded',String(!hidden()))
   if(!compactMap.matches&&aside.classList.contains('shut'))aside.classList.remove('shut')
   q.placeholder=compactMap.matches?t('Find on map','Karte durchsuchen'):t('Find a person, place or item','Person, Ort oder Gegenstand')
 }
 function collapse(){
   if(compactMap.matches)aside.classList.add('shut')
   sync()
   map.invalidateSize({pan:false,animate:false})
 }
 const nav=head.querySelector('a')
 nav.textContent=t('Back to wiki','Zum Wiki')
 if(germanMap)nav.href='de/'
 const mast=el('div','map-mast')
 head.prepend(mast)
 mast.append(intro,nav,toggle)
 toggle.setAttribute('aria-controls','map-scroll')
 toggle.onclick=()=>{
   closeHits()
   aside.classList.toggle('shut')
   sync();map.invalidateSize()
 }
 new MutationObserver(sync).observe(aside,{attributes:true,attributeFilter:['class']})
 compactMap.addEventListener('change',()=>{aside.classList.toggle('shut',compactMap.matches);sync()})
 sync()
 q.setAttribute('aria-label',inputLabel)
 q.setAttribute('aria-controls','hits')
 q.setAttribute('aria-keyshortcuts','/')
 q.setAttribute('enterkeyhint','search')
 q.after(hint,hits,result)
 hint.setAttribute('aria-live','polite')
 const collected=hide.closest('label')
 collected.classList.add('map-collected')
 side.before(collected)
 const fit=button(t('Full view','Übersicht'),()=>{
   closeHits();collapse();map.closePopup();map.fitBounds(bounds,{animate:false})
 })
 area.setAttribute('aria-label',t('Jump to a place','Zu einem Ort springen'))
 area.add(new Option(t('Jump to a place…','Zu einem Ort…'),''))
 for(const [i,p] of placesList.entries())area.add(new Option(titleOf(p),String(i)))
 area.onchange=()=>{
   const p=placesList[area.selectedIndex-1]
   if(!p)return
   area.selectedIndex=0
   closeHits();collapse();map.closePopup()
   map.setView(ll(p),Math.max(map.getZoom(),0),{animate:false})
 }
 quick.append(area,fit)
 if(!chosen.length)scroller.prepend(quick)
 const shortcuts=el('div','map-presets')
 const presets=[['Merchants',t('Merchants','Händler')],['Teachers',t('Teachers','Lehrer')],['Quest givers',t('Quest givers','Auftraggeber')]]
 function buttons(){
   for(const b of shortcuts.children)b.setAttribute('aria-pressed',String(role.value===b.dataset.role&&!questLayer))
 }
 for(const [value,name] of presets){
   if(!all.some(a=>catalog[a.p[3]]?.roles.includes(value)))continue
   const b=button(name,()=>{
     const next=role.value===value?'':value
     role.selectedIndex=0
     if(next)role.value=next
     role.dispatchEvent(new Event('change',{bubbles:true}))
     const pts=next?all.filter(a=>!a.unlocated&&catalog[a.p[3]]?.roles.includes(next)):[]
     if(pts.length){
       collapse()
       map.fitBounds(pts.map(a=>ll(a.p)),{padding:[26,26],maxZoom:0,animate:false})
     }
   })
   b.dataset.role=value
   shortcuts.append(b)
 }
 if(shortcuts.children.length)role.closest('label').after(shortcuts)
 buttons()
 const layerHeading=el('div','map-layer-heading')
 layerHeading.append(el('strong','',t('Map layers','Kartenebenen')))
 const layerCount=el('span')
 const layers=[...side.querySelectorAll('details.lay')]
 function count(){
   const visible=layers.filter(d=>d.querySelector('summary input').checked)
   layerCount.textContent=visible.length+' / '+layers.length
 }
 layerHeading.append(layerCount)
 side.prepend(layerHeading)
 side.addEventListener('change',count)
 side.addEventListener('click',()=>setTimeout(count))
 count()
 const mode=$('#quest-mode')
 const temp='__result_matches__'
 const takenInfo=el('div','map-collected-notice')
 function hiddenNotice(){
   const n=all.filter(completed).length
   if(!chosen.length||!n||questLayer){
     takenInfo.remove()
     return
   }
   takenInfo.replaceChildren(el('span','',n===all.length?t('Already collected','Schon gesammelt'):n+t(' hidden',' ausgeblendet')),
     button(t('Show collected','Gesammelte zeigen'),()=>{
       hide.checked=false
       hide.dispatchEvent(new Event('change',{bubbles:true}))
       if(all.length===1)go(all[0])
     }))
   $('#focus').append(takenInfo)
 }
 if(chosen.length){
   hiddenNotice()
   q.addEventListener('input',hiddenNotice)
 }
 function release(){
   if(!current)return
   current=null
   if(privateMap.value===temp){
     privateMap.selectedIndex=0
     privateMap.onchange()
   }
   for(const o of [...privateMap.options])if(o.value===temp)o.remove()
   filters.delete(temp)
   result.replaceChildren()
   feedback.textContent=''
   focused=null
   map.closePopup()
   draw()
   count()
 }
 function closeHits(){
   hits.replaceChildren()
   hint.textContent=''
   head.classList.remove('searching')
   q.setAttribute('aria-expanded','false')
 }
 function clear(){
   closeHits();q.value=''
   release()
   draw()
 }
 function overview(){
   if(!current)return
   const list=current.list.filter(a=>!completed(a)&&!a.unlocated)
   if(!list.length){clear();return}
   focused=null
   map.closePopup()
   collapse()
   map.fitBounds(list.map(a=>ll(a.p)),{padding:[30,30],maxZoom:.75,animate:false})
   draw()
 }
 function go(a){
   closeHits()
   if(!a||a.unlocated||completed(a))return
   if(document.activeElement===q)q.blur()
   collapse()
   map.closePopup()
   map.stop()
   revealMarker(a)
   map.setView(ll(a.p),Math.max(.5,map.getZoom()),{animate:false})
   draw()
   a.m.openPopup()
 }
 function paging(active){
   if(!current)return
   const list=current.list.filter(a=>!completed(a)&&!a.unlocated)
   result.replaceChildren()
   if(!list.length){
     result.append(el('span','',t('No visible spots','Keine sichtbaren Orte')),button(t('Clear','Löschen'),clear))
     return
   }
   const i=list.indexOf(active)
   const prev=button('‹',()=>jump(i<1?list.length-1:i-1))
   const next=button('›',()=>jump((i+1)%list.length))
   prev.setAttribute('aria-label',t('Previous spot','Vorheriger Ort'))
   next.setAttribute('aria-label',t('Next spot','Nächster Ort'))
   const status=el('span','',i<0?countLabel(list.length):(i+1)+' / '+list.length)
   status.setAttribute('aria-live','polite')
   const reset=button(t('Clear','Löschen'),clear)
   function jump(index){
     const n=list[index]
     current.active=n
     go(n)
     paging(n)
     result.querySelector(index===i-1?'button:first-child':'button.map-next')?.focus({preventScroll:true})
   }
   next.className='map-next'
   if(list.length>1)result.append(prev,status,next,button(t('Show all','Alle zeigen'),overview))
   else result.append(button(t('Show spot','Ort zeigen'),()=>go(list[0])))
   result.append(reset)
 }
 function choose(group){
   if(!group.some(a=>!a.unlocated)){
     hint.textContent=group[0].p[4]||t('No known position','Kein Ort bekannt')
     return
   }
   release()
   leaveQuestLayer()
   if(personalFilter){privateMap.selectedIndex=0;privateMap.onchange()}
   role.selectedIndex=0
   buttons()
   const origin=map.getCenter()
   const id=key(group[0])
   const list=all.filter(a=>key(a)===id).sort((a,b)=>distance(a,origin)-distance(b,origin))
   const active=list.find(a=>!a.unlocated&&!completed(a))
   if(!active)return
   current={list,active}
   const chosenSet=new Set(list)
   filters.set(temp,a=>chosenSet.has(a))
   privateMap.add(new Option(t('Search results','Suchergebnisse'),temp))
   privateMap.value=temp
   privateMap.onchange()
   feedback.textContent=''
   q.value=titleOf(active.p)
   paging(active)
   go(active)
 }
 function search(){
   const words=norm(q.value)
   closeHits()
   if(words.length<2)return
   const terms=words.split(/\s+/)
   const groups=new Map()
   const matches=p=>{const s=searchWords(p);return terms.every(v=>s.includes(v))}
   for(const a of all){
     if(completed(a)||!matches(a.p))continue
     const id=key(a)
     if(!groups.has(id))groups.set(id,[])
     groups.get(id).push(a)
   }
   const rank=p=>{
     const names=[p[2],catalog[p[3]]?.de,titleOf(p)].map(norm)
     return names.includes(words)?0:names.some(n=>n.startsWith(words))?1:2
   }
   const sortByTitle=(a,b)=>rank(a)-rank(b)||titleOf(a).localeCompare(titleOf(b),germanMap?'de':'en')
   const rows=[...groups.values()].sort((a,b)=>sortByTitle(a[0].p,b[0].p))
   const outside=new Map()
   if(chosen.length)for(const p of globalPins)if(p[3]&&!chosen.includes(p[3])&&matches(p))outside.set(p[3],p)
   const total=rows.length+outside.size
   hint.textContent=total?total+t(total===1?' match':' matches',total===1?' Treffer':' Treffer'):t('Nothing found. Try a shorter name.','Keine Treffer. Versuche einen kürzeren Namen.')
   head.classList.add('searching')
   q.setAttribute('aria-expanded',String(!!total))
   hits.scrollTop=0
   for(const group of rows.slice(0,more)){
     const a=group[0],p=a.p
     const li=el('li'),b=button('',()=>choose(group),'map-hit')
     const title=el('span','',titleOf(p))
     const category=label(a.lay)
     let note=category
     if(a.unlocated)note=p[4]||t('No known position','Kein Ort bekannt')
     else if(group.length>1)note+=' · '+countLabel(group.length)+t(' · nearest to map center first',' · zuerst nahe der Kartenmitte')
     else if(p[4])note+=' · '+p[4]
     else if(a.grp!==a.lay&&a.grp!==p[2])note+=' · '+label(a.grp)
     const icon=catalog[p[3]]?.icon
     if(icon&&icon.startsWith('img/ic-')){
       const img=el('img');img.src=icon;img.alt='';img.width=30;img.height=30;b.append(img)
     }
     b.append(title,el('small','',note));li.append(b);hits.append(li)
   }
   for(const p of [...outside.values()].sort(sortByTitle).slice(0,Math.max(0,more-rows.length))){
     const li=el('li'),a=el('a','map-hit',titleOf(p))
     a.href='map.html?pin='+encodeURIComponent(p[3])+(germanMap?'&lang=de':'')
     a.append(' ',el('small','',t('Open selection','Auswahl öffnen')))
     li.append(a);hits.append(li)
   }
   if(total>more){
     const li=el('li')
     li.append(button(t('Show more','Mehr anzeigen'),()=>{
       const start=more
       more+=18
       search()
       hits.children[start]?.firstChild.focus()
     }))
     hits.append(li)
   }
 }
 // The legacy handler remains a fallback on builds without this enhancement.
 window.WikiMapSearch=function(ev){
   if(!ev.isTrusted&&current){
     paging(current.active)
     if(current.active?.unlocated||completed(current.active))map.closePopup()
     return
   }
   if(current)release()
   more=18
   search()
   if(!q.value)draw()
 }
 q.addEventListener('focus',()=>{if(current)q.select();else if(q.value)search()})
 q.addEventListener('keydown',e=>{
   if(e.key==='Escape'){clear();q.blur()}
   if(e.key==='Enter'||e.key==='ArrowDown'){
     e.preventDefault()
     const first=hits.querySelector('button,a')
     if(e.key==='Enter'&&first)first.click()
     else if(e.key==='Enter'&&current)go(current.active)
     else if(first)first.focus()
   }
 })
 hits.addEventListener('keydown',e=>{
   const list=[...hits.querySelectorAll('button,a')],i=list.indexOf(e.target)
   if(!['ArrowDown','ArrowUp','Escape'].includes(e.key))return
   e.preventDefault()
   if(e.key==='Escape'){q.focus();closeHits();return}
   const next=list[i+(e.key==='ArrowDown'?1:-1)]
   if(next)next.focus();else if(e.key==='ArrowUp')q.focus()
 })
 document.addEventListener('keydown',e=>{
   if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,select,dialog,[contenteditable]')){
     e.preventDefault();q.focus()
   }
 })
 mapBox.addEventListener('pointerdown',()=>{if(hits.children.length)closeHits()})
 const stopSearch=()=>{if(current)clear();closeHits()}
 side.addEventListener('change',stopSearch,true)
 side.addEventListener('click',ev=>{if(ev.target.closest('.btns button'))stopSearch()},true)
 $('#focus').addEventListener('click',ev=>{if(ev.target.closest('button'))stopSearch()},true)
 for(const control of [role,privateMap,mode,side])control?.addEventListener('change',()=>{
   if(current)clear()
   closeHits();buttons();count()
 })
})()

