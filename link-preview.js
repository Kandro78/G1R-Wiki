;(() => {
  function init() {
    const art = document.getElementById('art')
    if (!art || !window.WIKI?.pages) return
    const de = document.documentElement.lang === 'de'
    const t = (en, ger) => de ? ger : en
    const tr = value => de && window.DE?.[value] || value
    const name = p => de && (p.npcTitleDe || p.de || tr(p.title)) || p.title
    const pages = new Map(), routes = new Map()
    for (const p of WIKI.pages) {
      if (!['items','characters','quests','locations'].includes(p.parent)) continue
      pages.set(p.slug, p)
      routes.set(p.route, p)
    }
    const base = new URL(document.baseURI)
    const current = document.querySelector('meta[name="wiki-page"]')?.content
    const limit = () => document.getElementById('chapter')?.selectedIndex || 0
    function destination(link) {
      const raw = link.getAttribute('href')
      if (raw.startsWith('#')) return pages.get(raw.slice(1))
      if (link.origin !== base.origin || !link.pathname.startsWith(base.pathname)) return
      return routes.get(link.pathname.slice(base.pathname.length).replace(/^(de|en)\//, ''))
    }
    function target(el) {
      const link = el.closest?.('#art a[href]:not([data-go])')
      if (!link || link.closest('.spoiler:not(.shown),[hidden],[aria-hidden=true]')) return
      const p = destination(link)
      if (!p || p.slug === current) return
      const chapter = limit()
      if (chapter && (+p.info.Chapter > chapter || p.parent === 'locations')) return
      return link
    }
    const tip = document.createElement('div')
    tip.id = 'link-preview'
    tip.setAttribute('role','tooltip')
    tip.hidden = true
    document.body.append(tip)
    function add(parent, tag, text) {
      const el = document.createElement(tag)
      if (text) el.textContent = text
      parent.append(el)
      return el
    }
    function render(p, chapter) {
      const {info, preview = []} = p
      let icon = p.icon, subtitle
      const rows = []
      const row = (label, value) => { if (value) rows.push([label, value]) }
      if (p.parent === 'items') {
        subtitle = tr(info.Category)
        const [value, damage, requires, protection, effect, bonus] = preview
        row(t('Damage','Schaden'), tr(damage))
        row(t('Requires','Benötigt'), tr(requires))
        row(t('Protection','Schutz'), tr(protection))
        row(t('Effect','Wirkung'), tr(effect))
        row('Bonus', tr(bonus))
        row(t('Value','Wert'), tr(value))
      } else if (p.parent === 'characters') {
        const [place, placeDe, level, health, merchant] = preview
        subtitle = [tr(info.Camp), p.isTeacher && t('Teacher','Lehrer'), merchant && t('Merchant','Händler')].filter(Boolean).join(' · ')
        if (!chapter && place && place !== 'No fixed location') row(t('Usually at noon','Meist mittags'), t(place, placeDe))
        if (level != null) row(t('Level','Stufe'), String(level))
        if (health != null) row(t('Health','Lebensenergie'), String(health))
      } else if (p.parent === 'quests') {
        row(t('Progress','Fortschritt'),window.RunStore?.status(p,window.ItemPage?.get()))
        subtitle = tr(info.Type) + t(' · Chapter ', ' · Kapitel ') + info.Chapter
        const giver = pages.get(info['Given by']?.match(/href="#([\w-]+)"/)?.[1])
        if (!chapter && giver) {
          icon = giver.icon
          row(t('Given by','Auftraggeber'), name(giver))
        }
        row(t('Area','Gebiet'), tr(info.Camp))
        const xp = info.Experience
        if (/^\d/.test(xp)) {
          const amount = xp.split(' ')[0]
          row(t('Experience','Erfahrung'), t(amount, amount.replaceAll(',', '.')) + t(' XP', ' EP') + (xp.includes('plus talks') ? t(' + dialogue', ' + Dialoge') : ''))
        } else if (xp === 'only in talks') row(t('Experience','Erfahrung'), t('Dialogue only','Nur im Dialog'))
      } else {
        subtitle = t('Location','Ort')
        if (preview[0]) row(t('People nearby at noon','Personen mittags in der Nähe'), preview[0])
        if (preview[1]) row(t('Loose items','Lose Gegenstände'), preview[1])
      }
      tip.replaceChildren()
      const header = add(tip, 'header')
      if (icon) {
        const image = add(header, 'img')
        image.alt = ''
        if (p.parent !== 'items') image.className = 'portrait'
        image.onerror = () => image.remove()
        image.src = icon
      }
      const text = add(header, 'div')
      add(text, 'strong', name(p))
      add(text, 'small', subtitle)
      if (rows.length) {
        const list = add(tip, 'dl')
        for (const [label, value] of rows) {
          const pair = add(list, 'div')
          add(pair, 'dt', label)
          add(pair, 'dd', value)
        }
      }
    }

    let active, timer, touch, held
    function hide() {
      clearTimeout(timer)
      touch = null
      if (!active) return
      const ids = active.getAttribute('aria-describedby')?.split(/\s+/).filter(id => id !== tip.id)
      if (ids?.length) active.setAttribute('aria-describedby', ids.join(' '))
      else active.removeAttribute('aria-describedby')
      active = null
      tip.hidden = true
    }
    function show(link, mode) {
      hide()
      if (!link.isConnected || !target(link)) return
      render(destination(link), limit())
      tip.classList.toggle('touch', mode === 'touch')
      tip.hidden = false
      const top = Math.max(10, (document.querySelector('header.top')?.getBoundingClientRect().bottom || 0) + 6)
      tip.style.maxHeight = Math.max(90, innerHeight - top - 10) + 'px'
      const a = link.getBoundingClientRect(), box = tip.getBoundingClientRect()
      const above = a.top - box.height - 8
      const below = a.bottom + 8
      const y = (mode === 'touch' || below + box.height > innerHeight - 10) && above >= top ? above : below
      tip.style.left = Math.max(10, Math.min(a.left, document.documentElement.clientWidth - box.width - 10)) + 'px'
      tip.style.top = Math.max(top, Math.min(y, innerHeight - box.height - 10)) + 'px'
      active = link
      link.setAttribute('aria-describedby', [link.getAttribute('aria-describedby'), tip.id].filter(Boolean).join(' '))
      if (mode === 'touch') held = link
    }
    art.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return
      const link = target(e.target)
      if (!link || link.contains(e.relatedTarget)) return
      clearTimeout(timer)
      if (link !== active) {
        hide()
        timer = setTimeout(() => show(link, 'hover'), 250)
      }
    })
    function leave() {
      clearTimeout(timer)
      if (active && !active.matches(':focus-visible')) timer = setTimeout(hide, 180)
    }
    art.addEventListener('pointerout', e => {
      if (e.pointerType === 'touch') return
      const link = target(e.target)
      if (link && !link.contains(e.relatedTarget)) leave()
    })
    tip.addEventListener('pointerenter', () => clearTimeout(timer))
    tip.addEventListener('pointerleave', leave)
    art.addEventListener('focusin', e => {
      const link = target(e.target)
      if (link?.matches(':focus-visible')) requestAnimationFrame(() => {
        if (link === document.activeElement) show(link, 'focus')
      })
    })
    art.addEventListener('focusout', e => { if (e.target === active) hide() })
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide() })
    document.addEventListener('scroll', e => { if (e.target !== tip) hide() }, true)
    window.addEventListener('resize', hide)
    window.addEventListener('pagehide', hide)

    // Holding previews a link. A normal tap, including the next tap, follows it.
    document.addEventListener('pointerdown', e => {
      held = null
      if (tip.contains(e.target)) return
      hide()
      if (e.pointerType !== 'touch' || !e.isPrimary) return
      const link = target(e.target)
      if (!link) return
      touch = e
      timer = setTimeout(() => show(link, 'touch'), 420)
    }, true)
    document.addEventListener('pointermove', e => {
      if (touch && Math.hypot(e.clientX - touch.clientX, e.clientY - touch.clientY) > 10) hide()
    }, {passive:true})
    for (const type of ['pointerup','pointercancel']) document.addEventListener(type, () => {
      if (touch) hide()
    })
    art.addEventListener('contextmenu', e => {
      if (held?.contains(e.target)) e.preventDefault()
    })
    art.addEventListener('click', e => {
      if (e.detail && held?.contains(e.target)) {
        e.preventDefault()
        e.stopPropagation()
        held = null
      }
    }, true)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true})
  else init()
})()
