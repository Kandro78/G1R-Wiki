'use strict'
const Weapons=(()=>{
  const fields={}
  const radios={}
  let preferred='melee'
  function selected(){
    return {melee:fields.melee?.value||'',ranged:fields.ranged?.value||''}
  }

  function active(){
    const picks=selected()
    if(picks[preferred])return preferred
    return picks.melee?'melee':picks.ranged?'ranged':''
  }

  function update(url,stance){
    if(!fields.melee)return
    const picks=selected()
    const hand=active()
    const ready=stance==='ready'
    if(ready&&hand)preferred=hand
    document.getElementById('in-hand').hidden=!(ready&&picks.melee&&picks.ranged)
    document.getElementById('empty-hand').hidden=!ready||!!hand
    for(const [slot,slug] of Object.entries(picks)){
      radios[slot].checked=slot===hand
      if(slug)url.searchParams.set(slot,slug)
      else url.searchParams.delete(slot)
    }
    if(ready&&hand==='ranged')url.searchParams.set('hand','ranged')
    else url.searchParams.delete('hand')
  }

  async function init(de,refresh){
    const t=(en,ger)=>de?ger:en
    const params=new URLSearchParams(location.search)
    if(params.get('hand')==='ranged')preferred='ranged'
    const group=document.createElement('fieldset')
    group.id='weapons'
    const legend=document.createElement('legend')
    legend.textContent=t('Weapons','Waffen')
    const status=document.createElement('div')
    status.setAttribute('role','status')
    group.append(legend)
    document.getElementById('pose').after(group)
    let catalog
    try{
      const response=await fetch('weapons.json')
      if(!response.ok)throw Error(response.status)
      catalog=Object.entries(await response.json())
    }catch(error){
      console.warn('Weapon data unavailable',error)
      status.textContent=t('Weapon list unavailable.','Waffenliste nicht verfügbar.')
      group.append(status)
      return
    }

    const toggle=document.createElement('div')
    toggle.id='in-hand'
    toggle.hidden=true
    toggle.setAttribute('role','radiogroup')
    toggle.textContent=t('In hand','In der Hand')
    toggle.setAttribute('aria-label',toggle.textContent)
    const prompt=document.createElement('div')
    prompt.id='empty-hand'
    prompt.hidden=true
    prompt.textContent=t('Choose a weapon for him to hold.','Wähle eine Waffe, die der Held halten soll.')
    group.append(toggle,prompt)
    const names={
      '1h':t('One-handed weapons','Einhandwaffen'),
      '2h':t('Two-handed weapons','Zweihandwaffen'),
      bow:t('Bows','Bögen'),
      crossbow:t('Crossbows','Armbrüste')
    }
    const compare=new Intl.Collator(de?'de':'en',{numeric:true}).compare
    for(const [slot,kinds] of Object.entries({melee:['1h','2h'],ranged:['bow','crossbow']})){
      const label=document.createElement('label')
      label.textContent=slot==='melee'?t('Melee','Nahkampf'):t('Ranged','Fernkampf')
      const option=document.createElement('label')
      const radio=document.createElement('input')
      radio.type='radio'
      radio.name='hand'
      radio.value=slot
      radios[slot]=radio
      option.append(radio,label.textContent)
      toggle.append(option)
      const field=document.createElement('select')
      fields[slot]=field
      field.name=slot
      field.id='weapon-'+slot
      field.add(new Option(t('None','Keine'),''))
      for(const kind of kinds){
        const items=catalog.filter(([,item])=>item.slot===slot&&item.kind===kind)
          .map(([slug,item])=>({slug,name:de&&item.de||item.en}))
          .sort((a,b)=>compare(a.name,b.name))
        if(!items.length)continue
        const options=document.createElement('optgroup')
        options.label=names[kind]
        for(const {slug,name} of items)options.append(new Option(name,slug))
        field.append(options)
      }
      const requested=params.get(slot)
      if(requested&&Array.from(field.options).some(o=>o.value===requested))field.value=requested
      label.append(field)
      group.append(label)
    }
    group.append(status)
    let applied=selected()
    group.addEventListener('change',async event=>{
      group.disabled=true
      status.textContent=''
      const previous=preferred
      if(event.target.name==='hand')preferred=event.target.value
      let ready=false
      try{ready=await refresh()}
      catch(error){console.warn('Weapon preview unavailable',error)}
      if(ready)applied=selected()
      else{
        preferred=previous
        for(const [slot,slug] of Object.entries(applied))fields[slot].value=slug
        for(const [slot,radio] of Object.entries(radios))radio.checked=slot===active()
        status.textContent=t('Could not load this weapon. Your previous selection was restored.',
          'Die Waffe konnte nicht geladen werden. Deine vorherige Auswahl wurde wiederhergestellt.')
      }
      group.disabled=false
      if(!ready)group.dispatchEvent(new Event('weapons-reverted',{bubbles:true}))
    })
  }
  return {init,selected,active,update}
})()
