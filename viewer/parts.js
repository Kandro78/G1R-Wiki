'use strict'
const GuardParts=(()=>{
  const group=document.createElement('fieldset')
  const planner=document.createElement('a')
  const note=document.createElement('p')
  const sameLook=document.createElement('p')
  const clear=document.createElement('button')
  const choices=new Map()
  let catalog,language,onChange,current,fields,stats,revision=0
  const t=(en,de)=>language==='de'?de:en
  const selected=()=>({...choices.get(current)})

  function element(tag,text){
    const node=document.createElement(tag)
    node.textContent=text
    return node
  }

  async function loadIcon(key,field,id){
    const {icon,slot,input}=field
    icon.removeAttribute('src')
    if(!id)return
    try{
      const response=new Response(await window.HeroFiles.read('icons/'+key+'/'+slot+'/'+id),{headers:{'Content-Type':'image/png'}})
      if(!response.ok)return
      const reader=new FileReader()
      reader.onload=()=>{if(input.value===id)icon.src=reader.result}
      reader.readAsDataURL(await response.blob())
    }catch{/* The planner still works if an icon is unavailable. */}
  }

  function build(armor,picks){
    const names={top:t('Torso','Oberkörper'),mid:t('Waist','Hüfte'),bot:t('Legs','Beine')}
    group.replaceChildren(element('legend',t('Armor upgrades','Rüstungsanpassungen')))
    const list=element('dl','')
    list.setAttribute('aria-live','polite')
    stats=armor.stats.map(([en,de,base])=>{
      const name=t(en,de), output=element('dd',base)
      const row=element('div','')
      row.append(element('dt',name),output)
      list.append(row)
      return {name,base,output}
    })
    fields=Object.entries(armor.slots).map(([slot,options])=>{
      const label=element('label','')
      const input=document.createElement('select')
      const icon=new Image(44,44)
      icon.alt=''
      input.name=slot
      input.add(new Option(t('None','Keine'),''))
      for(const [id,part] of Object.entries(options)){
        const name=part[language]
        const option=new Option(name.replace(/^(.+) (II?)$/,'$2 · $1'),id)
        const bonus=part.bonus.map((v,i)=>v?stats[i].name+' +'+v:'').filter(Boolean)
        option.title=name+'\n'+bonus.join(' · ')
        input.add(option)
        if(id===picks[slot])input.value=id
      }
      label.append(icon,element('span',names[slot]),input)
      group.append(label)
      return {slot,input,icon,options}
    })
    const actions=element('div','')
    actions.append(planner,clear)
    group.append(list,sameLook,actions,note)
  }

  function update(key,statsOnly=true){
    if(!catalog)return
    const url=new URL(location.href)
    const armor=catalog.get(key)
    const picks=choices.get(key)||{}
    if(key!==current){
      revision++
      if(armor)build(armor,picks)
    }
    current=key
    group.hidden=!armor
    for(const slot of ['top','mid','bot']){
      if(picks[slot])url.searchParams.set(slot,picks[slot])
      else url.searchParams.delete(slot)
    }
    if(location.href!==url.href)history.replaceState(history.state,'',url)
    const link=new URL('../'+t('','de/')+'items/#wardrobe',location.href)
    const slug=armor?.slug||(key==='medium'?catalog.get('guard').slug:
      document.getElementById('outfit').selectedOptions[0].dataset.slug)
    link.searchParams.set('try',slug)
    for(const [slot,weapon] of Object.entries(Weapons.selected()))link.searchParams.set(slot,weapon)
    if(!armor){
      for(const slot of ['top','mid','bot'])link.searchParams.set(slot,'')
      planner.href=link.href
      document.getElementById('weapons').append(planner)
      return
    }
    const totals=stats.map(s=>s.base)
    for(const field of fields){
      const {slot,input,options}=field
      const id=input.value
      // An explicit empty slot overrides an upgrade saved in the planner.
      link.searchParams.set(slot,id)
      if(field.rendered!==id){
        field.rendered=id
        input.title=input.selectedOptions[0].title
        loadIcon(key,field,id)
      }
      if(id)options[id].bonus.forEach((v,i)=>totals[i]+=v)
    }
    planner.href=link.href
    clear.hidden=!Object.keys(picks).length
    sameLook.hidden=key!=='shadow'||picks.bot!=='L1'
    stats.forEach(({output,base},i)=>{
      output.textContent=totals[i]
      output.classList.toggle('improved',totals[i]>base)
    })
    note.hidden=!statsOnly||!Object.keys(picks).length
  }

  async function changed(){
    const key=current,token=++revision
    const picks={}
    for(const {slot,input} of fields)if(input.value)picks[slot]=input.value
    choices.set(key,picks)
    update(key,!onChange)
    if(!onChange)return
    let rendered=false
    try{rendered=await onChange(key,selected())}
    catch(error){console.warn('Armor preview unavailable',error)}
    if(token===revision&&key===current)note.hidden=!!rendered
  }

  async function init(de,callback){
    language=de?'de':'en'
    onChange=callback
    const params=new URLSearchParams(location.search)
    group.id='guard-parts'
    group.hidden=true
    try{
      const response=await fetch('parts.json')
      if(!response.ok)throw Error(response.status)
      catalog=new Map(Object.entries(await response.json()))
    }catch(error){
      console.warn('Armor data unavailable',error)
      return
    }
    const key=params.get('armor')
    if(catalog.has(key)){
      const picks={}
      for(const [slot,options] of Object.entries(catalog.get(key).slots)){
        const id=params.get(slot)
        if(Object.hasOwn(options,id))picks[slot]=id
      }
      choices.set(key,picks)
    }
    planner.textContent=t('Open in equipment planner','Im Ausrüstungsplaner öffnen')
    clear.type='button'
    clear.textContent=t('Remove upgrades','Alle entfernen')
    clear.onclick=()=>{
      for(const field of fields)field.input.value=''
      changed()
    }
    sameLook.textContent=t('These trousers and boots look the same as the base outfit.',
      'Hose und Stiefel sehen genauso aus wie bei der Grundausstattung.')
    note.textContent=t('Only the protection values and icons have updated. The preview still shows your previous selection.',
      'Nur die Schutzwerte und Symbole wurden aktualisiert. Die Vorschau zeigt weiterhin deine vorherige Auswahl.')
    group.addEventListener('change',changed)
    document.getElementById('pose').after(group)
  }
  // Two comparisons may use the same armor with different upgrades.
  // Rebuild its three controls even if the armor key has not changed.
  function apply(key,picks){
    if(!catalog?.has(key))return ()=>{}
    const previous=choices.get(key)
    const checked={}
    for(const [slot,options] of Object.entries(catalog.get(key).slots)){
      if(Object.hasOwn(options,picks[slot]))checked[slot]=picks[slot]
    }
    choices.set(key,checked)
    if(current===key)current=null
    return ()=>{
      if(previous)choices.set(key,previous)
      else choices.delete(key)
      if(current===key)current=null
    }
  }
  return {init,update,selected,apply}
})()
