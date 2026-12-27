'use strict'

// Gallery and WebGL use the same keyboard and pointer controls.
function makeDivider(host,id,t,paint,commit){
  const rail=document.createElement('div')
  rail.className='split-rail'
  rail.hidden=true
  const grip=document.createElement('div')
  grip.id=id
  grip.tabIndex=0
  grip.setAttribute('role','slider')
  grip.setAttribute('aria-valuemin','0')
  grip.setAttribute('aria-valuemax','100')
  grip.setAttribute('aria-label',t('Reveal outfit A','Rüstung A einblenden'))
  grip.title=t('Drag or use the arrow keys. Double-click to center.','Ziehen oder Pfeiltasten nutzen. Doppelklick zentriert die Linie.')
  rail.append(grip)
  host.append(rail)
  let value=50,frame=0
  function set(percent){
    value=Math.min(100,Math.max(0,Math.round(percent)))
    host.style.setProperty('--split',value+'%')
    grip.setAttribute('aria-valuenow',value)
    grip.setAttribute('aria-valuetext','A '+value+'%, B '+(100-value)+'%')
    paint(value)
  }
  function apply(percent){
    set(percent)
    commit(value)
  }
  grip.onkeydown=e=>{
    const step=e.shiftKey?10:1
    const next={Home:0,End:100,ArrowLeft:value-step,ArrowRight:value+step,
      ArrowDown:value-step,ArrowUp:value+step,PageUp:value+10,PageDown:value-10}
    if(!Object.hasOwn(next,e.key))return
    e.preventDefault()
    apply(next[e.key])
  }
  grip.ondblclick=()=>apply(50)
  const point=x=>{
    const rect=rail.getBoundingClientRect()
    return 100*(x-rect.left)/rect.width
  }
  grip.onpointerdown=e=>{
    if(e.isPrimary&&e.button===0)grip.setPointerCapture(e.pointerId)
  }
  grip.onpointermove=e=>{
    if(!grip.hasPointerCapture(e.pointerId))return
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(()=>set(point(e.clientX)))
  }
  grip.onpointerup=e=>{
    if(!grip.hasPointerCapture(e.pointerId))return
    cancelAnimationFrame(frame)
    apply(point(e.clientX))
  }
  grip.onpointercancel=()=>{cancelAnimationFrame(frame);commit(value)}
  return {show(enabled,percent=50){
    cancelAnimationFrame(frame)
    rail.hidden=!enabled
    host.classList.toggle('sliding',enabled)
    if(enabled)set(percent)
  }}
}

