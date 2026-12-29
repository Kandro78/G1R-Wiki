// Reuse the published walkthroughs, journal entries and progress keys.
(() => {
  'use strict'
  const de = document.documentElement.lang === 'de'
  const t = (en, ger) => de ? ger : en
  const node = (tag, cls, text) => {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text) n.textContent = text
    return n
  }
  const all = (root, selector) => [...root.querySelectorAll(selector)]
  const save = () => window.ItemPage?.get?.()

  function shortcuts(root) {
    const form = root.querySelector('.qfilters')
    const more = form?.querySelector('.qmore')
    const count = root.querySelector('.qcount')
    if (!more || !count || form.querySelector('.quest-shortcuts')) return
    more.open = false
    const strip = node('div', 'quest-shortcuts')
    strip.setAttribute('role','group')
    strip.setAttribute('aria-label', t('Quick filters','Schnellfilter'))
    const cards = all(root,'.qcard')
    const fields = Object.fromEntries(all(form,'select[data-k]').map(s => [s.dataset.k,s]))
    const available = (key, value) => fields[key] && [...fields[key].options].some(o => o.value === value)
    const snapshot = save()
    const limit = document.querySelector('#chapter')?.selectedIndex
    const ch = String(limit || snapshot?.chapter || 1)
    const buttons = []
    function offer(key, value, title) {
      if (!available(key,value)) return
      const b = node('button','',title)
      b.type = 'button'
      b.dataset.quick = key
      b.onclick = () => {
        const field = fields[key]
        field.value = field.value === value ? '' : value
        field.dispatchEvent(new Event('input',{bubbles:true}))
        field.dispatchEvent(new Event('change',{bubbles:true}))
      }
      strip.append(b)
      buttons.push([b, fields[key], value])
    }
    offer('ch', ch, t('Chapter ','Kapitel ')+ch)
    offer('risk', t('Quest can fail','Quest kann scheitern'), t('Missable','Verpassbar'))
    offer('type', t('Main quest','Hauptquest'), t('Main quests','Hauptquests'))
    offer('lock', 'yes', t('Before joining','Vor dem Beitritt'))
    offer('manual', 'no', t('Unfinished','Offen'))
    offer('status', t('Available','Verfügbar'), t('Available in save','Im Spielstand verfügbar'))
    const reset = form.querySelector('.dir-reset')
    // Keep the existing handler and advanced filters as the single source of truth.
    form.append(strip)
    if (reset) form.append(reset)
    const zero = node('p','qf-empty',t('No matching quests. Clear a filter or try a shorter name.','Keine passenden Quests. Entferne einen Filter oder kürze den Suchbegriff.'))
    count.after(zero)
    function sync() {
      for (const [b,field,value] of buttons) b.setAttribute('aria-pressed',String(field.value===value))
      if (reset) reset.hidden = !form.querySelector('input[type=search]').value && !Object.values(fields).some(s=>s.value)
      // The native checklist filter covers manually checked quests. Completed and
      // failed quests from an imported save are also closed for this playthrough.
      if (snapshot && fields.manual?.value === 'no') {
        const state = snapshot.questStates || {}
        for (const c of cards) if (['Succeeded','Failed'].includes(state[c.dataset.key])) c.hidden = true
        const shown = cards.filter(c=>!c.hidden)
        const active = shown.filter(c=>state[c.dataset.key]==='Running').length
        count.textContent = shown.length+' / '+cards.length+t(' quests · Active ',' Quests · Aktiv ')+active
      }
      zero.hidden = cards.some(c=>!c.hidden)
    }
    root.addEventListener('input',sync)
    reset?.addEventListener('click',sync)
    sync()
  }

  function anchor(id,label) {
    const a = node('a','',label)
    a.href = location.pathname+location.search+'#'+id
    a.dataset.go = id
    return a
  }
  function start(art,root,slug) {
    // Leave the chapter-limited objective reader in charge of spoiler protection.
    if (root.querySelector('.quest-full') || document.documentElement.matches('.limited,.safe-mode')) return
    const guide = root.querySelector('.quest-help')
    const steps = guide && all(guide,':scope > ol > li')
    if (!steps?.length || document.getElementById('quest-next-step')) return
    const lead = node('section','quest-first')
    lead.id = 'quest-next-step'
    const row = node('p')
    const nav = node('nav')
    nav.setAttribute('aria-label',t('Walkthrough navigation','Navigation zur Lösung'))
    const walkthrough = anchor('quest-walkthrough',t('Walkthrough','Lösung'))
    const checklist = anchor('quest-checklist',t('Checklist','Checkliste'))
    nav.append(walkthrough,checklist)
    if (/^admission-to-the-(old|new|swamp)-camp$/.test(slug)) {
      nav.append(anchor('camp-planner', t('Camp planner','Lagerbeitritt planen')))
    }
    const warning = root.querySelector('#quest-warning')
    if (warning) {
      const text = [...warning.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()
      const camps = all(warning,'a[data-article^="quest-admission-to-"]').map(a=>a.dataset.article.split('-').at(-2))
      const names = {old:t('the Old Camp','dem Alten Lager'),new:t('the New Camp','dem Neuen Lager'),swamp:t('the Swamp Camp','dem Sumpflager')}
      const lock = camps.length===3 ? t('Finish before joining any camp.','Vor dem Lagerbeitritt abschließen.') :
        camps.length && camps.every(c=>names[c]) ? t('Finish before joining ','Scheitert beim Beitritt zu ')+camps.map(c=>names[c]).join(t(' or ',' oder '))+'.' : ''
      const label = text || lock
      if (label) {
        const risk = anchor('quest-warning',label)
        risk.className = 'qf-risk'
        nav.append(risk)
      }
    } else if (slug==='whistlers-sword') {
      const risk = anchor('guide-step-3',t('Returning Whistler’s ore can fail the quest.','Wenn du Whistler das Erz zurückgibst, kann die Quest scheitern.'))
      risk.className = 'qf-risk'
      nav.append(risk)
    }
    // Copy only the prose of the first public instruction. Never expand answers,
    // optional routes, picture captions or later steps into the header.
    if (guide.open) {
      const first=steps[0].cloneNode(true)
      for(const extra of all(first,'ol,ul,details,div,figure,button,strong,span[id],nav,.spoiler')) extra.remove()
      const prose=first.textContent.trim()
      if(prose) {
        row.append(node('b','',t('First step','Erster Schritt')), ' ', ...first.childNodes)
        lead.append(row)
      }
    }
    lead.append(nav)
    const ctrl = art.querySelector(':scope > .control')
    ;(ctrl || root).before(lead)
  }

  // Journal numbering differs from display order. Keys here refer to published
  // #step-N anchors, never the independent walkthrough paragraph numbers.
  const optionalSteps = {
    'test-of-faith':[3],
    'the-raid':[1],
    'the-brotherhoods-plan':[1],
    'orc-cemetery':[5],
    'the-vanished-warder':[4,5,6],
    'the-almanac':[1],
    'ulberts-storage-shed':[2],
    'admission-to-the-swamp-camp':[10],
    'the-path-chosen':[2]
  }
  const options = {
    'admission-to-the-new-camp':{
      ids:[3,4], title:t('Optional standing','Zusätzlicher Ruf'),
      tip:t('Reach level 5 and 45 standing. You can skip the 400 ore payment if you already have enough standing.','Du brauchst Stufe 5 und 45 Rufpunkte. Hast du schon genug Ruf, kannst du dir die 400 Erz sparen.')
    },
    'casting-shadows':{
      ids:[1,2,3,4,5,7,8], title:t('Choose jobs for standing','Aufträge für Ruf auswählen'),
      tip:t('Reach 16 standing, then speak to Diego. You can skip the remaining jobs.','Sammle 16 Rufpunkte und sprich mit Diego. Die übrigen Aufträge kannst du auslassen.')
    },
    'admission-to-the-swamp-camp':{
      ids:[1,2,3,5,7],title:t('Choose four of five gurus','Vier von fünf Gurus wählen'),
      tip:t('At level 5, four votes are enough. Asking Lester for advice only helps with Baal Namib.','Ab Stufe 5 reichen vier Stimmen. Lesters Rat brauchst du nur für Baal Namib.')
    }
  }
  function checklist(art,root,slug) {
    const section = root.querySelector('#quest-checklist')
    if (!section) return
    const choice = section.querySelector('.qpath')
    const opt = optionalSteps[slug] || []
    const alt = options[slug]
    if (!(choice||opt.length||alt)) return
    const entries = all(section,':scope > ol > li').map(el=>{
      const id = Number(el.id.slice(5))
      const box = el.querySelector('input[data-save]')
      let tag = '', kind = 'core'
      if (opt.includes(id) || el.hasAttribute('data-optional')) {
        kind = 'optional'
        tag = t('Optional','Freiwillig')
        if (slug==='ulberts-storage-shed') tag=t('Only if you need the key','Nur wenn der Schlüssel fehlt')
        if (slug==='the-path-chosen') tag=t('Only if challenged','Nur bei Herausforderung')
      } else if (alt?.ids.includes(id)) {
        kind = 'choice'
        tag = alt.title
      } else if (slug==='admission-to-the-swamp-camp' && id===6) {
        kind='choice'
        tag=t('Only for Baal Namib','Nur für Baal Namib')
      } else if (el.classList.contains('qbranch')) {
        kind='branch'
        // The published route picker owns the route labels and hidden states.
      } else tag = t('Required','Erforderlich')
      return {id,el,box,kind,tag}
    })
    if (!entries.length || entries.some(r=>!r.box)) return
    const tools = section.querySelector('.qtools')
    if (alt?.tip) tools.before(node('p','qf-guidance',alt.tip))
    for (const r of entries) {
      r.el.dataset.objective = r.kind
      if (r.tag) {
        const tag=node('span','qf-label',r.tag)
        r.el.prepend(tag)
        tag.id = 'qf-tag-'+r.id
        r.box.setAttribute('aria-describedby',tag.id)
      }
    }
    const progress = section.querySelector('.qprogress')
    const count = root.querySelector('.qquick .qcount')
    const mark = art.querySelector('.control input[data-save^="done."]')
    const finish = root.querySelector('.qconfirm')
    const votes = root.querySelector('.qvotes')
    const focus = root.querySelector('.qfocus')
    const notice = focus?.querySelector(':scope > p')
    const required=entries.filter(r=>r.kind==='core')
    const total = list=>list.filter(r=>r.box.checked).length
    // The chapter reader copies one label at a time. Only label the visible task.
    function currentLabel(){
      const label=focus?.querySelector('div[aria-live] label')
      if(!label||label.querySelector('.qf-label'))return
      const task=entries.find(r=>(r.el.dataset.hint||r.box.closest('label').textContent.trim())===label.textContent.trim())
      if(task?.tag&&task.kind!=='core')label.prepend(node('span','qf-label',task.tag+' · '))
    }
    focus?.addEventListener('click',currentLabel)
    function update() {
      const chosen = !choice || choice.value !== ''
      const branch = entries.filter(r=>r.kind==='branch' && !r.el.hidden)
      const active = chosen ? required.concat(branch) : required
      const support = votes && alt ? total(entries.filter(r=>alt.ids.includes(r.id))) : null
      const ready = total(active)===active.length && (support===null || support>=4)
      let status = t('Required ','Erforderlich ')+total(active)+'/'+active.length
      if (choice && !chosen) status = t('Shared steps ','Gemeinsame Schritte ')+total(active)+'/'+active.length
      if (support!==null) {
        status += t(' · Votes ',' · Stimmen ')+support+(support>4?'':'/4')
        if(support>4)votes.textContent=t('All five supporters checked','Alle fünf Fürsprecher markiert')
      }
      const extras = entries.filter(r=>!active.includes(r)&&!r.el.hidden)
      if (extras.length && !votes) status += t(' · Other steps checked ',' · Weitere abgehakt ')+total(extras)
      if (progress) progress.textContent = status
      if (notice) notice.textContent = status
      currentLabel()
      if (count) count.textContent = total(entries) ? ' · '+status : ''
      if (finish) {
        const complete = ready && (chosen || [...choice.options].slice(1).some(o=>{
          const skip = o.dataset.skip.split(',').map(Number)
          return branch.every(r=>skip.includes(r.id)||r.box.checked)
        }))
        finish.hidden = Boolean(mark?.checked)||!complete
      }
    }
    art.addEventListener('change',update)
    root.addEventListener('click',ev=>{
      if (ev.target.closest('[data-jump]')) update()
    })
    update()
  }
  function mount(){
    const art = document.querySelector('#art')
    const root = art?.querySelector('.quest-page')
    if (!root || root.hasAttribute('data-quest-focus')) return
    root.setAttribute('data-quest-focus','')
    if (root.matches('.qdir')) return shortcuts(root)
    const slug = root.querySelector('.quest-help[data-for]')?.dataset.for?.slice(6)
    if (!slug) return
    if (slug==='admission-to-the-new-camp') {
      const list = root.querySelector('#guide-step-4')?.nextSibling
      if (list?.nodeType===3 && /20/.test(list.textContent) && /Lares/.test(list.textContent)) {
        list.textContent=t('Give Diego the changed list. Return to Lares to earn the next 20 points.','Gib Diego die geänderte Liste. Melde dich anschließend bei Lares, um die weiteren 20 Rufpunkte zu bekommen.')
      }
    }
    start(art,root,slug)
    checklist(art,root,slug)
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true})
  else mount()
})()
