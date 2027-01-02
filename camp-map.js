// Use the local Leaflet build already loaded by quest maps.
;(()=>{
 const root=document.querySelector('.camp-plan')
 if(!root||!window.L)return
 const $=s=>root.querySelector(s)
 const de=document.documentElement.lang==='de',t=(en,ger)=>de?ger:en
 const all=JSON.parse($('#camp-people').textContent)
 const params=new URL(location.href).searchParams
 const district=root.dataset.mode==='atlas'&&all.find(p=>p.district===params.get('area'))?.district
 const roster=district?all.filter(p=>p.district===district||p.spots.some(s=>s.district===district)):all.concat(JSON.parse($('#camp-visitors')?.textContent||'[]'))
 const save=window.ItemPage?.get(),ctx=window.campContext(save)
 const wet=$('#camp-rain'),use=$('#camp-save'),restore=$('.camp-restore'),source=$('.camp-source')
 use.parentElement.hidden=!ctx.available
 $('.camp-load').hidden=ctx.available
 wet.checked=ctx.wet
 use.checked=ctx.active
 const clock=$('#camp-hour'),field=$('#camp-time')
 const valid=s=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)
 const minutes=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
 const fmt=ctx.format
 let time=ctx.time,people=[],currentRows=[]
 function routine(p){
   const id=save?.npcs?.[p.id]?.routine
   const variant=p.initial===id?p:Object.hasOwn(p.variants,id)?p.variants[id]:null
   const state=ctx.status(p.id,!!variant)
   const selected=state==='start'?p:state==='saved'?variant:null
   const shelter=!!(ctx.wet&&selected?.rain)
   return {state,rows:shelter?selected.rain:selected?.schedule,shelter}
 }
 function settings(){
   use.checked=ctx.active
   wet.checked=ctx.wet
   $('.camp-mode').textContent=ctx.active?t('Routines from your save.','Tagesabläufe aus deinem Spielstand.'):t('Starting routines.','Tagesabläufe zu Spielbeginn.')
   source.hidden=!ctx.available
   if(ctx.available){
     const weather=ctx.savedRain===null?t('Weather unknown','Wetter unbekannt'):ctx.savedRain?t('Rain','Regen'):t('Dry','Trocken')
     source.textContent=[save.chapter?t('Chapter ','Kapitel ')+save.chapter:'',ctx.savedTime,weather].filter(Boolean).join(' · ')
   }
   restore.hidden=!ctx.available||(ctx.active&&time===(ctx.savedTime||'12:00')&&ctx.wet===(ctx.savedRain===true))
 }
 function at(p,index){
   const {state,rows,shelter}=routine(p)
   const record=ctx.active&&save.npcs[p.id]
   const snapshot=record?.point?.length===2&&!['dead','away'].includes(state)?'map.html?pin='+p.id+(de?'&lang=de':'')+'#saved':null
   const identity={id:p.id,name:p.name,icon:p.icon,url:p.url,state,shelter,snapshot}
   if(!rows)return {...identity,unavailable:true,unknown:true,label:ctx.reason(state,de)}
   const [start,activity,id]=rows[index]
   const next=rows.length>1?rows[(index+1)%rows.length][0]:null
   const spot=id===null?{unknown:true,label:t('Location unconfirmed','Ort unbestätigt')}:id===-1?p:p.spots[id]
   const q={...identity,...spot,start,activity,next}
   if(district&&spot.district!==district&&!spot.unknown){
     q.away=true
     q.label=spot.area.label
   }
   // A missing destination has no camp membership. List it only at home.
   if(spot.unknown&&!spot.valley&&(p.away||district&&p.district!==district))q.unlisted=true
   return q
 }
 function refreshRoster(){
   const indices=roster.map(p=>{
     const {rows}=routine(p)
     if(!rows)return -1
     const i=rows.findLastIndex(r=>r[0]<=time)
     return i<0?rows.length-1:i
   })
   if(indices.every((i,n)=>i===currentRows[n]))return false
   currentRows=indices
   people=roster.map((p,n)=>at(p,indices[n])).filter(p=>!p.away&&!p.unavailable&&!p.unlisted)
   people.sort((a,b)=>a.name.localeCompare(b.name,de?'de':'en'))
   const ids=people.map(p=>p.id).join(',')
   if(pick.dataset.ids!==ids){
     pick.dataset.ids=ids
     pick.replaceChildren(new Option(t('Everyone','Alle')+' ('+people.length+')',''),
       ...people.map(p=>new Option(p.name,p.id)))
   }
   for(const button of root.querySelectorAll('button[data-layer]')){
     button.hidden=!people.some(p=>p.layer===button.dataset.layer)
   }
   if(floor&&!people.some(p=>p.layer===floor))floor=floors.find(id=>people.some(p=>p.layer===id))||floors[0]
   return true
 }
 function stamp(url){
   return ctx.stamp(url,time)
 }
 function timedLink(href){
   return stamp(new URL(href,document.baseURI)).href
 }
 const pick=$('#camp-picker'),view=$('.camp-view'),output=$('.camp-output')
 const artwork=$('.camp-base')
 const width=+artwork.getAttribute('width'),height=+artwork.getAttribute('height')
 const bounds=L.latLngBounds([[-height,0],[0,width]])
 const mode=root.dataset.mode,world=mode==='region'||mode==='atlas',regional=mode==='region'||Boolean(district)
 const layers=JSON.parse($('#camp-layers')?.textContent||'{}')
 const floors=Object.keys(layers)
 const switcher=$('#camp-switch')
 if(district){
   const index=Array.from(switcher.options).findIndex(o=>o.dataset.district===district)
   switcher.selectedIndex=index
   const link=el('a',t('All characters','Alle Personen'))
   link.href=switcher.options[0].value
   $('.camp-note').append(' ',link)
 }
 const startIndex=switcher.selectedIndex
 switcher.onchange=()=>{
   const route=new URL(switcher.value,document.baseURI)
   if(chosen){
     const target=chosen.local&&new URL(chosen.local,document.baseURI)
     if(switcher.selectedIndex===0||(target&&route.pathname===target.pathname&&route.searchParams.get('area')===target.searchParams.get('area')))route.searchParams.set('person',chosen.id)
   }
   switcher.selectedIndex=startIndex
   location.assign(stamp(route))
 }
 let floor=floors[0]
 refreshRoster()
 const map=L.map(view,{crs:L.CRS.Simple,attributionControl:false,zoomControl:false,zoomSnap:0,zoomDelta:.75,
    scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
    minZoom:-5,maxZoom:2.5,maxBounds:bounds.pad(.08),maxBoundsViscosity:1})
 L.control.zoom({zoomInTitle:t('Zoom in','Vergrößern'),zoomOutTitle:t('Zoom out','Verkleinern')}).addTo(map)
 artwork.remove()
 const baseImage=L.imageOverlay(artwork,bounds,{interactive:false}).addTo(map)
 const li=L.layerGroup().addTo(map)
 const guides=L.layerGroup().addTo(map)
 const lat=p=>L.latLng(-p.y,p.x)
 function found(id){
   const i=roster.findIndex(p=>p.id===id)
   return i<0?undefined:people.find(p=>p.id===id)||at(roster[i],currentRows[i])
 }
 const located=p=>p&&!p.away&&!p.unknown
 const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 let chosen=found(params.get('person')),renderedFloor
 const localBounds=L.latLngBounds(roster.flatMap(p=>[p,...p.spots]).filter(p=>located(p)&&(!district||p.district===district)).map(lat)).pad(.24)
 function renderLevel(id){
   if(!layers[id]||id===renderedFloor)return
   renderedFloor=id
   floor=id
   guides.clearLayers()
   baseImage.setUrl('img/'+id+'.svg')
   for(const btn of root.querySelectorAll('button[data-layer]'))btn.setAttribute('aria-pressed',String(btn.dataset.layer===id))
   for(const [x,y,label,a,b] of layers[id].points){
     L.polyline([[-y,x],[-b,a]],{color:'#f9deb5',weight:1.5,interactive:false}).addTo(guides)
     L.circleMarker([-y,x],{radius:4,color:'#261808',fillColor:'#ffe190',weight:1.5,fillOpacity:1,interactive:false}).addTo(guides)
     L.marker([-b,a],{interactive:false,keyboard:false,zIndexOffset:-1500,icon:L.divIcon({
       iconSize:[0,0],className:'camp-landmark',html:el('span',label)})}).addTo(guides)
   }
 }
 function full(){
   map.setMinZoom(-5)
   map.invalidateSize({pan:false})
   const z=map.getBoundsZoom(bounds,false)
   map.setMinZoom(z)
   if(regional)map.fitBounds(localBounds,{animate:false,maxZoom:Math.min(.4,z+3.1)})
   else map.setView(bounds.getCenter(),z,{animate:false})
 }
 const visible=()=>people.filter(p=>located(p)&&(!floor||p.layer===floor))
 // Fit the name around the pin without covering other targets. The portrait
 // and picker still identify the person when there is no space on the map.
 function placeName(){
   const label=$('.camp-tag'),pin=$('.camp-selected')
   if(!label||!pin)return
   label.style.translate=''
   const box=label.getBoundingClientRect(),at=pin.getBoundingClientRect(),frame=view.getBoundingClientRect()
   const x=at.left+at.width/2,y=at.top+at.height/2,w=box.width,h=box.height
   const avoid=Array.from(view.querySelectorAll('.camp-pin:not(.camp-selected) span,.leaflet-control-zoom,.camp-landmark span'),n=>n.getBoundingClientRect())
   const spots=[[x-w/2,y-h-14],[x-w/2,y+14],[x+14,y-h/2],[x-14-w,y-h/2]]
   for(const [left,top] of spots){
     if(left<frame.left+3||left+w>frame.right-3||top<frame.top+3||top+h>frame.bottom-3)continue
     if(avoid.some(b=>b.left<left+w+2&&b.right>left-2&&b.top<top+h+2&&b.bottom>top-2))continue
     label.style.translate=Math.round(left-box.left)+'px '+Math.round(top-box.top)+'px'
     label.style.visibility='visible'
     return
   }
   label.style.visibility='hidden'
 }
 function draw(){
   li.clearLayers()
   // Collapse nearby points only at the current screen scale. Always pin the
   // chosen person at their own point, even when others share that building.
   const spacing=(view.clientWidth<500?34:30)/map.getZoomScale(map.getZoom(),0)
   const pins=[]
   const current=visible()
   for(const p of located(chosen)?[chosen,...current.filter(q=>q!==chosen)]:current){
     const close=pins.find(v=>delta(v.person,p)<spacing)
     if(close)close.group.push(p)
     else pins.push({person:p,group:[p]})
   }
   for(const {person,group} of pins){
     const active=person===chosen
     const names=group.length<=6?group.map(x=>x.name).join(', '):group.length+t(' characters',' Personen')
     const icon=L.divIcon({className:'camp-pin'+(active?' camp-selected':group.length>1?' camp-group':'')+(person.warning?' camp-uncertain':''),
        iconSize:[30,30],html:'<span>'+(active||group.length===1?'':group.length)+'</span>'})
     const marker=L.marker(lat(person),{icon,zIndexOffset:active?2000:0,autoPanOnFocus:false}).addTo(li)
     const node=marker.getElement()
     node.setAttribute('aria-label',names+(person.warning?t(', uncertain location',', unsicherer Ort'):''))
     node.setAttribute('aria-pressed',String(active))
     node.dataset.person=person.id
     if(active){
       const label=document.createElement('span')
       label.textContent=person.name
       marker.bindTooltip(label,{permanent:true,direction:'top',className:'camp-tag'})
     }else if(!window.matchMedia('(pointer:coarse)').matches){
       marker.bindTooltip(el('span',names),{className:'camp-hover',direction:'auto',offset:[9,0]})
     }
     function activate(keyboard){
       if(!active&&group.length>1)showGroup(group)
       else select(person,true)
       if(keyboard)focusResult()
     }
     marker.on('click',()=>activate(false))
     node.addEventListener('keydown',event=>{
       if(event.key!=='Enter'&&event.key!==' ')return
       event.preventDefault()
       event.stopPropagation()
       activate(true)
     })
   }
   placeName()
 }
 function el(tag,txt){
   const element=document.createElement(tag)
   element.textContent=txt
   return element
 }
 function focusResult(){
   const next=output.querySelector('.camp-choices button, .camp-person a')
   next?.focus({preventScroll:true})
   if(next&&next.getBoundingClientRect().top>window.innerHeight-50)next.scrollIntoView({block:'center'})
 }
 function choose(p,ev){
   const fromList=ev.currentTarget.closest('.camp-areas')
   select(p,true)
   if(fromList&&view.getBoundingClientRect().top<0)$('#camp-map').scrollIntoView()
   if(ev.detail===0)focusResult()
 }
 function showGroup(group){
   select(null,false,group)
   map.setView(L.latLngBounds(group.map(lat)).getCenter(),Math.min(map.getMaxZoom(),map.getZoom()+1),{animate:false})
   const list=el('div','')
   list.className='camp-choices'
   for(const p of group){
     const btn=el('button',p.name)
     btn.type='button'
     btn.append(el('small',p.label))
     btn.onclick=ev=>choose(p,ev)
     list.append(btn)
   }
   output.replaceChildren(el('h3',t('At this marker','An dieser Markierung')),list)
 }
 function details(p,group){
   output.replaceChildren()
   if(!p){
     if(group)return
     if(!people.length){
       output.append(el('p',t('Nobody is scheduled here at this time.','Um diese Uhrzeit ist hier niemand eingeteilt.')))
       return
     }
     output.append(el('p',floor?t('Select a name to jump to that level.','Wähle einen Namen, um zur Ebene zu springen.'):t('Select a name or pin. Numbers show how many people share a pin.','Wähle einen Namen oder eine Markierung. Eine Zahl steht für mehrere Personen.')))
     const areas=el('div','')
     areas.className='camp-areas'
     const byArea=new Map()
     for(const q of people){
       const id=q.area?.i??-1
       if(!byArea.has(id))byArea.set(id,[])
       byArea.get(id).push(q)
     }
     const groups=[...byArea.values()].sort(([a],[b])=>a.unknown?1:b.unknown?-1:floor?floors.indexOf(a.layer)-floors.indexOf(b.layer):a.area.label.localeCompare(b.area.label,de?'de':'en'))
     const fold=groups.length>8
     for(const members of groups){
       const line=el(fold?'details':'div','')
       if(members[0].layer===floor&&floor)line.className='current-floor'
       const heading=el(fold?'summary':'h3',members[0].area?.label||t('No confirmed pin','Kein bestätigter Ort'))
       if(fold)heading.append(el('small',String(members.length)))
       line.append(heading)
       for(const q of members){
         const button=el('button',q.name)
         button.type='button'
         button.onclick=ev=>choose(q,ev)
         line.append(button)
       }
       areas.append(line)
     }
     output.append(areas)
     return
   }
   const head=el('div','')
   head.className='camp-person'
   const portrait=el('img','')
   portrait.alt=''
   portrait.src=p.icon
   const name=el('a',p.name)
   name.dataset.timed=p.url
   name.href=timedLink(p.url)
   const title=el('h3','')
   title.append(name)
   const description=el('div','')
   description.append(title,el('span',p.label))
   head.append(portrait,description)
   const links=el('div','')
   links.className='camp-links'
   const actions=[p.unavailable?[t('Character page','Zur Person'),p.url]:[t('Daily schedule','Tagesablauf'),p.url+'#where']]
   if(p.valley)actions.push([t('Valley map','Talkarte'),p.valley])
   if(p.snapshot)actions.push([t('Saved position','Gespeicherte Position'),p.snapshot])
   const onAtlas=p.local?.startsWith(switcher.options[0].value.split('#')[0]+'?person=')
   if(p.local&&(p.away||(!district&&!onAtlas)))actions.unshift([p.away?p.label:t('Local map','Ortskarte'),p.local])
   for(const [text,href] of actions){
     const a=el('a',text)
     const isMap=href===p.valley||href===p.snapshot
     a.href=isMap?href:timedLink(href)
     if(!isMap)a.dataset.timed=href
     links.append(a)
   }
   if(p.unavailable){output.append(head,links);return}
   const when=el('div','')
   when.className='camp-activity'
   when.append(el('span',p.activity))
   if(p.next){
     const next=el('button',t('Next activity','Nächste Tätigkeit'))
     next.type='button'
     next.onclick=ev=>{setTime(p.next);if(ev.detail===0)focusResult()}
     when.append(el('span',p.start+t(' to ',' bis ')+p.next),next)
   }else when.append(el('span',t('All day','Ganztägig')))
   output.append(head,when)
   if(p.tip)output.append(el('p',p.tip))
   if(p.warning)output.append(el('p',p.warning))
   if(p.unknown&&!p.warning)output.append(el('p',p.valley?t('Use the valley map for this spot.','Diesen Ort findest du auf der Talkarte.'):t('No confirmed position for this activity.','Für diese Tätigkeit ist kein Ort bestätigt.')))
   if(p.away)output.append(el('p',t('The scheduled destination is on another map.','Das Ziel liegt auf einer anderen Karte.')))
   output.append(links)
   if(!located(p))return
   // A screen cluster can span a castle wall or several mine levels.
   const others=visible().filter(q=>q!==p&&q.vicinity===p.vicinity&&delta(p,q)<75)
     .sort((a,b)=>delta(p,a)-delta(p,b)).slice(0,8)
   if(!others.length)return
   const near=el('div','')
   near.className='camp-near'
   near.append(el('span',t('Nearby','In der Nähe')))
   for(const q of others){
     const button=el('button',q.name)
     button.type='button'
     button.onclick=ev=>choose(q,ev)
     near.append(button)
   }
   output.append(near)
 }
 function select(p,focus=false,group,keepView=false){
   chosen=p
   if(floor)renderLevel(p?.layer||floor)
   pick.querySelector('[data-away]')?.remove()
   if(p&&(p.away||p.unavailable||p.unlisted)){
     const option=new Option(p.name+' ('+p.label+')',p.id)
     option.dataset.away=''
     pick.add(option)
   }
   pick.value=p?.id||''
   if(!p&&!group&&!keepView)full()
   else if(focus&&located(p)){
     const z=Math.max(map.getZoom(),world?Math.min(.4,map.getMinZoom()+3.4):Math.min(.6,map.getMinZoom()+1.35))
     if(!keepView)map.setView(lat(p),z,{animate:false})
     else if(!map.getBounds().pad(-.08).contains(lat(p)))map.panTo(lat(p),{animate:false})
   }
   draw()
   details(p,group)
   if(!keepView)updateLinks()
 }
 const noteLink=$('.camp-note a')
 function updateLinks(){
   const p=chosen
   for(const a of output.querySelectorAll('[data-timed]'))a.href=timedLink(a.dataset.timed)
   if(noteLink)noteLink.href=timedLink(switcher.options[0].value)
   const url=new URL(location.href)
   if(p)url.searchParams.set('person',p.id)
   else url.searchParams.delete('person')
   stamp(url)
   const reader=new URL(de?'de/':'./',document.baseURI)
   if(mode!=='atlas')reader.searchParams.set('camp',root.dataset.region)
   if(p)reader.searchParams.set('person',p.id)
   reader.hash='save'
   $('.camp-load').href=reader.href
   if(location.protocol!=='file:'&&url.href!==location.href)history.replaceState(history.state,'',url.href)
   const language=document.querySelector('a.language')
   if(language&&(p||district||time!=='12:00'||ctx.wet||ctx.available||/[?&](person|time|rain|routine)=/.test(language.href))){
     const path=new URL(language.href)
     if(district)path.searchParams.set('area',district)
     if(p)path.searchParams.set('person',p.id)
     else path.searchParams.delete('person')
     path.hash='camp-map'
     language.href=stamp(path).href
   }
 }
 let pending
 function setTime(value,dragging=false){
   if(!valid(value))return
   time=value
   settings()
   clock.value=String(minutes(time))
   clock.setAttribute('aria-valuetext',time)
   if(field.value!==time)field.value=time
   for(const button of root.querySelectorAll('[data-minute]'))button.setAttribute('aria-pressed',String(+button.dataset.minute===minutes(time)))
   clearTimeout(pending)
   if(refreshRoster()){
     const next=found(chosen?.id)
     select(next,Boolean(next),null,true)
   }
   if(dragging)pending=setTimeout(updateLinks,100)
   else updateLinks()
 }
 clock.oninput=()=>setTime(fmt(+clock.value),true)
 function changeConditions(active,rain,clock){
   ctx.active=active
   ctx.wet=rain
   currentRows=[]
   setTime(clock)
 }
 wet.onchange=()=>changeConditions(ctx.active,wet.checked,time)
 use.onchange=()=>changeConditions(use.checked,ctx.wet,time)
 restore.onclick=()=>changeConditions(true,ctx.savedRain===true,ctx.savedTime||'12:00')
 clock.onchange=()=>setTime(fmt(+clock.value))
 field.oninput=()=>setTime(field.value)
 field.onblur=()=>{field.value=time}
 for(const button of root.querySelectorAll('[data-minute]'))button.onclick=()=>setTime(fmt(+button.dataset.minute))
 pick.onchange=()=>select(found(pick.value),true)
 $('.camp-reset').onclick=()=>{floor=floors.find(id=>people.some(p=>p.layer===id))||floors[0];select(null)}
 for(const button of root.querySelectorAll('button[data-layer]'))button.onclick=()=>{
   floor=button.dataset.layer
   select(null)
 }
 // Let Leaflet attach the original image before switching its floor.
 full()
 select(chosen,Boolean(chosen&&world))
 setTime(time)
 map.on('zoomend',draw)
 map.on('moveend',placeName)
 document.fonts?.ready.then(placeName)
 new ResizeObserver(()=>{
   if(!view.clientWidth)return
   const old=map.getSize()
   if(view.clientWidth===old.x&&view.clientHeight===old.y)return
   full()
   if(located(chosen)&&world)map.setView(lat(chosen),Math.min(.4,map.getMinZoom()+3.4),{animate:false})
   draw()
 }).observe(view)
})()
