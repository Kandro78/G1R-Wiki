// Reuse existing links so home keeps one main navigation and one playthrough panel.
;(() => {
  function prepareHome() {
    const banner=document.querySelector('#art .hero'), list=document.querySelector('#art .welcome section')
    if(!banner||!list||document.getElementById('start-here'))return
    const de=document.documentElement.lang==='de', t=(a,b)=>de?b:a
    const first=document.createElement('nav')
    first.id='start-here'
    const title=document.createElement('h2')
    title.id='start-here-title'
    title.textContent=t('New to the Colony?', 'Neu in der Kolonie?')
    first.setAttribute('aria-labelledby',title.id)
    first.append(title)
    const guides=[
      ['guides/first-hours/',t('Your first ten hours','Die ersten zehn Stunden')],
      ['joining-a-camp/',t('Choosing a camp','Ein Lager wählen')],
      ['missable/',t('Quests you can miss','Verpassbare Quests')]
    ]
    for (const [path,name] of guides) {
      const match=[...list.querySelectorAll('a')].find(a=>new URL(a.href).pathname.endsWith('/'+path))
      const a=match||document.createElement('a')
      a.textContent=name
      a.href=(de?'de/':'')+path
      first.append(a)
    }
    const returning=document.createElement('a')
    returning.className='returning-guide'
    returning.href=(de?'de/':'')+'guides/returning/'
    returning.textContent=t('Played Gothic (2001)? See what changed','Gothic (2001) gespielt? Das ist neu')
    first.append(returning)
    const sub=banner.querySelector('.sub')
    if(sub)sub.remove()
    banner.after(first)
    const shortcuts=banner.querySelector('.shortcuts')
    if(shortcuts){
      const quest=shortcuts.querySelector('a[href$="quests/"]')
      const items=shortcuts.querySelector('a[href$="items/"]')
      if(quest&&items)shortcuts.prepend(quest,items)
    }
    list.querySelector('h2').textContent=t('Planning your character','Dein Charakter')
    for(const [path,name] of [
      ['guides/builds/',t('Character builds','Charakterbuilds')],
      ['guides/before-joining/#camp-planner',t('Camp admission planner','Lageraufnahme planen')],
      ['guides/permanent/',t('Permanent bonuses','Dauerhafte Boni')]
    ]){
      const a=document.createElement('a')
      a.textContent=name
      a.href=(de?'de/':'')+path
      list.append(a)
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',prepareHome,{once:true})
  else prepareHome()
})()

