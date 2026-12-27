'use strict'

// Keep names, categories and outfit changes tied to the two native selectors.
function initOutfitPicker(t){
  if(!window.HTMLDialogElement?.prototype.showModal||get('outfit-picker'))return
  const dialog=document.createElement('dialog')
  dialog.id='outfit-picker'
  dialog.setAttribute('aria-labelledby','outfit-heading')
  const bar=document.createElement('div')
  bar.className='outfit-toolbar'
  const heading=document.createElement('h2')
  heading.id='outfit-heading'
  const category=document.createElement('select')
  category.id='outfit-category'
  category.setAttribute('aria-label',t('Outfit category','Kategorie'))
  category.add(new Option(t('All categories','Alle Kategorien'),''))
  const grid=document.createElement('div')
  grid.className='outfit-grid'
  const close=document.createElement('button')
  close.type='button'
  close.textContent='×'
  close.setAttribute('aria-label',t('Close','Schließen'))
  close.onclick=()=>dialog.close()
  bar.append(heading,category,close)
  dialog.append(bar,grid)
  document.body.append(dialog)
  let target

  function choose(key){
    dialog.close()
    // Reselecting the current outfit must keep its individual upgrades.
    if(target.matches(':disabled')||target.value===key)return
    target.value=key
    target.dispatchEvent(new Event('change',{bubbles:true}))
  }

  function populate(){
    for(const group of get('base').children){
      const source=group.dataset.source
      category.add(new Option(group.label,source))
      for(const option of group.children){
        const button=document.createElement('button')
        button.type='button'
        button.dataset.outfit=option.value
        button.dataset.category=source
        const image=new Image()
        image.alt=''
        image.draggable=false
        image.loading='lazy'
        image.src='looks/'+option.value+'-0.webp'
        const name=document.createElement('span')
        name.textContent=option.textContent
        button.append(image,name)
        button.onclick=()=>choose(option.value)
        grid.append(button)
      }
    }
  }

  function show(select){
    if(select.matches(':disabled'))return
    target=select
    const side=select.id==='compare'?'B':'A'
    heading.textContent=select.id==='outfit'?t('Choose outfit','Ausrüstung wählen'):
      t('Choose outfit ','Ausrüstung wählen · ')+side
    if(!grid.childElementCount)populate()
    category.value=''
    for(const button of grid.children){
      button.hidden=false
      if(button.dataset.outfit===select.value)button.setAttribute('aria-current','true')
      else button.removeAttribute('aria-current')
    }
    dialog.showModal()
    const current=grid.querySelector('[aria-current]')||grid.firstElementChild
    current.focus({preventScroll:true})
    current.scrollIntoView({block:'center'})
  }

  category.onchange=()=>{
    for(const button of grid.children)button.hidden=!!category.value&&button.dataset.category!==category.value
    grid.scrollTop=0
  }
  grid.onkeydown=e=>{
    const items=[...grid.children].filter(button=>!button.hidden)
    const index=items.indexOf(e.target)
    if(index<0||e.altKey||e.ctrlKey||e.metaKey)return
    const columns=items.filter(item=>item.offsetTop===items[0].offsetTop).length
    const next={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index-columns,
      ArrowDown:index+columns,Home:0,End:items.length-1}[e.key]
    if(next===undefined)return
    e.preventDefault()
    items[next]?.focus()
  }
  dialog.onclick=e=>{
    if(e.target!==dialog)return
    const rect=dialog.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()
  }
  const selectors=[get('base'),get('compare')]
  if(get('choose').htmlFor==='outfit')selectors.push(get('outfit'))
  for(const select of selectors){
    const launch=document.createElement('button')
    launch.type='button'
    launch.id='browse-'+select.id
    launch.className='browse-outfits'
    launch.textContent=t('Browse','Bilder')
    launch.setAttribute('aria-haspopup','dialog')
    launch.setAttribute('aria-controls',dialog.id)
    launch.setAttribute('aria-label',select.id==='outfit'?t('Browse outfits','Rüstungsbilder anzeigen'):
      t('Browse outfits for ','Bilder für Ausrüstung ')+(select.id==='base'?'A':'B'))
    if(select.id==='outfit'){
      const sync=()=>{launch.disabled=select.disabled}
      new MutationObserver(sync).observe(select,{attributes:true,attributeFilter:['disabled']})
      sync()
    }
    launch.onclick=()=>show(select)
    select.labels[0].after(launch)
  }
}
