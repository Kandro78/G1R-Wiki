// Save previews are an observation in the current tab. Only explicit marks
// belong to a playthrough. Reuse the reader and stat-potion checklist keys.
;(() => {
  function records(pages,catalog,save,checked) {
    const inventory=new Map(), reading=new Set(Array.isArray(save?.extra?.books)?save.extra.books:[])
    const locks=Array.isArray(save?.locks)?new Set(save.locks.map(s=>String(s).toUpperCase())):null
    const books=new Set(catalog.books)
    if (Array.isArray(save?.inventory)) for (const entry of save.inventory) {
      if (entry?.slug && Number(entry.count)>0) inventory.set(entry.slug,(inventory.get(entry.slug)||0)+Number(entry.count))
    }
    return pages.filter(p=>p.parent==='items').map(p=>{
      const id=p.slug, held=inventory.get(id)||0, found=checked('found.'+id)
      const book=books.has(id), read=book && (reading.has(id)||checked('read.'+id))
      const bonus=/\(permanent\)/i.test(p.info.Effect||''), used=bonus && checked('bonus.'+id)
      const targets=catalog.locks[id]||[]
      const unrecorded=held && locks ? targets.filter(key=>!locks.has(key)).length : 0
      return {p,id,found,held,book,read,readInSave:reading.has(id),bonus,used,unrecorded,targets,
        known:!!(found||held||read||used),sources:catalog.sources[id]||[]}
    })
  }
  function mount(p,art,limit,de) {
    if (p.slug!=='main' && p.parent!=='items') return
    const name='completionist'
    const local=()=>window.RunStore?.local || localStorage
    const checked=key=>{try{return local().getItem('g1r.'+key)==='true'}catch{return false}}
    const t=(en,ger)=>de?ger:en
    const tr=s=>de&&window.DE?.[s]||s
    const title=p=>(de&&p.de||tr(p.title))+(p.dist?.[+de]?' · '+p.dist[+de]:'')
    const base=de?'de/':''
    const el=(tag,text='',cls='')=>{
      const node=document.createElement(tag)
      node.textContent=text
      if (cls) node.className=cls
      return node
    }
    const link=(href,text)=>{
      const a=el('a',text)
      a.href=href
      return a
    }
    const warning=el('output')
    warning.setAttribute('role','status')
    const mark=(key,text,desc,onchange)=>{
      const label=el('label','','collect-mark'), input=el('input')
      input.type='checkbox'
      input.checked=checked(key)
      input.dataset.mark=key
      if (desc) input.setAttribute('aria-label',text+' · '+desc)
      input.onchange=()=>{
        try {
          if (input.checked) local().setItem('g1r.'+key,'true')
          else local().removeItem('g1r.'+key)
          warning.textContent=''
        } catch {
          input.checked=!input.checked
          warning.textContent=t('Could not save your change in this browser.','Der Browser konnte die Änderung nicht speichern.')
          return
        }
        onchange?.(input)
      }
      label.append(input,' ',text)
      return label
    }
    const found=t('Found','Gefunden'), collection=t('Collection','Sammlung')
    if (p.parent==='items') {
      if (!checked(name) || art.querySelector('.collect-item')) return
      const tools=art.querySelector('.item-actions')||art.querySelector('.control')
      const box=el('span','','collect-item')
      box.append(mark('found.'+p.slug,found,title(p)),link((base||'./')+'#collection',collection),warning)
      tools?.append(box)
      return
    }
    const tools=art.querySelector('#tools'), catalog=window.WikiCollectData
    if (!tools || !catalog || tools.querySelector('#collection')) return
    const section=el('details'), summary=el('summary',t('Completionist mode','Sammelmodus'))
    section.id='collection'
    section.setAttribute('data-original','')
    const content=el('div'), prompt=el('p',t('Mark finds here or on item pages. Marks stay after a sale.','Markiere Funde hier oder auf den Gegenstandsseiten. Häkchen bleiben nach dem Verkauf erhalten.'),'tool-hint')
    const mode=mark(name,t('Track my collection in this playthrough','In diesem Durchgang Funde festhalten'),'',()=>refresh())
    section.append(summary,mode,warning,prompt,content)
    const before=tools.querySelector('#bonus')
    if (before) before.before(section)
    else tools.append(section)

    const pages=window.WIKI.pages, cmp=(a,b)=>a.localeCompare(b,de?'de':'en',{numeric:true})
    const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss').trim()
    const bar=el('div','','collect-filters'), overview=el('p','','collect-counts'), help=el('p','','tool-hint')
    const shield=checked('safe')||!!limit
    const areaName=i=>tr(catalog.areas[i]).replace(/^./,c=>c.toUpperCase())
    const control=(labelText,tag='select')=>{
      const label=el('label',labelText), field=el(tag)
      label.append(field)
      bar.append(label)
      return field
    }
    const category=control(t('Category','Kategorie'))
    const state=control(t('Progress','Fortschritt'))
    const region=control(t('Pickup region','Fundgebiet'))
    const find=control(t('Search','Suche'),'input')
    find.type='search'
    const options=(select,items)=>{
      const last=select.value
      select.replaceChildren()
      for (const [k,v] of items) select.add(new Option(v,k))
      if ([...select.options].some(o=>o.value===last)) select.value=last
    }
    const categories=[...new Set(pages.filter(q=>q.parent==='items').map(q=>q.info.Category))].sort((a,b)=>cmp(tr(a),tr(b)))
    options(category,[['',t('All items','Alle Gegenstände')],['gear',t('All equipment','Ausrüstung')],['books',t('Reader books','Lesebücher')],['bonus',t('Permanent bonuses','Dauerhafte Boni')],...categories.map(cat=>[cat,tr(cat)])])
    options(region,[['',t('All regions','Alle Gebiete')],...catalog.areas.map((a,i)=>[i,areaName(i)]).sort((a,b)=>cmp(a[1],b[1])),['unknown',t('No region listed','Kein Fundgebiet bekannt')]])
    region.parentElement.hidden=shield
    const report=el('output'), list=el('ul','','collect-list'), pager=el('div','','collect-pager')
    report.setAttribute('aria-live','polite')
    const prev=el('button',t('Previous','Zurück')), next=el('button',t('Next','Weiter')), reset=el('button',t('Reset filters','Filter zurücksetzen'))
    for (const b of [prev,next,reset]) b.type='button'
    pager.append(prev,report,next)
    bar.append(reset)
    content.append(overview,bar,help,pager,list)
    let rows=[], index=0
    const size=10
    const heldText=t('In save inventory','Im Spielstand vorhanden')
    const noUnlock=t('Held keys to check','Schlüssel prüfen')
    const predicates={
      '':()=>true,remaining:r=>!r.known,found:r=>r.found,held:r=>r.held>0,read:r=>r.read,
      unread:r=>r.book&&!r.read,used:r=>r.used,unused:r=>r.bonus&&!r.used,keys:r=>r.unrecorded>0
    }
    function refresh() {
      content.hidden=!checked(name)
      if (content.hidden || !section.open) return
      const save=window.ItemPage?.get?.(), preview=Array.isArray(save?.inventory)
      rows=records(pages,catalog,save,checked).filter(r=>!shield||r.known)
      rows.sort((a,b)=>cmp(title(a.p),title(b.p)))
      const count=fn=>rows.filter(fn).length
      const books=count(r=>r.book), potions=count(r=>r.bonus)
      const ratio=(n,total)=>n+(shield?'':'/'+total)
      const metrics=[found+' '+ratio(count(predicates.found),rows.length),t('Books read ','Bücher gelesen ')+ratio(count(predicates.read),books),
        t('Stat potions used ','Attributstränke benutzt ')+ratio(count(predicates.used),potions)]
      if (preview) metrics.splice(1,0,heldText+' '+count(predicates.held))
      overview.textContent=metrics.join(' · ')
      options(state,[['',t('All entries','Alle Einträge')],...(!shield?[['remaining',t('Still to find','Noch zu finden')]]:[]),
        ['found',t('Marked found','Als gefunden markiert')],...(preview?[['held',heldText]]:[]),
        ['read',t('Read books','Gelesene Bücher')],['unread',t('No reading record','Ohne Leseeintrag')],
        ['used',t('Bonus used','Bonus genutzt')],['unused',t('Bonus not marked used','Bonus nicht abgehakt')],
        ...(preview&&Array.isArray(save.locks)?[['keys',noUnlock]]:[])])
      help.textContent=shield?t('Chapter limit on. Only items with progress appear. Pickup regions are hidden.','Kapitelgrenze aktiv. Du siehst nur Gegenstände mit Fortschritt. Fundgebiete sind ausgeblendet.'):t('Regions include restricted pickups and containers.','Gebiete umfassen auch fremde Gegenstände und verschlossene Behälter.')
      if (preview) help.append(' ',t('Your inventory is a snapshot. It does not set checkmarks.','Das Inventar zeigt den aktuellen Bestand. Es setzt keine Häkchen.'))
      else help.append(' ',link((base||'./')+'#save',t('Preview a save','Spielstandvorschau')),t(' to check inventory and locks.',' für Inventar und Schlösser.'))
      render()
    }
    function rowFor(r) {
      const li=el('li'), info=el('div'), labels=el('div','','collect-marks'), text=title(r.p)
      info.append(link(base+r.p.route,text))
      const notes=[tr(r.p.info.Category)]
      if (r.held) notes.push(heldText+' × '+r.held)
      if (r.readInSave) notes.push(t('Read in save','Im Spielstand gelesen'))
      if (r.unrecorded) notes.push(t('Locks with no unlock record ','Schlösser ohne Entriegelungseintrag ')+r.unrecorded+'/'+r.targets.length)
      const detail=el('small',notes.join(' · '))
      if (!shield) {
        const source=region.value?r.sources.find(([i])=>String(i)===region.value):r.sources.find(([,n])=>n)||r.sources[0]
        if (source) {
          const [i,n,ids]=source, area=areaName(i)
          detail.append(' · ')
          if (n) detail.append(link('map.html?pin='+encodeURIComponent(r.id)+'&indices='+ids.join(',')+'&label='+encodeURIComponent(area)+(de?'&lang=de':''),area))
          else detail.append(area)
          if (!region.value&&r.sources.length>1) detail.append(' +'+(r.sources.length-1))
        }
      }
      info.append(detail)
      function update(input) {
        const key=input.dataset.mark
        const potion=tools.querySelector('#bonus input[data-save="'+key+'"]')
        if (potion && potion.checked!==input.checked) {
          potion.checked=input.checked
          potion.dispatchEvent(new Event('change',{bubbles:true}))
        }
        refresh()
        const field=list.querySelector('input[data-mark="'+key+'"]')||list.querySelector('input')||state
        field.focus({preventScroll:true})
      }
      labels.append(mark('found.'+r.id,found,text,update))
      if (r.book&&!r.readInSave) labels.append(mark('read.'+r.id,t('Read','Gelesen'),text,update))
      if (r.bonus) labels.append(mark('bonus.'+r.id,t('Used','Benutzt'),text,update))
      li.append(info,labels)
      return li
    }
    function render() {
      const cat=category.value, area=region.value, q=fold(find.value)
      const results=rows.filter(r=>
        (!cat || (cat==='gear'?r.p.isGear:cat==='books'?r.book:cat==='bonus'?r.bonus:r.p.info.Category===cat))
        && predicates[state.value](r)
        && (!area || (area==='unknown'?!r.sources.length:r.sources.some(([i])=>String(i)===area)))
        && (!q || fold(title(r.p)+' '+r.p.title).includes(q)))
      const n=results.length
      index=Math.min(index,Math.max(0,Math.floor((n-1)/size)*size))
      prev.disabled=!index
      next.disabled=index+size>=n
      prev.hidden=next.hidden=n<=size
      report.textContent=n?(index+1)+' - '+Math.min(index+size,n)+' / '+n:t('No matching items.','Keine passenden Gegenstände.')
      list.replaceChildren(...results.slice(index,index+size).map(rowFor))
      if (state.value==='keys') {
        report.append(' · ',t('A missing record does not prove a lock is closed.','Ein fehlender Eintrag beweist nicht, dass ein Schloss noch zu ist.'))
        if (!shield) report.append(' ',link(base+'guides/exploration/?status=held',t('Check doors','Türen prüfen')))
      }
      if (state.value==='remaining') report.append(' · ',t('No mark or save record. Sold or consumed items can appear here.','Ohne Häkchen oder Spielstandeintrag. Auch verkaufte oder verbrauchte Gegenstände können hier stehen.'))
    }
    for (const field of [category,state,region,find]) field.oninput=()=>{index=0;render()}
    reset.onclick=()=>{category.value=state.value=region.value=find.value='';index=0;render()}
    prev.onclick=()=>{index=Math.max(0,index-size);render()}
    next.onclick=()=>{index+=size;render()}
    section.ontoggle=refresh
    tools.addEventListener('change',ev=>{
      if (section.open && ev.target.dataset.save?.startsWith('bonus.')) {
        const twin=list.querySelector('input[data-mark="'+ev.target.dataset.save+'"]')
        if (!twin || twin.checked!==ev.target.checked) queueMicrotask(refresh)
      }
    })
    tools.querySelector('#save')?.addEventListener('click',()=>{
      if (section.open) queueMicrotask(refresh)
    })
    if (location.hash==='#collection') {
      section.open=true
      requestAnimationFrame(()=>section.scrollIntoView({block:'start'}))
    }
    refresh()
  }
  if (typeof module!=='undefined'&&module.exports) module.exports={records}
  else window.WikiCollect={mount}
})()
