// Leave pre-existing progress at its original keys. Other journeys get their own
// prefix, including map notes. A new tab remembers the last selected journey.
window.RunStore=(()=>{
  'use strict'
  const registry='g1r.journeys', current='g1r.currentJourney', stem='g1r.journey.'
  const shared=new Set([registry,current,'g1r.appearance','g1r.safe'])
  const de=document.documentElement.lang==='de', t=(en,ger)=>de?ger:en
  const label=t('First playthrough','Erster Durchgang')
  const valid=id=>typeof id==='string' && /^(?:main|[a-z0-9]{8,26})$/.test(id)
  function readList(){
    const saved=JSON.parse(localStorage.getItem(registry)||'{}')
    const list=new Map([['main',label]])
    for(const [id,name] of Object.entries(saved||{})){
      if (valid(id) && typeof name==='string' && name.trim()) list.set(id,name.slice(0,40))
    }
    return list
  }
  let list=new Map([['main',label]]),id='main'
  try {
    list=readList()
    const active=sessionStorage.getItem(current)||localStorage.getItem(current)
    if(list.has(active))id=active
    sessionStorage.setItem(current,id)
  } catch{}
  const prefix=n=>n==='main'?'':stem+n+'.'
  const own=k=>k.startsWith('g1r.') && !shared.has(k) && !k.startsWith(stem)
  function scoped(area){
    const key=k=>own(k)?prefix(id)+k:k
    return {
      getItem:k=>window[area].getItem(key(k)),
      setItem:(k,v)=>window[area].setItem(key(k),v),
      removeItem:k=>window[area].removeItem(key(k))
    }
  }
  const local=scoped('localStorage'),session=scoped('sessionStorage')
  function status(p,save){
    if (!p || p.parent!=='quests') return ''
    let checked=false
    try { checked=local.getItem('g1r.done.'+p.slug)==='true' }catch{}
    const state=save?.questStates?.[p.slug]
    if (state==='Succeeded'||save?.completed?.includes?.(p.slug)) return t('Completed in save','Im Spiel abgeschlossen')
    if (state==='Failed'||save?.failed?.includes?.(p.slug)) return t('Failed in save','Im Spiel gescheitert')
    if (state==='Running')return t('Active in save','Im Spiel aktiv')
    if(checked)return t('Checked off','Abgehakt')
    return state==='Available'?t('Available in save','Im Spiel verfügbar'):''
  }
  function mount(p,art){
    const currentLink=art.querySelector('a[href$="#tools"]')
    if(currentLink && !currentLink.querySelector('.journey-name') && (list.size>1||list.get(id)!==label)){
      const name=document.createElement('span')
      name.className='journey-name'
      name.textContent=' · '+list.get(id)
      currentLink.append(name)
    }
    if(p.parent==='items' && (p.isGear||p.info.Category==='Armor') && !art.querySelector('.outfit-links')){
      const actions=art.querySelector('.item-actions')||art.querySelector('.item-summary')
      const action=p.hasArmorPhoto?t('View on hero','Am Helden ansehen'):t('Plan equipment','Ausrüstung planen')
      const a=makeLink(action,'try','wardrobe')
      const links=document.createElement('span')
      links.className='outfit-links'
      links.append(a)
      if (p.isGear)links.append(makeLink(t('Find upgrades','Bessere Ausrüstung'),'from','upgrades'))
      if(actions?.matches('.item-actions')){
        const row=document.createElement('div')
        row.className='outfit-tools'
        actions.before(row)
        row.append(actions,links)
      }
      else if(actions)actions.after(links)
    }
    function makeLink(text,param,hash){
      const a=document.createElement('a')
      a.href=(de?'de/':'')+'items/?'+param+'='+encodeURIComponent(p.slug)+'#'+hash
      a.textContent=text
      return a
    }
    const host=art.querySelector('#tools .tools-heading')
    if(!host||p.slug!=='main'||art.querySelector('#journeys'))return
    const make=(tag,txt,cls)=>{
      const el=document.createElement(tag)
      if(txt)el.textContent=txt
      if(cls)el.className=cls
      return el
    }
    const box=make('details',null,'journey-editor')
    box.id='journeys'
    const title=make('summary',list.size===1&&list.get(id)===label?t('Manage playthroughs','Durchgänge verwalten'):t('Playthrough','Durchgang')+' · '+list.get(id))
    const row=make('div',null,'journey-row'), choice=make('select'), change=make('button',t('Switch','Wechseln'))
    choice.setAttribute('aria-label',t('Select a playthrough','Durchgang wählen'))
    for(const [k,v] of list)choice.add(new Option(v,k))
    choice.value=id
    change.type='button'
    change.disabled=true
    choice.onchange=()=>change.disabled=choice.value===id
    row.append(choice,change)
    const form=make('form',null,'journey-row')
    const name=make('input'),action=make('select'),create=make('button',t('Create','Erstellen'))
    name.placeholder=t('Name this playthrough','Durchgang benennen')
    name.setAttribute('aria-label',name.placeholder)
    name.maxLength=40
    name.required=true
    action.setAttribute('aria-label',t('Action','Aktion'))
    for(const [k,txt] of [['new',t('Start fresh','Neu anfangen')],['copy',t('Copy current progress','Fortschritt kopieren')],['rename',t('Rename current','Aktuellen umbenennen')]]) action.add(new Option(txt,k))
    action.onchange=()=>{create.textContent=action.value==='rename'?t('Rename','Umbenennen'):t('Create','Erstellen')}
    form.append(action,name,create)
    const msg=make('output')
    msg.setAttribute('aria-live','polite')
    box.append(title,row,form,make('p',t('Each playthrough keeps its own checklists, bookmarks, map notes and plans in this browser. Copy your progress before choosing a camp. Save previews stay in this tab and are never copied.','Jeder Durchgang hat eigene Checklisten, Lesezeichen, Kartennotizen und Pläne in diesem Browser. Kopiere deinen Fortschritt vor der Lagerwahl. Spielstandvorschauen bleiben in diesem Tab und werden nie kopiert.'),'tool-hint'),msg)
    if(list.size===1)row.hidden=true
    function activate(next){
      if(!readList().has(next))throw Error()
      localStorage.setItem(current,next)
      sessionStorage.setItem(current,next)
      location.replace(new URL('#journeys',location.href))
      location.reload()
    }
    const failed=()=>msg.textContent=t('Could not save this playthrough. Check the browser’s storage settings.','Speichern fehlgeschlagen. Prüfe die Speichereinstellungen des Browsers.')
    change.onclick=()=>{try{activate(choice.value)}catch{failed()}}
    form.onsubmit=e=>{
      e.preventDefault()
      const title=name.value.trim()
      const added=[]
      let recorded=false
      try{
        const all=readList()
        if(!title||[...all.values()].some(n=>n.toLowerCase()===title.toLowerCase())){
          msg.textContent=t('Choose a different name.','Wähle einen anderen Namen.')
          return
        }
        let next=id
        if(action.value!=='rename'){
          do{next=Date.now().toString(36)+Math.random().toString(36).slice(2,8)}while(all.has(next))
          // Never copy raw files or tab-scoped inventory data. Retain the chapter limit.
          const src=prefix(id)
          for(const k of Object.keys(localStorage)){
            const bare=k.slice(src.length)
            if(!k.startsWith(src)||!own(bare)||action.value!=='copy'&&bare!=='g1r.chapter')continue
            const key=prefix(next)+bare
            localStorage.setItem(key,localStorage.getItem(k))
            added.push(key)
          }
        }
        all.set(next,title)
        localStorage.setItem(registry,JSON.stringify(Object.fromEntries(all)))
        recorded=true
        activate(next)
      }catch{
        if(!recorded)for(const k of added){try{localStorage.removeItem(k)}catch{}}
        failed()
      }
    }
    const nav=make('nav',null,'journey-links')
    nav.setAttribute('aria-label',t('Player tools','Spielhilfen'))
    const prefixUrl=de?'de/':''
    for(const [path,name] of [
      ['quests/#chapter-checks',t('Before leaving a chapter','Vor dem Kapitelwechsel')],
      ['crafting/#shopping',t('Shopping list','Einkaufsliste')],
      ['items/#upgrades',t('Find upgrades','Bessere Ausrüstung')],
      ['items/#wardrobe',t('Equipment planner','Ausrüstungsplaner')],
      [null,t('Quest map','Questkarte')]
    ]){
      const a=make('a',name)
      a.href=path?prefixUrl+path:'map.html?'+(de?'lang=de&':'')+'objectives=1'
      nav.append(a)
    }
    host.after(nav,box)
    if(location.hash==='#journeys'){
      box.open=true
      requestAnimationFrame(()=>box.scrollIntoView())
    }
  }
  return {local,session,mount,status,id}
})()
