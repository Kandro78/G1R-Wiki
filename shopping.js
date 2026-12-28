// The planner reads the same recipe chains and inventory as the single recipe tool.
;(() => {
  const quantity = (n, max = 999999) => Math.min(Math.max(0, Math.floor(+n || 0)), max)
  const shared = new Set(['item-strange-amulet','item-scatty-s-ring','item-cog','item-kalom-s-recipe','item-focus-from-ocean-cliff'])
  function plan(workshop, recipes, quests, loose, inventory) {
    const rows = new Map(), held = {...inventory}, output = {}
    const batches = Object.entries(recipes).filter(([id,n]) => workshop[id]?.chain?.length && quantity(n,999))
    function produce(step, n, chain, goal) {
      for (const [id,count] of step[1]) need(id, count*n, chain, goal)
    }
    function need(id,n,chain,goal) {
      if (!n || !Object.hasOwn(workshop,id)) return
      const allocated = Math.min(quantity(output[id]),n)
      output[id] = (output[id] || 0)-allocated
      const used = Math.min(quantity(held[id]), n-allocated)
      held[id] = (held[id] || 0)-used
      const remaining = n-allocated-used
      const step = chain.find(r => [...r[2], ...r[3]].some(([k]) => k === id))
      if (remaining && step) {
        const [,yieldCount] = [...step[2], ...step[3]].find(([k]) => k === id)
        produce(step, Math.ceil(remaining/yieldCount), chain.slice(0,chain.indexOf(step)), goal)
      }
      // Intermediate parts that will be made from raw materials aren't purchases.
      if (step && !used && !allocated) return
      if (!rows.has(id)) rows.set(id, {need:0, made:0, held:0, missing:0, goals:new Set()})
      const row = rows.get(id)
      row.need += step ? used+allocated : n
      row.made += allocated
      row.held += used
      if (!step) row.missing += remaining
      row.goals.add(goal)
    }
    // Reserve finished products first so a quest can use an item we're making.
    for (const [id,n] of batches) {
      const row = workshop[id].chain.at(-1)
      const pair = [...row[2], ...row[3]].find(([k])=>k===id)
      if (pair) output[id] = pair[1]*quantity(n,999)
    }
    for (const [id,n] of batches) {
      const chain = workshop[id].chain
      produce(chain.at(-1), quantity(n,999), chain.slice(0,-1), id)
    }
    const reserved = {}
    for (const [goal,items] of Object.entries(quests)) {
      for (const [id,count] of items) {
        const n = shared.has(id) ? Math.max(0,count-(reserved[id]||0)) : count
        reserved[id] = (reserved[id]||0)+n
        need(id, n, [], goal)
        if (!n) rows.get(id)?.goals.add(goal)
      }
    }
    for (const [id,n] of Object.entries(loose)) need(id,quantity(n),[],id)
    return rows
  }

  // Cover as many units as all the merchants together can supply, then
  // minimise the number of people to visit. A merchant can split a stack.
  function shoppingRoute(workshop, rows, chapter, difficulty, catalog={}, skip=new Set()) {
    const orders = [], pickups = [], restricted = new Set(catalog.restricted)
    for (const [id,{missing}] of rows) {
      if (!missing) continue
      const {stock,value} = workshop[id]
      const offers = new Map()
      if (id!=='item-ore-nugget' && !restricted.has(id)) {
        for (const [who,ch,...counts] of stock) {
          if (!ch || ch>chapter || skip.has(who) || !counts[difficulty]) continue
          offers.set(who,(offers.get(who)||0)+counts[difficulty])
        }
      }
      const n = Math.min(missing,[...offers.values()].reduce((a,b)=>a+b,0))
      if (n) orders.push({id,n,offers,unit:/^\d+ ore$/.test(value)?parseInt(value,10):null})
      if (missing>n) pickups.push({id,n:missing-n,restricted:restricted.has(id)})
    }

    // Branch on the item with fewest sellers. Subsequent branches exclude
    // earlier candidates for that item, so the same set isn't tried in every order.
    let best
    function search(needed, chosen, excluded) {
      if (best && chosen.length>=best.length) return
      if (!needed.length) { best=chosen; return }
      const gains=new Map()
      let candidates
      for (const {n,offers} of needed) {
        const sellers=[...offers].filter(([who])=>!excluded.has(who))
        let left=n, count=0
        for (const [who,quantity] of sellers.sort((a,b)=>b[1]-a[1])) {
          gains.set(who,(gains.get(who)||0)+Math.min(n,quantity))
          if (left>0) { count++; left-=quantity }
        }
        if (left>0 || best && chosen.length+count>=best.length) return
        if (!candidates || sellers.length<candidates.length) candidates=sellers
      }
      const blocked=new Set(excluded)
      for (const [who] of candidates.sort(([a],[b])=>gains.get(b)-gains.get(a)||a.localeCompare(b))) {
        blocked.add(who)
        const rest=needed.map(({n,offers})=>({n:n-(offers.get(who)||0),offers})).filter(v=>v.n>0)
        search(rest,[...chosen,who],blocked)
      }
    }
    search(orders,[],new Set())
    const visits=new Map(best.map(id=>[id,[]]))
    let ore=0, unknown=false
    for (const {id,n,offers,unit} of orders) {
      let left=n
      const sellers=best.filter(who=>offers.has(who)).sort((a,b)=>offers.get(b)-offers.get(a))
      for (const who of sellers) {
        const take=Math.min(left,offers.get(who))
        visits.get(who).push({id,n:take})
        left-=take
        if (!left) break
      }
      if (unit===null) unknown=true
      else ore+=n*unit
    }
    // The marker is the usual noon position. Use proximity only to group
    // stops visually, never as a promise about walkable paths or travel time.
    const stops=[]
    while (visits.size) {
      const last=catalog.traders?.[stops.at(-1)?.who]
      const distance=who=>{
        const xy=catalog.traders?.[who]
        return last&&xy?Math.hypot(last[0]-xy[0],last[1]-xy[1]):0
      }
      const who=[...visits.keys()].sort((a,b)=>distance(a)-distance(b))[0]
      stops.push({who,items:visits.get(who)})
      visits.delete(who)
    }
    return {stops,pickups,ore,unknown}
  }

  function mount({root,choice,runs,preset,era,chapter,de,save}) {
    const {pages, workshop, shopping} = window.WIKI
    if (!shopping || document.getElementById('shopping')) return
    const by = new Map(pages.map(p => [p.slug,p]))
    const t = (en,ger) => de ? ger : en
    const tr = v => de && window.DE?.[v] || v
    const title = id => {
      const p = by.get(id)
      const text = de && (p.npcTitleDe || p.de || tr(p.title)) || p.title
      return text + (p.dist?.[+de] ? ' · '+p.dist[+de] : '')
    }
    const sort = (a,b) => title(a).localeCompare(title(b),de?'de':'en')
    const ui = (tag,text='',cls='') => {
      const el = document.createElement(tag)
      el.textContent = text
      if (cls) el.className = cls
      return el
    }
    const url = id => (de ? 'de/' : '') + by.get(id).route
    const link = (id,label=title(id)) => {
      const a = ui('a',label)
      a.href = url(id)
      return a
    }
    const button = (text,fn) => {
      const b = ui('button',text)
      b.type = 'button'
      b.onclick = fn
      return b
    }
    const read = key => {
      try { return JSON.parse((window.RunStore?.local || localStorage).getItem('g1r.'+key)) } catch { return null }
    }
    const previous = read('shopping') || {}
    const catalog=window.WikiCollectData || {}
    const skipped=new Set()
    const clean = (obj,valid) => Object.fromEntries(Object.entries(obj || {}).filter(([id,n]) => valid(id) && quantity(n)))
    const known = id => Object.hasOwn(workshop,id)
    const recipes = clean(previous.recipes, id => known(id) && workshop[id].chain.length)
    const loose = clean(previous.loose, known)
    const owned = clean(previous.owned, known)
    const picks = Object.fromEntries(Object.entries(previous.picks||{}).filter(([id,values]) => Object.hasOwn(shopping.quests,id) && Array.isArray(values)))
    const imported = {}
    if (Array.isArray(save?.inventory)) {
      for (const v of save.inventory) if (known(v?.slug)) imported[v.slug] = (imported[v.slug]||0) + quantity(v.count)
    }
    const state = id => {
      if (save?.completed?.includes?.(id)) return 'Succeeded'
      if (save?.failed?.includes?.(id)) return 'Failed'
      const progress=save?.questStates?.[id]
      if (['Running','Succeeded','Failed'].includes(progress)) return progress
      return read('done.'+id) ? 'Succeeded' : ''
    }
    const visible = id => !chapter || +by.get(id).info.Chapter <= chapter
    const questIds = Object.keys(shopping.quests).filter(visible).sort(sort)
    const allowed = new Set(questIds)
    const active = questIds.filter(k => state(k)==='Running')
    const params = new URLSearchParams(location.search)
    const wrap = ui('section')
    wrap.id = 'shopping'
    wrap.setAttribute('data-original','')
    root.after(wrap)
    const heading = ui('h2',t('Shopping list','Einkaufsliste'))
    const status = ui('p','','shop-status')
    status.setAttribute('role','status')
    const goals = ui('div','','shop-goals')
    const results = ui('div','','shop-results')
    const useSave = ui('input')
    useSave.type = 'checkbox'
    useSave.checked = Array.isArray(save?.inventory)
    function persist(message='') {
      status.textContent = message
      try {
        (window.RunStore?.local || localStorage).setItem('g1r.shopping',JSON.stringify({recipes,loose,picks,owned}))
      } catch {
        status.textContent = t('Storage unavailable. Changes last only on this page.','Speichern nicht möglich. Änderungen bleiben nur auf dieser Seite erhalten.')
      }
    }
    function refresh(message='') {
      persist(message)
      renderGoals()
      renderRows()
    }
    function number(value,label,onChange,max=999999) {
      const input = ui('input')
      input.type='number'
      input.min=0
      input.max=max
      input.value=value
      input.setAttribute('aria-label',label)
      input.onchange = () => {
        input.value = quantity(input.value,max)
        onChange(+input.value)
      }
      return input
    }
    const addRecipe = button(t('Add recipe to list','Rezept auf die Liste'),()=>{
      recipes[choice.value] = Math.min(999, (Number(recipes[choice.value])||0) + (quantity(runs.value,999)||1))
      refresh(t('Added ','Hinzugefügt · ')+title(choice.value))
      wrap.scrollIntoView({block:'start'})
    })
    addRecipe.className='shop-add'
    const jump = link('crafting',heading.textContent)
    jump.href = location.pathname+location.search+'#shopping'
    root.querySelector('a').before(addRecipe,' · ',jump,' · ')
    wrap.append(heading, ui('p',t('Add recipes above and quests below. Each quest starts with its full list. Uncheck optional items and anything you’ve already handed in.','Füge oben Rezepte und hier Quests hinzu. Jede Quest beginnt mit der vollständigen Liste. Entferne die Häkchen bei optionalen und bereits abgegebenen Gegenständen.')))
    const sections = document.getElementById('navsec')
    if (sections && !sections.querySelector('[data-go="shopping"]')) {
      const li=ui('li'), a=link('crafting',heading.textContent)
      a.dataset.go='shopping'
      a.href+='#shopping'
      li.append(a)
      sections.prepend(li)
    }
    const chooser = ui('div','','shop-controls')
    const kind = ui('select')
    kind.setAttribute('aria-label',t('Add to list','Auf die Liste setzen'))
    kind.add(new Option(t('Quest','Quest'),'quest'))
    kind.add(new Option(t('Single item','Einzelner Gegenstand'),'item'))
    const select = ui('select')
    select.setAttribute('aria-label',t('Quest or item','Quest oder Gegenstand'))
    const requested = params.get('want')
    const requestedQuest = params.get('needs')
    function choices() {
      const list = kind.value==='quest' ? questIds : Object.keys(workshop).sort(sort)
      select.replaceChildren()
      for (const id of list) {
        const mark = kind.value==='quest' ? ({Running:t('Active','Aktiv'),Succeeded:t('Finished','Abgeschlossen'),Failed:t('Failed','Gescheitert')}[state(id)]) : ''
        select.add(new Option((mark ? mark+' · ':'')+title(id),id))
      }
    }
    if (known(requested)) kind.value='item'
    kind.onchange=choices
    choices()
    if (known(requested)) select.value=requested
    else if (allowed.has(requestedQuest)) select.value=requestedQuest
    else if (requestedQuest) {
      select.selectedIndex=-1
      status.textContent=t('No supply list is available for this quest at your chapter limit.','Für diese Quest ist mit deiner Kapitelgrenze keine Liste verfügbar.')
    }
    function addQuest(id) {
      if (!picks[id]) picks[id] = shopping.quests[id].map(group => {
        const i = group.findIndex(([k,n])=>(useSave.checked?imported:owned)[k]>=n)
        return Math.max(0,i)
      })
    }
    chooser.append(kind,select,button(t('Add','Hinzufügen'),()=>{
      if (!select.value) return
      if (kind.value==='quest') addQuest(select.value)
      else loose[select.value]=quantity((Number(loose[select.value])||0)+1)
      refresh()
    }))
    wrap.append(chooser)
    if (active.length) wrap.append(button(t('Add active quests from save','Aktive Quests aus Spielstand hinzufügen')+' ('+active.length+')',()=>{active.forEach(addQuest);refresh()}))
    if (Array.isArray(save?.inventory)) {
      const label = ui('label','','shop-save')
      label.append(useSave,' ',t('Use inventory from this tab’s save preview','Inventar aus der Spielstandvorschau dieses Tabs verwenden'))
      useSave.onchange = () => renderRows()
      wrap.append(label)
    } else {
      const hint=ui('p','','shop-note')
      const a=link('main',t('open a save','öffne einen Spielstand'))
      a.href+='#save'
      hint.append(t('Enter your inventory below or ','Trag deinen Bestand unten ein oder '),a,t(' and enable its preview in this tab.','. Aktiviere dann die Vorschau in diesem Tab.'))
      wrap.append(hint)
    }
    wrap.append(status,goals,results)
    const closed = id => ['Succeeded','Failed'].includes(state(id))
    function renderGoals() {
      goals.replaceChildren()
      for (const data of [recipes,loose,picks]) {
        for (const id of Object.keys(data)) {
          if (data===picks && !allowed.has(id)) continue
          const line = ui('div','','shop-goal')
          const head = ui('div','','shop-head')
          const label = ui('label')
          const remove = button(t('Remove','Entfernen'),()=>{ delete data[id]; refresh() })
          remove.setAttribute('aria-label',remove.textContent+' '+title(id))
          head.append(link(id))
          line.append(head)
          if (data!==picks) {
            const term=data===recipes?t('Batches','Durchgänge'):t('Quantity','Menge')
            const input=number(data[id],term+' · '+title(id),n=>{
              if (n) data[id]=n
              else delete data[id]
              refresh()
            },data===recipes?999:999999)
            label.append(term+' ',input)
            head.append(label)
          } else if (closed(id)) {
            head.append(ui('small',t('Quest ended. Excluded from totals.','Quest beendet. Nicht mitgerechnet.')))
          } else {
            const tips={
              'quest-canvassing-customers':t('Kagan supplies all ten rolls.','Kagan gibt dir alle zehn Stängel.'),
              'quest-the-templars-blade':t('Only include the Light Two-Hander if you need Darrion’s lesson.','Du brauchst den leichten Zweihänder nur, wenn du bei Darrion lernen willst.'),
              'quest-thirsty-farmers':t('Ulmar provides the water.','Ulmar gibt dir das Wasser.'),
              'quest-herb-delivery':t('Cor Kalom supplies the shipment. Bartholo pays the 500 ore.','Cor Kalom gibt dir die Lieferung. Bartholo zahlt die 500 Erz.'),
              'quest-the-focus-in-the-troll-canyon':t('The skins are for Milten’s shrink spell.','Die Felle brauchst du für Miltens Schrumpfzauber.'),
              'quest-whistlers-sword':t('Whistler gives you 100 ore. Ask him for the other 10.','Whistler gibt dir 100 Erz. Frag ihn nach den fehlenden 10.'),
              'quest-test-of-faith':t('The map is optional. Graham can be threatened into giving it away.','Die Karte ist optional. Wenn du Graham drohst, bekommst du sie umsonst.'),
              'quest-the-lurkers-bite':t('Forge five sickles from Huno’s materials.','Schmiede fünf Sicheln aus Hunos Material.')
            }
            if(tips[id])line.append(ui('small',tips[id]))
            const opts=ui('div','','shop-options')
            shopping.quests[id].forEach((group,i)=>{
              const entry=ui('label')
              const toggle=ui('input')
              toggle.type='checkbox'
              toggle.checked=picks[id][i]!==-1
              const idAt = group[picks[id][i]] ? picks[id][i] : 0
              const display = ([key,n])=>n+' × '+title(key)
              const alternatives=ui('select')
              if (group.length>1) {
                for (const [j,option] of group.entries()) alternatives.add(new Option(display(option),j))
                alternatives.selectedIndex=idAt
                alternatives.disabled=!toggle.checked
                alternatives.setAttribute('aria-label', t('Choose one','Eine Möglichkeit wählen')+' · '+title(id))
                toggle.setAttribute('aria-label', t('Include choice','Auswahl einrechnen')+' · '+display(group[0]))
                entry.append(toggle,' ',alternatives)
              } else entry.append(toggle,' ',display(group[0]))
              toggle.onchange=alternatives.onchange=()=>{
                alternatives.disabled=!toggle.checked
                picks[id][i]=toggle.checked ? Math.max(0,alternatives.selectedIndex) : -1
                persist()
                renderRows()
              }
              opts.append(entry)
            })
            line.append(opts)
          }
          head.append(remove)
          goals.append(line)
        }
      }
    }
    function markers(ids,label) {
      const a=ui('a',label)
      a.href='map.html?'+ids.map(s=>'pin='+encodeURIComponent(s)).join('&')+(de?'&lang=de':'')
      return a
    }
    function renderRoute(rows) {
      const {stops,pickups,ore,unknown}=shoppingRoute(workshop,rows,Number(era.value),preset.selectedIndex,catalog,skipped)
      const box=ui('section','','shop-route')
      const heading=ui('div','','shop-head')
      heading.append(ui('h3',t('Merchant stops','Händlerstopps')+' · '+stops.length))
      const pins=stops.map(s=>s.who).filter(who=>by.get(who)?.pins)
      if (pins.length) heading.append(markers(pins,t('Map the stops','Stopps auf der Karte')))
      box.append(heading)
      if (stops.length) {
        const total=t('Estimated cost','Geschätzter Preis')+' · '+(unknown?t('at least ','mindestens '):'')+ore+t(' ore',' Erz')
        box.append(ui('p',total+' · '+era.selectedOptions[0].text+' · '+preset.selectedOptions[0].text,'shop-cost'))
        const list=ui('ol')
        for (const {who,items} of stops) {
          const li=ui('li')
          li.append(link(who),' · ')
          for (const [i,{id,n}] of items.entries()) {
            if (i) li.append(', ')
            li.append(n+' × ',link(id))
          }
          const omit=button(t('Skip','Auslassen'),()=>{skipped.add(who);renderRows()})
          omit.setAttribute('aria-label',omit.textContent+' · '+title(who))
          li.append(' ',omit)
          list.append(li)
        }
        box.append(list)
      }
      if (skipped.size) {
        const line=ui('div',t('Skipped here','Hier ausgelassen')+' · '+[...skipped].map(title).join(', ')+' ')
        line.append(button(t('Restore merchants','Alle berücksichtigen'),()=>{skipped.clear();renderRows()}))
        box.append(line)
      }
      if (pickups.length) {
        box.append(ui('h4',t('Still needed elsewhere','Anderswo besorgen')))
        const list=ui('ul')
        for (const {id,n,restricted} of pickups) {
          const li=ui('li',n+' × ')
          li.append(link(id),' · ')
          const sites=(catalog.sources?.[id]||[]).filter(([,qty])=>qty>0)
          // Prefer an area that covers the need in few pin visits, and
          // never suggest taking owned or event-gated stacks as free loot.
          const best=sites.sort((a,b)=>Math.min(n,b[1])-Math.min(n,a[1]) || a[2].length-b[2].length)[0]
          if (best && !chapter) {
            const [region,qty,indices]=best
            const name=tr(catalog.areas[region])
            const map=markers([id],t('Map','Karte')+' ('+name+(qty<n?', '+qty:'')+')')
            map.href+='&indices='+indices.join(',')+'&label='+encodeURIComponent(name)
            li.append(map)
            if (qty<n) li.append(' · ',link(id,t('More sources','Weitere Fundorte')))
          } else if (by.get(id).pins) li.append(markers([id],t('Pickup map','Fundorte auf der Karte')))
          else li.append(link(id,t('Check sources','Fundorte prüfen')))
          if (restricted) li.append(t(' · Trade restricted',' · Handel eingeschränkt'))
          list.append(li)
        }
        box.append(list)
      }
      if (stops.length) box.append(ui('p',t('Fewest stops based on scheduled stock and base prices. Earlier purchases and access can change the list. Pins show usual noon locations.','Minimale Zahl an Stopps nach Lieferplan und Grundwerten. Frühere Käufe und Zugang können die Liste ändern. Die Karte zeigt die üblichen Mittagsstandorte.'),'shop-note'))
      results.append(box)
    }
    function sources(id) {
      const row = ui('div','','shop-sources')
      const data = workshop[id]
      const add=(...parts)=>{if(row.childNodes.length)row.append(' · ');row.append(...parts)}
      if (id!=='item-ore-nugget' && data.stock.some(([,ch])=>ch && ch<=+era.value)) {
        const sellers=link('merchants',t('Compare stock','Bestände vergleichen'))
        sellers.href+='?item='+encodeURIComponent(id)+'&period=sum&chapter='+era.value+'&difficulty='+preset.selectedIndex
        add(sellers)
      }
      const beast=shopping.hunts[id]?.find(k=>by.has(k))
      if (beast) add(link(beast))
      if (by.get(id).pins) {
        const map=ui('a',t('Map','Karte'))
        map.href='map.html?pin='+encodeURIComponent(id)+(de?'&lang=de':'')
        add(map)
      }
      if (data.chain.length) {
        const craft=link('crafting',t('Recipe','Rezept'))
        craft.href+='?make='+id
        add(craft)
      }
      if (!row.childNodes.length) add(link(id,t('Check sources','Fundorte prüfen')))
      return row
    }
    function renderRows() {
      results.replaceChildren()
      if (!goals.children.length) return
      const quests={}
      for (const id of Object.keys(picks)) {
        if (!allowed.has(id) || closed(id)) continue
        quests[id]=shopping.quests[id].flatMap((options,i)=>{
          const pair=options[picks[id][i]??0]
          return pair?[pair]:[]
        })
      }
      const have = useSave.checked ? imported : owned
      const rows = plan(workshop,recipes,quests,loose,have)
      const missing = [...rows].filter(([,r])=>r.missing>0).map(([k])=>k)
      const mapped = missing.filter(id=>by.get(id).pins)
      const summary=ui('div','','shop-head')
      const notice=ui('h3',t('Missing item types','Fehlende Gegenstandsarten')+' · '+missing.length)
      notice.setAttribute('aria-live','polite')
      summary.append(notice)
      if (mapped.length) {
        const map=ui('a',t('Map missing items','Fehlende Gegenstände auf der Karte')+' ('+mapped.length+')')
        map.href='map.html?materials=1'+(de?'&lang=de':'')
        map.onclick=event=>{
          try{ (window.RunStore?.session || sessionStorage).setItem('g1r.materials',JSON.stringify(mapped)) }
          catch{ event.preventDefault();status.textContent=t('Tab storage unavailable. Use the individual map links.','Tabspeicher nicht verfügbar. Nutze die einzelnen Kartenlinks.') }
        }
        summary.append(map)
      }
      results.append(summary)
      if (!rows.size) return
      if (missing.length) renderRoute(rows)
      for(const [id,row] of [...rows].sort(([a],[b])=>sort(a,b))){
        const box=ui('div','','shop-row')
        box.dataset.material=id
        const titleBox=ui('div')
        titleBox.append(link(id))
        const names=[...row.goals].filter(k=>k!==id).map(title)
        if(names.length)titleBox.append(ui('small',names.join(' · ')))
        const amount=ui('div','','shop-amount')
        amount.append(ui('span',t('Need ','Bedarf ')+row.need))
        if(row.made)amount.append(ui('span',t('Planned output ','Geplant ')+row.made))
        const ownedLabel=t('Have','Bestand')
        if (useSave.checked) amount.append(ui('span',ownedLabel+' '+(have[id]||0)))
        else {
          const label=ui('label',ownedLabel+' ')
          const input=number(have[id]||0,ownedLabel+' · '+title(id),n=>{
            if(n)owned[id]=n
            else delete owned[id]
            persist()
            const focus=input===document.activeElement
            renderRows()
            if(focus)results.querySelector('[data-material="'+id+'"] input')?.focus({preventScroll:true})
          })
          label.append(input)
          amount.append(label)
        }
        amount.append(ui('strong',row.missing?t('Missing ','Fehlen ')+row.missing:t('Covered','Gedeckt'),row.missing?'shop-missing':'shop-covered'))
        box.append(titleBox,amount)
        if(row.missing)box.append(sources(id))
        results.append(box)
      }
    }
    for (const control of [preset,era]) control.addEventListener('change',renderRows)
    renderGoals()
    renderRows()
    if (location.hash==='#shopping')requestAnimationFrame(()=>wrap.scrollIntoView({block:'start'}))
  }
  if (typeof module!=='undefined' && module.exports) module.exports={plan,shoppingRoute}
  else window.WikiShopping={mount}
})()
