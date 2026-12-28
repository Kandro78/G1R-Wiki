(() => {
  'use strict'
  const de=new URLSearchParams(location.search).get('lang')==='de'
  const t=(en,ger)=>de?ger:en
  document.documentElement.lang=de?'de':'en'
  document.querySelector('#back').href=de?'de/':'./'
  document.querySelector('h1').textContent=t('Visit counting','Besucherstatistik')
  document.querySelector('#info').textContent=t(
    'Exclude this browser if you edit or test the wiki. This covers the English and German articles and map, across all playthroughs. Other browsers need their own setting. Clearing site data resets it. Past counts stay the same.',
    'Wenn du am Wiki arbeitest, kannst du diesen Browser von der Zählung ausnehmen. Das gilt für alle Spielprofile, beide Sprachen und die Karte. Richte jeden Browser einzeln ein. Beim Löschen der Websitedaten geht die Einstellung verloren. Bisherige Aufrufe bleiben erhalten.')
  const toggle=document.querySelector('button'),status=document.querySelector('output')
  const key='g1r.wiki.excludeViews.v1'
  function render(change=false){
    try{
      if(change){
        if(localStorage.getItem(key)==='1')localStorage.removeItem(key)
        else localStorage.setItem(key,'1')
      }
      const off=localStorage.getItem(key)==='1'
      status.textContent=off?t('This browser is excluded.','Dieser Browser ist ausgenommen.'):t('This browser uses normal counting.','Für diesen Browser gilt die normale Zählung.')
      toggle.textContent=off?t('Restore normal counting','Wieder mitzählen'):t('Exclude this browser','Diesen Browser ausnehmen')
      toggle.hidden=false
    }catch{
      status.textContent=t('Browser storage is blocked. No setting was saved.','Der Browser blockiert das Speichern. Es wurde nichts geändert.')
      toggle.hidden=true
    }
  }
  toggle.onclick=()=>render(true)
  window.addEventListener('storage',()=>render())
  window.addEventListener('pageshow',()=>render())
  render()
})()

