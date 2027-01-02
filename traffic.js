(() => {
  'use strict'
  const de=new URLSearchParams(location.search).get('lang')==='de'
  const t=(en,ger)=>de?ger:en
  document.documentElement.lang=de?'de':'en'
  document.querySelector('#back').href=de?'de/':'./'
  document.querySelector('h1').textContent=t('Visit counting','Besucherstatistik')
  document.querySelector('#info').textContent=t(
    'You can exclude this browser from page views, searches and route counts. This applies to every playthrough in both languages. Set it separately in other browsers. Clearing site data resets your choice. Past counts stay the same.',
    'Du kannst diesen Browser von der Zählung der Seitenaufrufe, Suchen und Routen ausnehmen. Das gilt für alle Spielprofile in beiden Sprachen. Die Einstellung gilt pro Browser und geht beim Löschen der Websitedaten verloren. Bisherige Zahlen bleiben erhalten.')
  const detail=document.createElement('p')
  detail.textContent=t(
    'The wiki counts searches and directions by day, language and outcome. For opened search results it also counts the destination and its position in the results. These counters never receive your search terms, map positions or save data.',
    'Das Wiki zählt Suchen und Routen nach Tag, Sprache und Ergebnis. Bei geöffneten Treffern zählt es auch die Zielseite und ihre Position in der Liste. Diese Zähler erhalten keine Suchbegriffe, Kartenpositionen oder Spielstandsdaten.')
  document.querySelector('#info').after(detail)
  const consent=document.createElement('p')
  consent.textContent=t(
    'You can separately choose to share an unsuccessful search, even if counting is off. Only when you confirm will the wiki team receive your edited phrase, language and whether any results appeared. These reports are private and expire within 30 days.',
    'Unabhängig von der Zählung kannst du eine erfolglose Suche freiwillig teilen. Erst nach deiner Bestätigung erhält das Wiki-Team den bearbeiteten Suchtext, die Sprache und die Angabe, ob es Treffer gab. Die Meldungen bleiben privat und werden spätestens nach 30 Tagen gelöscht.')
  detail.after(consent)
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

