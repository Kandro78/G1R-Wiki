// Progressive enhancement. The static article keeps all sections and original anchors.
window.ArticleTabs = (() => {
  const handlers = new WeakMap()
  const make = (name, cls, text) => {
    const n = document.createElement(name)
    if (cls) n.className = cls
    if (text) n.textContent = text
    return n
  }
  function reveal(target) {
    const panel = target?.closest('.article-panel')
    if (panel) handlers.get(panel)?.()
  }
  function mount(p, art, chapter, de) {
    if (art.querySelector('.article-tabs')) return
    const t = (en, ger) => de ? ger : en
    const isItem = p.parent === 'items'
    const isQuest = p.parent === 'quests'
    const root = art.querySelector(isItem ? '.item-sheet' : isQuest ? '.quest-page .qbody' : '.npc-page')
    if (!root) return
    const labels = {
      quests: t('Quests','Quests'), sources: t('Where to find','Fundorte'), vendors: t('Merchants','Händler'),
      craft: t('Crafting','Herstellung'), uses: t('Uses','Verwendung'), book: t('Book','Buch'),
      stats: t('Details','Details'), screens: t('Screenshots','Bilder'), comments: t('Comments','Kommentare'),
      rewards: t('Rewards','Belohnungen'), links: t('Quest links','Verknüpfte Quests'),
      journal: t('Journal','Tagebuch'), trade: t('Trade','Handel'), training: t('Training','Unterricht'),
      combat: t('Combat','Kampf'), equipment: t('Inventory','Inventar'), story: t('Story','Geschichte')
    }
    const panels = new Map()
    const counts = {}
    const add = (key, node) => {
      if (!node) return
      if (!panels.has(key)) {
        const panel = make('div','article-panel')
        panel.id = 'info-' + key
        panels.set(key,panel)
      }
      panels.get(key).append(node)
    }
    const tabs = make('div','article-tabs')
    const bar = make('div','article-tabbar')
    bar.setAttribute('role','tablist')
    bar.setAttribute('aria-label',t('Article details','Artikeldetails'))
    tabs.append(bar)
    let primary
    if (isItem) {
      // Only move the authored sections. Keep stats, restrictions and comparison tools up front.
      const last = root.lastElementChild
      const next = last?.matches('p') && last.querySelector('a[href$="items/"]') ? last : null
      const inventory = root.querySelector('.item-art details')
      const img = inventory?.querySelector('figure.tip')
      let key
      for (const n of [...root.children]) {
        if (n === next) break
        if (n.matches('.item-warning,.quest-help')) key = 'quests'
        else if (n.matches('h2')) key = n.dataset.lookup || 'stats'
        else if (n.matches('.gallery.card') && n.querySelector('img[src*="/cw-"]')) {
          add('screens',n)
          continue
        }
        if (key) add(key,n)
      }
      if (img) {
        const inventoryImg = img.querySelector('img')
        const image = root.querySelector('.item-art .item-icon') ? img : img.cloneNode(true)
        if (image === img) inventory.remove()
        if (!image.querySelector('figcaption')) image.append(make('figcaption','',t('Inventory view','Inventaransicht')))
        if (inventoryImg) add('screens',image)
      }
      root.insertBefore(tabs,next)
      const quests = panels.get('quests')
      const priority = [...panels.keys()].find(k=>panels.get(k).querySelector('h2[data-primary]'))
      const stats = panels.get('stats')
      counts.quests = new Set([...(quests?.querySelectorAll('[data-objective],[data-for]') || [])].map(n=>n.dataset.objective||n.dataset.for)).size
      primary = quests?.querySelector('.quest-help[open]') ? 'quests'
        : priority ? priority
        : panels.has('craft') ? 'craft'
        : stats?.firstElementChild?.id==='variants' ? 'stats'
        : stats?.querySelector('.facts') && !panels.has('sources') ? 'stats'
        : panels.get('uses')?.querySelector('[data-lock]') ? 'uses'
        : panels.get('sources')?.querySelector('tbody') ? 'sources'
        : panels.has('vendors') ? 'vendors'
        : panels.has('uses') ? 'uses'
        : panels.has('quests') ? 'quests' : panels.has('book') ? 'book' : panels.has('stats') ? 'stats' : 'sources'
    } else if (isQuest) {
      const checklist = root.querySelector('.walk')
      if (!checklist) return
      let key
      for (let n = checklist.nextElementSibling; n;) {
        const after = n.nextElementSibling
        if (n.dataset.lookup) key = n.dataset.lookup
        else if (n.matches('details') && key === 'links') key = 'journal'
        add(key || 'rewards',n)
        n = after
      }
      const journal = panels.get('journal')?.querySelector('details')
      if (journal && !chapter && !document.documentElement.classList.contains('safe-mode')) journal.open = true
      // Only show captures of real quest items. Keep them inside the existing spoiler guard.
      const shots = window.WIKI.questShots || []
      if (shots.length) {
        const gallery = make('div','article-shots')
        gallery.dataset.gallery = ''
        for (const [slug,src] of shots) {
          const item = window.WIKI.pages.find(entry=>entry.slug===slug)
          if (!item) continue
          const name = de ? item.de || window.DE?.[item.title] || item.title : item.title
          const figure = make('figure'), image = make('img')
          image.loading = 'lazy'
          image.src = src
          image.alt = image.dataset.cap = name + t(' in the inventory',' im Inventar')
          image.tabIndex = 0
          const caption = make('figcaption'), link = make('a','',name)
          link.href = (de?'de/':'') + item.route
          caption.append(link)
          figure.append(image,caption)
          gallery.append(figure)
        }
        if (gallery.childElementCount) {
          add('screens',make('h3','',t('Quest items in the inventory','Questgegenstände im Inventar')))
          add('screens',gallery)
        }
      }
      if(chapter){
        const reveal=make('details','quest-outcome')
        reveal.append(make('summary','',t('Show rewards and outcomes','Belohnungen und Folgen anzeigen')),tabs)
        root.append(reveal)
      }else root.append(tabs)
      primary = 'rewards'
    } else {
      const groups = {'quests-npc':'quests',training:'training',trade:'trade',combat:'combat',equipment:'equipment','story-notes':'story','related-people':'story'}
      for (const section of [...root.querySelectorAll(':scope > .npc-section')]) {
        if (groups[section.id]) add(groups[section.id],section)
      }
      root.append(tabs)
      // On phones the daily schedule can be two screens long. Keep a short
      // route from the portrait to the most frequently used sections.
      const jumps = root.querySelector('.npc-jumps')
      if (jumps) {
        jumps.replaceChildren()
        jumps.classList.add('npc-shortcuts')
        jumps.setAttribute('aria-label', t('Skip the schedule','Tagesablauf überspringen'))
        for (const key of ['trade','training','quests','combat','equipment']) {
          if (!panels.has(key)) continue
          const a = make('a','',labels[key])
          a.dataset.go = panels.get(key).id
          a.href = location.pathname + location.search + '#' + a.dataset.go
          jumps.append(a)
        }
        if (!jumps.childElementCount) jumps.remove()
      }
      primary = panels.has('trade') ? 'trade' : panels.has('training') ? 'training' : panels.has('quests') ? 'quests' : 'combat'
    }
    const comments = art.querySelector('#comments')
    if (comments && !root.closest('details')) add('comments',comments)
    if (panels.has('screens')) counts.screens = panels.get('screens').querySelectorAll('img').length
    if (panels.has('vendors')) counts.vendors = new Set([...panels.get('vendors').querySelectorAll('tbody tr')].map(r=>r.cells[0].textContent)).size
    if (!panels.size) { tabs.remove();return }
    if (!panels.has(primary)) primary = panels.keys().next().value
    const order = [primary,...[...panels.keys()].filter(k=>k!==primary&&k!=='screens'&&k!=='comments'),...['screens','comments'].filter(k=>k!==primary&&panels.has(k))]
    const buttons = new Map()
    const select = key => {
      for (const [k,panel] of panels) {
        const on = key === k, btn = buttons.get(k)
        if (on) panel.removeAttribute('hidden')
        else panel.setAttribute('hidden','until-found')
        btn.setAttribute('aria-selected',String(on))
        btn.tabIndex = on ? 0 : -1
      }
    }
    for (const key of order) {
      const panel = panels.get(key), btn = make('button','article-tab',labels[key])
      buttons.set(key,btn)
      if (counts[key]) btn.append(make('span','article-total',String(counts[key])))
      btn.type = 'button'
      btn.id = 'tab-' + key
      btn.setAttribute('role','tab')
      btn.setAttribute('aria-controls',panel.id)
      panel.setAttribute('role','tabpanel')
      panel.setAttribute('aria-labelledby',btn.id)
      panel.tabIndex = 0
      handlers.set(panel,()=>select(key))
      panel.addEventListener('beforematch',()=>select(key))
      btn.addEventListener('click',()=>select(key))
      btn.addEventListener('keydown',e=>{
        let i = order.indexOf(key)
        if (e.key==='ArrowRight') i++
        else if (e.key==='ArrowLeft') i--
        else if (e.key==='Home') i=0
        else if (e.key==='End') i=order.length-1
        else return
        e.preventDefault()
        const next=order[(i+order.length)%order.length]
        select(next)
        buttons.get(next).focus()
      })
      const titles = panel.querySelectorAll('h2')
      if (titles.length===1 && titles[0].textContent===labels[key]) titles[0].classList.add('tab-heading')
      if (isItem) {
        const sections = [...titles].filter(h=>h.id && h.parentNode===panel)
        if (sections.length>1 && panel.querySelectorAll('tr').length>12) {
          const jumps=make('nav','article-jumps')
          jumps.setAttribute('aria-label',labels[key])
          for(const h of sections) {
            const a=make('a','',h.textContent)
            a.href=location.pathname+location.search+'#'+h.id
            a.dataset.go=h.id
            jumps.append(a)
          }
          panel.prepend(jumps)
        }
        for (const w of panel.querySelectorAll('.table-wrap')) enhanceTable(w,t)
      }
      bar.append(btn)
      tabs.append(panel)
    }
    // Preserve native fragment links and make every tab discoverable in the existing contents.
    const menu=document.getElementById('navsec')
    if (menu && !chapter && !document.documentElement.classList.contains('safe-mode')) {
      for (const a of [...menu.querySelectorAll('[data-go]')]) {
        if (tabs.contains(document.getElementById(a.dataset.go))) a.closest('li').remove()
      }
      for (const key of order) {
        const a=make('a','',labels[key]),li=make('li')
        a.href=location.pathname+location.search+'#'+panels.get(key).id
        a.dataset.go=panels.get(key).id
        li.append(a)
        menu.append(li)
      }
      document.getElementById('navpage').hidden=false
    }
    const target=location.hash && document.getElementById(location.hash.slice(1))
    select(primary)
    if (target && tabs.contains(target)) {
      reveal(target)
      if (!root.closest('details:not([open])')) requestAnimationFrame(()=>scrollTarget(target).scrollIntoView())
    }
  }

  function enhanceTable(wrap,t) {
    const table=wrap.querySelector('table'), body=table?.tBodies[0]
    if (!body || body.rows.length<8 || !table.tHead) return
    const entries=[...body.rows].map(row=>[row,row.textContent.toLowerCase()])
    const tools=make('div','article-filter'), field=make('input'), count=make('output')
    field.type='search'
    field.placeholder=t('Filter this table','Tabelle filtern')
    field.setAttribute('aria-label',field.placeholder)
    function filter() {
      const q=field.value.trim().toLowerCase()
      let visible=0
      for (const [row,label] of entries) {
        row.hidden=!!q&&!label.includes(q)
        if (!row.hidden) visible++
      }
      count.textContent=visible+' / '+entries.length
    }
    field.oninput=filter
    tools.append(field,count)
    wrap.before(tools)
    filter()
    const collator=new Intl.Collator(document.documentElement.lang,{numeric:true,sensitivity:'base'})
    const headers=[...table.tHead.rows[0].cells]
    for (const [i,h] of headers.entries()) {
      if (!h.textContent.trim() || h.querySelector('button') || entries.some(([r])=>r.cells.length!==headers.length)) continue
      const btn=make('button','article-sort',h.textContent)
      btn.type='button'
      btn.title=t('Sort by ','Sortieren nach ')+h.textContent
      btn.onclick=()=>{
        const asc=h.getAttribute('aria-sort')!=='ascending'
        for(const th of headers) th.removeAttribute('aria-sort')
        h.setAttribute('aria-sort',asc?'ascending':'descending')
        const sorted=[...entries].sort(([a],[b])=>collator.compare(a.cells[i].textContent,b.cells[i].textContent)*(asc?1:-1))
        body.append(...sorted.map(([r])=>r))
      }
      h.replaceChildren(btn)
    }
  }
  function scrollTarget(el) {
    return el.matches('.article-panel,.tab-heading,#comments') ? el.closest('.article-tabs') || el : el
  }
  return {mount,reveal,scrollTarget}
})()
