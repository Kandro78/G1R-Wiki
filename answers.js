// Answers use the same bilingual titles and chapter limit as the regular search.
window.WikiAnswers=(()=>{
 const de=document.documentElement.lang==='de', t=(en,ger)=>de?ger:en
 const pages=window.WIKI.pages, by=new Map(pages.map(p=>[p.slug,p]))
 const route=p=>(de?'de/':'')+p.route
 const title=p=>de?p.npcTitleDe||p.de||window.DE?.[p.title]||p.title:p.title
 const skills=[
  ['Strength','Stärke'],['Dexterity','Geschicklichkeit','Geschick'],['Max Mana','Max. Mana','Mana','Maximales Mana'],
  ['Lockpicking','Schlösser knacken','Schlossknacken','Schloss knacken','Schlösser öffnen','lock picking','pick locks'],
  ['Pickpocketing','Taschendiebstahl'],['Bow','Bogen'],['Crossbow','Armbrust'],['Fists','Faustkampf'],
  ['One Handed','Einhand','Einhänder'],['Two Handed','Zweihand','Zweihänder'],['Orc Weapons','Orkwaffen'],
  ['Novice Magician','Magie für Anfänger'],...['First','Second','Third','Fourth','Fifth','Sixth'].map((n,i)=>[n+' Circle of Magic',(i+1)+'. Kreis der Magie']),
  ['One-Hand Smithing','Einhandwaffen schmieden','Einhand-Schmieden'],['Two-Hand Smithing','Zweihandwaffen schmieden','Zweihand-Schmieden'],
  ['Inscription','Schriftrollen schreiben'],['Alchemy','Alchemie'],['Take Shark Skin','Sumpfhaie häuten'],
  ['Extract Spine','Stacheln ziehen'],['Take Skull Armor','Schädelpanzer nehmen'],['Take Scutes','Schuppen nehmen'],
  ['Extract Organ','Organe entnehmen'],['Take Plates','Panzerplatten nehmen'],['Extract Claw','Krallen ziehen'],
  ['Take Skin','Häuten'],['Extract Teeth','Zähne ziehen'],['Extract Secretion','Sekret entnehmen'],
  ['Take Fur','Felle abziehen'],['Take Ulu-Mulu','Ulu-Mulu nehmen'],['Orcish','Orkisch'],['Acrobatics','Akrobatik'],
  ['Climbing','Klettern'],['Diving','Tauchen'],['Scavenger Riding','Scavenger reiten']
 ]
 const firstLesson=skill=>(window.WIKI.lessons||'').split('\n').find(line=>line.startsWith('| '+skill+' (')||line.startsWith('| '+skill+' |'))
 const teaching=/\b(teach|teaches|teacher|teachers|training|train|learn|increase|raise|lessons|lesson|lernen|lerne|lernt|lehrt|lehren|lehrer|unterricht|unterrichtet|steigern|trainieren|beibringen|bringt)\b/
 const times=[[23,/\b(night|midnight|nacht|nachts|mitternacht)\b/],[6,/\b(morning|morgens|morgen)\b/],[18,/\b(evening|abends|abend)\b/],[12,/\b(noon|mittag|mittags)\b/]]
 const sales=/\b(sell|selling|safe to sell|keep|verkaufen|verkaufe|behalten|aufheben)\b/
 const buying=/\b(buy|purchase|sells|vendors?|merchants?|traders?|sellers?|shops?|kaufe|kaufen|verkauft|handler|verkaufer|handeln)\b/
 const seeking=/\b(where|location|locations|find|drops|obtain|get|farm|pickup|wo|woher|fundort|fundorte|finden|finde|bekomme|bekommen|kriege|erhalte)\b/
 const ignore=new Set(('where who what when the is are a an at do does i can could will me how to in should it be safe my more some any from for and that this '+
  'wer wo was wann der die das den dem ein eine einen einer von ich kann man es ist sind bekomme bei wie mir mich am im zu zum zur auf einem beim als soll darf sollte mache gibt bringt bei mehr besten').split(' '))
 // Exact question patterns share the same spelling normalization as item and character names.
 // Keep these independent of quest text. "What changed?" also matches an altered supply list.
 const shortcuts=[
   ['first-hours',t('Start with the route from the Exchange Zone to the Old Mine.','Folge dem Weg vom Austauschplatz zur Alten Mine.'),
     'what should I do first','what do I do first','where do I start','how do I start','getting started','first steps','beginner guide','first hours',
     'was soll ich zuerst tun','was mache ich zuerst','was soll ich als erstes machen','wo fange ich an','erste Schritte','Anfängertipps'],
   ['returning',t('Check what changed since Gothic (2001), including climbing and diving lessons.','Was sich seit Gothic (2001) geändert hat, etwa beim Klettern und Tauchen.'),
     'classic','original','Gothic classic','Gothic 1 classic','Gothic 2001','what changed','what has changed','differences','changes','what is different','remake differences',
     'Klassik','Klassiker','was hat sich geändert','was ist anders','was ist neu','Unterschiede','Änderungen','Gothic 1 Unterschiede','Unterschiede zum Original'],
   ['joining-a-camp',t('Compare the three camps before committing to one.','Vergleiche die drei Lager, bevor du dich entscheidest.'),
     'which camp','which camp should I join','which faction should I join','best camp','which camp is best','how to choose a camp','choosing a camp','compare camps','camp comparison',
     'welches Lager','welches Lager soll ich wählen','welchem Lager soll ich beitreten','welchem Lager soll ich mich anschließen','bestes Lager','Lagerwahl','Lager vergleichen'],
   ['before-joining',t('Check which quests close when you join.','Prüfe, welche Quests beim Beitritt enden.'),
     'quests before joining','before joining','what to do before joining','missable quests before joining','vor dem Beitritt','Quests vor dem Lagerbeitritt'],
   ['builds',t('Compare learning point budgets for melee, archers and mages.','Vergleiche die Lernpunkte für Nahkämpfer, Bogenschützen und Magier.'),
     'mage build','archer build','melee build','learning points','how do I spend learning points','Magier Build','Bogenschützen Build','Nahkämpfer Build','Lernpunkte','Skillung'],
   ['weapons',t('Compare weapons sold in Chapter 1 and check their requirements.','Vergleiche die Waffen der Händler aus Kapitel 1 und ihre Anforderungen.'),
     'best early weapon','best early weapons','best starting weapon','first sword','first weapon','best weapon chapter 1','erste Waffe','erstes Schwert','beste Waffe am Anfang','beste Waffe Kapitel 1'],
   ['ore',t('Compare sale prices. Keep items needed for quests or crafting.','Vergleiche Verkaufspreise. Hebe Gegenstände für Quests oder Rezepte auf.'),
     'what can I sell','what can I sell safely','what is safe to sell','what should I sell','how to trade','was kann ich verkaufen','was kann ich bedenkenlos verkaufen','was sollte ich verkaufen','wie handle ich'],
   ['smithing',t('Check the smithing skill and the whetstone you need.','Prüfe, welche Schmiedefertigkeit und welchen Schleifstein du brauchst.'),
     'masterwork','masterwork weapons','masterwork crafting','how to craft a masterwork','how do I craft a masterwork weapon','Meisterwerk','Meisterarbeit','wie schmiede ich ein Meisterwerk'],
   ['quest-bugs',t('Check common quest problems and possible fixes.','Prüfe bekannte Questprobleme und mögliche Lösungen.'),
     'stuck','quest stuck','quest failed','stuck on a quest','Quest hängt','Quest gescheitert','ich komme nicht weiter']
 ]
 // Match help words only around a complete title. Removing them from every query
 // would also change searches for quest items, teachers and individual objectives.
 const bareTitle=v=>v.replace(/^(the|a|an|der|die|das|ein|eine) /,'')
 function questIndex(names,fold){
   const titles=new Map(),variants=new Map()
   function remember(map,key,p){
     if(!map.has(key))map.set(key,new Set())
     map.get(key).add(p)
   }
   for(const [p,aliases] of names){
     if(p.parent!=='quests')continue
     for(const alias of aliases){
       const key=bareTitle(alias)
       remember(titles,key,p)
       // Some quests have separate Old Camp and New Camp walkthroughs.
       if(!p.dist)continue
       for(const label of p.dist){
         const name=label.split(' · ').at(-1)
         remember(variants,key+' '+fold(name),p)
         remember(variants,fold(name)+' '+key,p)
         remember(variants,fold(name)+' '+alias,p)
       }
     }
   }
   return {titles,variants}
 }
 let index,skillIndex,shortcutIndex,mageIndex,campMaps,quests
 function questQuery(v,names,fold){
   quests??=questIndex(names,fold)
   const start=/^(?:(?:how|where|when) (?:do i|can i|to) (?:start|begin|trigger|unlock)|(?:wie|wo|wann) (?:starte|beginne|bekomme|erhalte) ich|(?:wie|wo|wann) (?:beginnt|startet)) | (?:start|starten|beginnen|anfangen|questgeber|quest giver)$/
   const walk=/^(?:(?:how|where) (?:do i|can i|to) (?:complete|finish|solve|beat)|wie (?:lose|schaffe|beende) ich|(?:walkthrough|guide|solution|losung|komplettlosung)(?: for| fur| zur)?) | (?:walkthrough|guide|solution|losung|komplettlosung|losen|abschliessen)$/
   const stripQuest=x=>x.replace(/^(?:(?:the|die) )?quest | quest$/g,'')
   const plain=stripQuest(v)
   const section=start.test(plain)?'start':walk.test(plain)?'walkthrough':''
   const key=bareTitle(stripQuest(plain.replace(section==='start'?start:walk,'').replace(/^(wie|wo|wann) kann ich /,'')))
   const matches=quests.variants.get(key)||(key!==bareTitle(v)&&quests.titles.get(key))
   return {matches,section}
 }
 function lookup(v,limit,names,fold,raw=v){
   const hits=[]
   const add=(slug,label,sub,suffix='',extra={})=>{
     const p=by.get(slug)
     if(!p||limit&&+p.info.Chapter>limit)return
     hits.push({slug,label,sub,target:route(p)+suffix,quick:true,priority:-1,...extra})
   }
   const clock=raw.match(/\b([01]?\d|2[0-3]):([0-5]\d)(?:\s+Uhr)?\s*[?.!]*$/i)
   if(clock)v=fold(raw.slice(0,clock.index))
   const words=v.split(' '), has=x=>x.test(v)
   const guide=(slug,sub,suffix='')=>add(slug,title(by.get(slug)),sub,suffix)
   shortcutIndex??=new Map(shortcuts.flatMap(([slug,sub,...keys])=>keys.map(key=>[fold(key),[slug,sub]])))
   const shortcut=shortcutIndex.get(v)
   if(shortcut){
     guide(...shortcut)
     return hits
   }
   const {matches,section}=questQuery(v,names,fold)
   if(matches){
     for(const p of matches){
       const label=p.dist?.[+de]||'Quest'
       const note=limit||!section?'':section==='start'?t(' · Where to start',' · Questbeginn'):t(' · Walkthrough',' · Lösung')
       add(p.slug,de?window.DE?.[p.title]||p.de||p.title:p.title,label+note,limit||!section?'':'#quest-'+section)
     }
     return hits
   }
   if(has(/\b(remake|gothic)\b/)&&has(/\b(changed|changes|different|differences|unterschiede|geandert|anders|original|classic|vs|versus|vergleich)\b/)){
     guide(...shortcutIndex.get('classic'))
     return hits
   }
   if(has(/\b(camps?|lager|sumpflager)\b/)){
     // Distinguish the interactive plan from the named inventory item, e.g. Map of the New Camp.
     if(has(/\b(map|karte)\b/)){
       campMaps??=new Map(['old-camp','new-camp','swamp-camp'].flatMap(slug=>{
         const p=by.get(slug)
         return [p.title+' map','map '+p.title,p.de+' Karte','Karte '+p.de].map(alias=>[fold(alias),slug])
       }))
       const camp=campMaps.get(v)
       if(camp){
         guide(camp,t('See character locations on the camp map.','Schau auf der Lagerkarte nach, wo sich die Leute aufhalten.'),'#camp-map')
         guide('item-map-of-the-'+camp,t('Map in your inventory.','Karte im Inventar.'))
         return hits
       }
     }
     if(has(/\b(before joining|before i join|vor dem beitritt|vor dem lagerbeitritt)\b/)){
       guide(...shortcutIndex.get('before joining'))
       return hits
     }
     if(has(/\b(vs|versus|or|compare|choose|which|better|oder|vergleich|vergleichen|welchem|welches|wahlen|besser)\b/)){
       guide(...shortcutIndex.get('compare camps'))
       return hits
     }
   }
   const role=words.filter(w=>!ignore.has(w)&&!/^(become|join|becoming|werde|werden|beitreten|trete)$/.test(w)).join(' ')
   mageIndex??=new Map([
     ['quest-trial-of-fire','Fire Mage','Fire Magician','Fire Mages','Feuermagier','Feuermagiern'],
     ['quest-initiation-into-the-circle-of-water','Water Mage','Water Magician','Water Mages','Wassermagier','Wassermagiern']
   ].flatMap(([quest,...names])=>names.map(name=>[fold(name),quest])))
   const promotion=mageIndex.get(role)
   if(promotion){
     guide(promotion,t('Check prerequisites before you choose a promotion.','Prüfe die Voraussetzungen für den Aufstieg.'))
     guide('factions',t('Compare camp paths and training requirements.','Vergleiche die Wege und die Ausbildung in den Lagern.'),limit?'':'#promotion-requirements')
     return hits
   }
   if(/^(circle [1-6]|[1-6] (circle|kreis)|kreis [1-6]|learn magic|magie lernen|lerne magie)$/.test(role)){
     guide('magic',t('Find the teachers and learning point costs for each circle.','Hier findest du Lehrer und Lernpunkte für jeden Kreis.'))
     return hits
   }
   if(has(/\b(whistler|whistlers)\b/)&&has(/\b110\b/)&&!has(/\b(500|1000)\b/)){
     add('quest-whistlers-sword',title(by.get('quest-whistlers-sword')),limit?t('Open the quest to check the price.','Öffne die Quest, um den Preis zu prüfen.'):
       t('Fisk wants 110 ore. Ask Whistler for 10 more after the first 100.','Fisk verlangt 110 Erz. Whistler gibt dir 100 und auf Nachfrage die fehlenden 10.'),limit?'':'#guide-step-2')
     return hits
   }
   if(has(/\b(ore|erz|money|geld)\b/)&&!/\d/.test(v)&&has(/\b(earn|earning|make|more|farm|farming|get|mehr|verdienen|verdiene|farmen|bekomme|kriege)\b/)&&
      words.every(w=>ignore.has(w)||/^(ore|erz|earn|earning|money|geld|farm|farming|make|get|verdienen|verdiene|farmen|kriege|fast|quickly|easy|schnell|leicht)$/.test(w))){
     add('ore',t('Earning ore','Erz verdienen'),t('Learn to collect trophies and sell spares. Listed values can differ from sale prices.','Lerne, Trophäen zu nehmen, und verkaufe überschüssige Stücke. Der Verkaufspreis kann vom Wert abweichen.'))
     return hits
   }
   if(has(/\b(join|joining|admission|beitreten|beitritt|trete|anschliessen|aufnahme)\b/)){
     const camps=[
       [/(\bold camp\b|\balt(e|en|es) lager\b)/,'old',t('Start with Diego in the Old Camp.','Sprich zuerst mit Diego im Alten Lager.')],
       [/(\bnew camp\b|\bneu(e|en|es) lager\b)/,'new',t('Speak to Lares or Mordrag.','Sprich mit Lares oder Mordrag.')],
       [/(\bswamp camp\b|\bsumpflager\b)/,'swamp',t('Ask Baal Parvez about the Swamp Camp.','Frag Baal Parvez nach dem Sumpflager.')]
     ]
     for(const [name,camp,start] of camps)if(has(name)){
       const slug='quest-admission-to-the-'+camp+'-camp'
       add(slug,title(by.get(slug)),start,limit?'':'#quest-start')
     }
     if(hits.length)return hits
   }
   if(has(/\b(better|stronger|upgrade|besser(e|en|es)?|starker(e|en|es)?|verbessern)\b/)){
     const slots=[[/\b(bow|bows|crossbow|bogen|armbrust|fernkampf)\b/,'ranged',t('Ranged','Fernkampf')],[/\b(armor|armour|rustung)\b/,'armor',t('Armor','Rüstung')],[/\b(sword|axe|melee|schwert|axt|nahkampf)\b/,'melee',t('Melee','Nahkampf')]]
     for(const [re,key,label] of slots)if(has(re)){
       add('items',t('Find upgrades','Bessere Ausrüstung')+' · '+label,t('Set your attributes and chapter, then choose your current gear.','Gib deine Werte und dein Kapitel an und wähle deine aktuelle Ausrüstung.'),'?slot='+key+'#upgrades')
       return hits
     }
   }
   const teach=has(teaching)
   const askLockpick=has(/^how (to|do i) lockpick$/)
   if(teach||askLockpick||has(/\b(lockpicking|pick locks|schlossknacken|knacken|starke|strength|dexterity|geschicklichkeit)\b/)){
     skillIndex??=new Map(skills.flatMap(s=>s.map(alias=>[fold(alias),s])))
     const clean=words.filter(x=>!ignore.has(x)&&!teaching.test(x)&&x!=='teach'&&x!=='bei').join(' ')
     const skill=skillIndex.get(v)||skillIndex.get(askLockpick?'lockpicking':clean)
     if(skill){
       const name=t(skill[0],skill[1]),row=firstLesson(skill[0])
       const cost=row?.split('|')[2]?.trim().replace('ore',t('ore','Erz'))
       let note=t('Check teachers and their requirements.','Prüfe, wer dich unterrichtet und welche Bedingungen gelten.')
       if(!limit){
         const teachers=[...new Set([...(row||'').matchAll(/\[([^\]]+)\]\(([^)]+)\.md\)/g)].map(([,s,id])=>by.get(id)?.parent==='characters'?title(by.get(id)):'').filter(Boolean))]
         if(['Strength','Dexterity'].includes(skill[0]))note=t('Cor Angar and Lee have no extra requirement listed.','Bei Cor Angar und Lee ist keine weitere Voraussetzung vermerkt.')
         else if(skill[0]==='Max Mana')note=t('Cronos has no extra requirement listed.','Bei Cronos ist keine weitere Voraussetzung vermerkt.')
         else if(teachers.length)note=teachers.slice(0,3).join(', ')+' · '+t('Check requirements.','Voraussetzungen prüfen.')
       }
       add('teachers',name+' · '+t('Teachers','Lehrer'),[cost,note].filter(Boolean).join(' · '),'?skill='+encodeURIComponent(name)+'#lesson-matches',{lesson:true})
       return hits
     }
   }
   const sale=has(sales),buy=has(buying),when=times.find(([,re])=>has(re)),find=has(seeking)
   if(!sale&&!buy&&!find&&!when&&!clock)return hits
   // Exact names after removing the question, never a partial match in a quest body.
   index??=new Map()
   if(!index.size)for(const [p,aliases] of names){
     if(!['items','characters','locations','bestiary'].includes(p.parent))continue
     for(const alias of aliases){if(!index.has(alias))index.set(alias,[]);index.get(alias).push(p)}
   }
   if(index.has(v)&&!clock)return hits
   // Strip only outside the name. Keep articles in titles such as "A Gift from the Gods".
   if(words.length>40)return hits
   const filler=x=>ignore.has(x)||sales.test(x)||buying.test(x)||seeking.test(x)||when?.[1].test(x)||x==='wem'||x==='um'
   let best=0,found=[]
   for(let start=0;start<words.length&&(!start||filler(words[start-1]));start++){
     for(let end=words.length;end-start>best&&(end===words.length||filler(words[end]));end--){
       const match=index.get(words.slice(start,end).join(' '))
       if(match){found=match;best=end-start;break}
     }
   }
   const stocked=p=>p.hasVendors||p.vendors?.length
   if(buy)found=found.slice().sort((a,b)=>Number(!!stocked(b))-Number(!!stocked(a)))
   for(const p of found){
     const n=title(p),item=p.parent==='items'
     if((sale||buy)&&!item||(clock||when&&!find)&&p.parent!=='characters')continue
     if(item){
       if(buy&&!sale&&stocked(p)){
         add(p.slug,n+' · '+t('Merchants','Händler'),t('Check sellers and stock by chapter and difficulty.','Sieh nach, wer diesen Gegenstand in deinem Kapitel und Schwierigkeitsgrad verkauft.'),'#info-vendors')
         continue
       }
       const action=sale?t('Can I sell it?','Kann ich das verkaufen?'):t('How to get it','So bekommst du es')
       let sub=sale?t('Check quest hand-ins and crafting uses before selling.','Prüfe vor dem Verkauf die Questabgaben und Rezepte.'):t('Check sources and restrictions for this item.','Prüfe die Quellen und Bedingungen für diesen Gegenstand.')
       if(!sale&&p.pins)sub=t('See pickup locations and open the map.','Schau dir die Fundorte auf der Karte an.')
       if(!sale&&p.crafted)sub=t('Check the recipe and plan ingredients.','Sieh dir das Rezept an und plane die Zutaten.')
       if(p.slug==='item-seraphis')sub=sale?t('No quest hand-in or crafting use is listed. Sell only spares.','Keine Questabgabe oder Verwendung als Zutat verzeichnet. Verkaufe nur überschüssige Exemplare.'):t('Check the Old Camp outskirts. Open the pickup map for exact spots.','Suche am Rand des Alten Lagers. Die Karte zeigt die einzelnen Fundorte.')
       if(!limit&&p.dist?.[+de])sub=p.dist[+de]+' · '+sub
       add(p.slug,n+' · '+action,sub,sale?'#item-sale':'#item-how')
     }else if(p.parent==='characters'){
       const hour=when?.[0]
       const time=clock?clock[1].padStart(2,'0')+':'+clock[2]:hour?String(hour).padStart(2,'0')+':00':''
       const label=n+' · '+(time||t('Location','Aufenthaltsort'))
       const sub=limit||time?'':p.preview?.[+de]||''
       const note=!limit&&p.slug==='diego'?
         t('At the start, check the Exchange Place. Later, try the Old Camp routine.','Am Anfang findest du ihn am Austauschplatz. Probiere später den Tagesablauf „Altes Lager“.'):
         [sub,t('Check the routine and time. Quests can move this character.','Prüfe Tagesablauf und Uhrzeit. Quests können den Standort ändern.')].filter(Boolean).join(' · ')
       add(p.slug,label,note,(clock?'?time='+encodeURIComponent(time):hour?'?hour='+hour:'')+'#where')
     }else add(p.slug,n,t('Open the location guide.','Öffne die Übersicht zum Fundort.'))
   }
   return hits
 }

 // Apply presets only after the existing routine and gear controls are ready.
 document.addEventListener('DOMContentLoaded',()=>{
   const q=new URLSearchParams(location.search)
   const hour=q.get('hour')
   if(['6','12','18','23'].includes(hour))document.querySelector('.npc-quick [data-hour="'+hour+'"]')?.click()
   const slot=['armor','melee','ranged'].indexOf(q.get('slot'))
   const picker=document.getElementById('gear-slot')
   if(slot>=0&&picker){picker.value=String(slot);picker.dispatchEvent(new Event('change'))}
 },{once:true})

 // Read the same tables the visitor can inspect. No extra download, no second price list.
 function acquisition(p,art,sale,limit,shield,save){
   sale.id='item-sale'
   if(art.querySelector('#item-how'))return
   const headings=Array.from(art.querySelectorAll('.item-sheet > h2[data-lookup]'))
   const section=(en,ger)=>headings.find(h=>h.textContent.trim()===t(en,ger))
   const body=(h,selector)=>{
     for(let n=h?.nextElementSibling;n&&!n.matches('h2');n=n.nextElementSibling){
       if(n.matches(selector))return n
       const match=n.querySelector(selector)
       if(match)return match
     }
   }
   const rows=h=>Array.from(body(h,'tbody')?.rows||[])
   const make=(tag,text)=>{
     const n=document.createElement(tag)
     if(text)n.textContent=text
     return n
   }
   const link=(text,href)=>{
     const n=make('a',text)
     n.href=href
     return n
   }
   const jump=(h,text)=>{
     const a=link(text,route(p)+'#'+h.id)
     a.dataset.go=h.id
     return a
   }
   const read=n=>n?.textContent.trim()||''
   const summary=make('aside')
   summary.id='item-how'
   summary.setAttribute('aria-labelledby','item-how-title')
   const header=make('h3',t('How to get it','So bekommst du es'))
   header.id='item-how-title'
   summary.append(header)
   const lines=[]
   const add=(...parts)=>{
     const line=make('li')
     line.append(...parts.filter(Boolean))
     lines.push(line)
   }
   const hidden=limit||shield
   const fromQuest=section('Quest sources','Erhalt durch Quests')
   const narrative=body(fromQuest,'[data-source-quest]')
   const clue=art.querySelector('.item-location-hint')
   const hint=hidden?'':read(clue)
   clue?.remove()
   const world=section('World pickups','Fundorte')
   const loot=section('Containers and bodies','Behälter und Leichen')
   const single=h=>rows(h).length===1?rows(h)[0]:null
   const mapLink=a=>a&&link(t('Map','Karte'),a.getAttribute('href'))
   const positive='.item-position:not([data-count="0"])'
   const available=rows(world).filter(r=>!r.querySelector('.item-position')||r.querySelector(positive))
   const only=single(world)
   const firstChest={'item-potion-of-supremacy':'IO_XT_CHEST_06','item-potion-of-power':'IO_FT_CHEST_02'}[p.slug]
   const chestHint=hint&&!available.length&&(single(loot)||firstChest&&rows(loot).find(r=>r.querySelector('[data-lock]')?.dataset.lock===firstChest))
   const lockNote=chest=>chest&&Array.isArray(save?.locks)&&save.locks.includes(chest.dataset.lock)?
     t(' (unlocked in save, contents unknown)',' (im Spielstand geöffnet, Inhalt unbekannt)'):''
   const preferred=hint&&clue.dataset.index&&Array.from(art.querySelectorAll('a.item-area,a.item-spot')).find(a=>a.dataset.index===clue.dataset.index)
   if(hint){
     const map=chestHint?chestHint.querySelector('a[href*="map.html?container="]'):
       preferred||only&&!only.querySelector('.item-spots,[data-count="0"]')&&only.querySelector('.item-area')
     const more=preferred?jump(world,t('All pickup spots','Alle Fundorte')):
       chestHint&&rows(loot).length>1&&jump(loot,t('All chests','Alle Truhen'))
     add(hint,map?' ':'',mapLink(map),chestHint&&lockNote(chestHint.querySelector('[data-lock]')),more?' · ':'',more)
   }
   if(narrative&&!hidden&&!hint){
     const n=narrative.cloneNode(true)
     for(const a of n.querySelectorAll('a'))a.removeAttribute('data-quest')
     add(...Array.from(n.childNodes))
   }
   const supply=section('Merchant stock','Händlerbestand')
   let trade=false,limited=false
   if(supply){
     const stock=rows(supply).filter(r=>+read(r.cells[3])>0)
     const first=Math.min(...stock.map(r=>+read(r.cells[1])).filter(n=>n>0))
     if(limit&&first>limit)limited=true
     else if(Number.isFinite(first)){
       const names=[...new Set(stock.filter(r=>+read(r.cells[1])===first).map(r=>read(r.cells[0].querySelector('a'))).filter(Boolean))]
       const list=names.slice(0,2).join(', ')+(names.length>2?t(' and '+(names.length-2)+' more',' und '+(names.length-2)+' weitere'):'')
       add(jump(supply,t('Merchants','Händler')),' · ',list,t(' from chapter ',' ab Kapitel ')+first+' (Gothic)')
       trade=true
     }else if(!hidden&&stock.length){
       add(jump(supply,t('Event delivery','Sonderlieferung')),' · '+read(stock[0].cells[0].querySelector('a'))+' · '+read(stock[0].cells[1]))
       trade=true
     }
   }
   if(world&&!(hint&&only)&&!preferred){
     const safe=available.filter(r=>!r.querySelector('.item-event')&&!/\b(Owned|Fremdes Eigentum)\b/.test(read(r.cells[0])))
     const choices=safe.flatMap(r=>Array.from(r.querySelectorAll(positive),spot=>({r,spot})))
     const score=({r,spot})=>(spot.querySelector('.item-spot')||r.querySelector('.item-area')?0:1000)+Number(spot.dataset.radius)
     choices.sort((a,b)=>score(a)-score(b))
     const pick=choices[0]?.r||safe.find(r=>r.querySelector('.item-area'))||safe[0]
     const spot=choices[0]?.spot
     const area=pick?.querySelector('.item-area')
     const target=spot?.closest('.item-spots')?spot.querySelector('.item-spot'):area
     const lead=body(world,'.item-note')
     const label=t('World pickups','Fundorte')
     if(hidden)add(jump(world,label),t(' · Check story conditions and ownership.',' · Achte auf Storybedingungen und Eigentum.'))
     else if(lead&&p.slug==='item-hellcap')add(jump(world,label),' · ',...Array.from(lead.cloneNode(true).childNodes))
     else if(spot){
       const place=read(area)||pick.cells[0].firstChild.textContent.trim()
       add(jump(world,label),' · '+place+' · '+read(spot),target?' · ':'',mapLink(target))
     }
     else if(!available.length)add(jump(world,label),t(' · Pickup unconfirmed.',' · Fund nicht bestätigt.'))
     else if(area)add(jump(world,label),' · ',link(read(area),area.getAttribute('href')),' ('+t('map','Karte')+')')
     else if(pick)add(jump(world,label),' · '+read(pick.cells[0]))
     else add(jump(world,label),t(' · Requires a story event or taking owned items.',' · Achte auf Storybedingungen oder fremdes Eigentum.'))
   }
   if(loot&&!chestHint){
     const sources=rows(loot),r=sources.find(x=>x.querySelector('[data-lock] + a'))||sources[0]
     const chest=r?.querySelector('[data-lock]')
     const map=r?.querySelector('a[href*="map.html?container="]')
     const target=jump(loot,t('Containers and bodies','Behälter und Leichen'))
     if(hidden)add(target,t(' · Check access in your chapter.',' · Prüfe, ob du schon Zugang hast.'))
     else if(chest){
       const place=de?read(chest).replace(/\bChest Winch Room\b/g,'Truhe im Windenraum').replace(/\bChest\b/g,'Truhe').replace(/\bCorpse\b/g,'Leiche').replace(/\bMummy\b/g,'Mumie'):read(chest)
       const near=read(r.querySelector('.item-where'))
       add(target,' · '+place,near?' · '+near:'',map?' · ':'',mapLink(map),lockNote(chest))
     }
   }
   const recipe=section('How to make it','Herstellung')
   if(recipe){
     const stations=Array.from(body(recipe,'ol.item-steps')?.querySelectorAll('h3')||[],read)
     const steps=[...new Set(stations)].join(' → ')
     const calc=art.querySelector('a[href*="?make="]')
     add(jump(recipe,t('Craft','Herstellen')),steps?' · '+steps:'',calc?' · ':'',calc&&link(read(calc),calc.getAttribute('href')),
       p.slug.endsWith('-crafted-master')?t(' · Requires Two-Hand Smithing at a regular Whetstone.',' · Erfordert Zweihand-Schmieden am normalen Schleifstein.'):'')
   }else{
     const partial=section('Forging step','Zwischenprodukt')
     const output=body(partial,'p')
     if(output)add(jump(partial,t('Forging step','Zwischenprodukt')),' · '+read(output))
   }
   const creatures=section('Creature loot','Beute von Kreaturen')
   if(creatures){
     const names=[...new Set(rows(creatures).map(r=>read(r.cells[0])).filter(Boolean))]
     const hunting=section('Harvesting','Jagd'),skill=body(hunting,'p a')
     add(jump(creatures,t('Creature loot','Beute von Kreaturen')),hidden?'':' · '+names.slice(0,2).join(', '),
       skill?' · ':'',skill&&jump(hunting,read(skill)))
   }
   const rewards=section('Dialogue rewards','Belohnungen im Gespräch')||section('Returned after examination','Nach der Untersuchung zurückgegeben')
   const given=section('Given during a quest','Im Questverlauf erhalten')
   const story=fromQuest||given
   if(!narrative&&(rewards||story)||hidden&&narrative){
     const reward=rows(rewards).find(r=>!limit||+(r.querySelector('[data-ch]')?.dataset.ch||0)<=limit)
     const grant=body(story,'a[data-ch]')
     const known=grant&&(!limit||+grant.dataset.ch<=limit)
     const actor=read(reward?.cells[0].querySelector('a'))||read(reward?.cells[0]),quest=read(reward?.cells[2])||read(grant)
     if(!reward&&!known&&limit)limited=true
     else if(hidden)add(jump(reward?rewards:story,t('Quest or dialogue','Quest oder Gespräch')),t(' · Conditions apply.',' · Voraussetzungen beachten.'))
     else if(reward){
       const label=p.slug==='item-queen-s-pheromone-gland'?read(rewards):t('Possible reward','Mögliche Belohnung')
       add(jump(rewards,label),' · '+[actor,quest].filter(Boolean).join(' · '))
     }else if(grant)add(jump(story,t('During a quest','Im Questverlauf')),' · '+read(grant))
   }
   const carrier=section('Carried by','Im Besitz von')
   if(carrier&&!lines.length){
     const cell=rows(carrier)[0]?.cells[0]
     const person=read(cell?.querySelector('a'))||read(cell)
     const noon=cell?.querySelector('.item-noon a')
     add(jump(carrier,t('Carried by','Im Besitz von')),hidden?'':' · '+person,
       !hidden&&noon?' · ':'',!hidden&&noon&&link(read(noon)+t(' (12:00, starting routine)',' (12 Uhr, Anfangsroutine)'),noon.getAttribute('href')),
       t(' · Listed in an inventory. Getting it is unconfirmed.',' · Im Inventar verzeichnet. Ob du es erhalten kannst, ist offen.'))
   }
   const storyReward=art.querySelector('.item-sheet > details > summary')
   if(!lines.length&&storyReward&&/^(Chapter 5 story reward|Belohnung in Kapitel 5)/.test(read(storyReward))){
     if(hidden)limited=true
     else {
       const story=storyReward.parentElement
       story.id||='item-story-reward'
       add(jump(story,read(storyReward)))
     }
   }
   if(!hidden&&!lines.length){
     const photo=p.itemShots?.find(s=>s.kind==='world'&&s.caption&&s.link?.startsWith('map.html?'))
     if(photo)add(link(t('In-game location','Ort im Spiel'),photo.link),' · '+photo.caption)
   }
   if(!lines.length){
     const note=body(section('Availability','Verfügbarkeit'),'.item-note')
     if(limited)add(t('No source is shown within your chapter limit.','Mit deiner Kapitelgrenze ist keine Quelle sichtbar.'))
     else add(read(note)||t('No regular source confirmed yet.','Noch keine reguläre Quelle bestätigt.'))
   }
   const list=make('ul')
   list.append(...lines.slice(0,3))
   summary.append(list)
   if(lines.length>3){
     const more=make('details'),rest=make('ul')
     rest.append(...lines.slice(3))
     more.append(make('summary',t('Other ways to get it','Weitere Möglichkeiten')),rest)
     summary.append(more)
   }
   if(trade)summary.append(make('small',t('Listed deliveries. Check the current price and remaining stock in game.','Geplante Lieferungen. Preis und Restbestand siehst du im Spiel.')))
   sale.before(summary)
 }
 return {lookup,acquisition}
})()
