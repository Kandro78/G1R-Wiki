// Apply the saved choices before the page styles load, including on deep links.
(() => {
  const root = document.documentElement
  const key = 'g1r.appearance'
  const system = matchMedia('(prefers-color-scheme: dark)')
  const de = root.lang === 'de'
  const groups = [
    ['text', de ? 'Textgröße' : 'Text size', {
      small: de ? 'Klein' : 'Small', standard: 'Standard', large: de ? 'Groß' : 'Large'
    }],
    ['width', de ? 'Seitenbreite' : 'Page width', {
      standard: 'Standard', wide: de ? 'Breit' : 'Wide'
    }],
    ['theme', de ? 'Farbschema' : 'Color scheme', {
      // Keep the original value for readers who already chose the dark theme.
      dark: 'Gothic', rlyeh: "R'lyeh", light: de ? 'Hell' : 'Light', auto: de ? 'Automatisch' : 'Automatic'
    }]
  ]
  let prefs, panel
  function apply() {
    root.dataset.text = prefs.text
    root.dataset.width = prefs.width
    root.dataset.theme = prefs.theme === 'auto' ? (system.matches ? 'dark' : 'light') : prefs.theme
    if (panel) for (const input of panel.querySelectorAll('input')) {
      input.checked = prefs[input.name] === input.value
    }
  }
  function load() {
    let saved
    try { saved = JSON.parse(localStorage.getItem(key)) } catch {}
    prefs = { text: 'standard', width: 'standard', theme: 'dark' }
    for (const [name, , options] of groups) {
      if (typeof saved?.[name] === 'string' && Object.hasOwn(options, saved[name])) prefs[name] = saved[name]
    }
    apply()
  }
  load()
  system.addEventListener('change', apply)
  window.addEventListener('storage', e => { if (!e.key || e.key === key) load() })
  window.addEventListener('pageshow', e => { if (e.persisted) load() })
  document.addEventListener('DOMContentLoaded', () => {
    panel = document.getElementById('appearance')
    if (!panel) return
    const label = de ? 'Darstellung' : 'Appearance'
    const trigger = panel.querySelector('summary')
    trigger.title = label
    trigger.setAttribute('aria-label', label)
    const form = document.createElement('div')
    form.className = 'reader-options'
    for (const [name, title, labels] of groups) {
      const field = document.createElement('fieldset')
      if (name === 'theme') field.className = 'reader-colors'
      const legend = document.createElement('legend')
      legend.textContent = title
      field.append(legend)
      for (const [value, text] of Object.entries(labels)) {
        const option = document.createElement('label')
        const input = document.createElement('input')
        input.type = 'radio'
        input.name = name
        input.value = value
        option.append(input, text)
        field.append(option)
      }
      form.append(field)
    }
    form.addEventListener('change', e => {
      prefs[e.target.name] = e.target.value
      apply()
      try { localStorage.setItem(key, JSON.stringify(prefs)) } catch {}
    })
    panel.append(form)
    apply()
    panel.hidden = false
    const dismiss = e => {
      for (const popup of document.querySelectorAll('.top-in details[open]')) {
        if (e.type === 'keydown') popup.querySelector('summary').focus()
        else if (popup.contains(e.target)) continue
        popup.open = false
      }
    }
    document.addEventListener('click', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(e) })
  })
})()
