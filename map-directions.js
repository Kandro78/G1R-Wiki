// Optional directions for the wiki's Leaflet map. Endpoints never leave this tab.
;(() => {
 'use strict'
 const {network,heights}=document.currentScript.dataset
 window.WikiDirections=function(ui){
   const {mapBox,toolbar,el,button,titleOf,label,norm,searchWords,valid,coords,metres,describe,
          closeHits,setWide,setPick,sync,savedXY,available,nearby,scoped}=ui
   const t=localText, $=s=>document.querySelector(s)
   const graphLayer=L.layerGroup(), pathPane=map.createPane('walkPath')
   pathPane.style.zIndex=445
   pathPane.style.pointerEvents='none'
   const pinPane=map.createPane('walkPins')
   pinPane.style.zIndex=650
   const svg=(path)=>{
     const span=el('span','walk-icon')
     span.setAttribute('aria-hidden','true')
     span.innerHTML='<svg fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">'+path+'</svg>'
     return span
   }
   function iconButton(name,icon,fn,cls){
     const b=button('',fn,cls)
     b.setAttribute('aria-label',name)
     b.title=name
     b.append(svg(icon))
     return b
   }
   const turn='<path d="M5 19v-7q0-5 5-5h10M15 2l5 5-5 5"/><circle cx="5" cy="19" r="2.4"/>'
   const cross='<circle cx="12" cy="12" r="7"/><path d="M1 12h6m10 0h6M12 1v6m0 10v6"/><circle cx="12" cy="12" r="1"/>'
   const dirLabel=t('Directions','Route')
   const launch=button(dirLabel,()=>openTo(popupTarget()),'map-route')
   launch.prepend(svg(turn))
   launch.setAttribute('aria-expanded','false')
   launch.setAttribute('aria-controls','walk-panel')
   toolbar.prepend(launch)
   const fit=button(t('Fit route','Route zeigen'),()=>fitRoute(),'walk-fit')
   toolbar.prepend(fit)
   const panel=el('section','walk-panel')
   panel.id='walk-panel'
   panel.setAttribute('aria-label',dirLabel)
   const bar=el('div','walk-heading')
   bar.append(el('h2','',t('Directions','Wegbeschreibung')),
     button(t('Close route','Route schließen'),()=>leave(),'walk-close'))
   const ends=el('div','walk-ends')
   const list=el('div','walk-results')
   list.id='walk-results'
   const details=el('section','walk-details')
   details.setAttribute('aria-live','polite')
   const pickHint=el('div','walk-hint')
   pickHint.setAttribute('role','status')
   pickHint.hidden=true
   mapBox.append(pickHint)
   const context=el('div','walk-context')
   context.hidden=true
   mapBox.append(context)
   L.DomEvent.disableClickPropagation(context)
   L.DomEvent.disableScrollPropagation(context)
   const fields=[], initialLocation=t('My saved position','Mein Spielstand')
   const names=[t('Start','Start'),t('Destination','Ziel')]
   const choices=[t('Pick start on map','Start auf der Karte wählen'),t('Pick destination on map','Ziel auf der Karte wählen')]
   const savedStart=savedXY&&{name:initialLocation,xy:[...savedXY.slice(0,2),profile.extra.pointZ],saved:true}
   const viewCenter=()=>coords(map.getCenter()).map(x=>Math.max(0,Math.min(1,x)))
   let route=null,picking=-1,editing=-1,revision=0,loadPromise,activePopup=null
   const xyOf=p=>p&&p.xy
   // The German place catalog has only one entry per camp. Preserve distinct gates and landmarks.
   const locations=new Map([
     ['entrance','Eingang'],['main gate','Haupttor'],['second gate','zweites Tor'],
     ['Fire Mages','Feuermagier'],['entrance area','Eingangsbereich'],['tavern','Taverne'],
     ['Water Mages','Wassermagier'],['camp gate','Lagertor'],['temple square','Tempelplatz'],
     ['bridge','Brücke'],['Innos temple','Innostempel'],['plateau','Plateau'],['waterfall','Wasserfall']
   ])
   function placeTitle(p){
     if(!germanMap||!p[2]?.includes(': '))return titleOf(p)
     const [area,spot]=p[2].split(': ')
     return locations.has(spot)?(catalog[p[3]]?.de||window.DE?.[area]||area)+' · '+locations.get(spot):titleOf(p)
   }
   function placeAt(xy){
     const nearest=globalPins.filter(p=>places.has(p[3])&&valid(p)).reduce((a,p)=>!a||metres(p,xy)<metres(a,xy)?p:a,null)
     const name=nearest&&metres(nearest,xy)<180?t('Near ','Nahe ')+placeTitle(nearest):t('Map point','Kartenpunkt')
     return {xy:xy.slice(0,2),name}
   }
   function pointOf(p,layer){
     const name=(layer==='Beds'?t('Bed · ','Bett · '):'')+placeTitle(p)
     return {xy:p.placement?p.placement.slice(2):p.slice(0,2),name,pin:true}
   }
   function firstOrigin(){
     const n=nearby()
     if(!n)return savedStart
     if(savedStart&&metres(n.xy,savedStart.xy)<.01)return savedStart
     return {xy:n.xy.slice(0,2),name:n.source}
   }
   const swap=iconButton(t('Swap start and destination','Start und Ziel tauschen'),
     '<path d="M7 21V4m-4 4 4-4 4 4m6-5v17m-4-4 4 4 4-4"/>',()=>{
       finishSearch()
       route.ends.reverse()
       update()
     },'walk-swap')
   for(let i=0;i<2;i++){
     const row=el('div','walk-end')
     const code=el('span','walk-letter '+(i?'walk-b':'walk-a'),i?'B':'A')
     code.setAttribute('aria-hidden','true')
     const field=el('input')
     field.type='search'
     field.autocomplete='off'
     field.spellcheck=false
     field.id=i?'walk-to':'walk-from'
     field.setAttribute('aria-label',names[i])
     field.setAttribute('aria-controls',list.id)
     field.setAttribute('enterkeyhint','search')
     field.placeholder=i?t('Search destination','Ziel suchen'):t('Search start','Start suchen')
     const pick=iconButton(choices[i],cross,()=>{
       const change=picking!==i
       finishSearch()
       putPicker(change?i:-1)
     },'walk-pick')
     row.append(code,field,pick)
     ends.append(row)
     fields.push({field,pick})
     field.onfocus=()=>{
       if(!route)return
       finishSearch()
       editing=i
       field.select()
       suggest('')
     }
     field.oninput=()=>{editing=i;suggest(field.value)}
     field.onkeydown=e=>{
       if(e.key==='ArrowDown'||e.key==='Enter'){
         e.preventDefault()
         const first=list.querySelector('button')
         if(e.key==='ArrowDown')first?.focus()
         else if(first&&field.value.trim())first.click()
       }
     }
   }
   ends.append(swap)
   const saveButton=button(t('Start at saved position','Vom Spielstand starten'),()=>choose(0,savedStart),'walk-save')
   const examples=el('div','walk-examples')
   examples.append(el('h3','',t('From the Old Camp south gate','Vom Südtor des Alten Lagers')))
   const presets=new Map()
   for(const [slug,id,title] of [['new-camp',5962,t('New Camp','Neues Lager')],['swamp-camp',3665,t('Swamp Camp','Sumpflager')]]){
     const demo=button(title,async()=>{
       finishSearch()
       const token=++revision
       details.textContent=t('Loading paths…','Wege werden geladen…')
       try{
         const graph=await load()
         if(!route||token!==revision)return
         route.ends=[{node:2344,xy:graph.point(2344),name:t('Outside the south gate','Vor dem Südtor')},
           {node:id,xy:graph.point(id),name:title+t(' approach',' (Zugang)')}]
         update()
       }catch{loadFailure(token,()=>demo.click())}
     })
     presets.set(slug,demo)
     examples.append(demo)
   }
   const instructions=el('p','walk-manual',t('Right-click to set either end. Drag A or B to adjust.','Rechtsklick setzt Start oder Ziel. Verschiebe A oder B mit der Maus.'))
   if(matchMedia('(pointer:coarse)').matches)instructions.textContent=t('Use the crosshairs to pick a point. Drag A or B to adjust.','Tippe auf das Fadenkreuz, dann auf die Karte. A und B lassen sich verschieben.')
   panel.append(bar,ends,list,saveButton,details,examples,instructions)
   aside.append(panel)

   function finishSearch(){
     if(editing>=0&&route)fields[editing].field.value=route.ends[editing]?.name||''
     editing=-1
     list.replaceChildren()
   }
   function suggest(raw){
     if(!route||editing<0)return
     const query=norm(raw)
     list.replaceChildren()
     const idx=editing
     const base=xyOf(route.ends[1-idx])||viewCenter()
     function add(item,note){
       const b=button('',()=>choose(idx,item),'walk-hit')
       b.append(el('span','',item.name),el('small','',note))
       list.append(b)
     }
     if(!query){
       if(idx===0&&savedStart)add(savedStart,t('From this tab','Aus diesem Tab'))
       add({name:t('Map center','Kartenmitte'),xy:viewCenter()},t('Use this point','Punkt verwenden'))
       return
     }
     const terms=query.split(/\s+/),hits=[],seen=new Set()
     function addHit(p,kind){
       if(!valid(p)||seen.has(p))return
       const s=searchWords(p)+(germanMap&&p[2]?.includes(': ')?' '+norm(placeTitle(p)):'')
       if(!terms.every(word=>s.includes(word)))return
       seen.add(p)
       const labels=[norm(placeTitle(p)),norm(p[2])]
       const rank=labels.includes(query)?0:labels.some(v=>v.startsWith(query))?1:2
       hits.push({p,kind,rank,d:metres(p,base)})
     }
     for(const a of all)if(available(a))addHit(a.p,a.lay)
     // Scoped maps still need a start, but respect the active chapter and avoid other collectible markers.
     if(scoped)for(const p of globalPins)if(places.has(p[3])&&!chosen.includes(p[3]))addHit(p,'Places')
     hits.sort((a,b)=>a.rank-b.rank||Number(b.kind==='Places')-Number(a.kind==='Places')||a.d-b.d)
     for(const {p,kind} of hits.slice(0,24))add(pointOf(p,kind),label(kind)+' · '+describe(p,base))
     if(!hits.length)list.append(el('p','',t('No matching pin. Try a shorter name or pick a point.','Kein Treffer. Kürzer suchen oder einen Punkt wählen.')))
     list.scrollTop=0
   }
   list.onkeydown=e=>{
     if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return
     e.preventDefault()
     const n=e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling
     if(n)n.focus()
     else if(e.key==='ArrowUp')fields[editing]?.field.focus()
   }
   panel.addEventListener('focusout',ev=>{
     if(ev.relatedTarget&&!panel.contains(ev.relatedTarget))finishSearch()
   })
   function putPicker(i){
     picking=i
     for(const [j,obj] of fields.entries())obj.pick.setAttribute('aria-pressed',String(i===j))
     mapBox.classList.toggle('walk-picking',i>=0)
     pickHint.hidden=i<0||!route||(!aside.classList.contains('shut')&&!!$('.walk-prompt'))
     pickHint.textContent=i<0?'':choices[i]
     if(!route)return
     const text=$('.walk-prompt')
     if(text)text.textContent=i<0?t('Choose both ends to begin.','Wähle Start und Ziel aus.'):
       (i?t('Select your destination on the map or search above.','Wähle das Ziel auf der Karte oder suche oben.'):
          t('Select your start on the map or search above.','Wähle den Start auf der Karte oder suche oben.'))
     if(i>=0)map.closePopup()
   }
   function choose(i,item){
     if(!route||!item||!valid(item.xy))return
     finishSearch()
     route.ends[i]=item
     if(panel.contains(document.activeElement))document.activeElement.blur()
     update()
   }
   function start(){
     hideMenu()
     if(route){
       aside.classList.remove('shut');sync();map.invalidateSize({animate:false});return
     }
     const wide=document.body.classList.contains('wide-map')
     setWide(false)
     closeHits()
     setPick(false)
     map.closePopup()
     map.stop()
     route={ends:[firstOrigin(),null],center:map.getCenter(),zoom:map.getZoom(),shut:aside.classList.contains('shut'),
       focus:document.activeElement,scroll:$('#map-scroll').scrollTop,pace:'run',line:null,wide}
     aside.classList.add('routing')
     aside.classList.remove('shut')
     mapBox.classList.add('walking')
     graphLayer.addTo(map)
     launch.setAttribute('aria-expanded','true')
     bar.querySelector('button').focus({preventScroll:true})
     sync()
     map.invalidateSize({animate:false})
   }
   function openTo(dest){
     start()
     if(dest?.saved)route.ends[0]=dest
     else if(dest)route.ends[1]=dest
     update()
   }
   function leave(){
     if(!route)return
     revision++
     const restore=route
     finishSearch()
     hideMenu()
     putPicker(-1)
     route=null
     panel.querySelector('.leg-nav')?.remove()
     graphLayer.clearLayers().remove()
     mapBox.classList.remove('walking')
     aside.classList.remove('routing')
     aside.classList.toggle('shut',compactMap.matches&&restore.shut)
     launch.setAttribute('aria-expanded','false')
     setWide(restore.wide)
     sync()
     map.invalidateSize({animate:false})
     map.setView(restore.center,restore.zoom,{animate:false})
     $('#map-scroll').scrollTop=restore.scroll
     const ret=restore.focus
     if(ret?.isConnected&&ret!==document.body&&ret.getClientRects().length)ret.focus({preventScroll:true})
     else launch.focus({preventScroll:true})
   }
   function pin(pt,i){
     const letter=i?'B':'A'
     const marker=L.marker(ll(pt),{pane:'walkPins',draggable:true,autoPan:true,
       alt:letter,title:letter+' · '+route.ends[i].name,
       icon:L.divIcon({className:'walk-pin '+(i?'walk-b':'walk-a'),iconSize:[29,29],html:letter})})
       .on('dragend',ev=>{
         const xy=coords(ev.target.getLatLng())
         if(valid(xy))choose(i,placeAt(xy))
         else update()
       }).addTo(graphLayer)
     marker.getElement()?.setAttribute('aria-label',letter+' · '+route.ends[i].name)
   }
   function fitRoute(){
     if(!route)return
     const pts=route.ends.filter(Boolean).map(e=>ll(e.xy))
     if(!pts.length)return
     if(route.line)pts.push(...route.line.points.map(ll))
     map.invalidateSize({animate:false})
     const top=Math.max(24,Math.min(96,map.getSize().y*.32))
     map.fitBounds(pts,{paddingTopLeft:[38,top],paddingBottomRight:[38,36],maxZoom:pts.length===1 ? .25 : 1.75,animate:false})
   }
   function stroke(xys,color,weight,dashArray){
     if(xys.length<2)return
     L.polyline(xys.map(ll),{pane:'walkPath',color,weight,dashArray,interactive:false,smoothFactor:0}).addTo(graphLayer)
   }
   function paint(result){
     const path=result.points
     // A light and dark casing keep the route readable over both rock and parchment.
     stroke(path,'#fff4d6',8)
     stroke(path,'#401909',6)
     stroke(path,'#c74316',3.3)
     for(const part of result.restricted||[]){
       stroke(part,'#26140a',6)
       stroke(part,'#ffca4e',4,'6 5')
     }
     if(path.length)for(const [i,gap] of [result.fromGap,result.toGap].entries()){
       if(gap<=2)continue
       const edge=i?path[path.length-1]:path[0]
       L.circleMarker(ll(edge),{pane:'walkPath',radius:5,weight:2,color:'#321c13',fillColor:'#ffd98b',fillOpacity:1,interactive:false}).addTo(graphLayer)
     }
   }
   function load(){
     if(!loadPromise)loadPromise=Promise.all([
       window.WikiRouting.load(network),
       heights?fetch(heights).then(r=>{if(!r.ok)throw Error('Missing map heights');return r.json()}):null
     ]).then(([graph,levels])=>{
       function endpoint(v){
         if(Number.isInteger(v.node))return {node:v.node}
         if(!levels||!v.pin||Number.isFinite(v.xy[2]))return v.xy
         const [x,y]=v.xy
         const z=levels[x.toFixed(6)+','+y.toFixed(6)]
         return Number.isFinite(z)?[x,y,z]:v.xy
       }
       return {point:graph.point,route:(a,b,opts)=>graph.route(endpoint(a),endpoint(b),opts)}
     }).catch(e=>{loadPromise=null;throw e})
     return loadPromise
   }
   function loadFailure(token,retry=()=>update()){
     if(!route||token!==revision)return
     window.WikiCountOutcome?.('route_failed')
     details.replaceChildren(el('p','walk-warning',t('Could not load the paths. Check your connection and try again.','Wege konnten nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.')),
       button(t('Retry','Erneut versuchen'),retry))
   }
   const meters=n=>Math.round(n)+' m'
   function length(n){
     return n<1000?meters(n):(n/1000).toLocaleString(germanMap?'de-DE':'en',{maximumFractionDigits:2})+' km'
   }
   function showError(r){
     const msg=r.reason==='far'?
       (r.endpoint==='from'?t('No path close to A. Move the start closer to a road.','Kein Weg nahe A. Setze den Start näher an einen Weg.'):
         t('No path close to B. Move the destination closer to a road.','Kein Weg nahe B. Setze das Ziel näher an einen Weg.')):
       r.reason==='restricted'?t('The route may require special access. A gate, climb or other obstacle can block it.','Diese Route kann gesperrt sein, etwa durch ein Tor oder eine Kletterstelle.'):
       t('No connected walking route found. Try a nearby entrance or a different floor.','Kein durchgehender Weg gefunden. Probiere einen Eingang in der Nähe oder eine andere Etage.')
     details.replaceChildren(el('p','walk-warning',msg))
     if(r.reason==='restricted')details.append(button(t('Show uncertain route','Unsichere Route zeigen'),()=>update(true),'walk-allow'))
   }
   function summary(result,uncertain){
     const distance=el('strong','walk-distance',length(result.metres))
     const speed=el('select','walk-pace')
     speed.setAttribute('aria-label',t('Travel speed','Tempo'))
     for(const [key,name] of [['run',t('Running','Laufen')],['walk',t('Walking','Gehen')]])speed.add(new Option(name,key))
     speed.value=route.pace
     const estimate=el('span','walk-duration')
     speed.onchange=()=>{
       route.pace=speed.value
       const mps=route.pace==='walk'?1.2:3.5
       const sec=result.metres/mps
       estimate.textContent=sec<60?'≈ '+Math.max(1,Math.round(sec))+' s':'≈ '+Math.round(sec/60)+' min'
       estimate.title=t('Estimate at ','Schätzung bei ')+mps.toLocaleString(germanMap?'de-DE':'en')+' m/s'
     }
     speed.onchange()
     const metrics=el('div','walk-metrics')
     metrics.append(distance,estimate,speed)
     details.replaceChildren(metrics)
     const warning=msg=>details.append(el('p','walk-warning',msg))
     if(uncertain||result.restricted?.length)warning(t('Yellow dashes mark uncertain passages. Check access before following this route.','Gelbe Striche markieren unsichere Abschnitte. Prüfe, ob du dort durchkommst.'))
     const codes=new Set(result.warnings||[])
     const obstacles=[['door',t('a door','eine Tür')],['ladder',t('a ladder','eine Leiter')],['jump',t('a jump','einen Sprung')],['climb',t('a climb','eine Kletterstelle')]]
       .filter(([code])=>codes.has(code)).map(([,name])=>name)
     if(obstacles.length)warning(t('Watch for ','Achte auf ')+new Intl.ListFormat(germanMap?'de':'en').format(obstacles)+'.')
     if(codes.has('steep'))warning(t('Steep section. You may need to climb or find another entrance.','Steiler Abschnitt. Eventuell musst du klettern oder einen anderen Eingang suchen.'))
     if(codes.has('long'))warning(t('A long section has few navigation points. Check the terrain.','Längerer Abschnitt mit wenigen Wegpunkten. Prüfe das Gelände.'))
     if(codes.has('from-level')||codes.has('to-level'))warning(t('Paths overlap at different heights. Check your floor or use an entrance as the pin.','Wege auf mehreren Ebenen. Prüfe die Etage oder wähle den Eingang als Ziel.'))
     const gaps=[]
     if(result.fromGap>2)gaps.push(t('Path starts ','Der Weg beginnt ')+meters(result.fromGap)+t(' from A.',' von A entfernt.'))
     if(result.toGap>2)gaps.push(t('Path ends ','Der Weg endet ')+meters(result.toGap)+t(' from B.',' von B entfernt.'))
     if(gaps.length)warning(gaps.join(' ')+t(' Distance and time cover the path only.',' Entfernung und Zeit gelten nur für den markierten Weg.'))
     const help=el('details','walk-help')
     help.append(el('summary','',t('How accurate is this?','Wie genau ist die Route?')),
       el('p','',t('This estimate follows the game’s human navigation paths. Time assumes level ground and no stops. Locked doors, swimming and story changes can alter the route.','Die Schätzung folgt den Wegen für Menschen im Spiel. Die Zeit gilt für ebenen Boden ohne Pausen. Verschlossene Türen, Schwimmen und Ereignisse im Spiel können den Weg ändern.')))
     details.append(help)
   }
   async function update(allowRestricted=false){
     const token=++revision
     finishSearch()
     hideMenu()
     route.line=null
     graphLayer.clearLayers()
     map.closePopup()
     route.ends.forEach((value,i)=>{
       fields[i].field.value=value?.name||''
       fields[i].field.title=value?.name||names[i]
       if(value)pin(value.xy,i)
     })
     const missing=route.ends.findIndex(v=>!v)
     const both=missing===-1
     examples.hidden=scoped||!!chapter||!!nearby()||!!route.ends[1]||!!route.ends[0]&&!route.ends[0].saved
     instructions.hidden=both
     saveButton.hidden=!savedStart||route.ends[0]?.saved===true
     swap.disabled=route.ends.every(p=>!p)
     fit.hidden=swap.disabled
     panel.scrollTop=0
     map.invalidateSize({animate:false})
     if(!both){
       details.replaceChildren(el('p','walk-prompt'))
       putPicker(missing)
       return
     }
     putPicker(-1)
     const [a,b]=route.ends
     if(metres(a.xy,b.xy)<.7&&a.xy[2]===b.xy[2]){
       details.textContent=t('Both pins are at the same spot.','Beide Punkte liegen am selben Ort.')
       return fitRoute()
     }
     details.textContent=t('Finding a path…','Suche einen Weg…')
     try{
       const graph=await load()
       if(!route||token!==revision)return
       const result=graph.route(a,b,{allowRestricted})
       if(result.ok&&result.metres<.5){
         details.replaceChildren(el('p','walk-warning',t('Both pins lead to the same point on the path. Check the last few metres on the map.','Beide Markierungen führen zum selben Wegpunkt. Prüfe die letzten Meter auf der Karte.')))
       }else if(result.ok){
         route.line=result
         paint(result)
         summary(result,allowRestricted)
         window.WikiCountOutcome?.(result.restricted?.length?'route_special':'route_found')
       }else{
         showError(result)
         window.WikiCountOutcome?.(result.reason==='restricted'?'route_blocked':'route_missing')
       }
       requestAnimationFrame(()=>{if(route&&token===revision)fitRoute()})
     }catch(e){console.error(e);loadFailure(token)}
   }

   function popupTarget(){
     if(!activePopup?.isOpen())return null
     const wrap=activePopup.getElement()?.querySelector('.leaflet-popup-content')
     const id=wrap?.querySelector('[data-marker]')?.dataset.marker
     const a=id!=null?all[Number(id)]:all.find(v=>v.m.getPopup()===activePopup)
     if(a&&valid(a.p))return pointOf(a.p,a.lay)
     const xy=coords(activePopup.getLatLng())
     if(!valid(xy))return null
     if(savedStart&&location.hash==='#hero'&&metres(xy,savedStart.xy)<.01)return savedStart
     const title=wrap?.querySelector('b,strong')
     if(title?.closest('details:not([open])'))return {name:t('Map point','Kartenpunkt'),xy,pin:true}
     const name=title?.textContent?.trim()
     return name?{name,xy,pin:true}:placeAt(xy)
   }
   function attach(popup){
     if(route)return
     activePopup=popup
     const wrap=popup.getElement()?.querySelector('.leaflet-popup-content')
     if(!wrap||!popupTarget()||wrap.querySelector('.walk-go'))return
     let actions=wrap.querySelector('.map-pin-actions')
     if(!actions){
       actions=el('div','walk-actions')
       wrap.append(actions)
     }
     const go=button(dirLabel,ev=>{
       ev.stopPropagation()
       openTo(popupTarget())
     },'walk-go')
     go.prepend(svg(turn))
     actions.prepend(go)
     requestAnimationFrame(()=>{
       if(activePopup!==popup||!popup.isOpen()||route)return
       const rect=wrap.getBoundingClientRect(), box=mapBox.getBoundingClientRect()
       const dy=Math.min(0,rect.top-box.top-69)
       const dx=Math.min(0,rect.left-box.left-18)||Math.max(0,rect.right-box.right+18)
       if(dx||dy)map.panBy([dx,dy],{animate:false})
     })
   }
   map.on('popupopen',ev=>attach(ev.popup))
   map.on('popupclose',ev=>{if(activePopup===ev.popup)activePopup=null})
   map.eachLayer(layer=>{if(layer instanceof L.Popup&&layer.isOpen())attach(layer)})

   function hideMenu(){context.hidden=true}
   mapBox.addEventListener('contextmenu',ev=>{
     if(ev.target.closest('.leaflet-control,.leaflet-popup,.map-actions,.walk-context'))return
     let xy=coords(map.mouseEventToLatLng(ev))
     const num=ev.target.closest('.near-pin')
     if(num)xy=nearby()?.icons?.[Number(num.textContent)-1]?.a.p||xy
     if(!valid(xy))return
     ev.preventDefault()
     ev.stopPropagation()
     const target=placeAt(xy)
     const set=i=>{start();choose(i,target)}
     context.replaceChildren(
       button(t('Directions from here','Von hier starten'),()=>set(0)),
       button(t('Directions to here','Hierhin laufen'),()=>set(1)))
     context.hidden=false
     const box=mapBox.getBoundingClientRect()
     context.style.left=Math.max(4,Math.min(box.width-context.offsetWidth-5,ev.clientX-box.left))+'px'
     context.style.top=Math.max(4,Math.min(box.height-context.offsetHeight-5,ev.clientY-box.top))+'px'
     context.firstChild.focus({preventScroll:true})
   },true)
   new MutationObserver(()=>{
     if(route&&picking>=0)putPicker(picking)
   }).observe(aside,{attributes:true,attributeFilter:['class']})
   map.on('movestart',hideMenu)
   map.on('click',ev=>{
     if(!route||picking<0)return
     const xy=coords(ev.latlng)
     if(valid(xy))choose(picking,placeAt(xy))
   })
   document.addEventListener('pointerdown',ev=>{
     if(!context.contains(ev.target))hideMenu()
     if(editing>=0&&!ev.target.closest('.walk-results,.walk-end'))finishSearch()
   },true)
   document.addEventListener('keydown',ev=>{
     if(ev.key==='Escape'&&(!context.hidden||route)){
       ev.preventDefault()
       ev.stopImmediatePropagation()
       if(!context.hidden){hideMenu();mapBox.focus({preventScroll:true})}
       else if(editing>=0){finishSearch();ev.target.blur()}
       else if(picking>=0&&route.ends[picking])putPicker(-1)
       else leave()
     }else if(route&&ev.key==='/'&&!ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.target.closest('input,textarea,select')){
       ev.preventDefault()
       ev.stopImmediatePropagation()
       start()
       fields[picking<0?1:picking].field.focus()
     }
   },true)

   // Quest links can only select a public stop belonging to this chapter's guide.
   // Player coordinates and map notes never come from the URL.
   function questRoute(){
     if(!guide||!params.has('walkTo')||location.hash||chosen.length)return false
     const data=window.WikiQuestStops?.[guide.key]
     if(!data)return false
     const resolve=key=>{
       if(!Object.hasOwn(data.points,key))return null
       const [xy,en,de,kind,minChapter]=data.points[key]
       if(!valid(xy)||chapter&&minChapter>chapter)return null
       return {xy:[...xy],name:t(en,de),pin:true,kind}
     }
     const to=resolve(params.get('walkTo')), from=params.has('startAt')?resolve(params.get('startAt')):null
     if(!to||params.has('startAt')&&!from)return false
     start()
     const nav=el('div','leg-nav')
     const back=el('a','',step?t('Back to step ','Zurück zu Schritt ')+step:t('Back to quest','Zurück zur Quest'))
     back.href=(germanMap?'de/':'')+guide.route+(step?'#guide-step-'+step:'#leg-options')
     nav.append(back)
     const ends=[from,to].filter(Boolean)
     const kinds=ends.map(x=>x.kind)
     const meeting=ends.filter(x=>['story','stage'].includes(x.kind)).map(x=>x.name)
     if(meeting.length)nav.append(el('small','',t('Quest meeting points','Treffpunkte der Quest')+' · '+meeting.join(', ')))
     if(kinds.includes('npc'))nav.append(el('small','',ends.filter(x=>x.kind==='npc').map(x=>x.name).join(', ')+t(' · Noon on day one',' · Tag 1 um 12 Uhr')))
     if(kinds.includes('area'))nav.append(el('small','',t('Area pins can mark the entrance.','Ortsmarken können am Eingang liegen.')))
     bar.after(nav)
     route.ends=[from||savedStart||null,to]
     update()
     if(!route.ends[0])map.setView(ll(to.xy),-1,{animate:false})
     return true
   }
   if(questRoute())return
   const example=presets.get(params.get('walk'))
   if(example&&!chapter&&!scoped&&!nearby()&&!questLayer&&!location.hash){
     start()
     update()
     example.click()
   }
 }
})()
