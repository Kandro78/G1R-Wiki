// Public data is rendered ahead of time. Only the interactive filters read a local save.
function atlasView(W,de,dict={}){
const by=Object.fromEntries(W.pages.map(p=>[p.slug,p])), base=de?'de/':'', t=(a,b)=>de?b:a
const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const tr=n=>de?dict[n]||n:n
const name=s=>de&&(by[s]?.npcTitleDe||dict[by[s]?.title]||by[s]?.de)||by[s]?.title||s
const link=(s,label,query='')=>by[s]?`<a href="${base+by[s].route+query}">${e(label||name(s))}</a>`:e(label||s)
const map=(xy,label)=>`<a href="map.html?container=${xy.join(',')}${de?'&amp;lang=de':''}">${e(label||t('Map','Karte'))}</a>`
const join=xs=>xs.filter(Boolean).join(' · ')
const cmp=(a,b)=>a.localeCompare(b,de?'de':'en',{numeric:true})
const unique=xs=>[...new Set(xs)].sort(cmp)
const ore=t('ore','Erz'),difficulty=[t('Novice','Anfänger'),'Gothic',t('Hard','Schwer')]
const chapter=n=>n?t('Ch. ','Kap. ')+n:t('Orc Enclave battle','Kampf in der Ork-Enklave')
const fold=(head,body)=>`<details><summary>${head}</summary>${body}</details>`
const select=(key,label,options)=>`<label>${label}<select name="${key}">${options.map(([id,n])=>`<option value="${e(id)}">${e(n)}</option>`).join('')}</select></label>`
const search=hint=>`<label>${t('Search','Suche')}<input type="search" name="find" placeholder="${hint}"></label>`
const tools=body=>`<div class="atlas-tools" hidden>${body}<button type="button" class="atlas-reset">${t('Reset','Zurücksetzen')}</button><output aria-live="polite"></output></div><p class="atlas-empty" hidden>${t('No results. Try a different area or clear the filters.','Keine Treffer. Wähle ein anderes Gebiet oder setze die Filter zurück.')}</p>`
const table=(cols,rows,cls='')=>`<table class="wikitable ${cls}"><thead><tr>${cols.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
const columns=xs=>xs.map(v=>`<td>${v}</td>`).join('')
const quick=(links)=>`<nav class="atlas-quick">${join(links)}</nav>`
const packed=rows=>rows.map(r=>r.join(',')).join('|')
const deliveries=(rows,mode='',level='',upto=false)=>{
 const qty=r=>mode===''?r.slice(1).join(' / '):r[+mode+1]
 if(upto&&level&&level!=='0'){
  const total=[0,0,0,0]
  for(const row of rows)for(let i=1;i<=3;i++)total[i]+=row[i]
  return `<strong>${qty(total)}</strong><small>${t('Through chapter ','Bis Kapitel ')+e(level)}</small>`
 }
 return rows.map(r=>`<div>${chapter(r[0])} · <strong>${qty(r)}</strong></div>`).join('')
}
function merchants(p){
 const rows=p.atlas.slice().sort((a,b)=>cmp(name(a[0]),name(b[0]))||cmp(name(a[1]),name(b[1])))
 const traders=unique(rows.map(r=>r[1])).sort((a,b)=>cmp(name(a),name(b)))
 const cats=unique(rows.map(r=>by[r[0]].info.Category))
 const levels=Array.from({length:6},(_,i)=>[i+1,chapter(i+1)])
 const form=tools(search(t('Item or merchant','Gegenstand oder Händler'))+
  select('merchant',t('Merchant','Händler'),[['',t('All merchants','Alle Händler')],...traders.map(k=>[k,name(k)])])+
  select('category',t('Category','Kategorie'),[['',t('All categories','Alle Kategorien')],...cats.map(k=>[k,tr(k)])])+
  select('difficulty',t('Resources','Ressourcen'),[['',t('Compare all','Alle vergleichen')],...difficulty.map((v,i)=>[i,v])])+
  select('chapter',t('Delivery','Lieferung'),[['',t('All chapters','Alle Kapitel')],...levels,[0,chapter(0)]])+
  select('period',t('Quantities','Mengen'),[['',t('New deliveries','Neue Lieferungen')],['sum',t('Total to chapter','Summe bis Kapitel')]])+
  `<label>${t('Max. value per item','Max. Wert pro Stück')}<input name="price" type="number" min="0" placeholder="${ore}"></label>`)
 const content=rows.map(([s,m,value,rr,restricted])=>{
   const cat=by[s].info.Category
   const info=`${link(s)}<small>${e(tr(cat))}${restricted?t(' · Trade restricted',' · Handel eingeschränkt'):''}</small>`
   const who=`${link(m)}<small>${e(tr(by[m].info.Camp))}</small>`
   return `<tr data-item="${s}" data-merchant="${m}" data-qty="${packed(rr)}" data-cat="${e(cat)}" data-cost="${value}" data-alt="${e([by[s].title,by[s].de,by[m].title].join(' '))}">${columns([info,who,value+' '+ore,deliveries(rr)])}</tr>`
 })
 return quick([link('ore'),link('exploration',t('Mining','Bergbau'),'?kind=mine'),link('crafting')])+
 `<p>${t('Compare deliveries to','Vergleiche die Lieferungen an')} ${traders.length} ${t('merchants. Search for an item to see who receives it and when.','Händler. Suche nach einem Gegenstand, um zu sehen, wer ihn wann erhält.')}</p>`+
 fold(t('How stock and prices work','Wie Vorräte und Preise funktionieren'),`<p>${t('Chapter 1 lists starting stock. Later entries are additions when the chapter begins. The Orc Enclave battle has its own deliveries. No daily refill is confirmed.','Kapitel 1 zeigt den Anfangsbestand. Spätere Lieferungen kommen zu Kapitelbeginn hinzu. Für den Kampf in der Ork-Enklave gibt es eigene Lieferungen. Eine tägliche Auffüllung ist nicht belegt.')}</p><p>${t('Select a chapter and use Total to chapter to add up scheduled deliveries. Totals exclude the separate battle event and ignore purchases. Repeated entries for the same delivery are added together. The game may handle duplicates differently.','Wähle ein Kapitel und dann Summe bis Kapitel, um die Lieferungen zusammenzurechnen. Käufe und die gesonderte Kampflieferung bleiben unberücksichtigt. Mehrfache Einträge derselben Lieferung werden addiert. Das Spiel kann sie anders behandeln.')}</p><p>${t('The ore value is the base value of one item. Final prices and remaining stock depend on your game. Some books and maps also carry a trade restriction. Resale is unconfirmed. The camp is the merchant’s affiliation. Open their page to check their daily route.','Der Erzwert ist der Grundwert eines Stücks. Den aktuellen Preis und Restbestand siehst du im Spiel. Manche Bücher und Karten haben eine Handelsbeschränkung. Der Wiederverkauf ist unbestätigt. Das Lager zeigt die Zugehörigkeit. Den Tagesablauf findest du auf der Händlerseite.')}</p>`)+
 form+`<p class="atlas-order">${t('Quantities','Mengen')} · <span>${difficulty.join(' / ')}</span></p>`+
 table([t('Item','Gegenstand'),t('Seller','Händler'),t('Unit value','Stückwert'),t('Delivery and quantity','Lieferung und Menge')],content,'atlas-data atlas-goods')
}
const kinds={
 door:['Doors','Türen'],secret:['Secret passages','Geheimgänge'],switch:['Switches','Schalter'],winch:['Gate mechanisms','Tormechanismen'],statue:['Statues','Statuen'],altar:['Altars','Altäre'],device:['Other mechanisms','Weitere Mechanismen'],mine:['Mining','Bergbau'],bed:['Beds','Betten']
}
const areas={cemetery:['Orc Cemetery','Orkfriedhof'],fog:['Fog Tower','Nebelturm'],west:['West of the Old Camp','Westlich vom Alten Lager'],coast:['Shipwreck coast','Schiffswrackküste'],cavalorn:['Cavalorn’s valley','Cavalorns Tal'],outskirts:['Old Camp outskirts','Vor dem Alten Lager'],forest:['Eastern forest','Östlicher Wald'],tundra:['Tundra','Tundra'],arena:['Orc arena','Orkarena'],interior:['Outside the map','Außerhalb der Karte'],wilds:['Wilderness','Wildnis']}
const region=k=>areas[k]?t(...areas[k]):name(k)
const german={
 'Gallery':'Stollen','Dungeons':'Kerker','Tower':'Turm','Large tower':'Großer Turm','Cellar':'Keller','Gate':'Tor','Prison canteen':'Gefängniskantine','Dungeon':'Kerker','Guards’ kitchen':'Küche der Wachen','Forge':'Schmiede','Guard cell':'Wachzelle','Ore baron room':'Zimmer der Erzbarone','Library door':'Bibliothekstür','Goblin cave':'Goblinhöhle','Temple of Innos':'Innostempel','Fence gate':'Zauntor','Crypt entrance':'Kryptaeingang','Torture platform':'Folterplattform','Tower stone door':'Turmsteintür',
 'Storage Room Door':'Lagerraum','Loot Cave Door':'Höhle mit Beute','Tower Door':'Turmtür','Stash Door':'Versteck','Loot Cage Door':'Käfig mit Beute','Abandoned Gallery Door':'Verlassener Stollen','Winch Gate':'Windentor','Cellar Cages Door':'Käfige im Keller','Cave Lee Door':'Lees Höhle','Cave Tavern Door':'Taverne in der Höhle','Rice Lord Door':'Tür des Reislords','Armory Door':'Waffenkammer','Cell12 Bandit Door':'Banditenzelle 12','Cellar Door':'Kellertür','Fisk Storage Door':'Fisks Lager','Gomez Room Door':'Gomez’ Zimmer','Mages Room 01 Door':'Magierzimmer 01','Mages Room 02 Door':'Magierzimmer 02','Mages Room 03 Door':'Magierzimmer 03','Merchant Secret Passage Door':'Geheimgang der Händler','Prison Dungeons Cell 06 Door':'Kerkerzelle 06','Prison Dungeons Cell 09 Door':'Kerkerzelle 09','Prison Dungeons Cell 23 Door':'Kerkerzelle 23','Prison Dungeons Moat Door':'Kerker am Graben','Raven Room 02 Door':'Ravens Zimmer 02','Santino Door':'Santinos Tür','Captain Ship Door':'Kapitänskajüte','Abandoned Mine Fence Door':'Zaun der Verlassenen Mine','Orc Graveyard Puzzle Door':'Rätseltür im Orkfriedhof','Abandoned Mine Ulu Talisman Door':'Tür für den Orktalisman','Main Tomb Gate':'Tor zur Hauptgruft',
 'Door':'Tür','Bed':'Bett','Gate mechanism':'Tormechanismus','Wall deposit':'Wandvorkommen','Ground deposit':'Bodenvorkommen','Orc lever':'Orkhebel','Secret passage':'Geheimgang','Blood switch':'Blutschalter','Switch':'Schalter','Hidden wall lever':'Versteckter Wandhebel','Lava extractor':'Lavaförderer','Bookshelf':'Bücherregal','Teleport station':'Teleportstation','Tower stone altar':'Turmsteinaltar','Bell':'Glocke','Statue of Adanos':'Adanosstatue','Statue of Innos':'Innosstatue','Statue of Beliar':'Beliarstatue'
}
function objectName(n){
 const key=n.replace(/ \d+$/,'')
 return de&&german[key]?german[key]+n.slice(key.length):n
}

function exploration(p){
 const {objects,warps}=p.atlas
 const focus=(k,text)=>link('exploration',text||t(...kinds[k]),'?kind='+k)
 const regions=unique(objects.map(o=>o.area)).sort((a,b)=>cmp(region(a),region(b)))
 const groups=Object.keys(kinds)
 const form=tools(search(t('Object, key or ID','Objekt, Schlüssel oder ID'))+
  select('kind',t('Object','Objekt'),[['',t('All objects','Alle Objekte')],...groups.map(k=>[k,t(...kinds[k])])])+
  select('area',t('Area','Gebiet'),[['',t('All areas','Alle Gebiete')],...regions.map(k=>[k,region(k)])])+
  select('status',t('Details','Details'),[['',t('All entries','Alle Einträge')],['key',t('Key or item listed','Mit Schlüssel oder Gegenstand')],['pin',t('World map','Weltkarte')],['off',t('Without a map pin','Ohne Kartenpunkt')]]))
 const rows=objects.slice().sort((a,b)=>groups.indexOf(a.kind)-groups.indexOf(b.kind)||cmp(region(a.area),region(b.area))||cmp(a.id,b.id))
 const locCount={}
 const entries=rows.map(o=>{
   const label=objectName(o.label),id=o.area+'/'+o.label
   const index=locCount[id]=(locCount[id]||0)+1
   const badge=o.area==='interior'?'':o.near?t('Near ','Nähe '):''
   const place=badge+link(o.area,region(o.area))
   const detail=join([e(o.id),o.xyz?'XYZ '+o.xyz.join(', '):''])
   const pin=o.xy?map(o.xy):o.xyz?t('Beyond world map','Außerhalb der Weltkarte'):t('No exact match','Keine eindeutige Position')
   const keys=join([o.tier?t('Tier ','Stufe ')+o.tier:'',...o.keys.map(s=>link(s))])
   const action=keys||(o.kind==='mine'?link('item-pickaxe'):o.kind==='bed'?t('Check ownership','Besitz prüfen'):t(...kinds[o.kind]))
   return `<tr data-kind="${o.kind}" data-area="${o.area}" data-key="${o.keys.join(' ')}" data-id="${e(o.id)}" data-pos="${o.xy?'pin':'off'}">${columns([
     `<strong>${e(label)}${index>1?' '+index:''}</strong>`+fold(t('Details','Details'),detail),
     place+'<br>'+pin,action])}</tr>`
 })
 const filterLinks=quick([focus('door'),focus('switch'),focus('secret'),focus('mine'),focus('bed'),link('chests'),link('locations')])
 const runeRows=Object.entries(warps).map(([uid,[s,xy,mana]])=>{
  const label=uid==='WP_NC_TELEPORT_02'?t('Camp entrance when access is blocked','Bei gesperrtem Zugang am Lagereingang'):uid==='WP_NC_TELEPORT_01'?t('Water Mages','Wassermagier'):t('Arrival point','Ankunftsort')
  return `<tr>${columns([link(s),mana+' Mana',map(xy,label)])}</tr>`
 })
 const card=(en,ger,body,links)=>fold(t(en,ger),`<p>${body}</p><p>${join(links)}</p>`)
 const bed=objects.find(o=>o.id.toUpperCase()==='IO_NC_BED_SHRIKE')
 const guide=
 card('A bed of your own','Eine eigene Schlafstelle',t('In the New Camp, ask Gorn about a hut. You can persuade Shrike to move out. Before sleeping elsewhere, check who owns the bed. The map shows sleeping places, including beds used by NPCs. It cannot confirm permission.','Frag Gorn im Neuen Lager nach einer Hütte. Du kannst Shrike zum Auszug überreden. Prüfe bei anderen Betten, wem sie gehören. Die Karte enthält auch Schlafplätze von anderen Figuren. Ob du sie benutzen darfst, ist nicht für jedes Bett bekannt.'),[link('quest-a-roof-over-my-head'),bed?.xy&&map(bed.xy,t('Shrike’s bed','Shrikes Bett')),focus('bed')])+
 card('Mining ore','Erz abbauen',t('Bring a pickaxe. The three deposit types start with 5, 10 or 15 ore. Wall and ground markers identify how to reach a deposit. The game files do not specify which amount each marker uses or when it refills.','Nimm eine Spitzhacke mit. Die drei Arten von Vorkommen enthalten anfangs 5, 10 oder 15 Erz. Die Markierungen unterscheiden Wand und Boden. Erzmenge pro Punkt und Zeitpunkt der Auffüllung sind nicht belegt.'),[focus('mine'),link('item-pickaxe'),link('item-pickaxe-crafted'),link('item-pickaxe-crafted-master'),link('ore')])+
 card('Underwater at the shipwreck','Unter Wasser am Wrack',t('During the mercenary initiation, Myxir asks you to trace a magical source. Dive inside the wreck and look for a book. Return it to Myxir before reporting to Lee. Homer teaches diving.','Bei der Aufnahme als Söldner sollst du für Myxir die Quelle der Magie finden. Tauch ins Wrack und suche dort ein Buch. Gib es Myxir, bevor du dich bei Lee meldest. Homer unterrichtet Tauchen.'),[link('quest-joining-the-mercenaries'),link('myxir'),link('homer')])+
 fold(t('Rune arrival points','Ankunftsorte der Teleportrunen'),table([t('Rune','Rune'),t('Cost','Kosten'),t('Destination','Ziel')],runeRows))+
 card('Gates and hidden passages · spoilers','Tore und Geheimgänge · Spoiler',t('At the monastery, enter through the crack with a transformation spell and use the winch inside. At the Orc Cemetery entrance, the pulley responds to hits only during the cemetery quest. The jaw gate needs two triggers. In the Old Citadel, the bell opens a way down into the cellar.','Schlüpfe im Kloster mit einem Verwandlungszauber durch den Spalt und betätige innen die Winde. Am Orkfriedhof reagiert der Flaschenzug nur während der zugehörigen Quest auf Treffer. Das Kiefertor braucht zwei Auslöser. Im Alten Kastell öffnet die Glocke den Weg in den Keller.'),[link('quest-the-focus-in-the-monastery-ruins'),link('quest-orc-cemetery'),link('old-citadel'),focus('secret')])+
 card('Sunken Tower altars · spoilers','Altäre im versunkenen Turm · Spoiler',t('Bring both tower stones. Altar A consumes Tower Stone I and altar B consumes Tower Stone II. Both must be active to trigger the second door. The two shrine markers share an ID, so the map cannot distinguish A from B.','Nimm beide Turmsteine mit. Altar A verbraucht Turmstein I und Altar B Turmstein II. Beide Altäre müssen aktiv sein, um die zweite Tür auszulösen. Die beiden Kartenpunkte haben dieselbe Kennung. Ihre Zuordnung zu A und B ist offen.'),[link('item-tower-stone-i'),link('item-tower-stone-ii'),focus('altar'),link('xardas-sunken-tower')])+
 card('Bookshelves and winches · spoilers','Bücherregale und Winden · Spoiler',t('The Mountain Fortress library checks three shelves in the order A, B, C. Their left-to-right order is unknown. The Orc Cemetery’s missing-winch puzzle checks a single lever. Lever A opens the intended door, lever B the other one. The script does not identify their physical sides.','Die Bibliothek der Bergfestung prüft die drei Regale in der Reihenfolge A, B, C. Ihre Anordnung im Raum ist unklar. Beim Rätsel um die fehlende Winde auf dem Orkfriedhof zählt ein einzelner Hebel. Hebel A öffnet die vorgesehene Tür, Hebel B die andere. Auf welcher Seite die Hebel liegen, geht aus dem Skript nicht hervor.'),[link('mountain-fortress'),focus('switch'),focus('winch')])+
 fold(t('Statue and cryptex settings · spoilers','Statuen und Kryptex · Spoiler'),`<p>${t('The numbers are position indices starting at zero. Each statue has six positions. The three cryptex wheels have eight. A saved puzzle can already be partway through.','Die Positionen zählen ab null. Jede Statue hat sechs Stellungen, jedes der drei Kryptexräder acht. In einem Spielstand kann sich die Ausgangslage bereits geändert haben.')}</p>`+
 table([t('Control','Element'),t('Initial position','Anfangsstellung'),t('Target','Ziel')],[['Adanos',5,1],['Beliar',1,5],['Innos',5,0],['Cryptex A',1,0],['Cryptex B',2,0],['Cryptex C',3,0]].map(r=>'<tr>'+columns(r)+'</tr>'))+`<p>${focus('statue')} · ${focus('winch')}</p>`)+
 fold(t('Interior and camp maps','Innenräume und Lagerkarten'),`<p>${join(['old-mine','sleeper-temple','old-camp','new-camp','swamp-camp'].map(s=>link(s)))}</p>${link('sleeper-temple',t('Temple chest diagram','Lage der Tempeltruhen'),'#temple-layout')}`)
 return `<p>${t('Look up a key, find a bed or check where a rune takes you. Open the puzzle hints individually to avoid spoilers.','Finde den passenden Schlüssel, einen Schlafplatz oder das Ziel einer Teleportrune. Öffne die Rätselhinweise einzeln, um Spoiler zu vermeiden.')}</p>${filterLinks}<h2>${t('Travel and puzzle notes','Reise- und Rätselhinweise')}</h2>${guide}
 <h2>${t('Interactive objects','Interaktive Objekte')}</h2><p>${t('Nearby labels use the closest mapped landmark or chest. Objects on different floors may overlap. The details show the game ID and coordinates where available. A missing key entry does not guarantee free access.','Bei ungefähren Ortsangaben zählt der nächste Kartenpunkt oder die nächste Truhe. Verschiedene Stockwerke können sich überlagern. In den Details stehen Kennung und bekannte Koordinaten. Auch ohne Schlüsselangabe kann ein Zugang versperrt sein.')}</p>
 ${form}${table([t('Object','Objekt'),t('Location','Ort'),t('Access or type','Zugang oder Art')],entries,'atlas-data')}`
}
const page=p=>`<div class="atlas-page" data-original>${p.slug==='merchants'?merchants(p):exploration(p)}</div>`

function mount(p,art,chapterLimit){
 const root=art.querySelector('.atlas-page')
 if(!root)return
 const $=s=>root.querySelector(s)
 const form=$('.atlas-tools'),merchant=p.slug==='merchants'
 const controls=Object.fromEntries([...form.querySelectorAll('[name]')].map(el=>[el.name,el]))
 const params=new URLSearchParams(location.search)
 const save=window.ItemPage?.get?.()
 const locks=new Set((save?.locks||[]).map(x=>x.toUpperCase()))
 const inventory=new Set((save?.inventory||[]).filter(x=>x.count>0).map(x=>x.slug))
 const heldLabel=t('Matching item held, no unlock recorded','Passender Gegenstand vorhanden, keine Entriegelung vermerkt')
 const clean=x=>String(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
 const rows=[...root.querySelectorAll('.atlas-data tbody tr')].map(r=>{
  const d=r.dataset
  const qty=d.qty?.split('|').map(v=>v.split(',').map(Number))
  if(!merchant){
   const owns=d.key.split(' ').some(k=>inventory.has(k))
   const unlocked=locks.has(d.id.toUpperCase())
   if(unlocked||owns){
    d.saved=unlocked?'open':'held'
    const note=document.createElement('small')
    note.textContent=unlocked?t('Unlocked in save','Im Spielstand entriegelt'):Array.isArray(save.locks)?heldLabel:t('Matching item in save','Passender Gegenstand im Spielstand')
    r.cells[2].append(note)
   }
  }
  return {r,d,qty,words:clean([r.textContent,d.alt||'',d.item||'',d.merchant||'',d.id||'',d.kind||'',d.key||''].join(' '))}
 })
 if(!merchant&&save){
   controls.status.add(new Option(t('Unlocked or matching item in save','Entriegelt oder Gegenstand im Spielstand'),'saved'))
   if(Array.isArray(save.locks)){
     controls.status.add(new Option(heldLabel,'held'))
     controls.status.add(new Option(t('Unlocked in save','Im Spielstand entriegelt'),'open'))
   }
 }
 if(merchant){
   const route=document.createElement('a')
   route.href=base+by.crafting.route+'#shopping'
   route.textContent=t('Plan a shopping route','Einkauf planen')
   const nav=$('.atlas-quick')
   if(nav&&!nav.querySelector('[href$="#shopping"]'))nav.append(' · ',route)
 }
 form.hidden=false
 for(const [k,c] of Object.entries(controls)){
   if(params.has(k))c.value=params.get(k)
   if(c.tagName==='SELECT'&&c.selectedIndex<0)c.selectedIndex=0
 }
 const exact=params.get('item')
 if(merchant&&by[exact])controls.find.value=name(exact)
 if(merchant&&chapterLimit&&!params.has('chapter')){
   controls.chapter.value=String(chapterLimit);controls.period.value='sum'
 }
 function update(){
  const v=Object.fromEntries(Object.entries(controls).map(([k,c])=>[k,c.value]))
  const query=clean(v.find),words=query.split(/\s+/)
  const exactMatch=merchant&&by[exact]&&query===clean(name(exact))
  if(merchant){
    $('.atlas-order span').textContent=v.difficulty===''?difficulty.join(' / '):difficulty[+v.difficulty]
    controls.period.disabled=!v.chapter||v.chapter==='0'
  }
  let n=0
  for(const entry of rows){
    const {r,d,qty}=entry
    let ok=exactMatch?exact===d.item:words.every(w=>entry.words.includes(w))
    if(ok&&merchant){
      const upto=v.period==='sum'&&v.chapter!=='0'
      ok=(!v.category||v.category===d.cat)&&(!v.merchant||v.merchant===d.merchant)&&(!v.price||+d.cost<=+v.price)
      if(ok){
       const rr=qty.filter(([ch])=>!v.chapter||(upto?ch>0&&ch<=+v.chapter:ch===+v.chapter))
       ok=rr.length>0
       const key=[v.chapter,v.difficulty,upto].join('.')
       if(ok&&key!==entry.mode){
        r.cells[3].innerHTML=deliveries(rr,v.difficulty,v.chapter,upto)
        entry.mode=key
       }
      }
    }else if(ok){
      ok=(!v.kind||v.kind===d.kind)&&(!v.area||v.area===d.area)&&(!v.status||(v.status==='key'?d.key:v.status==='saved'?d.saved:d.saved===v.status||d.pos===v.status))
    }
    r.hidden=!ok
    if(ok)n++
  }
  $('output').textContent=n+' / '+rows.length
  $('.atlas-empty').hidden=!!n
 }
 form.addEventListener('input',update)
 $('.atlas-reset').onclick=()=>{
   for(const c of Object.values(controls))c.value=''
   update();controls.find.focus()
 }
 update()
 if(!chapterLimit&&(params.has('kind')||params.has('status')||params.has('item')||params.has('merchant')))requestAnimationFrame(()=>form.scrollIntoView({block:'start'}))
}
return {page,mount}
}
if(typeof module!=='undefined')module.exports=atlasView
