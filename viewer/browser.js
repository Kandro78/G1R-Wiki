'use strict'
;(()=>{
  const t=(en,ger)=>de?ger:en
  const picker=get('base'),folder=get('folder'),manual=get('manual'),loading=get('loading')
  const lang=get('lang'),planner=get('planner'),gallery=get('gallery'),interactive=get('interactive')
  if(de){
    for(const [id,label] of Object.entries({
      title:'Rüstungsansicht',planner:'Ausrüstungsplaner',lang:'EN',choose2:'Ausrüstung',center:'Vorne',zoom:'Vergrößern',
      heading:'Interaktive 3D-Ansicht',
      folder:'Spielordner auswählen',manual:'Drei Spieldateien auswählen',where:'Wo finde ich die Dateien?',
      steam:'Klicke in Steam mit der rechten Maustaste auf Gothic 1 Remake und wähle Verwalten > Lokale Dateien durchsuchen.',
      open:'Öffne',names:'Wähle diese drei Dateien zusammen aus.',
      privacy:'Die Dateien werden auf deinem Gerät gelesen. Es wird nichts aus deiner Installation hochgeladen.'
    }))if(get(id))get(id).textContent=label
    get('prev').setAttribute('aria-label','Nach links drehen')
    get('next').setAttribute('aria-label','Nach rechts drehen')
    get('brand').href='../de/'
    lang.hreflang='en'
  }
  document.title=get('title').textContent+' | G1R Wiki'
  for(const opt of picker.options)if(de)opt.textContent=opt.dataset.de
  for(const group of picker.children)group.label=get(group.dataset.source).label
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
    planner.href=target.href
  }
  const outfits=initGallery(t,links)
  initOutfitPicker(t)
  const share=get('share'),address=get('address')
  const label=t('Copy link','Link kopieren')
  share.textContent=label
  let reset
  share.onclick=async()=>{
    // Only the URL is shared. Never include a path or a handle to game files.
    address.hidden=true
    clearTimeout(reset)
    try{
      await navigator.clipboard.writeText(location.href)
      share.textContent=t('Copied','Kopiert')
      reset=setTimeout(()=>share.textContent=label,1800)
    }catch{
      share.textContent=label
      address.value=location.href
      address.hidden=false
      address.focus()
      address.select()
    }
  }
  address.onblur=()=>address.hidden=true
  for(const a of [planner,lang]){
    a.addEventListener('focus',links)
    a.addEventListener('pointerdown',links)
    a.addEventListener('click',links)
  }
  async function enableComparison(wear,slide){
    const back=document.createElement('button'),swap=document.createElement('button')
    const split=document.createElement('button')
    const stage=canvas.parentElement
    const divider=makeDivider(stage,'divider-3d',t,value=>slide(value/100),outfits.setSplit)
    const tags=document.createElement('div')
    tags.className='split-tags'
    const left=document.createElement('span'),right=document.createElement('span')
    tags.append(left,right)
    stage.append(tags)
    const buttons=document.createElement('div')
    const resume=get('resume-3d'),error=get('resume-error'),choice=get('outfit')
    buttons.className='viewer-switch'
    back.textContent=t('Compare outfits','Rüstungen vergleichen')
    swap.id='switch-3d'
    back.id='show-gallery'
    split.id='split-3d'
    buttons.append(split,swap,back)
    get('look').after(buttons)
    get('loadouts').disabled=false
    gallery.querySelector('.connect').hidden=true
    const current=()=>({key:choice.value==='medium'?'guard':choice.value,picks:GuardParts.selected()})
    function labels(){
      const paired=!!outfits.secondary().key
      const sliding=paired&&outfits.split()!==null
      const custom=Object.keys(GuardParts.selected()).length>0
      split.hidden=!paired&&!custom
      split.setAttribute('aria-pressed',String(sliding))
      split.textContent=!paired?t('Compare with base armor','Mit Grundrüstung vergleichen'):
        sliding?t('Show A only','Nur A anzeigen'):t('Split view','Geteilte Ansicht')
      swap.hidden=!paired||choice.value==='medium'
      const nextName=get('compare').selectedOptions[0].textContent
      swap.textContent=t('Switch to ','Wechseln zu ')+nextName
      if(choice.value===outfits.secondary().key)swap.textContent=t('Swap upgrades','Verbesserungen tauschen')
      if(sliding)swap.textContent=t('Swap sides','Seiten tauschen')
      if(sliding&&gallery.hidden){
        const [nameA,nameB]=outfits.captions({key:choice.value,picks:GuardParts.selected()},
          outfits.secondary(),choice.selectedOptions[0].textContent,nextName)
        left.textContent='A · '+nameA
        right.textContent='B · '+nameB
      }
      resume.textContent=paired?(sliding?t('Compare in 3D','In 3D vergleichen'):t('View A in 3D','A in 3D ansehen')):t('Return to 3D','Zurück zur 3D-Ansicht')
      resume.hidden=false
      links()
    }
    async function setComparison(value){
      const primary={key:choice.value,picks:GuardParts.selected()}
      let secondary=outfits.secondary()
      if(!secondary.key)secondary={key:primary.key,picks:{}}
      if(!await wear(primary,value===null?null:secondary))return false
      if(!outfits.secondary().key)outfits.show(primary,secondary)
      outfits.setSplit(value)
      divider.show(value!==null,value)
      labels()
      return true
    }
    split.onclick=()=>{
      if(!choice.disabled)setComparison(outfits.split()===null?50:null)
    }
    // Keep using the same worker, lights, camera and WebGL canvas.
    back.onclick=()=>{
      if(choice.disabled)return
      interactive.hidden=true
      gallery.hidden=false
      outfits.show(current())
      labels()
      window.scrollTo(0,0)
      picker.focus({preventScroll:true})
    }
    swap.onclick=async()=>{
      if(choice.disabled)return
      const previous=current(),next=outfits.secondary()
      if(!next.key)return
      if(await wear(next,outfits.split()===null?null:previous)){
        outfits.show(next,previous)
        labels()
      }
    }
    gallery.addEventListener('change',labels)
    get('clear-b').addEventListener('click',labels)
    get('swap').addEventListener('click',labels)
    new MutationObserver(()=>{
      back.disabled=swap.disabled=split.disabled=choice.disabled
      if(!choice.disabled&&gallery.hidden)labels()
    }).observe(choice,{attributes:true,attributeFilter:['disabled']})
    resume.onclick=async()=>{
      get('loadouts').disabled=resume.disabled=true
      error.hidden=true
      interactive.classList.add('starting')
      interactive.hidden=false
      try{
        const value=outfits.split()
        if(!await wear(outfits.primary(),value===null?null:outfits.secondary())){
          interactive.hidden=true
          error.textContent=t('Could not load this outfit. Try another selection.','Diese Rüstung konnte nicht geladen werden. Wähle eine andere.')
          error.hidden=false
          return
        }
        gallery.hidden=true
        divider.show(value!==null,value)
        labels()
        window.scrollTo(0,0)
      }finally{
        interactive.classList.remove('starting')
        get('loadouts').disabled=resume.disabled=false
        if(gallery.hidden)canvas.focus({preventScroll:true})
        else links()
      }
    }
    if(outfits.split()!==null&&!await setComparison(outfits.split())){
      outfits.setSplit(null)
    }
    labels()
  }
  async function launch(){
    interactive.classList.add('starting')
    interactive.hidden=false
    let wear,slide
    if(!await inspectHero((fn,move)=>{wear=fn;slide=move}))throw Error('First model unavailable')
    gallery.hidden=true
    interactive.classList.remove('starting')
    await enableComparison(wear,slide)
    window.scrollTo(0,0)
    canvas.focus({preventScroll:true})
  }
  function status(msg){loading.hidden=false;loading.textContent=msg}
  const names=['utoc','pak','ucas']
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
    folder.disabled=manual.disabled=get('loadouts').disabled=true
    status(t('Starting 3D…','3D-Ansicht startet…'))
    try{
      await connect(files)
      await launch()
    }catch(error){
      console.error(error)
      window.HeroFiles?.stop()
      interactive.hidden=true
      status(t('Could not load this game version. Check the files and reload to try again.','Diese Spielversion konnte nicht geladen werden. Prüfe die Dateien und lade die Seite neu.'))
      get('loadouts').disabled=false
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