// Both outfits use the installed equip effects that the 3D reader uses.
function initGallery(t,links){
  const catalog=JSON.parse(get('armor-data').textContent)
  const initial=new URLSearchParams(location.search)
  const table=get('turntable'), upgrade=get('alterations'), compare=get('compare')
  const base=get('base'), first=get('portrait'), second=get('other')
  const slots={top:t('Torso','Oberkörper'),mid:t('Waist','Hüfte'),bot:t('Legs','Beine')}
  const labels=[...catalog.guard.stats,['Max Mana','Max. Mana']]
  const a={select:base,id:'a',query:'armor',prefix:'',picks:{}}
  const b={select:compare,id:'b',query:'compare',prefix:'b_',picks:{}}
  const both=()=>!!compare.value
  const toggle=get('split-gallery')
  const splitLabel=t('Split view','Geteilte Ansicht')
  toggle.querySelector('span').textContent=splitLabel
  toggle.title=splitLabel
  toggle.setAttribute('aria-label',splitLabel)
  let split=initial.has('split')&&/^([0-9]{1,2}|100)$/.test(initial.get('split'))?Number(initial.get('split')):null
  const divider=makeDivider(table.querySelector('.poses'),'divider-gallery',t,()=>{},setSplit)
  function setSplit(value){
    split=both()?value:null
    toggle.hidden=!both()
    toggle.setAttribute('aria-pressed',String(split!==null))
    divider.show(split!==null,split)
    get('hint2').textContent=split===null?
      t('Drag to rotate, or use the arrow keys.','Zum Drehen ziehen oder die Pfeiltasten benutzen.'):
      t('Move the line to compare. Drag either side to turn both outfits.','Ziehe die Linie zum Vergleichen. Zum Drehen ziehst du an einer Rüstung.')
    const url=new URL(location.href)
    if(split===null)url.searchParams.delete('split')
    else url.searchParams.set('split',split)
    if(url.href!==location.href)history.replaceState(null,'',url)
    links()
  }
  toggle.onclick=()=>setSplit(split===null?50:null)
  const active=()=>both()?[a,b]:[a]
  const outfit=side=>catalog[side.select.value]
  const title=side=>side.select.selectedOptions[0].textContent
  function captions(left,right,nameA,nameB){
    if(left.key!==right.key)return [nameA,nameB]
    const changed=Object.keys(slots).filter(slot=>left.picks[slot]!==right.picks[slot])
    if(!changed.length)return [nameA,nameB]
    const slot=changed[0]
    return [left,right].map(({key,picks})=>{
      const piece=catalog[key]?.slots?.[slot]?.[picks[slot]]
      const label=piece?t(piece.en,piece.de):t('Base','Grundausstattung')+' · '+slots[slot]
      return label+(changed.length>1?' +'+(changed.length-1):'')
    })
  }
  const el=(tag,text,cls)=>{
    const node=document.createElement(tag)
    node.textContent=text
    if(cls)node.className=cls
    return node
  }
  compare.add(new Option(t('Choose a second outfit','Zweite Rüstung auswählen'),''))
  for(const group of base.children)compare.append(group.cloneNode(true))
  for(const side of [a,b]){
    const value=initial.get(side.query)
    if(Object.hasOwn(catalog,value))side.select.value=value
    for(const [slot,options] of Object.entries(outfit(side)?.slots||{})){
      const id=initial.get(side.prefix+slot)
      if(Object.hasOwn(options,id))side.picks[slot]=id
    }
    side.select.onchange=()=>{
      side.picks={}
      display()
    }
  }
  get('swap').textContent=t('Swap outfits','Rüstungen tauschen')
  get('clear-b').textContent=t('End comparison','Vergleich beenden')
  get('clear-parts').textContent=t('Remove upgrades','Verbesserungen entfernen')
  get('swap').onclick=()=>{
    const key=base.value, picks=a.picks
    base.value=compare.value
    a.picks=b.picks
    compare.value=key
    b.picks=picks
    display()
  }
  get('clear-b').onclick=()=>{
    compare.value=''
    b.picks={}
    display()
    compare.focus()
  }
  get('clear-parts').onclick=()=>{
    a.picks={}
    b.picks={}
    display()
    upgrade.querySelector('summary').focus()
  }

  function buildParts(){
    const area=upgrade.querySelector('.part-options')
    area.replaceChildren()
    for(const side of active()){
      if(!outfit(side).slots)continue
      const group=el('div','')
      if(both())group.append(el('p',side.id.toUpperCase()+' · '+title(side)))
      for(const [slot,options] of Object.entries(outfit(side).slots)){
        const label=el('label',slots[slot])
        const choice=el('select','')
        choice.name=side.prefix+slot
        choice.add(new Option(t('Base','Grundausstattung'),''))
        for(const [id,part] of Object.entries(options)){
          choice.add(new Option(t(part.en,part.de),id))
        }
        choice.value=side.picks[slot]||''
        choice.onchange=()=>{
          if(choice.value)side.picks[slot]=choice.value
          else delete side.picks[slot]
          update()
        }
        label.append(choice)
        group.append(label)
      }
      area.append(group)
    }
    upgrade.hidden=!area.childElementCount
  }

  function totals(side){
    const data=outfit(side)
    const result=Object.fromEntries(data.stats.map(([name,,amount])=>[name,amount]))
    for(const [slot,id] of Object.entries(side.picks)){
      data.slots[slot][id].bonus.forEach((value,i)=>result[data.stats[i][0]]+=value)
    }
    return result
  }

  function protection(){
    const left=totals(a),right=both()?totals(b):{}
    const stats=get('protection')
    const rows=labels.filter(([k])=>left[k]||right[k])
    stats.replaceChildren()
    if(!rows.length){
      stats.append(el('p',t('No protection or bonuses.','Kein Schutz und keine Boni.')))
      return
    }
    if(!both()){
      const list=el('dl','')
      for(const [name,deName] of rows){
        const row=el('div','')
        row.append(el('dt',t(name,deName)),el('dd',left[name]))
        list.append(row)
      }
      stats.append(el('h2',t('Protection and bonuses','Schutz und Boni')),list)
      return
    }
    const grid=el('table','')
    const header=grid.createTHead().insertRow()
    for(const text of [t('Protection','Schutz'),'A','B',t('Change','Differenz')]){
      const cell=el('th',text)
      cell.scope='col'
      header.append(cell)
    }
    const body=grid.createTBody()
    for(const [name,deName] of rows){
      const x=left[name]||0,y=right[name]||0,diff=y-x
      const row=body.insertRow(),label=el('th',t(name,deName))
      label.scope='row'
      row.append(label,el('td',x),el('td',y),el('td',diff>0?'+'+diff:diff<0?'−'+Math.abs(diff):'=',diff>0?'gain':diff<0?'loss':'even'))
    }
    grid.createCaption().textContent=t('Change from A to B','Änderung von A zu B')
    stats.append(grid)
  }

  function update(){
    const url=new URL(location.href)
    const put=(key,value)=>value?url.searchParams.set(key,value):url.searchParams.delete(key)
    for(const side of [a,b]){
      put(side.query,side.select.value)
      for(const slot of Object.keys(slots))put(side.prefix+slot,side.picks[slot])
    }
    put('turn',angle||'')
    if(url.href!==location.href)history.replaceState(null,'',url)
    if(both()){
      const [left,right]=captions({key:base.value,picks:a.picks},{key:compare.value,picks:b.picks},title(a),title(b))
      get('name-a').textContent='A · '+left
      get('name-b').textContent='B · '+right
    }
    const count=active().reduce((sum,side)=>sum+Object.keys(side.picks).length,0)
    upgrade.querySelector('summary').textContent=t('Armor upgrades','Rüstungsverbesserungen')+(count?' ('+count+')':'')
    get('clear-parts').hidden=!count
    const custom=get('custom')
    const equipped=url.searchParams.get('melee')||url.searchParams.get('ranged')
    custom.hidden=!count&&!equipped
    custom.textContent=count?t('The stats include upgrades. Switch to 3D to see them on the hero.','Die Werte enthalten Verbesserungen. Am Helden siehst du sie in der 3D-Ansicht.'):t('Weapons appear in 3D.','Waffen siehst du in 3D.')
    get('benefit').textContent=!get('files')?t('Try weapons, poses and armor upgrades in 3D.','Probiere Waffen, Haltungen und Rüstungsverbesserungen in 3D aus.'):
      both()?t('Connect your copy of Gothic 1 Remake to compare both sets of upgrades in 3D.','Verbinde deine Spielinstallation, um beide Rüstungen mit ihren Verbesserungen in 3D zu vergleichen.'):
      t('Try weapons, stances and armor upgrades with your copy of Gothic 1 Remake.','Probiere Waffen, Haltungen und Rüstungsverbesserungen mit deiner Spielinstallation aus.')
    protection()
    links()
  }

  function display(){
    table.classList.toggle('paired',both())
    get('second').hidden=get('name-a').hidden=get('item-b').hidden=!both()
    get('gallery').querySelector('.compare-actions').hidden=!both()
    get('choose2').textContent=(both()?'A · ':'')+t('Outfit','Ausrüstung')
    get('compare-label').textContent=both()?'B · '+t('Outfit','Ausrüstung'):t('Compare with','Vergleichen mit')
    for(const side of active()){
      const link=get('item-'+side.id)
      link.href=t('../items/','../de/items/')+side.select.selectedOptions[0].dataset.slug.slice(5)+'/'
      link.textContent=t('View item','Zum Gegenstand')
      link.setAttribute('aria-label',link.textContent+' · '+title(side))
    }
    buildParts()
    setSplit(split)
    rotate(angle)
    update()
  }

  let angle=Number(initial.get('turn')),drag=null,pan=0,zoomed=false
  if(!Number.isInteger(angle)||angle<0||angle>7)angle=0
  function rotate(index){
    angle=((index%8)+8)%8
    for(const side of active()){
      const img=side===a?first:second
      const src='looks/'+side.select.value+'-'+angle+'.webp'
      if(img.getAttribute('src')!==src)img.src=src
      img.alt=title(side)+', '+(angle*45)+'°'
    }
    get('center').textContent=angle?t('Front','Vorne'):t('Back','Hinten')
    if(!drag)rememberTurn()
  }
  function rememberTurn(){
    const url=new URL(location.href)
    if(angle)url.searchParams.set('turn',angle)
    else url.searchParams.delete('turn')
    if(url.href!==location.href)history.replaceState(null,'',url)
    links()
  }
  function move(value){
    const limit=Math.max(0,(first.offsetHeight-first.parentElement.clientHeight)/2)
    pan=Math.max(-limit,Math.min(limit,value))
    table.style.setProperty('--shift',pan+'px')
  }
  function zoom(active,focus=.27){
    zoomed=active
    table.classList.toggle('zoomed',active)
    get('zoom').textContent=active?t('Zoom out','Verkleinern'):t('Zoom in','Vergrößern')
    get('zoom').setAttribute('aria-pressed',String(active))
    move(active?(.5-focus)*first.offsetHeight:0)
  }
  get('prev').onclick=()=>rotate(angle-1)
  get('next').onclick=()=>rotate(angle+1)
  get('center').onclick=()=>rotate(angle?0:4)
  get('zoom').onclick=()=>zoom(!zoomed)
  const expand=get('expand')
  if(document.fullscreenEnabled){
    expand.hidden=false
    const fullscreen=()=>{
      expand.title=document.fullscreenElement===table?t('Exit full screen','Vollbild beenden'):t('Full screen','Vollbild')
      expand.setAttribute('aria-label',expand.title)
    }
    fullscreen()
    document.addEventListener('fullscreenchange',fullscreen)
    expand.onclick=async()=>{
      try{
        if(document.fullscreenElement===table)await document.exitFullscreen()
        else await table.requestFullscreen()
        first.focus({preventScroll:true})
      }catch{expand.hidden=!document.fullscreenElement}
    }
  }
  new ResizeObserver(()=>move(pan)).observe(first)
  for(const img of [first,second]){
    img.onkeydown=e=>{
      switch(e.key){
        case 'ArrowLeft':rotate(angle-1);break
        case 'ArrowRight':rotate(angle+1);break
        case 'ArrowUp':if(!zoomed)return;move(pan+55);break
        case 'ArrowDown':if(!zoomed)return;move(pan-55);break
        case 'Home':rotate(0);zoom(false);break
        case '+':case '=':zoom(true);break
        case '-':zoom(false);break
        default:return
      }
      e.preventDefault()
    }
    img.ondblclick=e=>{
      const rect=img.getBoundingClientRect()
      zoom(!zoomed,(e.clientY-rect.top)/rect.height)
    }
    img.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      img.setPointerCapture(e.pointerId)
      drag={x:e.clientX,y:e.clientY,a:angle,p:pan}
    }
    img.onlostpointercapture=()=>{drag=null;rememberTurn()}
    img.onpointermove=e=>{
      if(!drag||!img.hasPointerCapture(e.pointerId))return
      const n=drag.a+Math.round((e.clientX-drag.x)/Math.max(28,img.parentElement.clientWidth/10))
      if(n%8!==angle)rotate(n)
      if(zoomed)move(drag.p+e.clientY-drag.y)
    }
  }
  display()
  const entry=side=>({key:side.select.value,picks:{...side.picks}})
  return {
    captions,
    split:()=>split,
    setSplit,
    primary:()=>entry(a),
    secondary:()=>entry(b),
    show(left,right=entry(b)){
      for(const [side,data] of [[a,left],[b,right]]){
        side.select.value=data.key
        side.picks={...data.picks}
      }
      display()
    }
  }
}
