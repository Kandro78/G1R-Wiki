'use strict'
;(()=>{
  const t=(en,ger)=>de?ger:en
  const picker=get('base'),pic=get('portrait'),folder=get('folder'),manual=get('manual'),loading=get('loading')
  const lang=get('lang'),planner=get('planner'),gallery=get('gallery'),interactive=get('interactive')
  if(de){
    for(const [id,label] of Object.entries({
      title:'Rüstungsansicht',planner:'Ausrüstungsplaner',lang:'EN',choose2:'Ausrüstung',center:'Vorne',zoom:'Vergrößern',
      hint2:'Zum Drehen ziehen oder die Pfeiltasten benutzen.',heading:'Interaktive 3D-Ansicht',
      custom:'Hier siehst du die Grundrüstung. In 3D siehst du deine gewählte Ausrüstung.',
      benefit:'Mit deiner Installation von Gothic 1 Remake kannst du Waffen, Haltungen und Rüstungsverbesserungen ausprobieren.',
      folder:'Spielordner auswählen',manual:'Drei Spieldateien auswählen',where:'Wo finde ich die Dateien?',
      steam:'Klicke in Steam mit der rechten Maustaste auf Gothic 1 Remake und wähle Verwalten > Lokale Dateien durchsuchen.',
      open:'Öffne',names:'Wähle diese drei Dateien zusammen aus.',
      privacy:'Die Dateien werden auf deinem Gerät gelesen. Es wird nichts aus deiner Installation hochgeladen.'
    }))get(id).textContent=label
    get('prev').setAttribute('aria-label','Nach links drehen')
    get('next').setAttribute('aria-label','Nach rechts drehen')
    get('brand').href='../de/'
    lang.hreflang='en'
  }
  document.title=get('title').textContent+' | G1R Wiki'
  for(const opt of picker.options)if(de)opt.textContent=opt.dataset.de
  for(const group of picker.children)group.label=get(group.dataset.source).label
  const current=new URL(location.href).searchParams.get('armor')
  if([...picker.options].some(o=>o.value===current))picker.value=current
  let angle=0,pan=0,drag=null
  function rotate(index){
    angle=(index+8)%8
    pic.src='looks/'+picker.value+'-'+angle+'.webp'
    pic.alt=picker.selectedOptions[0].textContent+', '+(angle*45)+'°'
  }
  function zoom(active){
    pan=0
    pic.style.removeProperty('--pan')
    pic.classList.toggle('zoomed',active)
    get('zoom').textContent=active?t('Zoom out','Verkleinern'):t('Zoom in','Vergrößern')
  }
  function links(){
    const other=new URL(location.href)
    if(de)other.searchParams.delete('lang')
    else other.searchParams.set('lang','de')
    lang.href=other.href
    const back=interactive.querySelector('a[href*="items/"]')
    if(gallery.hidden&&back){planner.href=back.href;return}
    const q=new URLSearchParams(location.search)
    const target=new URL(t('../items/#wardrobe','../de/items/#wardrobe'),location.href)
    target.searchParams.set('try',picker.selectedOptions[0].dataset.slug)
    const slots=['top','mid','bot','melee','ranged']
    for(const slot of slots)target.searchParams.set(slot,q.get(slot)||'')
    get('custom').hidden=!slots.some(s=>q.get(s))
    planner.href=target.href
  }
  function change(initial){
    const url=new URL(location.href)
    url.searchParams.set('armor',picker.value)
    if(!initial)for(const slot of ['top','mid','bot'])url.searchParams.delete(slot)
    history.replaceState(null,'',url)
    rotate(angle)
    links()
  }
  picker.onchange=()=>change(false)
  get('prev').onclick=()=>rotate(angle-1)
  get('next').onclick=()=>rotate(angle+1)
  get('center').onclick=()=>{rotate(0);zoom(false)}
  get('zoom').onclick=()=>zoom(!pic.classList.contains('zoomed'))
  pic.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
    e.preventDefault()
    rotate(e.key==='Home'?0:angle+(e.key==='ArrowRight'?1:-1))
  }
  pic.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    pic.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,a:angle,p:pan}
  }
  pic.onlostpointercapture=()=>drag=null
  pic.onpointermove=e=>{
    if(!drag||!pic.hasPointerCapture(e.pointerId))return
    const n=drag.a+Math.round((e.clientX-drag.x)/Math.max(28,pic.clientWidth/10))
    if(n%8!==angle)rotate(n%8)
    if(pic.classList.contains('zoomed')){
      pan=Math.max(pic.parentElement.clientHeight-pic.clientHeight,Math.min(0,drag.p+e.clientY-drag.y))
      pic.style.setProperty('--pan',pan+'px')
    }
  }
  change(true)
  for(const a of [planner,lang]){
    a.addEventListener('focus',links)
    a.addEventListener('pointerdown',links)
    a.addEventListener('click',links)
  }
  const names=['utoc','pak','ucas']
  function status(msg){loading.hidden=false;loading.textContent=msg}
  function missing(){
    status(t('Select all three G1R-Windows files in the Paks folder.','Wähle alle drei G1R-Windows-Dateien im Ordner Paks aus.'))
    get('help').open=true
  }
  function connect(files){
    const worker=new Worker('worker.js',{type:'module'})
    const pending=new Map()
    let sequence=0
    function request(data){
      return new Promise((resolve,reject)=>{
        const id=++sequence
        pending.set(id,{resolve,reject})
        worker.postMessage({id,...data})
      })
    }
    const progress={
      runtime:t('Loading the 3D viewer…','3D-Ansicht wird geladen…'),
      index:t('Reading the local file index…','Lokales Dateiverzeichnis wird gelesen…'),
      light:t('Preparing lighting and armor…','Beleuchtung und Ausrüstung werden vorbereitet…')
    }
    worker.onmessage=({data})=>{
      if(data.step){status(progress[data.step]);return}
      const item=pending.get(data.id)
      pending.delete(data.id)
      if(data.error)item.reject(Error('Game data unavailable'))
      else item.resolve(data.bytes)
    }
    worker.onerror=()=>{
      for(const item of pending.values())item.reject(Error('Reader unavailable'))
      pending.clear()
    }
    window.HeroFiles={read:path=>request({path}),stop:()=>worker.terminate()}
    return request({files})
  }
  async function begin(all){
    const files={}
    for(const ext of names){
      const f=all.find(f=>f.name.toLowerCase()==='g1r-windows.'+ext)
      if(!f?.size)return missing()
      files[ext]=f
    }
    if(!canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false})?.getExtension('WEBGL_compressed_texture_s3tc')){
      status(t('3D requires WebGL 2 and S3TC. You can still rotate the armor here.','3D benötigt WebGL 2 und S3TC. Du kannst die Rüstung hier weiterhin drehen.'))
      return
    }
    folder.disabled=manual.disabled=picker.disabled=true
    status(t('Starting 3D…','3D-Ansicht startet…'))
    try{
      await connect(files)
      interactive.classList.add('starting')
      interactive.hidden=false
      if(!await inspectHero())throw Error('First model unavailable')
      gallery.hidden=true
      interactive.classList.remove('starting')
      links()
      window.scrollTo(0,0)
      canvas.focus({preventScroll:true})
    }catch(error){
      console.error(error)
      window.HeroFiles?.stop()
      interactive.hidden=true
      status(t('Could not load this game version. Check the files and reload to try again.','Diese Spielversion konnte nicht geladen werden. Prüfe die Dateien und lade die Seite neu.'))
      picker.disabled=false
      if(!interactive.classList.contains('starting'))folder.disabled=manual.disabled=false
      else{
        folder.hidden=true
        manual.disabled=false
        manual.textContent=t('Reload viewer','Ansicht neu laden')
        manual.onclick=()=>location.reload()
      }
    }
  }
  manual.onclick=()=>get('files').click()
  get('files').onchange=e=>{
    const files=Array.from(e.target.files)
    e.target.value=''
    begin(files)
  }
  folder.hidden=typeof window.showDirectoryPicker!=='function'
  folder.onclick=async()=>{
    try{
      let dir=await window.showDirectoryPicker({mode:'read'})
      const path=['gothic 1 remake','g1r','content','paks']
      const start=Math.max(0,path.indexOf(dir.name.toLowerCase()))
      for(const name of ['G1R','Content','Paks'].slice(start))dir=await dir.getDirectoryHandle(name)
      const files=await Promise.all(names.map(async ext=>(await dir.getFileHandle('G1R-Windows.'+ext)).getFile()))
      await begin(files)
    }catch(error){if(error.name!=='AbortError')missing()}
  }
})()
