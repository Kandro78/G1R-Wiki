function magicView(W,de,dict={}){
 const by=Object.fromEntries(W.pages.map(p=>[p.slug,p])),t=(a,b)=>de?b:a
 const db=W.magicDB
 const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const title=s=>de?by[s]?.npcTitleDe||by[s]?.de||dict[by[s]?.title]||by[s]?.title:by[s]?.title
 const a=(s,x=title(s),hash='')=>by[s]?`<a href="${de?'de/':''}${by[s].route}${hash}">${e(x)}</a>`:e(x)
 const opt=(value,text,attrs='')=>`<option value="${e(value)}" ${attrs}>${e(text)}</option>`
 const table=(headers,rows)=>`<div class="table-wrap"><table class="wikitable"><thead><tr>${headers.split('|').map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
 const note=x=>`<p class="mg-note">${x}</p>`
 const kinds={Fire:['Fire','Feuer'],Wind:['Wind','Wind'],Ice:['Ice','Eis'],Energy:['Energy','Energie'],travel:['Teleportation','Teleportation'],summon:['Summoning','Beschwörung'],transform:['Transformation','Verwandlung'],other:['Other spells','Weitere Zauber']}
 const kind=k=>kinds[k]?.[+de]||(de?{Edge:'Klinge',Point:'Stich',Blunt:'Stumpf'}[k]:k)
 const rank=n=>n===0?t('No circle required','Kein Kreis nötig'):t('Circle ','Kreis ')+n
 const name=r=>r.code==='rune-teleport-to-the-sunken-tower'?t('Teleport to the Sunken Tower','Teleport zum versunkenen Turm'):title(r.slugs[0]).replace(/\s*\((?:rune|scroll|Spruchrolle)\)$/i,'')
 const icon=p=>p.icon?`<img loading="lazy" src="${e(p.icon)}" alt="" width="58" height="58">`:''
 const wrap=x=>`<section class="magic-page" data-original>${x}</section>`
 const linkRow=(...slugs)=>`<div class="mg-links">${slugs.map(s=>a(s)).join(' · ')}</div>`
 const schools={
  'saturas':['Water Mages','Wassermagier'],
  'corristo':['Fire Mages through chapter 3','Feuermagier bis einschließlich Kapitel 3'],
  'baal-cadar':['Swamp Camp members','Mitglieder des Sumpflagers'],
  'xardas':['Water Mages from chapter 5','Wassermagier ab Kapitel 5']
 }
 const teachers=n=>db.lessons[n].map(([s])=>a(s)+' ('+schools[s][+de]+')').join('<br>')
 function circles(){
   let total=0
   const rows=Object.entries(db.lessons).map(([n,options])=>{
     const cost=options[0][1]
     total+=cost
     return [rank(+n),cost,total,teachers(n),db.rows.filter(r=>r.rank===+n).map(r=>a('spells',name(r),'#'+r.code)).join(' · ')]
   })
   const free=db.rows.filter(r=>r.rank===0).map(r=>a(r.slugs[0],name(r))).join(' · ')
   return wrap(linkRow('spells','teachers','factions')+`<p>${t('Learn circles in order. The table shows each lesson and the total learning points spent to reach that circle. Check each teacher’s dialogue conditions before committing to a faction.','Lerne die Kreise der Reihe nach. Die Tabelle zeigt die Kosten der einzelnen Lektion und die Lernpunkte bis zu diesem Kreis. Prüfe vor der Lagerwahl die Gesprächsbedingungen beim jeweiligen Lehrer.')}</p>
   <div data-mg-learned hidden></div>
   <h2>${t('Seven runes without a circle requirement','Sieben Runen ohne Magiekreis')}</h2>
   <p>${t('You can use Fire Bolt, Healing and all five teleport runes before learning your first circle. You still need mana.','Feuerpfeil, Heilung und alle fünf Teleportrunen kannst du schon vor dem ersten Kreis einsetzen. Mana brauchst du trotzdem.')}</p><p>${free}</p><details><summary>${t('Internal ranks','Interne Stufen')}</summary>${t('Fire Bolt and Healing use rank 0. Teleport runes use -1.','Feuerpfeil und Heilung haben Stufe 0, Teleportrunen den Wert -1.')}</details>
   <h2>${t('Teachers and learning points','Lehrer und Lernpunkte')}</h2>
   ${table(t('Circle|LP|Total LP|Teacher and faction|Runes','Kreis|LP|LP gesamt|Lehrer und Lager|Runen'),rows)}
   <p data-mg-ch="5">${t('For the sixth circle, learn circle 5 and finish ','Für den sechsten Kreis musst du Kreis 5 lernen und die Quest ')}${a('quest-the-dreamers-nightmare')}${t(' before asking Xardas.',' abschließen. Sprich danach mit Xardas.')}</p>
   <h2>${t('Scrolls and runes','Spruchrollen und Runen')}</h2>
   <p>${t('A scroll gives you a single cast. A rune lets you cast repeatedly while you have mana. Some spells only come as scrolls, including transformations and summoning.','Eine Spruchrolle kannst du einmal benutzen. Mit einer Rune kannst du immer wieder zaubern, solange du Mana hast. Verwandlungen und Beschwörungen gibt es nur als Spruchrollen.')}</p>`+linkRow('spells','crafting','merchants'))
 }
 const effect={
  control:['Take control of a target. Skeleton mages and the minecrawler queen block Control.','Übernimm die Kontrolle über ein Ziel. Skelettmagier und die Minecrawler-Königin widerstehen dem Zauber.'],
  charm:['Temporarily changes the target’s attitude.','Ändert vorübergehend die Haltung des Ziels.'],
  fear:['Makes susceptible targets flee.','Lässt anfällige Ziele fliehen.'],
  sleep:['Puts a susceptible target to sleep. Frozen targets cannot fall asleep.','Versetzt ein anfälliges Ziel in Schlaf. Eingefrorene Ziele können nicht einschlafen.'],
  'shrink-troll':['Shrinks a troll. A shrunken troll cannot throw goblins.','Verkleinert einen Troll. Ein geschrumpfter Troll kann keine Goblins werfen.'],
  'death-to-the-undead':['Only affects undead targets, including skeletons and zombies.','Wirkt nur gegen Untote wie Skelette und Zombies.'],
  healing:['Restore health or damage an undead target every half second. The order below starts with untrained and novice, then circles 1 to 6.','Heilt oder schädigt ein untotes Ziel im Abstand von einer halben Sekunde. Die Werte beginnen mit ungelernt und Anfänger, dann folgen die Kreise 1 bis 6.'],
  'ball-lightning':['Can paralyze susceptible targets. Hold the cast for up to four stages.','Kann anfällige Ziele lähmen. Halte den Zauber für bis zu vier Ladestufen.'],
  'chain-lightning':['The sustained beam has hit effects with and without paralysis.','Der anhaltende Strahl hat Trefferwirkungen mit und ohne Lähmung.'],
  'fireball':['Can build up burning. A longer charge increases projectile damage.','Kann Brennen aufbauen. Längeres Aufladen erhöht den Geschossschaden.'],
  'fire-bolt':['Can build up burning.','Kann Brennen aufbauen.'],
  pyrokinesis:['Slows the target and deals repeated fire damage.','Verlangsamt das Ziel und verursacht wiederholt Feuerschaden.'],
  'fist-of-wind':['Pushes the target back in a cone in front of you.','Stößt das Ziel in einem Kegel vor dir zurück.'],
  telekinesis:['Pull distant objects towards you.','Ziehe entfernte Gegenstände zu dir.'],
  light:['Illuminates your surroundings for five minutes.','Erhellt die Umgebung fünf Minuten lang.']
 }
 const allies={DemonFire:['Fire demon','Feuerdämon'],GolemStone_Summoned:['Stone golem','Steingolem'],Skeleton_Summon:['Skeleton','Skelett'],SkeletonWarrior_Summon:['Skeleton warrior','Skelettkrieger']}
 function advice(r){
   let text=effect[r.code]?.[+de]
   if(r.kind==='Ice')text=t('Can build up freezing. The minecrawler queen cannot freeze.','Kann Einfrieren aufbauen. Die Minecrawler-Königin kann nicht einfrieren.')
   if(r.kind==='transform'){
     const key=r.code.slice('transform-into-'.length),slug=({wolf:'wolf-2',shadowbeast:'shadow-beast'})[key]||key
     text=t('Creature profile','Kreaturenprofil')+' · '+a(slug)
   }
   if(r.summons.length)return table(t('Companion|Count|Level|HP|Strength|Dexterity','Begleiter|Anzahl|Stufe|LP|Stärke|Geschick'),r.summons.map(([k,...v])=>[allies[k][+de],...v]))
   let out=text?`<p>${text}</p>`:''
   if(['Fire','Ice','Energy','Wind'].includes(r.kind)&&r.code!=='death-to-the-undead'){
     const targets=W.pages.filter(p=>p.beast?.rows?.[0]?.resist[r.kind]!=null).map(p=>[p.slug,p.beast.rows[0].resist[r.kind]]).sort((a,b)=>a[1]-b[1])
     const list=xs=>xs.map(([s,n])=>a(s)+' ('+n+')').join(', ')
     out+=`<p>${t('Low protection','Niedriger Schutz')} · ${list(targets.slice(0,3))}<br>${t('High protection','Hoher Schutz')} · ${list(targets.slice(-3).reverse())}</p>`
   }
   return out
 }
 function source(s){
   const p=by[s],g=p.guide
   const prices=g.stock.filter(x=>x[1]&&x[3]).sort((a,b)=>a[1]-b[1]),seen=new Set()
   const lines=[]
   for(const [merchant,ch] of prices){
     if(seen.has(merchant))continue
     seen.add(merchant)
     lines.push(`<li data-mg-ch="${ch}">${a(merchant)} · ${t('stock from chapter ','Bestand ab Kapitel ')}${ch}</li>`)
   }
   for(const [q] of g.grants||[])if(by[q])lines.push(`<li data-mg-ch="${parseInt(by[q].info.Chapter)||1}">${t('Quest','Quest')} · ${a(q)}</li>`)
   for(const [who,n,q] of g.reward||[]){
     const giver=by[who]?a(who):who==='Xardas Demon'?t("Xardas' demon","Xardas' Dämon"):e(who)
     const ch=Number.parseInt(by[q]?.info?.Chapter)||(s.includes('uriziel')?5:1)
     lines.push(`<li data-mg-ch="${ch}">${t('Dialogue','Gespräch')} · ${giver}${by[q]?' · '+a(q):''}</li>`)
   }
   for(const [,box] of g.loot||[])if(box[0]==='IO_SNT_Chest_05')lines.push(`<li data-mg-ch="5">${a('xardas-sunken-tower')} · ${t('Chest 05','Truhe 05')}</li>`)
   if(!lines.length&&!g.chain.length&&g.carry.length)lines.push(`<li>${t('Carried by','Im Besitz von')} · ${g.carry.map(([id])=>by[id]?a(id):e(id)).join(', ')}. ${t('Loot access unconfirmed.','Ob du den Gegenstand erbeuten kannst, ist unklar.')}</li>`)
   for(const recipe of g.chain)lines.push(`<li>${t('Craft','Herstellen')} · ${recipe[1].map(([x,n])=>n+' × '+a(x)).join(' + ')} ${recipe[4].map(x=>a(x)).join(', ')}</li>`)
   if(p.pins)lines.push(`<li><a href="map.html?${de?'lang=de&':''}pin=${s}">${t('Map markers','Kartenmarkierungen')}</a></li>`)
   return `<div class="mg-source" data-mg-item="${s}">${a(s)} · ${e((p.info.Value||'').replace('ore',t('ore','Erz')))}<span></span>${lines.length?'<ul>'+lines.join('')+'</ul>':''}</div>`
 }

 function card(r){
   const p=by[r.slugs[0]],v=p.spellStats
   const stats=de?p.spellStatsDe:v
   const summary=[kind(r.kind),r.rank==null?t('Scroll only','Nur Spruchrolle'):rank(r.rank),...(r.slugs.length===2?[t('Also a scroll','Auch als Spruchrolle')]:[])]
   const hit=Object.entries(v).find(([k])=>k.startsWith('Base damage'))
   const main=[v['Base mana cost']+' Mana',hit?hit[1]+' '+kind(r.kind):null].filter(Boolean)
   const lines=Object.entries(stats).filter(([k])=>!['Magic circle','Magiekreis'].includes(k))
   return `<details class="mg-spell" id="${r.code}" data-mg-rank="${r.rank??'scroll'}" data-mg-kind="${r.kind}" data-mg-mana="${parseFloat(v['Base mana cost'])}" data-mg-scroll="${r.slugs.some(s=>s.endsWith('-scroll'))?'yes':'no'}">
     <summary>${icon(p)}<span><strong>${e(name(r))}</strong><small>${summary.join(' · ')}</small></span><span>${main.join(' · ')}</span></summary>
     <div class="mg-split"><div><dl>${lines.map(([k,x])=>`<div><dt>${e(k)}</dt><dd>${e(x)}</dd></div>`).join('')}</dl>${advice(r)}</div>
     <div><h3>${t('Items and sources','Gegenstände und Quellen')}</h3>${r.slugs.map(source).join('')}
     ${r.rank?`<h3>${rank(r.rank)}</h3>${teachers(r.rank)}<p>${a('magic')}</p>`:''}</div></div></details>`
 }
 function directory(){
   const rows=[...db.rows].sort((a,b)=>name(a).localeCompare(name(b),de?'de':'en'))
   return wrap(linkRow('magic','combat','teachers','crafting')+`<p>${t('Compare 26 runes and 43 scrolls across 50 spells. Open a spell for its effects and sources. Item links show full acquisition details.','Vergleiche 26 Runen und 43 Spruchrollen für 50 Zauber. Öffne einen Zauber für seine Wirkung und Bezugsquellen. Die Gegenstandsseiten zeigen alle bekannten Fundorte.')}</p>
   <div class="mg-filter" hidden>
   <label>${t('Spell or merchant','Zauber oder Händler')}<input type="search"></label>
   <label>${t('Effect','Wirkung')}<select>${opt('',t('All','Alle'))}${Object.keys(kinds).map(k=>opt(k,kind(k))).join('')}</select></label>
   <label>${t('Form','Form')}<select>${opt('',t('All','Alle'))}${opt('scroll',t('Scrolls','Spruchrollen'))}${opt('rune',t('Runes','Runen'))}${Array.from({length:7},(_,i)=>opt(i,rank(i))).join('')}</select></label>
   <label>${t('Max. base mana','Max. Grundkosten')}<input type="number" min="0"></label>
   <button type="button">${t('Reset','Zurücksetzen')}</button><output aria-live="polite"></output></div>
   <div data-mg-learned hidden></div>
   ${note(t('Damage is per hit before protection. Slashes separate charge stages. Mana per second is additional. Only explicit circle overrides are shown. The game resolves unlisted circles internally.','Der Schaden gilt pro Treffer vor Abzug des Schutzes. Schrägstriche trennen Ladestufen. Mana pro Sekunde kommt hinzu. Die Tabelle zeigt ausdrücklich festgelegte Kreiswerte. Fehlende Kreise berechnet das Spiel intern.'))}
   <details class="mg-help"><summary>${t('How to read effects and ranges','Was bedeuten Wirkung und Reichweite?')}</summary>
   <p>${t('Cast times and durations come from spell settings. They can differ from animation length and status duration. Range uses game units. Enemy comparisons use the first variant on each creature page.','Zauberzeit und Dauer stammen aus den Zauberdaten. Animationslänge und Dauer eines Statuseffekts können abweichen. Entfernungen stehen in Spieleinheiten. Der Gegnervergleich verwendet die erste Variante der jeweiligen Kreatur.')}</p>
   <p>${t('Golems cannot burn, freeze or become electrified. You can still hit them with elemental damage. For example, the fire golem has zero ice protection.','Golems können weder brennen noch einfrieren oder elektrisiert werden. Elementarschaden trifft sie trotzdem. Der Feuergolem hat zum Beispiel keinen Eisschutz.')}</p></details>
   ${rows.map(card).join('')}`)
 }
 const field=(k,en,ger,v,attrs='')=>`<label>${t(en,ger)}<input name="${k}" type="number" min="0" step="any" value="${v}" ${attrs}></label>`
 function calculator(){
   const select=(key,en,ger,options)=>`<label>${t(en,ger)}<select name="${key}">${options}</select></label>`
   const choices=[]
   for(const p of W.pages){
     const m=p.info?.Damage?.match(/^(Edge|Point|Blunt) (\d+(?:\.\d+)?)$/)
     if(!m)continue
     const mode=p.info.Category==='Bows and crossbows'?'bow':'melee'
     choices.push(opt(p.slug,title(p.slug)+' · '+kind(m[1])+' '+m[2],`data-mode="${mode}" data-type="${m[1]}" data-base="${m[2]}"`))
   }
   for(const r of db.rows){
     const stats=by[r.slugs[0]].spellStats
     const hit=Object.entries(stats).find(([k])=>k.startsWith('Base damage'))
     if(hit)hit[1].split(' / ').forEach((value,i)=>choices.push(opt(r.code+i,name(r)+' · '+kind(r.kind)+' '+value,`data-mode="spell" data-type="${r.kind}" data-base="${value}"`)))
   }
   const targets=W.pages.filter(p=>p.beast?.rows?.[0]&&Object.keys(p.beast.rows[0].resist).length).map(p=>opt(p.slug,title(p.slug),`data-res="${e(JSON.stringify(p.beast.rows[0].resist))}"`))
   return `<section class="mg-calc" hidden><h2>${t('Try a single hit','Einzelnen Treffer berechnen')}</h2>
   <p>${t('Select a weapon or base spell hit and a creature’s first variant. Adjust the inputs to test a specific attack. Values start with an illustrative melee hit.','Wähle eine Waffe oder den Grundschaden eines Zaubers und die erste Variante einer Kreatur. Passe die Werte für deinen Angriff an. Als Beispiel ist ein Nahkampftreffer eingetragen.')}</p>
   <div class="mg-inputs">
   ${select('weapon','Weapon or spell','Waffe oder Zauber',opt('',t('Custom','Eigene Werte'))+choices.join(''))}
   ${select('target','Target','Ziel',opt('',t('Custom','Eigene Werte'))+targets.join(''))}
   ${select('mode','Attack','Angriff',opt('melee',t('Melee','Nahkampf'))+opt('bow',t('Bow or crossbow','Bogen oder Armbrust'))+opt('spell',t('Elemental','Elementar')))}
   ${select('element','Damage type','Schadensart',['Edge','Blunt','Point','Fire','Ice','Wind','Energy'].map(k=>opt(k,kind(k))).join(''))}
   ${field('base','Base damage','Grundschaden',30)}
   ${field('stat','Strength','Stärke',20)}
   ${field('protection','Protection','Schutz',15)}
   ${field('attack','Attack multiplier','Angriffsfaktor',1)}
   ${field('crit','Critical multiplier','Kritischer Faktor',1)}
   ${field('received','Target multiplier','Zielfaktor',1)}
   ${field('stretch','Draw factor','Spannung',1,'max="1"')}
   ${field('block','Block defense','Blockschutz',0)}
   </div><output aria-live="polite"></output>
   ${note(t('One damage component before health caps, scripted limits and status effects. Use 1 for a normal hit and 0 block for an unblocked hit. This example assumes the attack connects.','Eine Schadensart vor Lebenspunktegrenze, Sonderregeln und Statuseffekten. Für einen normalen Treffer gilt der kritische Faktor 1, ohne Block gilt Blockschutz 0. Die Rechnung setzt einen Treffer voraus.'))}</section>`
 }

 function combat(){
   const intro=t('Against 15 blade protection, a 30 damage sword and 20 Strength give 35 damage on an ordinary unblocked hit with both multipliers at 1. A double damage attack changes the weapon contribution to 60, giving 65 damage.','Bei 15 Klingenschutz ergeben 30 Schwertschaden und 20 Stärke einen normalen ungeblockten Treffer mit 35 Schaden, wenn beide Faktoren 1 sind. Ein Angriff mit doppeltem Waffenfaktor setzt 60 Waffenschaden ein und ergibt 65 Schaden.')
   return wrap(linkRow('weapons','spells','bestiary','difficulty')+`<p>${intro}</p>`+calculator()+`
   <h2>${t('How a hit is calculated','So berechnet das Spiel einen Treffer')}</h2>
   <p>${t('Start with base damage × attack multiplier. The game skips damage types with a zero attack multiplier. Protection matches the specific damage type and cannot fall below zero in this calculation.','Multipliziere den Grundschaden mit dem Angriffsfaktor. Bei Faktor 0 überspringt das Spiel diese Schadensart. Der Schutz gilt für die jeweilige Schadensart und sinkt bei dieser Rechnung höchstens auf 0.')}</p>
   ${table(t('Hit|Calculation before block and limits','Treffer|Rechnung vor Block und Begrenzungen'),[
    [t('Melee','Nahkampf'),t('(Weapon × attack + Strength − protection) × critical × target','(Waffe × Angriff + Stärke − Schutz) × Krit × Ziel')],
    [t('Bow or crossbow','Bogen oder Armbrust'),t('(Weapon × attack + Dexterity − protection) × critical × target × draw','(Waffe × Angriff + Geschick − Schutz) × Krit × Ziel × Spannung')],
    [t('Elemental','Elementar'),t('(Damage × attack × target − protection) × critical','(Schaden × Angriff × Ziel − Schutz) × Krit')],
    [t('Fists','Fäuste'),t('Use the melee formula with Strength × (1 + (skill level + 0.5) × 0.1).','Verwende die Nahkampfrechnung mit Stärke × (1 + (Talentstufe + 0,5) × 0,1).')]
   ])}
   <p>${t('Attack is the multiplier for that move and damage type. Target is the defender’s incoming damage multiplier. Bow and crossbow draw has a floor of 0.2. Throwables use their own branch with raw weapon damage.','Angriff ist der Faktor für diese Bewegung und Schadensart. Ziel ist der Faktor für eingehenden Schaden beim Verteidiger. Der Spannungsfaktor bei Bogen und Armbrust beträgt mindestens 0,2. Bei Wurfgegenständen nutzt das Spiel den reinen Waffenschaden.')}</p>
   <h2>${t('Parrying, blocking and critical hits','Parieren, Blocken und kritische Treffer')}</h2>
   <p>${t('A successful parry stops a parryable hit before the damage calculation. A melee block subtracts the defender’s Strength plus the sum of their equipped weapon’s base damage values. Blocking also multiplies damage to super armor by 1.6 unless the defender is immune to that effect.','Eine erfolgreiche Parade stoppt einen parierbaren Treffer vor der Schadensrechnung. Bei einem Nahkampfblock zieht das Spiel die Stärke des Verteidigers und die Summe der Grundschadenswerte seiner angelegten Waffe ab. Ein Block erhöht den Schaden gegen die Superrüstung auf das 1,6-Fache, sofern der Verteidiger dagegen nicht immun ist.')}</p>
   <p>${t('A matching weak spot activates the weapon’s critical multiplier. Other physical hits can roll the character’s one-handed or two-handed critical chance. The attack counter can raise that chance after unsuccessful rolls. Elemental hits check weak spots separately.','Eine passende Schwachstelle aktiviert den kritischen Faktor der Waffe. Bei anderen physischen Treffern kann das Spiel die kritische Chance für Einhand oder Zweihand auswürfeln. Der Angriffszähler kann die Chance nach Fehlwürfen erhöhen. Elementare Treffer prüfen Schwachstellen separat.')}</p>
   <h2>${t('Protection and immunity','Schutz und Immunität')}</h2>
   <p>${t('Physical damage has a floor of 1 after block. Elemental damage at or below zero also becomes 1. Even 999 protection can leave a point of damage. Later damage limits, invulnerability and encounter rules can still prevent health loss.','Physischer Schaden beträgt nach dem Block mindestens 1. Elementarschaden von 0 oder weniger wird ebenfalls auf 1 gesetzt. Selbst bei 999 Schutz kann ein Schadenspunkt übrig bleiben. Spätere Schadensgrenzen, Unverwundbarkeit und Sonderregeln können Lebenspunktverlust verhindern.')}</p>
   <p>${t('Status effects have separate checks. A fire golem has zero ice protection but cannot freeze. The corresponding ice golem has zero fire protection but cannot burn.','Statuseffekte haben eigene Prüfungen. Ein Feuergolem hat keinen Eisschutz, kann aber nicht einfrieren. Ein Eisgolem hat keinen Feuerschutz, kann aber nicht brennen.')}</p>`+linkRow('fire-golem','ice-golem','stone-golem'))
 }
 function setupCalc(root){
   const el=root.querySelector('.mg-calc')
   if(!el)return
   el.hidden=false
   const f=Object.fromEntries([...el.querySelectorAll('[name]')].map(x=>[x.name,x]))
   const out=el.querySelector('output')
   const n=k=>Number(f[k].value)
   function refresh(ev){
     const key=ev?.target.name
     if(key==='weapon'&&f.weapon.value){
       const w=f.weapon.selectedOptions[0].dataset
       f.mode.value=w.mode
       f.element.value=w.type
       f.base.value=w.base
     }else if(['mode','element','base'].includes(key))f.weapon.value=''
     const bow=f.mode.value==='bow',spell=f.mode.value==='spell'
     for(const option of f.element.options)option.disabled=spell===['Edge','Blunt','Point'].includes(option.value)
     if(f.element.selectedOptions[0].disabled||key==='mode')f.element.value=spell?'Fire':bow?'Point':'Edge'
     if(key==='protection')f.target.value=''
     if(key==='target'||key==='weapon'||key==='mode'||key==='element'){
       const res=f.target.selectedOptions[0].dataset.res
       if(res)f.protection.value=JSON.parse(res)[f.element.value]??''
     }
     f.stat.parentNode.hidden=spell
     f.stat.parentNode.firstChild.textContent=bow?t('Dexterity','Geschick'):t('Strength','Stärke')
     f.block.parentNode.hidden=spell||bow
     f.stretch.parentNode.hidden=!bow
     if([...el.querySelectorAll('input')].some(x=>!x.parentNode.hidden&&(x.value===''||!x.checkValidity()))){
       out.textContent=t('Check the input values.','Prüfe die Eingaben.')
       return
     }
     const base=n('attack')*n('base')
     let damage=spell?(base*n('received')-n('protection'))*n('crit'):(base+n('stat')-n('protection'))*n('crit')*n('received')*(bow?Math.max(.2,n('stretch')):1)
     if(!spell)damage=Math.max(1,damage-(bow?0:n('block')))
     else if(damage<=0)damage=1
     if(!n('attack'))damage=0
     out.textContent=t('Damage before final limits','Schaden vor abschließenden Grenzen')+' · '+damage.toLocaleString(de?'de':'en',{maximumFractionDigits:3})
   }
   el.oninput=refresh
   refresh()
 }
 function mount(p,art,chapter){
   const root=art.querySelector('.magic-page')
   if(!root)return
   const save=window.ItemPage?.get()
   for(const el of root.querySelectorAll('[data-mg-ch]'))if(chapter&&+el.dataset.mgCh>chapter)el.remove()
   const skills=(Array.isArray(save?.skills)?save.skills:[]).filter(s=>/^Mage_Circle_[1-6]$/.test(s)).map(s=>+s.slice(-1))
   const learned=root.querySelector('[data-mg-learned]')
   if(learned&&skills.length){
     learned.hidden=false
     learned.textContent=t('Highest circle in your save','Höchster Kreis im Spielstand')+' · '+Math.max(...skills)
   }
   for(const row of root.querySelectorAll('[data-mg-item]')){
     const count=save?.inventory?.filter(i=>i.slug===row.dataset.mgItem).reduce((n,i)=>n+i.count,0)
     if(count)row.querySelector('span').textContent=t(' · Owned ',' · Im Besitz ')+count
   }
   setupCalc(root)
   const controls=root.querySelector('.mg-filter')
   if(!controls)return
   controls.hidden=false
   const [q,k,f,m]=controls.querySelectorAll('input,select')
   const rows=[...root.querySelectorAll('.mg-spell')]
   function filter(){
     let hits=0
     for(const row of rows){
       const d=row.dataset
       const form=f.value===''|| (f.value==='scroll'?d.mgScroll==='yes':f.value==='rune'?d.mgRank!=='scroll':f.value===d.mgRank)
       row.hidden=!(form&&(!k.value||k.value===d.mgKind)&&(m.value===''||+d.mgMana<=+m.value)&&row.textContent.toLowerCase().includes(q.value.toLowerCase().trim()))
       if(!row.hidden)hits++
     }
     controls.querySelector('output').textContent=hits+' / '+rows.length
   }
   function reset(){q.value=k.value=f.value=m.value='';filter()}
   controls.oninput=filter
   controls.querySelector('button').onclick=()=>{reset();q.focus()}
   filter()
   function reveal(){
     const el=rows.find(x=>x.id===location.hash.slice(1))
     if(el){reset();el.open=true;el.scrollIntoView()}
   }
   reveal()
   window.addEventListener('hashchange',reveal)
 }
 return {page:p=>p.slug==='spells'?directory():p.slug==='combat'?combat():p.slug==='magic'?circles():'',mount}
}
if(typeof module!=='undefined')module.exports=magicView
