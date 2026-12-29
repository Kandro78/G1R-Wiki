// Only send a language and a fixed outcome. No query text or map data.
;(() => {
  'use strict'
  function preferences(){
    const foot=document.getElementById('foot')
    if(!foot || foot.querySelector('[data-counts]'))return
    const a=document.createElement('a'), de=document.documentElement.lang==='de'
    a.dataset.counts=''
    a.textContent=de?'Besucherstatistik':'Visit counting'
    a.href=de?'traffic.html?lang=de':'traffic.html'
    const seal=foot.querySelector('.manuscript-seal')
    if(seal)seal.before(' ',a)
    else foot.append(' ',a)
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',preferences,{once:true})
  else preferences()
  const api = document.querySelector('meta[name="wiki-comments"]')?.content?.replace(/\/+$/, '')
  const preview = /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(api)
  if (!preview && (!api || location.origin !== 'https://kandro78.github.io' || navigator.webdriver)) return
  const allowed = new Set(['search_found','search_empty','route_found','route_special','route_blocked','route_missing','route_failed'])
  const mapPage = location.pathname.endsWith('/map.html')
  const lang = (mapPage ? new URLSearchParams(location.search).get('lang') : document.documentElement.lang) === 'de' ? 'de' : 'en'
  function count(event) {
    if (!allowed.has(event) || document.prerendering) return
    try {
      if (localStorage.getItem('g1r.wiki.excludeViews.v1') === '1') return
    } catch { return }
    fetch(api + '/api/usage', {method:'POST', headers:{'Content-Type':'application/json'},
      referrerPolicy:'no-referrer', credentials:'omit', keepalive:true,
      body:JSON.stringify({lang,event})}).catch(()=>{})
  }
  if (mapPage) {
    window.WikiCountOutcome = count
    return
  }
  function bind() {
    const field = document.getElementById('q'), results = document.getElementById('qres')
    if (!field || !results) return
    let timer, pending=false
    function flush() {
      clearTimeout(timer)
      if (!pending) return
      pending=false
      if (!field.value.trim() || !results.querySelector('#category')) return
      if (results.querySelector('[data-hit],.answer a')) count('search_found')
      else if (results.querySelector('[role=status]')) count('search_empty')
    }
    field.addEventListener('input', ev => {
      clearTimeout(timer)
      pending = !ev.isComposing && !!field.value.trim()
      if (pending) timer=setTimeout(flush, 1400)
    })
    field.addEventListener('keydown', ev => {
      if (!ev.isComposing && ev.key === 'Enter') flush()
      if (ev.key === 'Escape') { pending=false; clearTimeout(timer) }
    },true)
    results.addEventListener('click',ev=>{ if(ev.target.closest('a'))flush() },true)
    window.addEventListener('pagehide',flush)
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',bind,{once:true})
  else bind()
})()

