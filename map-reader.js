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
 // A direct item map already contains just this item's pins, possibly a subset
 // with its own area label. Keep their order, location corrections and save IDs.
 const itemLink=oneItem&&all.length&&all.every(a=>a.item)&&!southGate&&
   !['guide','container','spots','walkTo'].some(k=>params.has(k))
 const key=a=>a.lay+'|'+(a.p[3]||a.grp)+'|'+a.p[2]
 const searchWords=p=>norm([p[2],catalog[p[3]]?.de,germanMap&&window.DE?.[p[2]]].filter(Boolean).join(' '))
 if(germanMap){
   // Popup details can combine a quantity, a story condition, regrowth and ownership.
   for(const a of all){
     const original=a.p[4]
     if(!original)continue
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
     if(original!==a.p[4]&&a.m.isPopupOpen()){
       // A direct pin can already be open. Keep the existing collection checkbox.
       const detail=a.m.getPopup().getElement()?.querySelector('.leaflet-popup-content > div')
       if(detail?.textContent===original)detail.textContent=a.p[4]
     }
   }
 }
 // The wiki world map calibration is in centimetres. Leaflet uses image pixels.
 const coords=llPoint=>[llPoint.lng/W,-llPoint.lat/H]
 const valid=xy=>Array.isArray(xy)&&xy.length>=2&&xy.slice(0,2).every(n=>Number.isFinite(n)&&n>=0&&n<=1)
 const metres=(a,b)=>Math.hypot((a[0]-b[0])*2214.24,(a[1]-b[1])*1187.28)
 const distance=(a,point)=>metres(a.p,coords(point))
 const compass=(a,b)=>{
   const east=(a[0]-b[0])*2214.24,north=(b[1]-a[1])*1187.28
   const dir=Math.round(Math.atan2(east,north)*4/Math.PI)
   return t(['N','NE','E','SE','S','SW','W','NW'],['N','NO','O','SO','S','SW','W','NW'])[(dir+8)%8]
 }
 const describe=(a,b)=>{
   const m=metres(a,b)
   return m<2?t('Here','Hier'):Math.round(m)+' m '+compass(a,b)
 }
 const hidden=()=>compactMap.matches&&aside.classList.contains('shut')
 function sync(){
   const routing=aside.classList.contains('routing')
   toggle.textContent=routing?(hidden()?t('Route','Route'):t('Hide','Zuklappen')):hidden()?(aside.classList.contains('browsing')?t('Results','Treffer'):t('Filters','Filter')):t('Close','Schließen')
   toggle.setAttribute('aria-controls',routing?'walk-panel':'map-scroll')
   toggle.setAttribute('aria-expanded',String(!hidden()))
   if(!compactMap.matches&&aside.classList.contains('shut'))aside.classList.remove('shut')
   q.placeholder=compactMap.matches?t('Find on map','Karte durchsuchen'):t('Find a person, place or item','Person, Ort oder Gegenstand')
 }
 function collapse(){
   if(compactMap.matches)aside.classList.add('shut')
   sync()
   // Keep the overview inside its bounds while the item pager resizes the map.
   map.invalidateSize({pan:!!current?.direct,animate:false})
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
   if(near&&hidden()&&!aside.classList.contains('routing'))return reopenList()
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
   if(itemLink){
     const caption=$('#focus .selection')
     if(caption){
       const back=el('a','return-item',t('Back to ','Zurück zu ')+titleOf(all[0].p))
       back.href=(germanMap?'de/':'')+'items/'+encodeURIComponent(chosen[0].slice(5))+'/'
       caption.replaceChildren(back)
       if(selection&&params.get('label'))caption.append(' · '+params.get('label').slice(0,100))
     }
   }
   hiddenNotice()
   q.addEventListener('input',hiddenNotice)
 }
 function itemPager(openFirst=false){
   if(!itemLink||all.length<2||current||q.value||personalFilter||questLayer||role.selectedIndex||!map.hasLayer(all[0].fg))return
   const active=openFirst&&!params.has('view')?all.find(a=>!completed(a)&&!a.unlocated):null
   current={list:all,active,direct:true}
   paging(active)
   if(active)go(active)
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
   itemPager()
   draw()
 }
 function overview(){
   if(!current)return
   const list=current.list.filter(a=>!completed(a)&&!a.unlocated)
   if(!list.length){clear();return}
   current.active=null
   paging(null)
   result.querySelector('.map-overview')?.focus({preventScroll:true})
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
     if(!current.direct)result.append(el('span','',t('No visible spots','Keine sichtbaren Orte')),button(t('Clear','Löschen'),clear))
     return
   }
   const i=list.indexOf(active)
   const prev=button('‹',()=>jump(i<1?list.length-1:i-1,'.map-prev'),'map-prev')
   const next=button('›',()=>jump((i+1)%list.length,'.map-next'),'map-next')
   prev.setAttribute('aria-label',t('Previous spot','Vorheriger Ort'))
   next.setAttribute('aria-label',t('Next spot','Nächster Ort'))
   const status=el('span','',i<0?countLabel(list.length):(i+1)+' / '+list.length)
   result.setAttribute('aria-live','polite')
   function jump(index,selector){
     const n=list[index]
     current.active=n
     go(n)
     paging(n)
     result.querySelector(selector)?.focus({preventScroll:true})
   }
   if(list.length>1){
     const action=i<0?button(t('First spot','Erster Ort'),()=>jump(0,'.map-overview'),'map-overview')
                     :button(t('Show all','Alle zeigen'),overview,'map-overview')
     result.append(prev,status,next,action)
   }else result.append(button(t('Show spot','Ort zeigen'),()=>jump(0,'button')))
   if(!current.direct)result.append(button(t('Clear','Löschen'),clear))
 }
 function choose(group){
   if(near&&group.length>1&&group.some(available)){
     // Repeated finds use the chosen origin, even after panning the map.
     near.group=key(group[0])
     matched.textContent=titleOf(group[0].p)
     category.prepend(matched)
     category.value=matched.value
     near.offset=0
     q.value='';closeHits();reopenList()
     category.focus({preventScroll:true})
     showList(true)
     return
   }
   if(!group.some(a=>!a.unlocated)){
     hint.textContent=group[0].p[4]||t('No known position','Kein Ort bekannt')
     return
   }
   if(near)closeNear(false)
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
     else if(group.length>1)note+=' · '+countLabel(group.length)+(near?t(' · nearest to your point first',' · zuerst nahe deinem Punkt'):t(' · nearest to map center first',' · zuerst nahe der Kartenmitte'))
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
   if(near){
     if(!ev.isTrusted){scheduleList();return}
     more=18
     search()
     return
   }
   if(!ev.isTrusted&&current){
     paging(current.active)
     if(current.active&&(current.active.unlocated||completed(current.active)))map.closePopup()
     return
   }
   if(current)release()
   more=18
   search()
   if(!q.value){itemPager();draw()}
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
   if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest('input,textarea,select:not(.near-type),dialog,[contenteditable]')){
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
   itemPager()
   closeHits();buttons();count()
 })

 // Explore one point without changing the saved visibility of map layers.
 let near=null,refreshId=0
 const scoped=!!(chosen.length||guide||params.has('container')||params.has('spots')||location.hash==='#saved')
 const savedXY=valid(profile?.extra?.point)?profile.extra.point:null
 const liveActor=a=>a.lay==='People'&&!profile?.npcs?.[a.p[3]]?.dead
 const available=a=>!a.unlocated&&valid(a.p)&&!completed(a)&&(a.lay!=='People'||liveActor(a))
 const nearKey='__nearby__'
 const layersNear=L.layerGroup()
 const toolbar=el('div','map-actions')
 const textIcon=(html,name)=>{
   const icon=el('span','map-symbol '+name)
   icon.setAttribute('aria-hidden','true')
   icon.innerHTML=html
   return icon
 }
 const sight=()=>textIcon('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/></svg>','sight')
 const openButton=button(t('Nearby','Umgebung'),()=>{
   if(!near)openNear(centerPoint(),t('Map center','Kartenmitte'))
   else if(hidden())reopenList()
   else closeNear()
 },'map-nearby')
 openButton.prepend(sight())
 openButton.setAttribute('aria-expanded','false')
 openButton.setAttribute('aria-controls','near-panel')
 if(!scoped)toolbar.append(openButton)
 const widen=button('',()=>setWide(!document.body.classList.contains('wide-map')),'map-wide')
 const expandIcon=textIcon('<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>','expand')
 const shrinkIcon=textIcon('<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/></svg>','shrink')
 widen.append(expandIcon,shrinkIcon)
 toolbar.append(widen)
 L.DomEvent.disableClickPropagation(toolbar)
 L.DomEvent.disableScrollPropagation(toolbar)
 mapBox.append(toolbar)
 function reopenList(){
   map.closePopup()
   aside.classList.remove('shut')
   sync()
   map.invalidateSize({animate:false})
 }
 function setWide(yes){
   if(document.body.classList.contains('wide-map')!==yes){
     document.body.classList.toggle('wide-map',yes)
     map.invalidateSize({animate:false})
   }
   widen.setAttribute('aria-pressed',String(yes))
   widen.title=yes?t('Show sidebar','Seitenleiste zeigen'):t('Expand map','Karte vergrößern')
   widen.setAttribute('aria-label',widen.title)
 }
 setWide(false)
 const panel=el('section','near-panel')
 panel.id='near-panel'
 const heading=el('div','near-heading')
 const nearTitle=el('h2','',t('Nearby','Umgebung'))
 const back=button('',()=>closeNear())
 const backText=t('Back to filters','Zurück zu Filtern')
 back.setAttribute('aria-label',backText)
 back.append(el('span','near-long',backText),el('span','near-short',t('Filters','Filter')))
 const where=el('div','near-place')
 heading.append(nearTitle,where,back)
 const tools=el('div','near-tools')
 const recenter=button(t('Use map center','Kartenmitte'),()=>moveOrigin(centerPoint(),t('Map center','Kartenmitte')))
 const pick=button(t('Pick a point','Punkt wählen'),()=>setPick(!near.picking))
 pick.setAttribute('aria-pressed','false')
 tools.append(recenter,pick)
 if(savedXY)tools.append(button(t('My position','Mein Standort'),()=>moveOrigin(savedXY,t('From save','Spielstand'))))
 const category=el('select','near-type')
 const matched=new Option('','match')
 category.setAttribute('aria-label',t('What to find nearby','Ziele in der Nähe'))
 const types=[
   ['people',t('People','Personen'),liveActor],
   ...presets.map(([k,label])=>[k,label,a=>liveActor(a)&&catalog[a.p[3]]?.roles.includes(k)]),
   ['plants',t('Plants','Pflanzen'),a=>a.item&&a.grp==='Plants'],
   ['items',t('All loose items','Alle losen Gegenstände'),a=>a.item],
   ['chests',t('Chests','Truhen'),a=>a.lay==='Chests'],
   ['stations',t('Workstations','Werkstätten'),a=>a.lay==='Workstations'],
   ['beds',t('Beds','Betten'),a=>a.lay==='Beds'],
   ['wildlife',t('Creatures','Kreaturen'),a=>a.lay==='Creatures'],
   ['doors',t('Doors and switches','Türen und Schalter'),a=>a.lay==='Doors and switches'],
   ['places',t('Places','Orte'),a=>a.lay==='Places'],
   ['teleports',t('Teleport spots','Teleportpunkte'),a=>a.lay==='Teleport spots'],
   ['runes',t('Rune destinations','Runenziele'),a=>a.lay==='Rune destinations']
 ]
 for(const [id,title,test] of types)if(all.some(test))category.add(new Option(title,id))
 const hour=$('#npc-hour')
 const atTime=el('input')
 atTime.type='time'
 atTime.required=true
 const timeField=el('label','near-time')
 atTime.setAttribute('aria-label',t('NPC time','NPC-Uhrzeit'))
 timeField.append(el('span','near-long',t('NPC time','NPC-Uhrzeit')),atTime)
 const options=el('div','near-options')
 options.append(category,timeField)
 timeField.hidden=true
 atTime.onchange=()=>{
   if(!near||!hour)return
   if(!atTime.value){atTime.value=$('#npc-at').textContent;return}
   const [h,m]=atTime.value.split(':').map(Number)
   hour.value=h*60+m
   // The main clock automatically enables People. Keep that change temporary here.
   const group=all.find(a=>a.lay==='People')?.fg
   if(group&&!all.some(a=>a.lay==='People'&&map.hasLayer(a.fg))){
     group.addTo(map)
     previousLayers.push(group)
   }
   hour.dispatchEvent(new Event('input',{bubbles:true}))
   cancelAnimationFrame(refreshId)
   near.offset=0
   showList(true)
 }
 const caption=el('p','near-note')
 const rows=el('ol','near-rows')
 const pager=el('div','near-pages')
 const pageCount=el('output')
 const newer=button(t('Previous','Zurück'),()=>{near.offset-=8;showList(true)})
 const older=button(t('Next','Weiter'),()=>{near.offset+=8;showList(true)})
 pager.append(newer,pageCount,older)
 const nearTip=el('div','near-tip',t('Select a point on the map.','Wähle einen Punkt auf der Karte.'))
 nearTip.hidden=true
 mapBox.append(nearTip)
 panel.append(heading,tools,options,caption,rows,pager)
 scroller.prepend(panel)
 category.onchange=()=>{near.offset=0;showList(true)}
 function centerPoint(){return coords(map.getCenter()).map(n=>Math.max(0,Math.min(1,n)))}
 function setPick(active){
   if(!near)return
   near.picking=active
   nearTip.hidden=!active
   pick.textContent=active?t('Cancel','Abbrechen'):t('Pick a point','Punkt wählen')
   pick.setAttribute('aria-pressed',String(active))
   mapBox.classList.toggle('picking',active)
   if(active)map.closePopup()
 }
 map.on('click',e=>{
   if(near?.picking&&valid(coords(e.latlng)))moveOrigin(coords(e.latlng),t('Selected point','Gewählter Punkt'))
 })
 function moveOrigin(pt,source){
   if(!near||!valid(pt))return
   setPick(false)
   near.xy=pt.slice(0,2)
   near.source=source
   near.offset=0
   showList(true)
 }
 function openNear(pt,source){
   if(scoped||questLayer||!valid(pt))return
   setWide(false)
   if(near){
     if(hidden())reopenList()
     return moveOrigin(pt,source)
   }
   clear()
   const restore={center:map.getCenter(),zoom:map.getZoom(),personal:privateMap.value,role:role.value,scroll:scroller.scrollTop,shut:hidden()}
   near={restore,xy:pt.slice(0,2),source,offset:0}
   if(presets.some(([v])=>v===restore.role))category.value=restore.role
   if(personalFilter){privateMap.selectedIndex=0;privateMap.onchange()}
   role.selectedIndex=0
   privateMap.add(new Option(t('Nearby','Umgebung'),nearKey))
   filters.set(nearKey,a=>a===near?.active||a.lay==='Places'&&category.value!=='places')
   privateMap.value=nearKey
   privateMap.onchange()
   aside.classList.remove('shut')
   aside.classList.add('browsing')
   openButton.setAttribute('aria-expanded','true')
   layersNear.addTo(map)
   sync()
   map.invalidateSize({animate:false})
   showList(true)
   category.focus({preventScroll:true})
 }
 function closeNear(restoreFocus=true){
   if(!near)return
   setPick(false)
   const {restore}=near
   near=null
   matched.remove()
   layersNear.clearLayers().remove()
   privateMap.value=restore.personal
   privateMap.onchange()
   filters.delete(nearKey)
   privateMap.querySelector('option[value="'+nearKey+'"]')?.remove()
   if(!personalFilter){
     role.value=restore.role
     if(role.selectedIndex<0)role.selectedIndex=0
     if(role.selectedIndex)role.onchange()
   }
   aside.classList.remove('browsing')
   aside.classList.toggle('shut',compactMap.matches&&restore.shut)
   openButton.setAttribute('aria-expanded','false')
   scroller.scrollTop=restore.scroll
   buttons();sync();map.invalidateSize({animate:false})
   map.setView(restore.center,restore.zoom,{animate:false})
   if(restoreFocus)openButton.focus({preventScroll:true})
 }
 function scheduleList(){
   cancelAnimationFrame(refreshId)
   refreshId=requestAnimationFrame(()=>{if(near)showList(false)})
 }
 // Separate labels in screen pixels. Every marker keeps its original coordinates.
 function spacePins(){
   if(!near?.icons)return
   const project=pt=>map.latLngToContainerPoint(ll(pt))
   const size=map.getSize()
   const occupied=[project(near.xy)]
   const spacing=compactMap.matches?35:32
   const base=mapBox.getBoundingClientRect()
   const controls=[toolbar,$('.leaflet-control-zoom')].filter(Boolean).map(el=>el.getBoundingClientRect())
   const free=p=>occupied.every(prev=>p.distanceTo(prev)>=spacing)&&!controls.some(r=>
     p.x>r.left-base.left-19&&p.x<r.right-base.left+19&&p.y>r.top-base.top-19&&p.y<r.bottom-base.top+19)

   for(const {a,icon} of near.icons){
     const n=icon.getElement()
     if(!n)continue
     const start=project(a.p)
     let end=start
     if(!free(start)){
       const closest=occupied.reduce((u,v)=>u.distanceTo(start)<v.distanceTo(start)?u:v)
       const angle=Math.atan2(start.y-closest.y,start.x-closest.x)
       outer:for(let radius=spacing;radius<=spacing*3;radius+=spacing/2){
         for(let j=0;j<16;j++){
           const phi=angle+(j%2?1:-1)*Math.ceil(j/2)*Math.PI/8
           const pos=start.add([Math.round(radius*Math.cos(phi)),Math.round(radius*Math.sin(phi))])
           if(pos.x<16||pos.x>size.x-16||pos.y<16||pos.y>size.y-16||!free(pos))continue
           end=pos
           break outer
         }
       }
     }
     occupied.push(end)
     const delta=end.subtract(start)
     n.style.translate=delta.x+'px '+delta.y+'px'
     n.style.setProperty('--leader',Math.max(0,start.distanceTo(end)-12)+'px')
     n.style.setProperty('--angle',Math.atan2(-delta.y,-delta.x)+'rad')
   }
 }
 map.on('moveend resize',spacePins)
 function showList(fitMap){
   if(!near)return
   if(fitMap)setPick(false)
   const pt=near.xy
   const check=category.value==='match'?a=>key(a)===near.group:types.find(([id])=>id===category.value)[2]
   const matches=all.filter(a=>check(a)&&available(a)).map(a=>({a,d:metres(a.p,pt)})).sort((a,b)=>a.d-b.d)
   const landmark=placesList.reduce((p,b)=>!p||metres(pt,b)<metres(pt,p)?b:p,null)
   where.textContent=near.source+(landmark&&titleOf(landmark)!==near.source?' · '+titleOf(landmark)+' ('+describe(landmark,pt)+')':'')
   near.offset=Math.max(0,Math.min(near.offset,Math.floor((matches.length-1)/8)*8))
   const page=matches.slice(near.offset,near.offset+8)
   timeField.hidden=!hour||!(category.value==='people'||presets.some(([k])=>k===category.value)||page[0]?.a.lay==='People')
   if(!timeField.hidden)atTime.value=$('#npc-at').textContent
   caption.replaceChildren(el('span','near-long',t('Approximate straight-line distances. Paths and floors can differ.','Ungefähre Luftlinie. Wege und Stockwerke können abweichen.')),el('span','near-short',t('Approx. straight-line distance.','Ungefähre Luftlinie.')))
   if(hide.checked&&(['plants','items'].includes(category.value)||near.group?.startsWith('Items lying around|')&&category.value==='match'))caption.append(' '+t('Collected items hidden.','Gesammelte Gegenstände ausgeblendet.'))
   if(fitMap||!page.some(x=>x.a===near.active)){
     near.active=null
     privateMap.onchange()
     if(fitMap)scroller.scrollTop=0
   }
   layersNear.clearLayers()
   rows.replaceChildren()
   const pin=L.marker(ll(pt),{interactive:false,keyboard:false,zIndexOffset:950,icon:L.divIcon({className:'near-origin',iconSize:[18,18]})}).addTo(layersNear)
   const boundsNear=[pin.getLatLng()]
   const icons=[]
   for(const [i,{a}] of page.entries()){
     const title=titleOf(a.p)
     const li=el('li')
     const target=button('',()=>selectDestination(a),'near-target')
     const index=el('span','near-number',String(i+1))
     const info=el('span','near-info')
     info.append(el('span','',title))
     const roles=catalog[a.p[3]]?.roles||[]
     const jobs=presets.filter(([k])=>roles.includes(k)).map(([k])=>({
       'Quest givers':t('Quest giver','Auftraggeber'),Merchants:t('Merchant','Händler'),Teachers:t('Teacher','Lehrer')
     })[k])
     const schedule=a.lay==='People'&&a.p[4]?.match(/^\d\d:\d\d · /)?a.p[4].split(' · ')[2]:null
     const sub=schedule||(a.lay==='People'&&jobs.length?jobs.join(' · '):a.item&&a.p[4]?a.p[4]:label(a.grp))
     const text=[a.item&&saved(a.id)?t('Collected','Gesammelt'):'',sub!==title?sub:''].filter(Boolean).join(' · ')
     if(text)info.append(el('small','',text))
     target.append(index,info,el('span','near-distance',describe(a.p,pt)))
     li.append(target)
     rows.append(li)
     const icon=L.marker(ll(a.p),{title,alt:title,zIndexOffset:800-i,icon:L.divIcon({className:'near-number near-pin',iconSize:[25,25],html:String(i+1)})})
       .on('click',()=>selectDestination(a)).addTo(layersNear)
     icons.push({a,icon,target})
     if(hoverOK)icon.on('mouseover',()=>hoverPin(a,icon)).on('mouseout remove',dismissTip)
     icon.getElement()?.classList.toggle('picked',near.active===a)
     icon.on('mouseover',()=>target.classList.add('lit')).on('mouseout',()=>target.classList.remove('lit'))
     target.addEventListener('focus',()=>icon.getElement()?.classList.add('lit'))
     target.addEventListener('blur',()=>icon.getElement()?.classList.remove('lit'))
     boundsNear.push(icon.getLatLng())
     target.addEventListener('mouseenter',()=>icon.getElement()?.classList.add('lit'))
     target.addEventListener('mouseleave',()=>icon.getElement()?.classList.remove('lit'))
     target.setAttribute('aria-pressed',String(near.active===a))
   }
   near.icons=icons
   function selectDestination(a){
     if(!near||!available(a))return
     setPick(false)
     near.active=a
     privateMap.onchange()
     for(const entry of icons){
       entry.icon.getElement()?.classList.toggle('picked',entry.a===a)
       entry.target.setAttribute('aria-pressed',String(entry.a===a))
     }
     go(a)
   }
   if(!matches.length)rows.append(el('li','near-empty',t('No matching locations. Try another category.','Keine Treffer. Versuche eine andere Kategorie.')))
   newer.disabled=near.offset===0
   older.disabled=near.offset+8>=matches.length
   pager.hidden=matches.length<=8
   pageCount.textContent=(near.offset+1)+' - '+(near.offset+page.length)+' / '+matches.length
   if(fitMap){
     map.invalidateSize({animate:false})
     map.fitBounds(boundsNear,{paddingTopLeft:[46,Math.min(89,map.getSize().y*.27)],paddingBottomRight:[46,44],maxZoom:1.25,animate:false})
   }
   spacePins()
 }
 // Keep saved-position shortcuts in sync with the same clock and collection filter.
 const closestKey='40 nearest markers'
 function refreshSaved(){
   if(!savedXY)return
   const byDistance=(a,b)=>metres(a.p,savedXY)-metres(b.p,savedXY)
   if(filters.has(closestKey)){
     const selected=new Set(all.filter(available).sort(byDistance).slice(0,40))
     filters.set(closestKey,a=>selected.has(a))
     if(privateMap.value===closestKey)privateMap.onchange()
   }
   if(location.hash!=='#hero'||scoped)return
   const hero=$('#focus')
   const givers=all.filter(a=>available(a)&&liveActor(a)&&catalog[a.p[3]]?.roles.includes('Quest givers')).sort(byDistance).slice(0,4)
   hero.replaceChildren(el('span','',t('Nearby quest givers','Questgeber in der Nähe')))
   for(const a of givers)hero.append(' ',button(titleOf(a.p),()=>choose([a])))
 }
 if(savedXY){
   refreshSaved()
   let pending=0
   function queueSaved(){
     cancelAnimationFrame(pending)
     pending=requestAnimationFrame(refreshSaved)
   }
   hour?.addEventListener('input',queueSaved)
   $('#npc-reset')?.addEventListener('click',queueSaved)
   hide.addEventListener('change',queueSaved)
   mapBox.addEventListener('change',e=>{if(e.target.matches('.taken'))queueSaved()})
 }
 // The map's collection checkboxes dispatch input on the search field.
 // Also refresh after schedule changes, when search may be empty.
 for(const id of ['#npc-hour','#npc-reset']){
   const control=$(id)
   control?.addEventListener(id==='#npc-hour'?'input':'click',scheduleList)
 }
 document.addEventListener('keydown',ev=>{
   if(ev.key==='/'&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey&&document.body.classList.contains('wide-map')){
     setWide(false);q.focus()
   }
   if(ev.key==='Escape'){
     if(near?.picking)setPick(false)
     else if(document.body.classList.contains('wide-map'))setWide(false)
     else if(near&&ev.target!==q)closeNear()
   }
 })
 // Only public item IDs and the original pickup indices belong in copied links.
 function pickupURL(a,param='pin'){
   const slug=a.p[3]
   if(!a.item||!slug?.startsWith('item-'))return
   const index=globalPins.filter(p=>p[3]===slug).indexOf(a.p)
   if(index<0)return
   const url=new URL('map.html',location.href)
   url.searchParams.set(param,slug)
   url.searchParams.set('indices',String(index))
   if(germanMap)url.searchParams.set('lang','de')
   return url.href
 }
 const tooltip=L.tooltip({className:'map-hover',direction:'top',offset:[0,-8],opacity:1})
 function hoverPin(a,marker){
   if(a.m.isPopupOpen()||near?.picking)return
   tooltip.setContent(el('span','',titleOf(a.p))).setLatLng(marker.getLatLng()).addTo(map)
 }
 const hoverOK=matchMedia('(any-hover:hover)').matches
 const dismissTip=()=>tooltip.remove()
 map.on('movestart popupopen mouseout',dismissTip)
 for(const [i,a] of all.entries()){
   if(hoverOK&&a.lay!=='Places'){
     a.m.on('mouseover',()=>hoverPin(a,a.m)).on('mouseout remove',dismissTip)
   }
   if(scoped&&(!a.item||all.length===1))continue
   const card=a.m.getPopup()
   const render=card?.getContent()
   if(typeof render!=='function'||a.m.isPopupOpen())continue
   card.setContent(layer=>{
     let actions=''
     if(!scoped||!chapter&&a.item&&!guide)actions+='<button type="button" class="map-from-pin">'+
       (near?t('Start here','Von hier aus'):t('Search nearby','Umgebung'))+'</button>'
     if(a.item)actions+='<button type="button" class="map-copy-pin" aria-live="polite">'+t('Copy pin link','Link kopieren')+'</button>'
     // A person's group can differ from their current scheduled location.
     const base=render(layer)
     const body=a.lay==='People'&&/^\d\d:\d\d · /.test(a.p[4])?base.replace(/<small>[^<]*<\/small>/,''):base
     return body+'<div class="map-pin-actions" data-marker="'+i+'">'+actions+'</div>'
   })
 }
 mapBox.addEventListener('click',async ev=>{
   const action=ev.target.closest('.map-pin-actions button')
   if(!action)return
   const a=all[Number(action.parentNode.dataset.marker)]
   if(!a)return
   if(action.classList.contains('map-from-pin')){
     if(scoped)location.assign(pickupURL(a,'around'))
     else openNear(a.p,titleOf(a.p))
     return
   }
   const link=pickupURL(a)
   if(!link)return
   try{
     await navigator.clipboard.writeText(link)
     const before=action.textContent
     action.textContent=t('Link copied','Link kopiert')
     action.disabled=true
     setTimeout(()=>{action.textContent=before;action.disabled=false},1800)
   }catch{prompt(t('Copy pin link','Punktlink kopieren'),link)}
 })
 // A one-item link loads a deliberately limited map. Reopen the full map by
 // public slug and pickup index when the reader wants to explore its surroundings.
 if(chosen.length===1&&all.length===1&&all[0].item&&!guide&&!chapter&&!completed(all[0])){
   const link=el('a','near-link',t('Search nearby','Umgebung'))
   link.href=pickupURL(all[0],'around')
   $('#focus').append(' · ',link)
 }
 if(!scoped&&!chapter&&params.has('around')){
   const slug=params.get('around'),index=params.get('indices')
   if(/^item-[a-z0-9-]+$/.test(slug)&&/^\d{1,5}$/.test(index)){
     const pick=globalPins.filter(p=>p[3]===slug)[Number(index)]
     if(pick&&all.some(a=>a.item&&a.p===pick))openNear(pick,titleOf(pick))
   }
 }
 window.WikiDirections?.({mapBox,toolbar,openButton,el,button,titleOf,label,norm,searchWords,valid,coords,
   metres,describe,closeHits,setWide,setPick,sync,savedXY,available,nearby:()=>near,scoped})
 if(itemLink){
   // Directions positions the final popup below the toolbar. Leaflet's earlier
   // animated pan would race that adjustment and leave the close button covered.
   if(window.WikiDirections&&all.length>1){
     for(const a of all)a.m.getPopup().options.autoPan=false
     const fitPopup=()=>mapBox.style.setProperty('--pin-space',Math.max(90,map.getSize().y-120)+'px')
     fitPopup()
     map.on('resize',fitPopup)
   }
   map.on('popupopen',ev=>{
     if(!current?.direct)return
     const picked=all.find(a=>a.m.getPopup()===ev.popup)
     if(picked&&picked!==current.active){current.active=picked;paging(picked)}
   })
   itemPager(true)
 }
})()

