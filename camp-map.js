// Use the local Leaflet build already loaded by quest maps.
;(()=>{
 const root=document.querySelector('.camp-plan')
 if(!root||!window.L)return
 const $=s=>root.querySelector(s)
 const de=document.documentElement.lang==='de',t=(en,ger)=>de?ger:en
 const all=JSON.parse($('#camp-people').textContent)
 const params=new URL(location.href).searchParams
 const district=root.dataset.mode==='atlas'&&all.find(p=>p.district===params.get('area'))?.district
 const people=district?all.filter(p=>p.district===district):all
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
   for(const option of Array.from(pick.options))if(option.value&&!people.some(p=>p.id===option.value))option.remove()
   pick.options[0].textContent=t('Everyone','Alle')+' ('+people.length+')'
   const link=el('a',t('All characters','Alle Personen'))
   link.href=switcher.options[0].value
   $('.camp-note').append(' ',link)
 }
 const startIndex=switcher.selectedIndex
 switcher.onchange=()=>{
   const route=new URL(switcher.value,document.baseURI)
   if(chosen&&switcher.selectedIndex===0)route.searchParams.set('person',chosen.id)
   switcher.selectedIndex=startIndex
   location.assign(route)
 }
 let floor=floors[0]
 const map=L.map(view,{crs:L.CRS.Simple,attributionControl:false,zoomControl:false,zoomSnap:0,zoomDelta:.75,
    scrollWheelZoom:false,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,
    minZoom:-5,maxZoom:2.5,maxBounds:bounds.pad(.08),maxBoundsViscosity:1})
 L.control.zoom({zoomInTitle:t('Zoom in','Vergrößern'),zoomOutTitle:t('Zoom out','Verkleinern')}).addTo(map)
 artwork.remove()
 const baseImage=L.imageOverlay(artwork,bounds,{interactive:false}).addTo(map)
 const li=L.layerGroup().addTo(map)
 const guides=L.layerGroup().addTo(map)
 const lat=p=>L.latLng(-p.y,p.x)
 const found=id=>people.find(p=>p.id===id)
 const delta=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 let chosen=found(params.get('person'))
 const localBounds=L.latLngBounds(people.map(lat)).pad(.24)
 function renderLevel(id){
   if(!layers[id])return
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
 const visible=()=>floor?people.filter(p=>p.layer===floor):people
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
   for(const p of chosen?[chosen,...current.filter(q=>q!==chosen)]:current){
     const close=pins.find(v=>delta(v.person,p)<spacing)
     if(close)close.group.push(p)
     else pins.push({person:p,group:[p]})
   }
   for(const {person,group} of pins){
     const active=person===chosen
     const names=group.length<=6?group.map(x=>x.name).join(', '):group.length+t(' characters',' Personen')
     const icon=L.divIcon({className:'camp-pin'+(active?' camp-selected':group.length>1?' camp-group':''),
        iconSize:[30,30],html:'<span>'+(active||group.length===1?'':group.length)+'</span>'})
     const marker=L.marker(lat(person),{icon,zIndexOffset:active?2000:0,autoPanOnFocus:false}).addTo(li)
     const node=marker.getElement()
     node.setAttribute('aria-label',names)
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
     output.append(el('p',floor?t('Select a name to jump to that level.','Wähle einen Namen, um zur Ebene zu springen.'):t('Select a name or pin. Numbers show how many people share a pin.','Wähle einen Namen oder eine Markierung. Eine Zahl steht für mehrere Personen.')))
     const areas=el('div','')
     areas.className='camp-areas'
     const byArea=new Map()
     for(const q of people){
       if(!byArea.has(q.area.i))byArea.set(q.area.i,[])
       byArea.get(q.area.i).push(q)
     }
     const groups=[...byArea.values()].sort(([a],[b])=>floor?floors.indexOf(a.layer)-floors.indexOf(b.layer):a.area.label.localeCompare(b.area.label,de?'de':'en'))
     const fold=groups.length>8
     for(const members of groups){
       const line=el(fold?'details':'div','')
       if(members[0].layer===floor&&floor)line.className='current-floor'
       const heading=el(fold?'summary':'h3',members[0].area.label)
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
   name.href=p.url
   const title=el('h3','')
   title.append(name)
   const description=el('div','')
   description.append(title,el('span',p.label))
   head.append(portrait,description)
   const links=el('div','')
   links.className='camp-links'
   const actions=[[t('Daily schedule','Tagesablauf'),p.url+'#where'],[t('Valley map','Talkarte'),p.valley]]
   if(p.local&&!district)actions.unshift([t('Local map','Ortskarte'),p.local])
   for(const [text,href] of actions){
     const a=el('a',text)
     a.href=href
     links.append(a)
   }
   output.append(head,el('p',p.tip),links)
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
 function select(p,focus=false,group){
   chosen=p
   if(floor)renderLevel(p?.layer||floor)
   pick.value=p?.id||''
   if(!p&&!group)full()
   else if(focus){
     const z=Math.max(map.getZoom(),world?Math.min(.4,map.getMinZoom()+3.4):Math.min(.6,map.getMinZoom()+1.35))
     map.setView(lat(p),z,{animate:false})
   }
   draw()
   details(p,group)
   const url=new URL(location.href)
   if(p)url.searchParams.set('person',p.id)
   else url.searchParams.delete('person')
   if(location.protocol!=='file:')history.replaceState(history.state,'',url.toString())
   const language=document.querySelector('a.language')
   if(language&&(p||district||language.href.includes('?person='))){
     const path=new URL(language.href)
     if(district)path.searchParams.set('area',district)
     if(p)path.searchParams.set('person',p.id)
     else path.searchParams.delete('person')
     path.hash='camp-map'
     language.href=path.href
   }
 }
 pick.onchange=()=>select(found(pick.value),true)
 $('.camp-reset').onclick=()=>{floor=floors[0];select(null)}
 for(const button of root.querySelectorAll('button[data-layer]'))button.onclick=()=>{
   floor=button.dataset.layer
   select(null)
 }
 full()
 select(chosen,Boolean(chosen&&world))
 map.on('zoomend',draw)
 map.on('moveend',placeName)
 document.fonts?.ready.then(placeName)
 new ResizeObserver(()=>{
   if(!view.clientWidth)return
   const old=map.getSize()
   if(view.clientWidth===old.x&&view.clientHeight===old.y)return
   full()
   if(chosen&&world)map.setView(lat(chosen),Math.min(.4,map.getMinZoom()+3.4),{animate:false})
   draw()
 }).observe(view)
})()
