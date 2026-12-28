// Static pages carry the rendered lists. Save data stays in the browser.
function placeView(W,de,dict){
const by=Object.fromEntries(W.pages.map(p=>[p.slug,p])), t=(a,b)=>de?b:a, base=de?'de/':''
const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const title=s=>de&&((by[s]?.npcTitleDe)||dict[by[s]?.title]||by[s]?.de)||by[s]?.title||s
const link=(s,text,query='')=>by[s]?`<a href="${base+by[s].route+query}">${e(text||title(s))}</a>`:e(text||s)
const list=ss=>ss.map(s=>{
 const variant={'item-map-to-the-old-mine':'Graham','item-map-to-the-old-mine-itwr-map-oldminesc':'Cor Kalom'}[s]
 return link(s,variant?title(s)+' ('+variant+')':null)
}).join(' · ')
const map=(xy,text,cls='')=>`<a ${cls?'class="'+cls+'" ':''}href="map.html?container=${xy.join(',')}${de?'&amp;lang=de':''}">${e(text||t('Map','Karte'))}</a>`
const fold=(label,content,attr='')=>content?`<details ${attr}><summary>${label}</summary>${content}</details>`:''
const tag=s=>`<span class="place-visit" data-visit="${s}" hidden>${t('Visited in save','Im Spielstand besucht')}</span>`
const choices=(id,label,pairs)=>`<label>${label}<select id="${id}">${pairs.map(([v,n])=>`<option value="${e(v)}">${e(n)}</option>`).join('')}</select></label>`
const search=(id,text)=>`<label>${t('Search','Suche')}<input type="search" id="${id}" placeholder="${text}"></label>`
const reset=`<button type="button" class="place-reset">${t('Reset','Zurücksetzen')}</button>`
const groupNames=[t('Camps','Lager'),t('Mines and trade','Minen und Handel'),t('Focus stones','Fokussteine'),t('Orc lands and towers','Orkgebiet und Türme')]
const groups=['old-camp new-camp swamp-camp outlaw-camp','exchange-zone abandoned-mine old-mine free-mine','monastery-ruins mountain-fortress stonehenge troll-canyon','orc-territory old-citadel orc-enclave xardas-tower xardas-sunken-tower sleeper-temple'].map(x=>x.split(' '))
// Describe the approach separately from quest outcomes and puzzle hints.
const notes={
'old-camp':[
 t('From the Exchange Zone, head south to the palisade. The outer ring wraps around the castle. Use the main gate for the northern approach or the second gate from the southeast.','Geh vom Austauschplatz nach Süden zur Palisade. Der Außenring umgibt die Burg. Von Norden erreichst du das Haupttor, von Südosten das zweite Tor.'),
 t('Ask Diego about joining and speak to Ian in the Old Mine for the list. Finish business with the Fire Mages before the mine floods.','Frag Diego nach der Aufnahme und hol die Liste bei Ian in der Alten Mine. Erledige deine Geschäfte mit den Feuermagiern, bevor die Mine überflutet wird.'),
 'diego ian item-map-of-the-old-camp item-teleport-to-the-fire-mages-rune joining-a-camp'],
'new-camp':[
 t('Approach from the east through the rice fields. Look for the tavern on the lake and the homes inside the cave beyond it.','Von Osten kommst du durch die Reisfelder. Die Taverne steht auf dem See, die Hütten liegen dahinter in der Höhle.'),
 t('Talk to Lares about joining the rogues. When you collect the focus stones, take them to Saturas in the Water Mages’ quarters.','Sprich mit Lares über die Aufnahme bei den Banditen. Bring die Fokussteine später zu Saturas ins Viertel der Wassermagier.'),
 'lares lee saturas item-map-of-the-new-camp item-teleport-to-the-water-mages-rune joining-a-camp'],
'swamp-camp':[
 t('Head east from the Old Camp. The entrance lies west of the wooden walkways. Look north of the huts for the temple square.','Geh vom Alten Lager nach Osten. Der Eingang liegt westlich der Holzstege. Nördlich der Hütten findest du den Tempelplatz.'),
 t('Win the support of four of the five Baals before you ask Cor Kalom to admit you. Check his laboratory for leads on the missing apprentice.','Überzeuge vier der fünf Baals, bevor du Cor Kalom um Aufnahme bittest. In seinem Labor erfährst du mehr über den vermissten Lehrling.'),
 'cor-kalom lester item-map-of-the-swamp-camp item-teleport-to-the-swamp-camp-rune joining-a-camp'],
'outlaw-camp':[
 t('Look in the canyon west of the Exchange Zone. Quentin leads this group. Lares and his rogues live in the New Camp.','Suche in der Schlucht westlich vom Austauschplatz. Hier hat Quentin das Sagen. Lares und seine Banditen leben im Neuen Lager.'),
 t('Keep Quentin alive if you want to offer him Baal Orun’s deal. Lee also wants information about him.','Lass Quentin am Leben, wenn du ihm das Angebot von Baal Orun machen willst. Auch Lee will mehr über ihn erfahren.'),
 'quentin brannok baal-orun lee'],
'exchange-zone':[
 t('This is where prisoners enter the Colony. Follow the road south toward the Abandoned Mine and the Old Camp.','Hier kommen neue Gefangene in der Kolonie an. Folge dem Weg nach Süden zur Verlassenen Mine und zum Alten Lager.'),
 t('For the warders’ delivery, recruit three diggers before meeting Kirgo here. Protect the shipment and report to Thorus.','Hol für die Lieferung der Gardisten drei Buddler, bevor du hier Kirgo triffst. Beschütze den Transport und melde dich danach bei Thorus.'),
 'diego thorus kirgo abandoned-mine old-camp'],
'abandoned-mine':[
 t('Look south of the Exchange Zone for a fenced entrance. Beyond the fence, parts of the mine have collapsed and the tunnels are flooded.','Suche südlich vom Austauschplatz nach dem eingezäunten Eingang. Dahinter sind Teile der Mine eingestürzt und die Stollen stehen unter Wasser.'),
 t('Search Caine’s hut in the Swamp Camp first. Find someone who recognizes the drawing, then get access to the mine and look for Caine.','Durchsuche zuerst Caines Hütte im Sumpflager. Finde jemanden, der die Zeichnung erkennt. Verschaff dir dann Zugang zur Mine und suche Caine.'),
 'caine cor-kalom item-abandoned-mine-key swamp-camp'],
'old-mine':[
 t('The Old Camp’s mine lies northwest of the camp. The world marker shows the entrance area. The red cross on the map marks the way in. Descend the main shaft to find Ian.','Die Mine des Alten Lagers liegt nordwestlich vom Lager. Die Weltkarte zeigt den Eingangsbereich. Das rote Kreuz auf der Karte markiert den Eingang. Steig im Hauptschacht zu Ian hinunter.'),
 t('Get the list from Ian. Check with Snipes about Aaron’s chest and ask Aleph about the key to Ulbert’s shed in chapter 2. A later flood cuts off access.','Hol die Liste bei Ian. Sprich in Kapitel 2 mit Snipes über Aarons Truhe und frag Aleph nach dem Schlüssel zu Ulberts Lager. Später versperrt eine Flut den Zugang.'),
 'ian snipes aleph item-map-to-the-old-mine item-map-to-the-old-mine-itwr-map-oldminesc'],
'free-mine':[
 t('Head south from the New Camp. The camp gate is northwest of the mine entrance. Check both pins when looking for the way in.','Geh vom Neuen Lager nach Süden. Das Lagertor liegt nordwestlich vom Mineneingang. Beide Punkte sind auf der Karte markiert.'),
 t('Talk to Wolf before heading in with Gorn. Wolf needs 15 minecrawler plates for the armor. Look for Tarrok if you are collecting ingredients for the Ulu-Mulu.','Sprich mit Wolf, bevor du mit Gorn hineingehst. Wolf braucht 15 Minecrawlerplatten für die Rüstung. Suche Tarrok, wenn du die Zutaten für das Ulu-Mulu sammelst.'),
 'gorn wolf tarrok item-ulu-mulu'],
'monastery-ruins':[
 t('Follow the coast northeast of the Old Camp to the former monastery of Adanos. The grounds extend below the ruins.','Das ehemalige Kloster des Adanos liegt nordöstlich vom Alten Lager an der Küste. Unter den Ruinen verlaufen weitere Gänge.'),
 t('Explore the ravine with Gorn. Look for a small opening and use transformation magic to get through. Report back to Gorn before returning to Saturas.','Erkunde mit Gorn die Schlucht. Suche eine kleine Öffnung und nutze Verwandlungsmagie, um hindurchzukommen. Sprich vor der Rückkehr zu Saturas noch einmal mit Gorn.'),
 'gorn saturas item-focus-from-monastery-ruins item-focus-stones-map'],
'mountain-fortress':[
 t('The fortress stands in the southeast, south of the Old Citadel. The two ruins have separate entrances.','Die Festung liegt im Südosten, südlich vom Alten Kastell. Die beiden Ruinen haben eigene Eingänge.'),
 t('Find the hidden door in the library with Lester. He can give you Telekinesis scrolls to reach the focus stone.','Suche mit Lester die Geheimtür in der Bibliothek. Er kann dir Telekinese-Spruchrollen geben, mit denen du den Fokusstein erreichst.'),
 'lester saturas item-focus-from-mountain-fortress item-focus-stones-map'],
'stonehenge':[
 t('Look southeast of the New Camp. Diego’s notes call this landmark the Stone Circle. The crypt lies underneath it.','Suche südöstlich vom Neuen Lager. In Diegos Notizen heißt der Ort Steinkreis. Die Krypta liegt darunter.'),
 t('Light the torches with Diego to open the door. Prepare for undead in the crypt before going after the focus stone.','Zünde mit Diego die Fackeln an, um die Tür zu öffnen. Bereite dich auf Untote in der Krypta vor, bevor du den Fokusstein holst.'),
 'diego item-focus-from-stone-circle item-focus-stones-map'],
'troll-canyon':[
 t('The canyon lies northwest of the Old Camp and just west of Quentin’s camp. Expect a troll and watch for harpies above.','Die Schlucht liegt nordwestlich vom Alten Lager, gleich westlich von Quentins Lager. Rechne mit einem Troll und achte auf Harpyien über dir.'),
 t('Milten needs three tufts of troll hair. Deal with the troll before taking the focus stone back to Saturas.','Milten braucht drei Büschel Trollhaar. Kümmere dich um den Troll, bevor du den Fokusstein zu Saturas bringst.'),
 'milten saturas item-focus-from-troll-canyon item-focus-stones-map'],
'old-citadel':[
 t('Look for the hilltop ruins north of the sunken tower. From Xardas’ balcony, look northeast.','Die Ruine liegt auf einer Anhöhe nördlich vom versunkenen Turm. Schau von Xardas’ Balkon nach Nordosten.'),
 t('Xardas sends you here to find Ur-Shak. The collapsed floor by the bell leads to a cellar with a stone guardian.','Xardas schickt dich hierher, um Ur-Shak zu finden. Der eingebrochene Boden bei der Glocke führt in einen Keller mit einem steinernen Wächter.'),
 'ur-shak xardas orc-enclave'],
'orc-territory':[
 t('Orc patrols and large predators roam the land south of the Old Camp. This is a whole region. Choose a landmark below to see a specific destination.','Südlich vom Alten Lager streifen Orkpatrouillen und große Raubtiere umher. Das Orkgebiet umfasst mehrere Orte. Wähle unten ein Ziel für die Karte.'),
 t('Start at Xardas’ tower, then look for Ur-Shak at the Old Citadel. Ask him about safe passage before approaching the enclave.','Beginne bei Xardas’ Turm und suche danach Ur-Shak im Alten Kastell. Frag ihn nach einem sicheren Weg, bevor du dich der Enklave näherst.'),
 'old-citadel orc-enclave xardas-tower xardas-sunken-tower sleeper-temple item-map-of-the-orc-enclave'],
'orc-enclave':[
 t('Head southwest from the Old Camp. The bridge is on the west side of the enclave. Check your equipment before you cross.','Geh vom Alten Lager nach Südwesten. Die Brücke liegt auf der Westseite der Enklave. Prüf vor dem Überqueren deine Ausrüstung.'),
 t('Meet Ur-Shak and bring the Ulu-Mulu. Finish your business in the enclave before heading deeper into the temple.','Triff Ur-Shak und bring das Ulu-Mulu mit. Erledige deine Aufgaben in der Enklave, bevor du tiefer in den Tempel vordringst.'),
 'ur-shak tarrok item-ulu-mulu item-map-of-the-orc-enclave sleeper-temple'],
'xardas-tower':[
 t('Look south of the Orc Enclave. Xardas lives in the standing tower west of the flooded ruins.','Suche südlich der Ork-Enklave. Xardas wohnt im intakten Turm westlich der überfluteten Ruine.'),
 t('Collect the hearts of the stone, fire and ice golems. Bring all three to the demon in the tower to reach Xardas.','Sammle die Herzen des Stein-, Feuer- und Eisgolems. Bring alle drei zum Dämon im Turm, um zu Xardas zu gelangen.'),
 'xardas old-citadel item-teleport-to-the-necromancer-rune'],
'xardas-sunken-tower':[
 t('South of the Old Citadel, look for broken pillars in the water. A dungeon extends below the flooded ruins.','Suche südlich vom Alten Kastell nach zerbrochenen Säulen im Wasser. Unter der überfluteten Ruine liegen weitere Kammern.'),
 t('Prepare for a skeleton mage, traps and a demon. Check the chest at the end for Xardas’ old robes. The key below opens the cage door.','Rechne mit einem Skelettmagier, Fallen und einem Dämon. Suche in der letzten Truhe nach Xardas’ alter Robe. Der unten verlinkte Schlüssel öffnet die Käfigtür.'),
 'item-chest-key-itke-sunkentower item-robe-of-the-dark-arts item-rune-teleport-to-the-sunken-tower-rune xardas-tower'],
'sleeper-temple':[
 t('The way in leads through the Orc Enclave. The world marker shows the entrance. Use the temple map to explore beyond it.','Der Zugang führt durch die Ork-Enklave. Die Weltkarte zeigt den Eingang. Für das Innere gibt es eine eigene Tempelkarte.'),
 t('Keep a save before exploring the inner chambers. You will need to bring five gems to Xardas. Follow the Uriziel quest before the final confrontation.','Lege vor den inneren Kammern einen Spielstand an. Du musst Xardas fünf Edelsteine bringen. Folge vor dem letzten Kampf der Quest um Uriziel.'),
 'orc-enclave xardas quest-uriziel']
}

const boxes=by.chests?.place?.boxes||[]
const atlasObjs=by.exploration?.atlas?.objects||[]
const mineObjs=atlasObjs.filter(o=>o.kind==='mine'&&o.xy&&o.xyz)
const depositLabel=l=>de?({'Wall deposit':'Wandader','Ground deposit':'Bodenader'}[l]||l):l
const locBoxes=s=>boxes.filter(b=>b.area===s)
const locale=de?'de':'en', sort=(a,b)=>title(a).localeCompare(title(b),locale)
const figure=(src,label)=>`<figure><img tabindex="0" loading="lazy" data-cap="${e(label)}" alt="${e(label)}" src="${e(src)}"><figcaption>${e(label)}</figcaption></figure>`
const count=(n,a,b)=>n+' '+t(a,b)
const locations=p=>{
 const cards=groups.map((ss,i)=>`<section data-area-group="${i}"><h2>${groupNames[i]}</h2><div class="place-grid">${ss.map(s=>{
   const a=by[s],d=a.place,n=locBoxes(s).length
   const words=[s,a.de,a.title,...d.people.map(title),...d.members.map(title),...Object.keys(d.stations).map(station)].join(' ')
   return `<a data-area="${s}" data-words="${e(words)}" href="${base+a.route}"><img loading="lazy" alt="" src="${a.icon}"><div><strong>${e(title(s))}</strong>${tag(s)}<small>${[d.quests.length?count(d.quests.length,d.quests.length===1?'quest':'quests',d.quests.length===1?'Quest':'Quests'):'',n?count(n,n===1?'chest':'chests',n===1?'Truhe':'Truhen'):''].filter(Boolean).join(' · ')}</small></div></a>`
 }).join('')}</div></section>`).join('')
 const maps=p.place.maps.map(([src,cap],i)=>figure(src,de?['Neues Lager','Altes Lager','Alte Mine','Sumpflager','Tempel des Schläfers','Kolonie','Fokus der Bruderschaft','Fokussteine','Orkgebiet'][i]:cap.replaceAll('&#x27;',"'"))).join('')
 return `<p>${t('Find a route, check who is nearby or open an inventory map.','Finde den Weg zum Ziel, sieh nach, wer in der Nähe ist, oder öffne eine Karte aus dem Inventar.')} <a href="map.html${de?'?lang=de':''}">${t('Interactive map','Interaktive Karte')}</a> · ${link('chests',t('Find a chest','Truhe suchen'))}</p>
 <div class="place-tools" hidden>${search('place-search',t('Place, person or workstation','Ort, Person oder Werkstatt'))}${choices('place-type',t('Destination','Ziel'),[['',t('All places','Alle Orte')],...groupNames.map((x,i)=>[i,x])])}${reset}<output></output></div>
 ${cards}<h2>${t('Inventory maps','Karten aus dem Inventar')}</h2><div class="place-atlas">${maps}</div>`
}
const station=n=>de?({'Frying pan':'Pfanne',Cauldron:'Kessel',Cooking:'Kochen',Inscription:'Schreibpult',Alchemy:'Alchemie',Whetstone:'Schleifstein',Anvil:'Amboss',Forge:'Schmiedefeuer',Workbench:'Werkbank',Barrel:'Fass','Orc forge':'Orkschmiede','Orc whetstone':'Orkschleifstein',Mining:'Bergbau'}[n]||n):n
const where=n=>de?({'main gate':'Haupttor','second gate':'Zweites Tor','Fire Mages':'Feuermagier','entrance':'Eingang','tavern':'Taverne','Water Mages':'Wassermagier','camp gate':'Lagertor','temple square':'Tempelplatz','bridge':'Brücke'}[n]||n):n[0].toUpperCase()+n.slice(1)
const table=(heads,rows)=>`<div class="table-wrap"><table class="wikitable"><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
const tier=n=>n?t('Tier ','Stufe ')+n:t('Tier unspecified','Stufe unbekannt')
const nameDoor=s=>de?s.replace('Cell12 Bandit','Banditenzelle 12').replace('Prison Dungeons Cell','Kerker, Zelle').replace('Prison Dungeons Moat','Kerker, Graben').replace('Abandoned Gallery','Verlassener Stollen').replace('Abandoned Mine Fence','Zaun').replace('Storage Room','Lagerraum').replace('Mages Room','Magierzimmer').replace('Cellar Cages','Käfige im Keller').replace('Cellar','Keller').replace('Storage','Lager').replace('Winch','Winde').replace('Armory','Waffenkammer').replace('Room','Zimmer').replace('Cave','Höhle').replace('Loot Cage','Beutekäfig').replace('Loot','Beute').replace('Merchant Secret Passage','Geheimgang der Händler').replace('Rice Lord','Reislord').replace('Tavern','Taverne').replace('Abandoned Mine Ulu Talisman','Verlassene Mine, Ulu-Talisman').replace(' Door','').replace(' Gate',''):s
const area=p=>{
 const s=p.slug,d=p.place,[approach,hint,refs]=notes[s],local=locBoxes(s)
 const gates=d.gates.map(([x,y,n])=>map([x,y],where(n.split(': ').pop())))
 const anchor=d.center?`<a href="map.html?pin=${s}${de?'&amp;lang=de':''}" class="place-locator"><img src="img/worldmap.webp" alt="${e(title(s))}"><i style="left:${d.center[0]*100}%;top:${d.center[1]*100}%"></i></a>`:`<img src="${p.icon}" alt="">`
 let html=`<div class="place-intro">${anchor}<div>${link('locations',t('All locations','Alle Orte'))} ${tag(s)}<p>${approach}</p>${d.center?[map(d.center,t('Show on map','Auf der Karte zeigen')),...gates].join(' · '):list(refs.split(' ').filter(k=>by[k]?.parent==='locations'))}</div></div>`
 html+=fold(t('What to bring and what to do · spoilers','Vorbereitung und Aufgaben · Spoiler'),`<p>${hint}</p><p>${list(refs.split(' ').filter(k=>by[k]&&(d.center||by[k].parent!=='locations')))}</p>`)
 if(d.maps.length)html+=fold(t('Open the in-game map','Spielkarte ansehen'),d.maps.map(src=>figure(src,title(s))).join(''))
 if(d.members.length)html+=fold(t('Camp members','Lagermitglieder')+' ('+d.members.length+')',`<p>${t('The glossary includes people stationed elsewhere. For their daily routine, open a person’s page.','Das Glossar zählt auch Personen an anderen Orten zum Lager. Den Tagesablauf findest du auf der jeweiligen Personenseite.')}</p><ul class="place-list">${d.members.sort(sort).map(k=>`<li>${link(k)}</li>`).join('')}</ul>`)
 if(d.quests.length)html+=`<section data-place-quests><h2>${t('Related quests','Zugehörige Quests')}</h2><div class="place-quests">${d.quests.map(q=>`<div data-quest="${q}" data-ch="${by[q].info.Chapter}"><small>${t('Ch. ','Kap. ')}${by[q].info.Chapter} · ${by[q].info.Type==='Main quest'?t('Main quest','Hauptquest'):t('Side quest','Nebenquest')}</small><br> ${link(q)} <span></span></div>`).join('')}</div><small data-qlimit hidden>${t('Later quests are hidden by your chapter setting.','Spätere Quests sind durch deine Kapitelauswahl ausgeblendet.')}</small></section>`
 if(local.length||d.doors.length)html+=`<h2>${t('Chests and doors','Truhen und Türen')}</h2>`
 if(local.length){
   const keys=[...new Set(local.flatMap(x=>x.keys))]
   html+=`<p>${link('chests',t('Browse chest contents','Truheninhalte ansehen')+' ('+local.length+')','?area='+s)} · ${count(local.filter(b=>b.pos).length,'on the world map','auf der Weltkarte')}</p>`
   if(s==='sleeper-temple')html+=templeLayout(local.filter(b=>b.xyz))
   if(keys.length)html+=fold(t('Chest keys','Truhenschlüssel')+' ('+keys.length+')','<p>'+list(keys.sort(sort))+'</p>')
 }
 if(d.doors.length)html+=fold(t('Doors and their keys','Türen und passende Schlüssel'),table([t('Door','Tür'),t('Lock','Schloss'),t('Keys','Schlüssel')],d.doors.map(([,n,,v,keys,id,pos])=>`<tr><td data-unlock="${id}">${pos?map(pos,nameDoor(n)):e(nameDoor(n))}</td><td>${tier(v)}</td><td>${list(keys)}</td></tr>`)))
 if(!d.center)return html
 html+=`<section data-place-near><h2>${t('Nearby on the map','In der Nähe')}</h2><details class="place-note"><summary>${t('How are locations matched?','Wie werden die Orte zugeordnet?')}</summary><p>${t('We use the nearest landmark, entrance or interaction point within about 90 m. The match can include a different floor or a neighboring area. People are shown at noon on their usual schedule.','Wir verwenden den nächsten Orientierungspunkt, Eingang oder Interaktionspunkt im Umkreis von etwa 90 m. Auch andere Stockwerke oder Nachbargebiete können dazugehören. Für Personen gilt der übliche Tagesablauf um 12 Uhr.')}</p></details>`
 const role=(role,label)=>{
   const ss=d.people.filter(k=>by[k]?.npc?.roles.includes(role)).sort(sort)
   return ss.length?`<p><strong>${label}</strong> · ${list(ss)}</p>`:''
 }
 html+=role('Merchant',t('Merchants','Händler'))+role('Teacher',t('Teachers','Lehrer'))
 const nearbyLandmark=(xyz,areaSlug)=>{
   if(!xyz)return ''
   let best=null,bestD=2501
   const check=(pt,label)=>{
     if(!pt||!label||Math.abs(pt[2]-xyz[2])>600)return
     const d=Math.hypot(pt[0]-xyz[0],pt[1]-xyz[1],pt[2]-xyz[2])
     if(d>50&&d<bestD){bestD=d;best=label}
   }
   for(const o of atlasObjs){
     if(o.area!==areaSlug||o.kind==='mine'||o.kind==='bed')continue
     check(o.xyz,o.kind==='door'?nameDoor(o.label):o.label)
   }
   for(const b of boxes){
     if(b.area!==areaSlug||!b.xyz)continue
     const cn=chestName(b)
     if(/^(Chest|Truhe) \d+$/.test(cn))continue
     check(b.xyz,cn)
   }
   return best||''
 }
 const stations=Object.entries(d.stations).map(([name,pts])=>{
   if(name==='Mining'&&pts.length>1){
     const spotsParam=pts.map(xy=>xy.map(n=>Number(n).toFixed(4)).join(',')).join(';')
     const labelParam=encodeURIComponent(t('Mining spot','Erzader'))
     const listItems=pts.map((xy,i)=>{
       const hit=mineObjs.find(o=>Math.hypot(o.xy[0]-xy[0],o.xy[1]-xy[1])<1e-4)
       const lm=hit?nearbyLandmark(hit.xyz,s):''
       const dep=hit?depositLabel(hit.label):''
       const info=[dep,lm].filter(Boolean).join(' · ')
       return `<li>${map(xy,t('Spot\u00a0','Ader\u00a0')+(i+1),'spot-pin')}${info?' · '+e(info):''}</li>`
     }).join('')
     return `<div class="mining-spots"><p><strong>${e(station(name))}</strong> (${pts.length}) · <a href="map.html?spots=${spotsParam}&amp;label=${labelParam}${de?'&amp;lang=de':''}">${t('Show all '+pts.length+' mining spots','Alle '+pts.length+' Erzadern zeigen')}</a></p><details><summary>${t('Individual spots','Einzelne Adern')} (${pts.length})</summary><ul class="spot-list">${listItems}</ul></details></div>`
   }
   return `<p>${e(station(name))} · ${pts.map((xy,i)=>map(xy,t('Spot\u00a0','Punkt\u00a0')+(i+1),'spot-pin')).join(' · ')}</p>`
 }).join('')
 html+=fold(t('Workstations and mining','Werkstätten und Bergbau'),stations)
 for(const [ss,text]of [[d.people,t('Nearby at noon','Mittags in der Nähe')],[d.animals,t('Creatures','Kreaturen')],[d.items,t('Loose items','Lose Gegenstände')]]){
   if(ss.length)html+=fold(text+' ('+ss.length+')',`<ul class="place-list">${ss.slice().sort(sort).map(k=>`<li>${link(k)}</li>`).join('')}</ul>`)
 }
 return html+'</section>'
}

const regions={
 OCS:['Old Camp outskirts','Vor dem Alten Lager'],CV:['Cavalorn’s valley','Cavalorns Tal'],SW:['Shipwreck coast','Schiffswrackküste'],TA:['Tundra','Tundra'],EF:['Eastern forest','Östlicher Wald'],FT:['Fog Tower','Nebelturm'],OA:['Orc arena','Orkarena'],OG:['Orc Cemetery','Orkfriedhof'],WH:['Southern swamp','Südlicher Sumpf'],IWML:['South of the New Camp','Südlich vom Neuen Lager'],BT:['West of the Old Camp','Westlich vom Alten Lager'],GC:['South of the Orc Cemetery','Südlich vom Orkfriedhof'],MP:['Near the Exchange Zone','Beim Austauschplatz']
}
const words={
 ENTRANCE:['Entrance','Eingang'],SECRET:['Secret','Geheim'],PASSAGE:['Passage','Gang'],DIGGINGGALLERY:['Mining gallery','Stollen'],EMPTYHUT:['Empty hut','Leere Hütte'],BARN:['Barn','Scheune'],FIELDGATE:['Field gate','Feldtor'],FISHINGSPOT:['Fishing spot','Angelstelle'],HIDDENCAVE:['Hidden cave','Versteckte Höhle'],LARESGUARDS:['Lares’ guards','Lares’ Wachen'],PEASANTS:['Farmers','Bauern'],CANTEEN:['Canteen','Kantine'],DEADNOVICE:['Dead novice','Toter Novize'],NOVICES:['Novices','Novizen'],FORGE:['Forge','Schmiede'],STRONGHOLD:['Stronghold','Festung'],DEMON:['Demon','Dämon'],SLAVE:['Slave','Sklave'],SLEEPER:['Sleeper','Schläfer'],ARMORY:['Armory','Waffenkammer'],FURNACE:['Furnace','Schmelzofen'],GALLERY:['Gallery','Stollen'],CONTROLACCESS:['Access control','Zugang'],GATE:['Gate','Tor'],CELLAR:['Cellar','Keller'],DISTILLERY:['Distillery','Brennerei'],GATEINTERIOR:['Inside the gate','Torinnenseite'],HIDDEN:['Hidden','Versteck'],RICELORD:['Rice Lord','Reislord'],SUNKEN:['Sunken','Versunken'],BETTINGOWNER:['Bookmaker','Buchmacher'],KITCHEN:['Kitchen','Küche'],NAMELESS:['Nameless','Namenlos'],RUINS:['Ruins','Ruinen'],THRONE:['Throne','Thron'],TOWER:['Tower','Turm'],PRISON:['Prison','Gefängnis'],DUNGEONS:['Dungeons','Kerker'],BLACKSMITH:['Blacksmith','Schmied'],CAVE:['Cave','Höhle'],UNDERGROUND:['Underground','Untergrund'],WINCHROOM:['Winch room','Windenraum'],ROGUE:['Rogue','Bandit'],DIGGER:['Digger','Buddler'],SCRAPPER:['Scraper','Schürfer'],MERCENARY:['Mercenary','Söldner'],GUARD:['Guard','Wache'],SHADOW:['Shadow','Schatten'],HUT:['Hut','Hütte']
}
const names=Object.fromEntries(W.pages.filter(p=>p.parent==='characters').map(p=>[p.title.replace(/[^A-Za-z]/g,'').toUpperCase(),title(p.slug)]))
function chestName(b){
 const parts=b.id.toUpperCase().split('_').slice(3).join(' ').replace(/([A-Z])(\d)/g,'$1 $2').split(' ')
 const tokens=parts.map(x=>words[x]?t(...words[x]):names[x]||x.charAt(0)+x.slice(1).toLowerCase())
 if(!isNaN(parts[0]))tokens.unshift(t('Chest','Truhe'))
 if(b.code==='FME')tokens.unshift(t('Camp','Lager'))
 return tokens.join(' ')
}
// Relative positions only. The outdoor cartography ends before most of the temple.
function templeLayout(points){
 if(points.length<2)return ''
 const x=points.map(b=>b.xyz[0]),y=points.map(b=>b.xyz[1])
 const left=Math.max(...x)+2600,top=Math.max(...y)+2600
 const width=left-Math.min(...x)+2600,height=top-Math.min(...y)+2600
 const pins=points.map((b,i)=>`<a href="${base}${by.chests.route}?chest=${b.id}" title="${e(chestName(b))}" aria-label="${e(chestName(b))}" style="left:${100*(left-x[i])/width}%;top:${100*(top-y[i])/height}%" class="${x.some((v,j)=>i!==j&&Math.abs(v-x[i])<2300&&Math.abs(y[j]-y[i])<2300&&x[i]>v)?'west':'east'}"><span>${i+1}</span></a>`).join('')
 const labels=points.map(b=>`<li>${link('chests',chestName(b),'?chest='+b.id)} · Z ${b.xyz[2]}</li>`).join('')
 return fold(t('Temple chest positions','Truhen im Tempel'),`<p>${t('These are relative positions viewed from above. Z gives the height in game units. Two chests close together can be on different levels. Only matching IDs are shown.','Die Punkte zeigen die Lage von oben. Z ist die Höhe in Spieleinheiten. Benachbarte Truhen können auf verschiedenen Ebenen liegen. Nur eindeutige Treffer sind eingezeichnet.')}</p><div class="temple-plan" style="aspect-ratio:${width}/${height}">${pins}</div><ol class="place-list">${labels}</ol>`,'id="temple-layout"')
}
function chestPage(){
 const area=b=>b.area||b.code
 const region=b=>b.area?title(b.area):t(...regions[b.code])
 const opts=[...new Map(boxes.map(b=>[area(b),region(b)]))].sort((a,b)=>a[1].localeCompare(b[1],locale))
 const rows=boxes.slice().sort((a,b)=>region(a).localeCompare(region(b),locale)||a.id.localeCompare(b.id)).map(b=>{
  const label=chestName(b)
  const loot=b.loot.map(([s,n])=>link(s)+(n>1?' × '+n:'')).join(', ')||t('No fixed contents listed','Kein fester Inhalt angegeben')
  const layout=[b.lock,b.pieces.length?t('Pieces ','Teile ')+b.pieces.map(([i,v])=>i+' ('+v+')').join(', '):'',b.joins.length?t('Connections ','Verbindungen ')+b.joins.join(' · '):'',b.xyz?'XYZ '+b.xyz.join(', '):''].filter(Boolean).map(e).join('<br>')
  const location=b.pos?map(b.pos):b.xyz?link(b.area,t('Interior only','Nur Innenraum'),'#temple-layout'):t('No matching pin','Keine Position')
  const id=`<a href="${base}${by.chests.route}?chest=${b.id}">${b.id}</a>`
  return `<tr data-unlock="${b.id}" data-area="${area(b)}" data-tier="${b.tier||'unknown'}" data-key="${b.keys.length}" data-pos="${b.pos?'map':b.xyz?'interior':'none'}">
  <td><strong>${e(label)}</strong><br>${b.area?link(b.area):e(region(b))} · ${location}
  ${fold(t('ID and layout','ID und Aufbau'),id+(layout?'<br>'+layout:''))}</td>
  <td>${tier(b.tier)}${b.pool?'<small>'+t('Layout may vary','Aufbau kann abweichen')+'</small>':''}${b.keys.length?list(b.keys):'<small>'+t('No key listed','Kein Schlüssel angegeben')+'</small>'}</td><td>${loot}</td></tr>`
 })
 return `<p>${t('Search by chest ID, item or key. Follow a key to see where to get it. Picking a lock on someone else’s chest can count as theft.','Suche nach Truhen-ID, Gegenstand oder Schlüssel. Auf der Schlüsselseite siehst du die Fundorte. Das Knacken einer fremden Truhe kann als Diebstahl zählen.')}</p>
 ${fold(t('What the lock data means','Was die Angaben bedeuten'),`<p>${t('The game lists fixed contents and default lock pieces. Random locks can change the layout within a tier. The offsets and connections describe the puzzle, not a sequence of moves. A missing tier does not prove a chest is unlocked.','Das Spiel gibt feste Inhalte und die Teile des Standardschlosses an. Zufallsschlösser können den Aufbau innerhalb einer Stufe ändern. Die Zahlen beschreiben die Positionen und Verbindungen im Rätsel. Die Zugfolge musst du selbst finden. Auch ohne Stufenangabe kann die Truhe verschlossen sein.')}</p><p>${t('World pins require an exact chest ID match in the interaction points. Interior coordinates beyond the world map appear under ID and layout. An unlocked chest in your save can still contain loot.','Für Kartenpunkte muss die Truhen-ID mit dem Interaktionspunkt übereinstimmen. Innenraumkoordinaten außerhalb der Weltkarte stehen unter ID und Aufbau. Eine im Spielstand entriegelte Truhe kann noch Beute enthalten.')}</p>`)}
 <div class="place-tools" hidden>${search('chestquery',t('Chest, item or key','Truhe, Inhalt oder Schlüssel'))}
 ${choices('chest-area',t('Area','Gebiet'),[['',t('All areas','Alle Gebiete')],...opts])}
 ${choices('chest-tier',t('Lock','Schloss'),[['',t('All tiers','Alle Stufen')],...[1,2,3,4,5,6,7].map(i=>[i,tier(i)]),['unknown',tier('')]])}
 ${choices('chest-filter',t('Details','Details'),[['',t('All chests','Alle Truhen')],['key',t('Key listed','Mit Schlüssel')],['map',t('World map','Weltkarte')],['interior',t('Interior only','Nur Innenraum')],['none',t('No matching pin','Keine Position')]])}
 ${reset}<output id="chestcount"></output></div>
 ${table([t('Chest','Truhe'),t('Lock and keys','Schloss und Schlüssel'),t('Fixed contents','Fester Inhalt')],rows)}`
}
const page=p=>`<div class="place-page" data-original>${p.slug==='locations'?locations(p):p.slug==='chests'?chestPage():area(p)}</div>`
function mount(p,art,chapter){
 const root=art.querySelector('.place-page')
 if(!root)return
 const $=s=>root.querySelector(s),all=s=>Array.from(root.querySelectorAll(s))
 const save=window.ItemPage?.get?.(),visited=save?.extra?.visited||[],locks=new Set((save?.locks||[]).map(x=>x.toUpperCase()))
 for(const badge of all('[data-visit]'))badge.hidden=!visited.includes(badge.dataset.visit)
 for(const node of all('[data-unlock]'))if(locks.has(node.dataset.unlock.toUpperCase())){
   const cell=node.cells?.[1]||node
   cell.insertAdjacentHTML('beforeend',`<small class="place-visit">${t('Unlocked in save','Im Spielstand entriegelt')}</small>`)
   node.dataset.open='yes'
 }
 for(const q of all('[data-quest]')){
   if(chapter&&Number(q.dataset.ch)>chapter){q.hidden=true;$('[data-qlimit]').hidden=false;continue}
   const slug=q.dataset.quest, state=save?.questStates?.[slug]
   const goal=q.querySelector('span')
   goal.textContent=({Running:t('Active','Aktiv'),Succeeded:t('Completed','Erledigt'),Failed:t('Failed','Gescheitert'),Available:t('Available','Verfügbar')})[state]||''
   try{if(!goal.textContent&&JSON.parse((window.RunStore?.local || localStorage).getItem('g1r.done.'+slug)))goal.textContent=t('Checked off','Abgehakt')}catch{}
 }
 if(location.hash==='#temple-layout'&&$('#temple-layout'))$('#temple-layout').open=true
 if(!$('.place-tools'))return
 $('.place-tools').hidden=false
 const clean=x=>String(x).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
 const controls=all('.place-tools input,.place-tools select')
 let update
 if(p.slug==='chests'){
   const [q,a,v,f]=controls,params=new URLSearchParams(location.search)
   if(locks.size)f.add(new Option(t('Unlocked in save','Im Spielstand entriegelt'),'open'))
   q.value=params.get('chest')||''
   a.value=params.get('area')||''
   const rows=all('tbody tr').map(row=>[row,clean(row.textContent)])
   update=()=>{
     let n=0
     const query=clean(q.value)
     const exact=rows.some(([r])=>clean(r.dataset.unlock)===query)
     for(const [r,words] of rows){
       const d=r.dataset
       r.hidden=(exact?clean(d.unlock)!==query:!words.includes(query))||!!(a.value&&a.value!==d.area||v.value&&v.value!==d.tier||f.value&&(f.value==='key'?!+d.key:f.value==='open'?!d.open:d.pos!==f.value))
       if(!r.hidden)n++
     }
     $('#chestcount').textContent=n+' / '+rows.length
   }
 }else{
   const [q,g]=controls
   if(visited.length)g.add(new Option(t('Visited in save','Im Spielstand besucht'),'visited'))
   update=()=>{
     let n=0
     for(const section of all('[data-area-group]')){
       let found=0
       for(const a of section.querySelectorAll('[data-words]')){
         a.hidden=!clean(a.dataset.words).includes(clean(q.value))||!!(g.value&&(g.value==='visited'?!visited.includes(a.dataset.area):g.value!==section.dataset.areaGroup))
         if(!a.hidden)found++
       }
       section.hidden=!found;n+=found
     }
     $('output').textContent=n+' / '+all('[data-area]').length
   }
 }
 controls.forEach(c=>c.addEventListener('input',update))
 $('.place-reset').onclick=()=>{controls.forEach(c=>c.value='');update();controls[0].focus()}
 update()
}
return {page,mount}
}
if(typeof module!=='undefined')module.exports=placeView

