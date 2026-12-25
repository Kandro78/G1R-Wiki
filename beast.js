function beastView(W,de,dict={}){
 const by=Object.fromEntries(W.pages.map(p=>[p.slug,p])), t=(a,b)=>de?b:a
 const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const title=s=>de?by[s]?.npcTitleDe||by[s]?.de||dict[by[s]?.title]||by[s]?.title:by[s]?.title
 const a=(s,x=title(s))=>by[s]?'<a href="'+(de?'de/':'')+e(by[s].route)+'" data-article="'+e(s)+'">'+e(x)+'</a>':e(x)
 const map=s=>'<a href="map.html?'+(de?'lang=de&':'')+'pin='+s+'">'+t('Show on map','Karte öffnen')+'</a>'
 const tactics={
 biter:["An armored biter has the same fire, ice and wind protection as a regular one. Watch for an overhead blow after the side attacks.", "Gepanzerte Beißer haben gegen Feuer, Eis und Wind denselben Schutz wie gewöhnliche. Nach den Seitenhieben kann ein Schlag von oben folgen."],
 bloodfly:["A bloodfly has just 5 protection against piercing damage. Try a bow before it gets close enough to strike from above.", "Die Blutfliege hat nur 5 Stichschutz. Schieß mit dem Bogen, bevor sie dich von oben angreifen kann."],
 bloodhound:["Ice and wind both face 10 protection. In melee, watch for the low bite between the side swipes.", "Der Bluthund hat je 10 Schutz gegen Eis und Wind. Achte im Nahkampf zwischen den Seitenhieben auf den tiefen Biss."],
 'lesser-demon':["A lesser demon has 500 fire protection but only 37 against ice, wind or energy. Step back when it raises its arms to strike.", "Der niedere Dämon hat 500 Feuerschutz, aber nur 37 Schutz gegen Eis, Wind oder Energie. Halte Abstand, wenn er von oben zuschlägt."],
 'fire-demon':['Leave room to move sideways. It can charge, throw fireballs and raise walls of flame.','Halte dir seitlich Platz frei. Der Dämon stürmt vor, wirft Feuerbälle und errichtet Feuerwände.'],
 'demon-lord':['The demon lord can charge in a zigzag and spray fire. Leave yourself a way out of corners.','Der Dämonenlord kann im Zickzack auf dich zustürmen und Feuer speien. Lass dich nicht in eine Ecke drängen.'],
 'fire-golem':['Bring ice magic. Watch for thrown projectiles and a blow that cracks the ground.','Nimm Eismagie mit. Achte auf Geschosse und auf den Schlag, der den Boden aufreißt.'],
 'ice-golem':['Bring fire magic and leave room for the ice wave. The golem can summon smaller golems.','Nimm Feuermagie mit und halte Abstand für die Eiswelle. Der Golem kann kleinere Golems beschwören.'],
 'stone-golem':['Use blunt weapons or wind magic. Watch for a stone wave. Only the standard variant carries a heart.','Nutze stumpfe Waffen oder Windmagie. Achte auf die Steinwelle. Nur die normale Variante trägt ein Herz.'],
 'fire-lizard':["Use ice against either fire lizard. The regular one has 15 ice protection and the prime one has 20. Both have 9,999 fire protection.", "Nimm gegen beide Feuerwarane Eiszauber. Der gewöhnliche Feuerwaran hat 15 Eisschutz, der besondere 20. Beide haben 9.999 Feuerschutz."],
 goblin:['Goblins can throw stones. Check what each one carries before you close in.','Goblins können Steine werfen. Schau vor dem Nahkampf auf ihre Waffen.'],
 harpy:["A harpy has just 1 fire protection but 50 against ice. Dodge the dive and cast a fire spell as it lands.", "Die Harpyie hat nur 1 Schutz gegen Feuer, aber 50 gegen Eis. Weiche dem Sturzflug aus und nutze beim Landen einen Feuerzauber."],
 lizard:["For bone scutes, learn the skill from Cavalorn before you hunt. A lizard has 10 protection against fire, ice and wind.", "Für die Hornschuppen brauchst du die Fertigkeit von Cavalorn. Die Echse hat je 10 Schutz gegen Feuer, Eis und Wind."],
 lurker:['Make room for a sudden charge. At close range the lurker can strike high or low.','Weiche dem Ansturm seitlich aus. Im Nahkampf greift der Lurker von oben und unten an.'],
 meatbug:['Look for bugmeat when gathering ingredients for Snaf.','Sammle für Snafs Rezept Wanzenfleisch.'],
 minecrawler:['Look for warriors when collecting plates. Ordinary minecrawlers carry mandibles only.','Jage Krieger, wenn du Panzerplatten brauchst. Gewöhnliche Minecrawler tragen nur Zangen.'],
 molerat:['Watch for attacks from below and above. A molerat carries one piece of raw meat.','Achte auf Angriffe von unten und oben. Ein Molerat trägt ein Stück rohes Fleisch.'],
 'orc-dog':['Expect bites from both sides and a headbutt from above.','Rechne mit seitlichen Bissen und einem Kopfstoß von oben.'],
 razor:["A razor resists fire more than ice or wind. Watch for low attacks and side strikes.", "Ein Razor ist gegen Feuer besser geschützt als gegen Eis oder Wind. Achte auf tiefe und seitliche Angriffe."],
 scavenger:['Check its size before attacking. An adult has four times the health of a young scavenger.','Achte auf die Größe. Ein ausgewachsener Scavenger hat viermal so viele Lebenspunkte wie ein Jungtier.'],
 'shadow-beast':['Leave space to dodge a charge. At close range, watch for headbutts and stomps.','Halte Platz zum Ausweichen frei, wenn der Schattenläufer anstürmt. Rechne im Nahkampf mit Kopfstößen und Stampfern.'],
 skeleton:['Try a blunt weapon. Check for scouts carrying a bow and arrows.','Versuche es mit einer stumpfen Waffe. Achte auf Späher mit Bogen und Pfeilen.'],
 'skeleton-mage':['Keep track of the mage when it teleports. It can summon skeletons and attack with a magic beam.','Behalte den Magier im Blick, wenn er sich teleportiert. Er kann Skelette beschwören und mit einem Magiestrahl angreifen.'],
 snapper:["A snapper has 20 protection each against fire, ice and wind. Use whichever of those spells you have ready.", "Ein Snapper hat gegen Feuer, Eis und Wind jeweils 20 Schutz. Nimm den Zauber, den du gerade zur Hand hast."],
 swampshark:["Swimming away won’t shake a swampshark. It can follow you into the water and attack from either side.", "Ein Sumpfhai kann dir ins Wasser folgen und von beiden Seiten angreifen."],
 troll:['Distance alone won’t keep you safe. Adults can throw rocks and even goblins.','Auch aus der Ferne bist du in Gefahr. Ausgewachsene Trolle werfen Steine und sogar Goblins.'],
 'wolf-2':['Watch for low and sideways bites. An alpha has more than three times the health of a regular wolf.','Achte auf tiefe und seitliche Bisse. Ein Alphawolf hat mehr als dreimal so viele Lebenspunkte wie ein gewöhnlicher Wolf.'],
 zombie:["Use a blunt weapon against a zombie. Its protection against piercing attacks is twice as high.", "Nimm gegen einen Zombie eine stumpfe Waffe. Sein Schutz gegen Stichwaffen ist doppelt so hoch."],
 }
 const kinds={Edge:'Klinge',Blunt:'Stumpf',Point:'Stich',Fire:'Feuer',Ice:'Eis',Wind:'Wind',Energy:'Energie'}
 const type=k=>de?kinds[k]:k
 const example={Edge:'rusty-sword',Blunt:'morning-star',Point:'shortbow',Fire:'fireball-scroll',Ice:'ice-bolt-scroll',Wind:'fist-of-wind-scroll',Energy:'ball-lightning-scroll'}
 const value=n=>n==null?'?':n
 const lowest=r=>Object.keys(r).filter(k=>r[k]===Math.min(...Object.values(r))&&r[k]<999)
 const events={'Start':'Spielbeginn','Chapters 2 & 5':'Kapitel 2 und 5'}
 const label=x=>de?events[x]||dict[x]||x:x
 const xp=t('XP','EP')
 const low=t('Lowest protection','Geringster Schutz')
 const kills=s=>'<span class="b-kills" data-kills="'+s+'" hidden></span>'
 const when=ch=>' data-bchapter="'+ch+'"'
 const rowName=r=>e(r.name[+de])
 const gallery=p=>{
   const paragraphs=p.md.split('##')[0].trim().split(/\n\s*\n/).slice(1).map(x=>{
     const text=x.replace(/<[^>]*>/g,'').trim()
     if(!text||de&&!dict[text])return ''
     const para='<p>'+e(label(text))+'</p>'
     return x.includes('class="spoiler"')?'<details><summary>'+t('Story note','Storyhinweis')+'</summary>'+para+'</details>':para
   }).join('')
   const path=p.md.match(/src="(img\/card-[^"]+)"/)?.[1]
   return '<details class="b-gloss"><summary>'+t('In-game glossary','Glossar im Spiel')+'</summary>'+paragraphs+(path?'<img loading="lazy" src="'+e(path)+'" tabindex="0" data-cap="'+e(title(p.slug))+'" alt="'+e(title(p.slug))+'">':'')+'</details>'
 }

 const variant=r=>{
   const best=lowest(r.resist)
   const attrs=[[t('Health','Lebenspunkte'),r.health],[xp,r.xp],[t('Strength','Stärke'),r.strength],[t('Level','Stufe'),r.level]]
   return '<section class="b-row"'+when(r.chapter)+'><h3>'+rowName(r)+'</h3>'+
     '<dl class="b-strip">'+attrs.map(([k,n])=>'<div><dt>'+k+'</dt><dd>'+(n??'?')+'</dd></div>').join('')+'</dl>'+
     (Object.keys(r.resist).length?'<dl class="b-strip b-prot">'+Object.keys(kinds).map(k=>'<div class="'+(best.includes(k)?'b-low':r.resist[k]>=999?'b-immune':'')+'"><dt>'+type(k)+'</dt><dd data-resist="'+k+'">'+value(r.resist[k])+'</dd></div>').join('')+'</dl>':'<p>'+t('No protection values listed.','Keine Schutzwerte angegeben.')+'</p>')+
     (best.length?'<p>'+low+' · '+best.map(k=>type(k)+' ('+r.resist[k]+')').join(', ')+'</p>':'')+
     '<div class="b-load"></div>'+
     '<div class="b-loot">'+(r.loot.map(([s,n])=>'<span data-loot="'+s+'">'+(by[s].icon?'<img loading="lazy" src="'+e(by[s].icon)+'" width="32" height="32" alt="">':'')+n+' × '+a(s)+(by[s].guide?.hunt?'<small> · '+e(by[s].guide.hunt[+de])+'</small>':'')+'</span>').join('')||t('No items listed.','Keine Gegenstände verzeichnet.'))+'</div></section>'
 }
 const hunts=p=>{
   const ch=new Map()
   for(const r of p.beast.rows)for(const [s] of r.loot)if(!ch.has(s))ch.set(s,r.chapter)
   const lines=[]
   for(const [s,n] of ch){
     const g=by[s]?.guide, hunt=g?.hunt
     const made=[...new Set((g?.uses||[]).flatMap(u=>u[2].map(x=>x[0])))].filter(x=>by[x])
     if(!hunt&&!made.length)continue
     const unlock=hunt?.[2]?.includes('quest-the-banner-of-banners')?4:n
     lines.push('<li'+when(unlock)+'>'+a(s)+(hunt?' · '+e(hunt[+de])+' ('+e(de?hunt[3].replace(/ore/g,'Erz'):hunt[3])+') · '+hunt[2].map(k=>a(k)).join(', '):'')+
       (made.length?'<div>'+t('Crafting','Herstellung')+' · '+made.map(k=>a(k)).join(', ')+'</div>':'')+'</li>')
   }
   return lines.length?'<section class="b-opt"><h2>'+t('Hunting skills and crafting','Jagdfertigkeiten und Herstellung')+'</h2><ul>'+lines.join('')+'</ul></section>':''
 }
 const spots=p=>{
   const gs=p.beast.spots
   if(!gs.length)return '<p>'+t('No fixed spawn point verified on the Valley map.','Kein fester Fundort auf der Karte des Minentals bestätigt.')+'</p>'
   const dots=gs.map((g,i)=>'<span'+when(g.chapter)+' class="b-dots b-color'+i+'">'+g.pts.map(([x,y])=>'<i style="left:'+100*x+'%;top:'+100*y+'%"></i>').join('')+'</span>').join('')
   const list=gs.map((g,i)=>{
     let trigger=label(g.event)
     if(g.event==='Ulu-Mulu')trigger=t('After Ur-Shak requests the Ulu-Mulu trophies','Sobald Ur-Shak die Trophäen für das Ulu-Mulu verlangt')
     else if(g.event==='Chapters 2 & 5')trigger=t('Extra spawns in chapters 2 and 5','Weitere Tiere in Kapitel 2 und 5')
     else if(g.event==='Sunken tower door')trigger=t('When the door closes in the sunken tower','Wenn sich die Tür im versunkenen Turm schließt')
     else if(g.event==='Focus hunt')trigger=t('Bridge golem moves when the focus hunt starts','Der Brückengolem wechselt zu Beginn der Fokussuche den Ort')
     else if(g.event==='Mandibles')trigger=t('Mandible quest with Cor Angar','Zangenauftrag bei Cor Angar')
     else if(g.event==='Tunnel opened')trigger=t('After blasting the tunnel open','Nach der Sprengung im Tunnel')
     else if(g.event==='Queen (phase 2)')trigger=t('When the queen enters phase 2','Sobald die Königin Phase 2 beginnt')
     else if(g.event!=='Start')trigger=t('After the escort with ','Nach dem Weg mit ')+g.event
     return '<li'+when(g.chapter)+' class="b-color'+i+'"><strong>'+e(trigger)+' · '+g.pts.length+'</strong><br>'+g.locs.map(([k,n])=>e(label(k))+' ('+n+')').join(', ')+'</li>'
   }).join('')
   return '<div class="b-where"><div class="b-mini" aria-hidden="true"><img src="img/worldmap.webp" alt="" loading="lazy">'+dots+'</div><ul>'+list+'</ul></div><details><summary>'+t('How to read the counts','Was bedeuten die Zahlen?')+'</summary><p>'+t('Counts show spawn points by area or nearby landmark. A point may spawn a group or trigger again later.','Die Zahlen geben die Fundorte pro Gebiet oder nahem Orientierungspunkt an. An einem Ort können Gruppen oder später weitere Kreaturen erscheinen.')+'</p></details>'
 }
 function profile(p){
   const b=p.beast, r=b.rows[0], best=lowest(r.resist)
   const status=p.slug.endsWith('-golem')?t('Immune to burning, freezing and electrification. Elemental hits can still deal damage.','Immun gegen Brennen, Einfrieren und Elektrisierung. Elementare Treffer können trotzdem Schaden verursachen.'):p.slug==='skeleton-mage'?t('Resists the Control spell.','Widersteht dem Zauber Kontrolle.'):''
   const family={'fire-golem':['stone-golem','ice-golem'],'ice-golem':['stone-golem','fire-golem'],'stone-golem':['fire-golem','ice-golem'],lizard:['fire-lizard'],'fire-lizard':['lizard'],skeleton:['skeleton-mage'],'skeleton-mage':['skeleton'],'fire-demon':['demon-lord','lesser-demon'],'lesser-demon':['fire-demon','demon-lord'],'demon-lord':['lesser-demon','fire-demon']}[p.slug]
   const related=b.quests.map(s=>'<li'+when(parseInt(by[s].info.Chapter)||1)+'>'+a(s)+'</li>').join('')
   return '<section class="beast-page" data-original><div class="b-lead"><img src="'+e(p.icon)+'" alt="'+e(title(p.slug))+'" tabindex="0" data-cap="'+e(title(p.slug))+'"><div><p>'+e(tactics[p.slug][+de])+'</p>'+(status?'<p>'+status+'</p>':'')+
    (best.length?'<p>'+rowName(r)+' · '+low+'<br>'+best.map(k=>type(k)+' '+r.resist[k]+' · '+a('item-'+example[k])).join('<br>')+'</p>':'')+
    kills(p.slug)+'</div></div>'+
    '<div class="b-loc-head"><h2>'+t('Where to find them','Fundorte')+'</h2>'+(p.pins?map(p.slug):'')+'</div>'+spots(p)+
    '<h2>'+t('Combat and loot','Kampf und Beute')+'</h2>'+
    (p.slug==='minecrawler'?'<p'+when(2)+'>'+t('The queen spits in both phases. Watch for stomps in phase two and keep an eye on her nymphs. She resists freezing and paralysis.','Die Königin spuckt in beiden Phasen. Achte in der zweiten Phase auf Stampfer und behalte die Nymphen im Blick. Die Königin ist gegen Einfrieren und Lähmung immun.')+'</p>':'')+
    b.rows.map(variant).join('')+hunts(p)+(related?'<section class="b-opt"><h2>'+t('Related quests','Passende Quests')+'</h2><ul>'+related+'</ul></section>':'')+(family?'<p>'+t('Compare','Vergleichen')+' · '+family.map(s=>a(s)).join(' · ')+'</p>':'')+gallery(p)+'</section>'
 }
 function directory(){
   const select='<label>'+low+'<select><option value="">'+t('All damage types','Alle Schadensarten')+'</option>'+Object.keys(kinds).map(k=>'<option value="'+k+'">'+type(k)+'</option>').join('')+'</select></label>'
   const cards=W.pages.filter(p=>p.beast).sort((a,b)=>title(a.slug).localeCompare(title(b.slug),de?'de':'en')).map(p=>{
     const r=p.beast.rows[0], ks=lowest(r.resist)
     const search=p.beast.rows.map(v=>'<span hidden'+when(v.chapter)+' data-match="'+e([v.name[+de],...v.loot.map(x=>title(x[0]))].join(' '))+'"></span>').join('')
     return '<li data-low="'+ks.join(' ')+'" data-hp="'+r.health+'" data-xp="'+r.xp+'"><img loading="lazy" src="'+e(p.icon)+'" alt=""><div><h3>'+a(p.slug)+'</h3>'+search+
       '<div>'+r.health+t(' HP',' LP')+' · '+r.xp+' '+xp+'</div><div>'+ks.map(type).join(', ')+'</div>'+kills(p.slug)+'</div></li>'
   }).join('')
   return '<section class="beast-page" data-original><details><summary>'+t('Reading protection and loot','Schutzwerte und Beute verstehen')+'</summary><p>'+t('Lower protection makes that damage type more effective. Even 999 protection may let one point of damage through. A question mark means the value is unknown. Learn trophy skills before hunting.','Je niedriger der Schutz, desto wirksamer die Schadensart. Selbst bei 999 Schutz kann ein Schadenspunkt durchkommen. Ein Fragezeichen steht für einen unbekannten Wert. Lerne vor der Jagd, wie du Trophäen entnimmst.')+'</p></details><p>'+t('Each entry shows health, XP and the lowest protection of the first variant. Search all variants by name or loot.','Die Übersicht zeigt Lebenspunkte, EP und den niedrigsten Schutz der ersten Variante. Die Suche erfasst Namen und Beute aller Varianten.')+'</p><div class="b-controls" hidden><label>'+t('Creature or loot','Kreatur oder Beute')+'<input type="search"></label>'+select+
     '<label>'+t('Sort by','Sortieren nach')+'<select><option value="">'+t('Name','Name')+'</option><option value="hp">'+t('Health','Lebenspunkte')+'</option><option value="xp">'+xp+'</option></select></label><button type="button">'+t('Reset','Zurücksetzen')+'</button><output aria-live="polite"></output></div><ul class="b-cards">'+cards+'</ul></section>'
 }
 function page(p){return p.slug==='bestiary'?directory():p.beast?profile(p):''}
 function mount(p,art,chapter){
   const root=art.querySelector('.beast-page')
   if(!root)return
   const all=q=>[...root.querySelectorAll(q)], save=window.ItemPage?.get()
   if(chapter){
     for(const el of all('[data-bchapter]'))if(+el.dataset.bchapter>chapter)el.remove()
     for(const el of all('.b-opt'))if(!el.querySelector('li')){
       const id=el.querySelector('h2')?.id
       if(id)document.querySelector('#navsec a[data-go="'+id+'"]')?.closest('li')?.remove()
       el.remove()
     }
     for(const el of all('a[data-article]'))if(+by[el.dataset.article]?.info?.Chapter>chapter)el.replaceWith(t('Later quest','Spätere Quest'))
   }
   if(save){
     for(const el of all('[data-kills]')){
       const n=save.extra?.kills?.[el.dataset.kills]
       if(!Number.isSafeInteger(n)||n<=0)continue
       el.hidden=false
       el.textContent=t('Kills recorded in your save','Besiegt laut Spielstand')+' · '+n
     }
     for(const row of all('.b-row')){
       const weapons=[]
       for(const item of save.inventory||[]){
         const key=item.info?.Damage?.split?.(' ')[0]
         if(!Object.hasOwn(kinds,key)||!by[item.slug])continue
         const n=row.querySelector('[data-resist="'+key+'"]')?.textContent
         if(n)weapons.push(title(item.slug)+' ('+type(key)+') '+n)
       }
       if(weapons.length)row.querySelector('.b-load').textContent=t('Protection against your equipped weapons','Schutz gegen deine ausgerüsteten Waffen')+' · '+weapons.join(', ')
     }
     for(const el of all('[data-loot]')){
       const n=(save.inventory||[]).filter(i=>i.slug===el.dataset.loot).reduce((sum,i)=>sum+i.count,0)
       if(n>0)el.append(t(' (owned ',' (Besitz ')+n+')')
     }
   }
   const controls=root.querySelector('.b-controls')
   if(!controls)return
   controls.hidden=false
   const [q,k,sort]=controls.querySelectorAll('input,select'), list=root.querySelector('.b-cards'), cards=[...list.children]
   const matches=cards.map(el=>[el,[el.querySelector('h3').textContent,...[...el.querySelectorAll('[data-match]')].map(i=>i.dataset.match)].join(' ').toLowerCase()])
   function filter(){
     let n=0
     for(const [el,text] of matches){
       el.hidden=!text.includes(q.value.toLowerCase().trim())||!!k.value&&!el.dataset.low.split(' ').includes(k.value)
       if(!el.hidden)n++
     }
     list.append(...[...cards].sort((a,b)=>sort.value?+a.dataset[sort.value]-b.dataset[sort.value]:0))
     controls.querySelector('output').textContent=n+' / '+cards.length
   }
   controls.oninput=filter
   controls.querySelector('button').onclick=()=>{q.value=k.value=sort.value='';filter();q.focus()}
   filter()
 }
 return {page,mount}
}
if(typeof module!=='undefined')module.exports=beastView
