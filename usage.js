// Automatic counters never send query text. The feedback dialog sends only on explicit confirmation.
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
  function record(path, data) {
    if (document.prerendering) return
    try {
      if (localStorage.getItem('g1r.wiki.excludeViews.v1') === '1') return
    } catch { return }
    fetch(api + path, {method:'POST', headers:{'Content-Type':'application/json'},
      referrerPolicy:'no-referrer', credentials:'omit', keepalive:true,
      body:JSON.stringify({lang,...data})}).catch(()=>{})
  }
  const count=event=>{if(allowed.has(event))record('/api/usage',{event})}
  if (mapPage) {
    window.WikiCountOutcome = count
    return
  }
  const t=(en,de)=>lang==='de'?de:en
  function node(tag,text,cls){
    const el=document.createElement(tag)
    if (text)el.textContent=text
    if (cls)el.className=cls
    return el
  }
  function offer(term,reason,origin){
    if (document.querySelector('#share-search'))return
    const dialog=node('dialog')
    dialog.id='share-search'
    dialog.setAttribute('aria-labelledby','share-heading')
    dialog.setAttribute('aria-describedby','share-notice')
    dialog.dataset.original=''
    const heading=node('h2',t('Share this search?','Diese Suche teilen?'))
    heading.id='share-heading'
    const details=node('p',t('The wiki team will see the phrase below, the language and whether results appeared. Reports stay private and expire within 30 days.',
      'Das Wiki-Team sieht den Suchtext unten, die Sprache und ob es Treffer gab. Die Meldung bleibt privat und wird spätestens nach 30 Tagen gelöscht.'))
    details.id='share-notice'
    const label=node('label',t('Search phrase','Suchtext'))
    const edit=node('input')
    edit.type='text'
    edit.autocomplete='off'
    edit.spellcheck=false
    edit.value=term
    label.append(edit)
    const note=node('small',t('Up to 80 characters. Leave out personal details and links.','Bis zu 80 Zeichen. Bitte keine persönlichen Daten oder Links.'))
    const status=node('p')
    status.setAttribute('role','status')
    const actions=node('div',null,'share-actions')
    const cancel=node('button',t('Cancel','Abbrechen'))
    const send=node('button',t('Share search','Suche teilen'),'send-search')
    cancel.type=send.type='button'
    actions.append(cancel,send)
    dialog.append(heading,details,label,note,status,actions)
    document.body.append(dialog)
    const invalid=t('Enter a short search phrase without links or contact details.','Bitte gib einen kurzen Suchtext ohne Links oder Kontaktdaten ein.')
    cancel.onclick=()=>dialog.close()
    dialog.onclose=()=>{
      dialog.remove()
      if(origin.isConnected&&origin.getClientRects().length)origin.focus({preventScroll:true})
      else document.getElementById('q')?.focus({preventScroll:true})
    }
    dialog.oncancel=ev=>{if(send.disabled&&!send.hidden)ev.preventDefault()}
    edit.oninput=()=>{status.textContent=''}
    send.onclick=async()=>{
      if(send.disabled)return
      const phrase=edit.value.normalize('NFKC').trim().replace(/\s+/gu,' ')
      const lower=phrase.toLowerCase()
      if(Array.from(lower).length>80||!/\p{L}/u.test(lower)||
         !/^[\p{L}\p{M}\p{N} '"’!?,.:&()\u2013-]+$/u.test(lower)||
         /[\p{L}\p{N}]\.\p{L}{2,}|\b(?:https?|mailto|tel):|(?:\p{N}[\s().,:-]*){7}|(?:\d+\.){3}\d|[a-f0-9]{16,}/u.test(lower)){
        status.textContent=invalid
        edit.focus()
        return
      }
      send.disabled=cancel.disabled=edit.disabled=true
      status.textContent=t('Sending…','Wird gesendet…')
      const controller=new AbortController()
      const timeout=setTimeout(()=>controller.abort(),12000)
      try{
        const res=await fetch(api+'/api/search-feedback',{method:'POST',headers:{'Content-Type':'application/json'},
          referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',signal:controller.signal,
          body:JSON.stringify({lang,reason,term:phrase})})
        if(res.ok&&(await res.json()).ok===true){
          heading.textContent=t('Search shared','Suche geteilt')
          details.textContent=t('Your report went to the wiki team.','Das Wiki-Team hat deine Meldung erhalten.')
          status.textContent=''
          label.hidden=note.hidden=send.hidden=true
          cancel.textContent=t('Close','Schließen')
        }else if(res.status===400)status.textContent=invalid
        else if(res.status===429)status.textContent=t('Too many reports. Try again in a minute.','Zu viele Meldungen. Versuch es in einer Minute erneut.')
        else throw Error('feedback')
      }catch{
        status.textContent=t('Could not confirm delivery. Try again later.','Versand nicht bestätigt. Versuch es später erneut.')
      }finally{
        clearTimeout(timeout)
        cancel.disabled=false
        if(send.hidden)cancel.focus()
        else {send.disabled=edit.disabled=false;edit.focus()}
      }
    }
    dialog.showModal()
  }
  function bind() {
    const field = document.getElementById('q'), results = document.getElementById('qres')
    if (!field || !results) return
    let timer, pending=false, routes
    const options='[data-hit],.answer a'
    function prompt(){
      const raw=field.value.trim()
      if(!raw||!results.querySelector('#category'))return
      const reason=results.querySelector(options)?'irrelevant':'empty'
      const full=document.getElementById('grouped')
      const holder=results.hidden?full:results.lastElementChild
      if(!holder||holder.querySelector('.report-search'))return
      const trigger=node('button',t('Didn’t find it?','Nichts gefunden?'),'report-search')
      trigger.dataset.original=''
      trigger.type='button'
      trigger.setAttribute('aria-haspopup','dialog')
      trigger.onclick=()=>{flush();offer(raw,reason,trigger)}
      if(holder===full)full.querySelector('h2')?.after(trigger)
      else holder.append(trigger)
    }
    function opened(a,scope){
      if(!a||!scope)return
      const links=scope===results?scope.querySelectorAll(options):scope.querySelectorAll('a')
      const position=Array.prototype.indexOf.call(links,a)+1
      if(!position)return
      const dest=new URL(a.href)
      if(dest.origin!==location.origin)return
      if(!routes){
        const local=lang==='de'?'de/':''
        routes=new Map((window.WIKI?.pages||[]).map(p=>[new URL(local+(p.route||'./'),document.baseURI).pathname,p.slug]))
        routes.set(new URL('map.html',document.baseURI).pathname,'map')
      }
      const slug=routes.get(dest.pathname)
      if(slug)record('/api/search-open',{slug,position})
    }
    function flush() {
      clearTimeout(timer)
      if (!pending) return
      pending=false
      if (!field.value.trim() || !results.querySelector('#category')) return
      if (results.querySelector(options)) count('search_found')
      else if (results.querySelector('[role=status]')) count('search_empty')
    }
    field.addEventListener('input', ev => {
      prompt()
      if(ev.detail==='index-ready'||ev.detail==='full-results')return
      clearTimeout(timer)
      pending = !ev.isComposing && !!field.value.trim()
      if (pending) timer=setTimeout(flush, 1400)
    })
    field.addEventListener('keydown', ev => {
      if (!ev.isComposing && ev.key === 'Enter' && !ev.defaultPrevented && !results.hidden){
        flush()
        opened(results.querySelector('[data-hit]'),results)
      }
      if (ev.key === 'Escape') { pending=false; clearTimeout(timer) }
    },true)
    function activate(ev){
      if(ev.type==='auxclick'&&ev.button!==1)return
      const anchor=ev.target.closest('a')
      const scope=anchor?.closest('#qres,#grouped')
      if(!scope)return
      flush()
      opened(anchor,scope)
    }
    document.addEventListener('click',activate,true)
    document.addEventListener('auxclick',activate,true)
    window.addEventListener('pagehide',flush)
    prompt()
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',bind,{once:true})
  else bind()
})()

