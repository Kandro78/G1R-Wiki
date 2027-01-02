function questView(W,de,dict={}){
 const by=Object.fromEntries(W.pages.map(p=>[p.slug,p])),t=(a,b)=>de?b:a
 // Only the static exporter needs the bilingual copy. Browser pages already
 // include their own summary and keep the compact quest records for saves.
 const goals=new Map()
 if(typeof module!=='undefined'&&module.exports){
   const file=require('path').join(__dirname,'quest-goals.txt')
   for(const line of require('fs').readFileSync(file,'utf8').split(/\r?\n/)){
     if(!line||line.startsWith('#'))continue
     const [slug,start,end,place,en,ger,extra]=line.split('|'),key='quest-'+slug
     if(!en||!ger||extra!==undefined||goals.has(key)||!by[key]?.walk)throw Error('Invalid quest summary '+key)
     for(const ref of [start,end,place].flatMap(v=>v.split(',')))if(ref&&!by[ref])throw Error('Unknown reference '+ref+' in '+key)
     goals.set(key,{start:start||by[key].walk.giver,end,place,goal:t(en,ger)})
   }
 }
 const tr=x=>de?dict[x]||x:x
 const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const title=s=>{const p=by[s];return p?(de?p.npcTitleDe||p.de||tr(p.title):p.title):s}
 const base=de?'de/':''
 const link=(s,text=title(s))=>by[s]?`<a href="${base+by[s].route}" data-article="${s}">${e(text)}</a>`:e(text)
 const pin=(ss,label=t('Map','Karte'),saved=false)=>ss.length?`<a class="qpin" href="map.html?${de?'lang=de&':''}${ss.map(s=>'pin='+encodeURIComponent(s)).join('&')}${saved?'#saved':''}">${e(label)}</a>`:''
 const person=(s,showPin)=>`<span class="qactor" data-person="${s}">${link(s)} ${showPin&&by[s]?.pins?pin([s]):''}</span>`
 const actor=s=>person(s,true)
 const item=([s,n,who])=>`<span class="qitem" data-item="${s}" data-n="${n}">${by[s]?.icon?`<img width="28" height="28" loading="lazy" src="${e(by[s].icon)}" alt="">`:''}${n>1?n+' × ':''}${link(s)}${who?' · '+(who==='Xardas Demon'?t("Xardas' demon","Xardas' Dämon"):link(who)):''}</span>`
 const check=(key,label)=>`<label><input type="checkbox" data-save="${key}"> ${e(label)}</label>`
 const state=k=>`<small data-state="${k}"></small>`
 const bilingual=s=>e(s?.split('|')[+de])
 const experience=p=>{
   const n=p.info.Experience
   if(n==='none')return t('None','Keine')
   if(n==='only in talks')return t('Dialogue only','Nur im Dialog')
   const amount=n.split(' ')[0]
   return (de?amount.replaceAll(',','.'):amount)+(n.includes('plus talks')?t(' + dialogue',' + Dialoge'):'')
 }
 const risk=p=>p.info['Can fail']==='yes'?t('Quest can fail','Quest kann scheitern'):p.info['Can fail']==='Objective only'?t('Individual objective can fail','Einzelziel kann scheitern'):t('No known failure trigger','Kein Auslöser für Fehlschlag bekannt')
 const labels={Running:t('Active','Aktiv'),Succeeded:t('Completed','Abgeschlossen'),Failed:t('Failed','Gescheitert'),Available:t('Available','Verfügbar'),Unknown:t('No record','Kein Eintrag')}
 const talk={confront:['Confront Lefty','Lefty zur Rede stellen'],complete:['Complete','Abschluss'],laresring:["Mordrag's ring",'Mordrags Ring'],lareshut:["Lares' hut",'Lares’ Hütte'],kharimloss:['Loss against Kharim','Niederlage gegen Kharim'],kharimvictory:['Beat Kharim','Sieg gegen Kharim'],kirgovictory:['Beat Kirgo','Sieg gegen Kirgo'],opened:['Opened letter','Geöffneter Brief'],kill:['Kill Mordrag','Mordrag töten'],convince:['Persuade Mordrag','Mordrag überzeugen'],escort:['Travel with Mordrag','Mordrag begleiten'],report:['Report to Baal Orun','Baal Orun berichten'],cipher:["Balor's buyer (Cipher)",'Hinweis auf Cipher'],arrive:['Arrive with Baal Parvez','Mit Baal Parvez ankommen'],bribe:['Bribe the guard','Wache bestechen']}
 const unique=a=>[...new Set(a)]
 const disclosure=(text,body,open=false)=>body?`<details ${open?'open':''}><summary>${text}</summary>${body}</details>`:''
 function quickFacts(p){
   const data=goals.get(p.slug)
   if(!data){
     if(goals.size)throw Error('Missing quest summary '+p.slug)
     return p.walk.giver?actor(p.walk.giver):''
   }
   const {start,end,place,goal}=data
   const names=ids=>ids.split(',').map(k=>by[k].npc?actor(k):link(k)).join(t(' or ',' oder '))
   const finish=()=>p.slug==='quest-trial-of-fire'?names('corristo')+t(' or, if he dies, ',' oder nach seinem Tod ')+names('milten'):names(end)
   const same=end===start
   const first=same?t('Start and finish','Beginn und Abschluss'):t('Start','Beginn')
   return `<div class="qspoiler qintro"><p class="qgoal" id="quest-goal">${e(goal)}</p>
   <div class="qfacts"><span><b>${first}</b> ${names(start)}${place?' · '+link(place):''}</span>
   ${end&&!same?`<span><b>${t('Finish','Abschluss')}</b> ${finish()}</span>`:''}</div></div>`
 }
 // These two titles each belong to two different camps.
 const routeNames={'quest-the-rogues-camp':'lee','quest-the-rogues-camp-old-camp':'thorus','quest-the-brotherhoods-plan':'lares','quest-the-brotherhoods-plan-old-camp':'raven'}
 const routeLink=k=>link(k,title(k)+(routeNames[k]?' ('+title(routeNames[k])+')':''))
 const questLink=k=>routeLink(k)+state(k)
 function routeGroups(p,top){
   const w=p.walk,s=p.slug
   const rows=[]
   let direction='before'
   const add=(label,ids,side=direction)=>{
     if(ids?.length)rows.push({label,ids,side})
   }
   const earlier=w.before.filter(k=>!w.require?.includes(k))
   // The graph also includes alternative routes and jobs that merely add
   // standing. Only the explicit requirements belong in the required row.
   const required=s==='quest-joining-the-mercenaries'?t('Required as a bandit','Als Bandit erforderlich'):
     s==='quest-the-minecrawler-armor'?t('Finish before pickup','Vor der Abholung abschließen'):t('Required','Erforderlich')
   add(required,w.require)
   const leads={
     'quest-admission-to-the-old-camp':t('For admission','Für die Aufnahme'),
     'quest-casting-shadows':t('Ways to earn standing','Ruf sammeln'),
     'quest-admission-to-the-swamp-camp':t('Ways to win votes','Stimmen sammeln'),
     'quest-the-path-chosen':t('Routes into the temple','Wege in den Tempel'),
     'quest-the-brotherhoods-plan':t('Search for Caine','Suche nach Caine'),
     'quest-the-brotherhoods-plan-old-camp':t('Search for Caine','Suche nach Caine'),
     'quest-the-vanished-warder':t('For Snaf’s clue','Für Snafs Hinweis'),
     'quest-something-the-matter':t('Get the list during','Liste besorgen bei'),
     'quest-between-a-rock-and-a-hard-place':t('Can affect Darrion','Beeinflusst Darrions Hilfe'),
     'quest-the-minecrawler-nest':t('Ian’s side quest','Ians Nebenauftrag'),
     'quest-joining-the-mercenaries':t('After expulsion','Nach dem Rauswurf'),
     'quest-a-new-fence-for-fisk':t('Alternative job','Alternativer Auftrag'),
     'quest-bar-the-truth':t('Camp assignments','Aufträge der Lager')
   }
   if(s==='quest-admission-to-the-new-camp'){
     add(t('Ways to earn standing','Ruf sammeln'),[...earlier.filter(k=>k!=='quest-the-raid'),'quest-the-dam-lurker','quest-thirsty-farmers'])
     add(t('Admission test','Aufnahmeprüfung'),['quest-the-raid'])
   }else if(s==='quest-the-raid'){
     add(t('Before the raid','Vor dem Überfall'),['quest-something-the-matter'])
   }else if(s==='quest-the-path-chosen'){
     add(t('Earlier','Zuvor'),['quest-the-orc-enclave'])
     add(leads[s],earlier.filter(k=>k!=='quest-the-orc-enclave'))
   }else if(s==='quest-admission-to-the-swamp-camp'){
     add(leads[s],[...earlier,'quest-canvassing-customers'])
   }else add(leads[s]||t('Earlier leads','Vorgeschichte'),earlier)
   direction='after'
   const related={
     'quest-out-of-sight':t('Related jobs','Verwandte Aufträge'),
     'quest-the-lost-apprentice':t('Camp assignments','Aufträge der Lager'),
     'quest-the-banner-of-banners':t('Also needed for','Auch erforderlich für'),
     'quest-snafs-recipe':t('Optional clue for','Optionaler Hinweis für'),
     'quest-cog-in-the-wheel':t('Also in the mine','Ebenfalls in der Mine'),
     'quest-a-new-allegiance':t('Join Lee','Lee beitreten')
   }
   if(s==='quest-test-of-faith'){
     add(t('Before handing in the list','Vor Abgabe der Liste'),['quest-something-the-matter'],'before')
     add(t('Counts toward','Zählt für'),['quest-admission-to-the-old-camp'])
   }else if(w.next?.length){
     const contributes=w.next.length===1&&/^quest-(admission-to-|casting-shadows|the-path-chosen|bar-the-truth)/.test(w.next[0])
     const follow=s.startsWith('quest-beasts-of-khorinis-')?t('Next volume','Nächster Band'):
       contributes?t('Helps with','Hilft bei'):t('May lead to','Kann führen zu')
     add(related[s]||follow,w.next)
   }
   if(top&&!rows.length&&focus.some(([k])=>k===s))add(t('Part of','Gehört zu'),['quest-the-focus-stones'])
   return rows
 }
 function progression(p,top){
   const rows=routeGroups(p,top)
   return rows.length?`<div class="qchain${top?' qspoiler':''}">${rows.map(({label,ids})=>`<div><b>${label}</b> ${ids.map(questLink).join(' · ')}</div>`).join('')}</div>`:''
 }
 const focus=['the-focus-in-the-monastery-ruins','the-focus-below-the-stone-circle','the-focus-in-the-troll-canyon','the-focus-at-the-mountain-fortress'].map((k,i)=>['quest-'+k,['gorn','diego','milten','lester'][i],'item-focus-from-'+['monastery-ruins','stone-circle','troll-canyon','mountain-fortress'][i]])
 const planner=goals.size?require('./quest-planner.cjs')({by,t,link,item,routeLink,routeGroups,focus}):null
 function supplies(p){
   const w=p.walk,s=p.slug
   if(!w.take.length)return ''
   if(s==='quest-whistlers-sword'){
     return `<p>${t('Whistler gives you 100 ore. Fisk asks for 110. If you’re short, ask Whistler for the extra 10.','Whistler gibt dir 100 Erz. Fisk verlangt 110. Falls dir die 10 Erz fehlen, frag Whistler danach.')}</p>
       <p>${t('Pay Fisk','An Fisk zahlen')} · ${item(['item-ore-nugget',110])}</p>
       <p>${t('Give back to Whistler','An Whistler zurückgeben')} · ${item(['item-whistler-s-sword',1])}</p>`
   }
   if(s==='quest-test-of-faith')return t('Graham’s map is optional. Pay 20 ore or threaten him to get it for free.','Du brauchst Grahams Karte nicht unbedingt. Zahle 20 Erz oder drohe ihm, um sie kostenlos zu bekommen.')
   const tips={
     'quest-bar-the-truth':t('Only if you free Arlin.','Nur wenn du Arlin befreist.'),
     'quest-by-the-hand-of-a-master':t('Bring one piece of one type of wood.','Bring ein Stück einer einzigen Holzart.'),
     'quest-the-herb-merchant':t('Offer one drink. Sell the rolls and pay Isidro 200 ore.','Spendier ein Getränk. Verkauf die Stängel und zahl Isidro 200 Erz.'),
     'quest-admission-to-the-new-camp':t('The ring is one way to earn standing.','Mit dem Ring kannst du Rufpunkte sammeln.'),
     'quest-canvassing-customers':t('Kagan supplies all ten rolls. Give one to each customer.','Kagan gibt dir alle zehn Stängel. Verteile einen pro Person.'),
     'quest-the-temple-of-innos':t('Collect both items. Nefarius keeps only the book.','Sammle beides ein. Nefarius behält nur das Buch.'),
     'quest-a-letter-from-the-fire-mages':t('Deliver either version. The sealed letter earns more XP.','Beide Fassungen zählen. Der versiegelte Brief bringt mehr EP.'),
     'quest-the-templars-blade':t('For the smithing route, show Darrion either blade as proof.','Wenn du selbst schmiedest, zeig Darrion eine der beiden Klingen als Arbeitsprobe.'),
     'quest-the-focus-in-the-troll-canyon':t('Only if you want Milten’s shrink spell.','Nur wenn du Miltens Schrumpfzauber möchtest.'),
     'quest-between-a-rock-and-a-hard-place':t('These are for the armor upgrade after the rescue.','Für die Verbesserung der Rüstung nach der Befreiung.'),
     'quest-ulberts-storage-shed':t('Offer Ulbert one drink. Pay Aleph 30 ore for the key or 50 for the key and ring.','Gib Ulbert ein Getränk. Bei Aleph kostet der Schlüssel 30 Erz, mit Ring 50 Erz.'),
     'quest-admission-to-the-swamp-camp':t('Only for Baal Tyon’s vote.','Nur für Baal Tyons Stimme.'),
     'quest-the-minecrawler-nest':t('Give Gor Na Vid one of these rolls.','Gib Gor Na Vid einen dieser Stängel.'),
     'quest-herb-delivery':t('Cor Kalom gives you the shipment. Bring him the proceeds.','Cor Kalom gibt dir die Lieferung. Bring ihm den Erlös.'),
     'quest-forged-rivalries':t('Bring Stone the design and either 5 steel or 1,000 ore. Show the finished hammer to Darrion.','Bring Stone den Bauplan und entweder 5 Stahl oder 1.000 Erz. Zeig Darrion den fertigen Hammer.')
   }
   // Some dialogue records list only the first ingredient. Use the complete
   // checklist for these deliveries and keep the save reader’s item counts.
   const fromSteps=['quest-baloros-weapon','quest-snafs-recipe','quest-double-double','quest-beak-performance','quest-beasts-of-khorinis-iv'].includes(s)
   let items=fromSteps?[...new Map(w.rows.flatMap(x=>x.items).map(row=>[row[0],row])).values()]:w.take
   if(s==='quest-canvassing-customers')items=[['item-green-novice',10]]
   const alternatives=['quest-by-the-hand-of-a-master','quest-a-letter-from-the-fire-mages','quest-the-templars-blade','quest-the-minecrawler-nest'].includes(s)
   return (tips[s]?'<p>'+tips[s]+'</p>':'')+items.map(item).join(alternatives?t(' or ',' oder '):' ')
 }
 function special(p){
   if(p.slug==='quest-the-forgotten-recipe')return '<p>'+t('Bring two of each ingredient. Snaf takes one of each.','Bring von jeder Zutat zwei Stück mit. Snaf nimmt jeweils eins.')+'</p>'
   if(p.slug==='quest-ulberts-storage-shed')return '<p>'+t('One drink is enough. Aleph accepts either 30 or 50 ore for the key. Choose one offer.','Ein Getränk reicht. Aleph akzeptiert für den Schlüssel entweder 30 oder 50 Erz. Wähle ein Angebot.')+'</p>'
   if(p.slug.startsWith('quest-admission-to-')){
     const old=p.slug.endsWith('old-camp'),swamp=p.slug.endsWith('swamp-camp')
     if(swamp)return '<p class="qvotes"></p>'
     const jobs=old?[['the-cults-recipe',5],['the-vanished-warder',4],['a-ring-for-fingers',3],['whistlers-sword',3],['out-of-sight',5],['a-new-fence-for-fisk',5]]:[['up-to-his-neck',20],['the-dam-lurker',5],['thirsty-farmers',5],['a-piece-of-the-pie',5],['something-the-matter',20]]
     const tip=old?t('Choose either the Mordrag job or the fence bonus. Losing the Mordrag job costs 5 points. Arena wins against Kirgo and Kharim give 2 and 5 points.','Wähle entweder den Mordrag-Auftrag oder den Hehlerbonus. Scheitert der Mordrag-Auftrag, verlierst du 5 Punkte. Siege gegen Kirgo und Kharim bringen 2 und 5 Punkte.'):t("Showing the original list to Lares first gives another 10 points. Mordrag's ring is worth 5.","Zeig Lares vorher die ursprüngliche Liste für weitere 10 Punkte. Mordrags Ring bringt 5.")
     return disclosure(t('Standing opportunities','Ruf sammeln')+' · '+(old?16:45),'<p>'+tip+'</p>'+jobs.map(([k,n])=>'<p>'+check('done.quest-'+k,'+'+n)+' '+link('quest-'+k)+state('quest-'+k)+'</p>').join(''),true)
   }
   if(p.walk.books){
     const hints=t(['Skeleton mage at the lighthouse','Lake near Stonehenge','Library in the mountain fortress','Dungeon in the Old Camp','Castle ruins with a bell','Return to the Fog Tower'],['Skelettmagier im Nebelturm','See am Steinkreis','Bibliothek der Bergfestung','Kerker im Alten Lager','Burgruine mit Glocke','Zurück zum Nebelturm'])
     return `<h2>Chromanin</h2>${hints.map((h,i)=>{
       const k='item-chromanin-'+(i+1)
       return disclosure(t('Volume ','Band ')+(i+1),`<p>${check('book.'+p.slug+'.'+i,t('Read','Gelesen'))} ${link(k)} · ${h} ${i?pin([k]):''} ${p.walk.books[i]?'+'+p.walk.books[i]+' XP':''} ${state(p.slug+'/'+((i+1)%6))}</p>`,i===0)
     }).join('')}`
   }
   if(p.slug==='quest-the-focus-stones'){
     const pins=focus.map(([s,c,k])=>by[k].pins?k:c).filter(k=>by[k].pins)
     return `<h2>${t('Four expeditions','Vier Expeditionen')}</h2>${focus.map(([s,c,k])=>`<p>${check('done.'+s,title(c))} · ${link(s)} ${state(s)} ${by[k].pins?pin([k]):pin([c],t('Diego on map','Diego auf der Karte'))}</p>`).join('')}${pin(pins,t('Three stones and Diego','Drei Steine und Diego'))}`
   }
   return ''
 }
 // Zero-based journal slots. Use the actual meeting place when a character
 // has moved since day one. The map shows entrances, not interior positions.
 const destinations={
   'quest-the-minecrawler-nest':{2:'old-mine',3:'old-mine',4:'old-mine',5:'old-mine',6:'old-mine'},
   'quest-the-lost-apprentice':{2:'abandoned-mine',3:'abandoned-mine'},
   'quest-the-dreamers-nightmare':{0:'sleeper-temple'},
   'quest-the-sleepers-awakening':{0:'sleeper-temple'},
   'quest-the-path-chosen':{0:'sleeper-temple'},
   'quest-joining-the-warders':{1:'exchange-zone'},
   'quest-the-focus-in-the-monastery-ruins':{2:'monastery-ruins'},
   'quest-the-focus-at-the-mountain-fortress':{0:'mountain-fortress'},
   'quest-the-focus-below-the-stone-circle':{0:'stonehenge'},
   'quest-the-focus-in-the-troll-canyon':{0:'troll-canyon'},
   'quest-xardas':{0:'xardas-tower'},
   'quest-the-rogues-camp':{0:'outlaw-camp'},
   'quest-the-rogues-camp-old-camp':{0:'outlaw-camp'},
   'quest-a-new-arrangement':{0:'outlaw-camp'},
   'quest-a-shaman-shunned':{0:'old-citadel'},
   'quest-recovering-the-free-mine':{0:'free-mine'},
   'quest-the-orc-enclave':{0:'orc-enclave'}
 }
 function locations(p){
   const w=p.walk, stops=destinations[p.slug]||{}
   const targets=w.rows.flatMap((row,i)=>stops[i]?[stops[i]]:row.targets)
   const items=w.rows.flatMap(x=>x.items.map(a=>a[0])).filter(k=>by[k].pins===1)
   const facts=goals.get(p.slug)
   const contacts=[facts?.start,facts?.end].flatMap(ids=>(ids||'').split(',')).filter(k=>by[k]?.npc)
   return unique([...Object.values(stops),w.giver,...targets,...items,...contacts].filter(k=>by[k]?.pins))
 }
 // In the protected view keep the next action separate from any consequence
 // or alternate route written into the full checklist label.
 function hint(s,i){
   const copy={
     'whistlers-sword.0':['Buy the sword for 110 ore at the Old Camp marketplace.','Kauf das Schwert für 110 Erz am Marktplatz im Alten Lager.'],
     'test-of-faith.1':['Bring the supply list to Diego.','Bring Diego die Bedarfsliste.'],
     'the-amulet.1':['Speak to Grim again.','Sprich noch einmal mit Grim.'],
     'the-vanished-warder.1':['Look for Nek south of the Old Camp.','Such südlich des Alten Lagers nach Nek.'],
     'the-almanac.0':['Ask Milten about the almanac.','Frag Milten nach dem Almanach.'],
     'the-minecrawler-nest.6':['Ask Ian for permission and speak to Diego.','Frag Ian um Erlaubnis und sprich mit Diego.'],
     'trial-of-fire.2':['Return to the Fire Mages.','Kehre zu den Feuermagiern zurück.'],
     'out-of-sight.1':['Get Mordrag to leave the camp.','Bring Mordrag dazu, das Lager zu verlassen.'],
     'swampweed-monopoly.1':['Talk to Jacko about the swampweed.','Sprich mit Jacko über das Sumpfkraut.'],
     'the-stranger.0':['Follow the clue in your latest volume of Chromanin.','Folge dem Hinweis in deinem letzten Chromanin-Band.']
   }[s.slice(6)+'.'+i]
   return copy?' data-hint="'+e(t(...copy))+'"':''
 }
 function answers(p){
   if(typeof module==='undefined'||!module.exports)return ''
   const questions=require('./quest-answers.cjs')[p.slug]
   if(!questions)return ''
   const entries=questions.map(([en,reply,ger,antwort])=>
     '<p><b>'+e(t(en,ger))+'</b><br>'+e(t(reply,antwort))+'</p>').join('')
   return '<details id="quest-help-answers" class="qplan"><summary>'+t('If you’re stuck','Wenn du nicht weiterkommst')+'</summary><div>'+entries+'</div></details>'
 }
 function page(p){
   const w=p.walk,s=p.slug,r=p.rewards
   const group=(a,b,ss)=>ss?.length?`<p><b>${t(a,b)}</b> · ${ss.map(questLink).join(' · ')}</p>`:''
   const hits=locations(p)
   const danger=[w.deaths.length?t('Keep alive','Am Leben halten')+' · '+w.deaths.map(x=>e(tr(x))).join(', ')+'.':'',s==='quest-whistlers-sword'?'':bilingual(w.fail)].filter(Boolean)
   const paths={
    'quest-bar-the-truth':[[t('Free Arlin','Arlin befreien'),[]],[t('Leave him in prison','Im Kerker lassen'),[4,5]]],
    'quest-between-a-rock-and-a-hard-place':[[t('Forged key','Geschmiedeter Schlüssel'),[6]],[t('Stolen key','Gestohlener Schlüssel'),[1,2]]],
    'quest-forged-rivalries':[[t('Supply steel','Stahl liefern'),[3]],[t('Pay ore','Erz zahlen'),[1]]],
    'quest-the-templars-blade':[[t('Get the sword','Schwert besorgen'),[4,5,6]],[t('Forge it','Selbst schmieden'),[2]]],
    'quest-the-focus-in-the-troll-canyon':[[t('Shrink the troll','Troll schrumpfen'),[4]],[t('Fight at full size','Ohne Zauber kämpfen'),[3]]],
    'quest-the-path-chosen':[[t('Permission from Ur-Nazkrog','Erlaubnis von Ur-Nazkrog'),[4,5]],[t("Muk's secret path",'Muks geheimer Weg'),[3,6,7,8]]]
   }[s]
   const order=s==='quest-the-path-chosen'?[1,2,5,6,7,4,3,0]:w.order
   const choice=paths?'<label>'+t('Show route','Weg anzeigen')+' <select class="qpath"><option value="">'+t('All objectives','Alle Ziele')+'</option>'+paths.map(([name,skip],i)=>'<option value="'+i+'" data-skip="'+skip.join(',')+'">'+e(name)+'</option>').join('')+'</select></label>':''
   const failNote=(i,x)=>{
     if(!x.fail)return ''
     if(s==='quest-casting-shadows'&&i===6)return t('Fails if the Mordrag job for Thorus fails (such as mentioning Thorus to Mordrag), costing 5 Old Camp standing.','Scheitert, wenn Thorus’ Auftrag gegen Mordrag fehlschlägt (etwa wenn du Thorus gegenüber Mordrag erwähnst), und kostet 5 Rufpunkte im Alten Lager.')
     if(s==='quest-casting-shadows'&&i===7)return t('Fails if you give Whistler back his ore instead of the sword. Bringing the sword gives +3 standing; keeping the ore for two days gives +2.','Scheitert, wenn du Whistler sein Erz statt des Schwerts zurückgibst. Das Schwert bringt +3 Ruf, das Erz zwei Tage zu behalten +2.')
     if(s==='quest-whistlers-sword'&&i===0)return t('Challenging Fisk over the original price closes the sale and fails this objective.','Wenn du Fisk den ursprünglichen Preis vorhältst, bricht er den Verkauf ab und das Kaufziel scheitert.')
     if(s==='quest-between-a-rock-and-a-hard-place'&&i===0)return t('Fails if Darrion is angry from Forged Rivalries or you provoke him. Stealing Gomez\'s dungeon key still completes the rescue.','Scheitert, wenn Darrion wegen Schmiederivalen verärgert ist oder du ihn provozierst. Mit Gomez’ Kerkerschlüssel kannst du Stone trotzdem befreien.')
     if(s==='quest-the-almanac')return t('If this objective fails, the search in the goblin cave starts. Ask Talas to guide you.','Scheitert dieses Ziel, beginnt die Suche in der Goblinhöhle. Bitte Talas, dich hinzuführen.')
     return ''
   }
   let prevRoute=''
   const tasks=order.map(i=>{
     const routes=paths?.filter(([,skip])=>!skip.includes(i+1))
     const route=routes?.length===1?routes[0][0]:''
     const tag=route&&route!==prevRoute?`<span class="qroute-tag">${e(route)}</span>`:''
     prevRoute=route
     const x=w.rows[i], next=x.then.map(n=>`<a href="${base+p.route}#step-${n+1}" data-jump="${n+1}">${e(w.rows[n].text[+de])}</a>`)
     const place=destinations[s]?.[i]
     const extras=x.targets.map(k=>person(k,!place))
     if(place)extras.push(link(place)+' '+pin([place]))
     extras.push(...x.items.map(row=>item(row)+(by[row[0]].pins===1?pin([row[0]]):'')))
     const fNote=failNote(i,x)
     return `<li id="step-${i+1}"${route?' class="qbranch"':''}${hint(s,i)}${s==='quest-test-of-faith'&&i===2?' data-optional':''}>${tag}${check('step.'+s+'.'+i,x.text[+de])} ${x.xp?`<b>+${x.xp} XP</b>`:''} ${state(s+'/'+i)}
     ${fNote?`<div class="qwarn">${e(fNote)}</div>`:''}
     ${extras.length?`<div class="qextras">${extras.join(' ')}</div>`:''}
     ${next.length>1?disclosure(t('Paths from here','Mögliche nächste Ziele'),next.map(a=>'<p>'+a+'</p>').join('')):''}</li>`
   }).join('')
   const missing={
     'quest-uriziel':'Um das Schwert aufzuladen, brauche ich die Energie des Erzhaufens und einen Magier für den Zauber. Hoffentlich hilft mir Milten.',
     'quest-flames-to-the-flood':'Die Wassermagier brauchen die Hilfe der Feuermagier, um die Barriere zu sprengen.'
   }
   const journal=[...w.journal,...w.rows.map(x=>x.original)].map(x=>x[+de]||(missing[s]?'(Nachübersetzt) '+missing[s]:x[0]))
   const talkLabel=key=>key==='complete'?(s==='quest-a-letter-from-the-fire-mages'?t('Sealed letter','Ungeöffneter Brief'):s==='quest-thirsty-farmers'?t('Deliver water','Wasser verteilen'):talk[key][+de]):talk[key][+de]
   const talkRows=unique(r.talk.map(([key,n])=>e(talkLabel(key))+' +'+n+' XP'))
   const stepXp=w.rows.reduce((sum,x)=>sum+(x.xp||0),0)
   const optStepXp=Boolean((paths&&paths.some(([,skip])=>skip.some(n=>w.rows[n-1]?.xp)))||s==='quest-admission-to-the-swamp-camp')
   const hiddenLabel=w.books?t('Chromanin volumes','Chromanin-Bände'):s==='quest-the-focus-stones'?t('Four friends meeting','Treffen der vier Freunde'):t('Hidden stages','Verborgene Ziele')
   const xpParts=[
     r.base?`${t('Completion','Abschluss')} · ${r.base} XP`:'',
     stepXp?(optStepXp?`${t('Objectives (up to +','Ziele (bis zu +')}${stepXp} XP)`:`${t('Objectives','Ziele')} +${stepXp} XP`):'',
     r.hidden?`${hiddenLabel} +${r.hidden} XP`:''
   ].filter(Boolean)
   const hasAltTalk=['quest-a-letter-from-the-fire-mages','quest-casting-shadows','quest-out-of-sight'].includes(s)
   const xpBlock=xpParts.length?`<p>${xpParts.join(' · ')}</p>`:(!talkRows.length?`<p>${t('No XP reward','Keine EP-Belohnung')}</p>`:'')
   const talkBlock=!talkRows.length?'':
     talkRows.length===1?`<p>${t('Optional dialogue XP','Optionale Dialog-EP')} · ${talkRows[0]}</p>`:
     hasAltTalk?`<p>${t('Dialogue XP varies by choice (opposing outcomes do not stack):','Die Dialog-EP hängen von deiner Wahl ab (gegensätzliche Ausgänge schließen sich aus):')}</p><p>${talkRows.join(' · ')}</p>`:
     `<p>${t('Optional dialogue XP:','Optionale Dialog-EP:')}</p><p>${talkRows.join(' · ')}</p>`
   const costs=supplies(p)
   const note=s==='quest-joining-the-mercenaries'?t('As a bandit, reach level 10 before asking Lee to join.','Als Bandit musst du Stufe 10 erreichen, bevor du Lee um Aufnahme bittest.'):
     w.note&&!['quest-forged-rivalries','quest-a-letter-from-the-fire-mages','quest-by-the-hand-of-a-master'].includes(s)?`<p>${bilingual(w.note)}</p>`:''
   const shopping=costs?`<p><a href="${base}crafting/?needs=${s}#shopping">${t('Open shopping list','Einkaufsliste öffnen')}</a></p>`:''
   const prep=disclosure(costs?t('Items and costs','Gegenstände und Kosten'):t('Quest tips','Tipps zur Quest'),costs+note+shopping)
   const issues={
     'quest-trial-of-fire':[[4,'Lighting the altar candles early could block the trial. Fixed in game version 1.0.3.','Wer die Kerzen am Innosaltar zu früh anzündete, konnte die Prüfung blockieren. Seit Spielversion 1.0.3 behoben.']],
     'quest-forged-rivalries':[
       [131,'The option to leave could disappear, forcing you to name Darrion. Fixed in Unofficial Patch 1.0.9.','Die Option zum Gehen konnte fehlen. Dann musstest du Darrion verraten. Behoben im Unofficial Patch 1.0.9.'],
       [163,'Stone could keep following you after the quest. Unofficial Patch 1.0.0 fixes this. Version 1.0.9 also repairs affected saves.','Stone konnte dir nach der Quest weiter folgen. Der Unofficial Patch 1.0.0 behebt den Fehler. Version 1.0.9 repariert auch betroffene Spielstände.']],
     'quest-yberion':[
       [17,"Gor Na Bar carries Y'Berion's amulet, which lets you enter the castle. Optional Tweaks 1.0.0 changes this.","Mit Y'Berions Amulett von Gor Na Bar kommst du in die Burg. Optional Tweaks 1.0.0 ändert das."],
       [51,"Taran, Parvez and Joru can keep preaching about Y'Berion after his death. No fix is planned.","Taran, Parvez und Joru predigen auch nach Y'Berions Tod weiter über ihn. Eine Korrektur ist nicht geplant."],
       ['1.0.0',"Giving Y'Berion's focus to Saturas could freeze the conversation. Fixed in Unofficial Patch 1.0.0.","Bei der Übergabe von Y'Berions Fokus an Saturas konnte das Gespräch hängen bleiben. Behoben im Unofficial Patch 1.0.0."],
       ['1.0.30',"Handing the focus to Y'Berion could freeze the conversation. Fixed in Unofficial Patch 1.0.30.","Bei der Übergabe des Fokus an Y'Berion konnte das Gespräch hängen bleiben. Behoben im Unofficial Patch 1.0.30."]]
   }[s]||[]
   const intro=`<table class="infobox"><tbody>${[[t('Chapter','Kapitel'),p.info.Chapter],[t('Camp','Lager'),tr(p.info.Camp)],[t('Type','Art'),tr(p.info.Type)],[t('Experience','Erfahrung'),experience(p)]].map(([k,v])=>`<tr><th>${k}</th><td>${e(v)}</td></tr>`).join('')}</tbody></table>
   <h2>${t('Before you start','Vor dem Start')}</h2>
   ${quickFacts(p)}${progression(p,true)}`
   return `<section class="quest-page" data-original>${intro}
   <aside class="qpreview" hidden></aside>
   <div class="qbody">
   ${danger.length||w.locks.length?`<div class="qwarn" id="quest-warning">${danger.join(' ')}${group('Joining these camps closes this quest','Mit dem Beitritt zu einem dieser Lager endet die Quest',w.locks)}</div>`:''}
   ${w.risks.length?disclosure(t('Quests that close when you join','Diese Quests enden beim Beitritt'),w.risks.map(k=>link(k)+state(k)).join(' · ')):''}
   <div class="qquick"><a href="${base+p.route}#quest-walkthrough" data-go="quest-walkthrough">${t('Walkthrough','Lösung')}</a>
   <a href="${base+p.route}#quest-checklist" data-go="quest-checklist">${t('Checklist','Checkliste')}<span class="qcount"></span></a>
   ${pin(hits,t('Quest overview map','Übersichtskarte zur Quest')).replace('">','&amp;guide='+s+'">')}<span class="qactive"></span>${prep}${planner?.article(p)||''}${answers(p)}</div>
   ${typeof module!=='undefined'&&module.exports?require('./tutorial.cjs')(by,de,link,dict).render(s):''}
   ${special(p)}
   <section class="walk" id="quest-checklist"><h2>${t('Objective checklist','Checkliste der Ziele')}</h2>
   ${paths?'<p>'+t('Choose one route. Shared objectives stay visible.','Wähle einen Weg. Gemeinsame Ziele bleiben sichtbar.')+'</p>':''}
   <div class="qtools">${choice}<span class="qprogress" aria-live="polite"></span></div>
   <ol>${tasks}</ol></section>
   <h2 data-lookup="rewards">${t('Rewards','Belohnungen')}</h2>
   ${xpBlock}
   ${talkBlock}
   ${w.recipe?'<p>'+t('Recipe','Rezept')+' · '+link(w.recipe)+'</p>':''}
   ${w.skill?'<p>'+t('Hunting lesson','Jagdtalent')+' · '+bilingual(w.skill)+'</p>':''}
   ${s==='quest-whistlers-sword'?'<p>'+t('If you can still join the Shadows, returning the sword earns 3 standing points with the Old Camp.','Wenn du noch Schatten werden kannst, bringt dir die Rückgabe des Schwerts 3 Rufpunkte im Alten Lager.')+'</p>':w.give.length?`<h3>${t('Possible rewards and supplies during the quest','Mögliche Belohnungen und Hilfsmittel im Verlauf')}</h3>${w.give.map(item).join(' ')}`:''}
   <h2 data-lookup="links">${t('Quest links','Verknüpfte Quests')}</h2>
   ${progression(p,false)}${group('Related','Siehe auch',w.related.filter(k=>![...w.before,...w.next||[],...w.locks,...w.risks,...w.require||[]].includes(k)))}
   ${link('quests')}
   ${disclosure(t('Original journal and objectives','Tagebuch und Originalziele'),journal.map(x=>'<p>'+e(x)+'</p>').join(''))}
   ${disclosure(t('Technical details','Technische Details'),order.map(i=>`<p>${e(w.rows[i].text[+de])}<br><code>${e(w.classes[i])}</code></p>`).join(''))}
   ${issues.length?disclosure(t('Known issues and fixes','Bekannte Probleme und Korrekturen'),issues.map(([id,en,ger])=>`<p><a href="${base+by['bug-tracker'].route}#issue-${id}">${typeof id==='number'?'#':'v'}${id}</a> · ${e(t(en,ger))}</p>`).join('')):''}
   </div></section>`
 }
 function directory(pages){
   const cards=pages.slice().sort((a,b)=>a.info.Chapter-b.info.Chapter||Number(b.info['Can fail']==='yes')-Number(a.info['Can fail']==='yes')||title(a.slug).localeCompare(title(b.slug))).map(p=>{
     const w=p.walk,s=p.slug
     const req=unique([...w.take,...w.rows.flatMap(x=>x.items)].map(r=>title(r[0]))),give=unique(w.give.map(r=>title(r[0])))
     const hints=[p.title,...req,...give,w.recipe?title(w.recipe):'',w.skill?.split('|')[+de]||'',...w.rows.flatMap(x=>x.targets.map(title)),...w.rows.map(x=>x.text[+de])]
     return `<section class="qcard" data-key="${s}" data-search="${e(hints.join(' '))}" data-risk="${e(risk(p))}" data-type="${e(tr(p.info.Type))}" data-camp="${e(tr(p.info.Camp))}" data-ch="${p.info.Chapter}" data-giver="${e(w.giver?title(w.giver):t('Event or discovery','Ereignis oder Fund'))}" data-pay="${[w.give.length?'items':'',w.recipe?'recipe':'',w.skill?'skill':'',p.rewards.talk.length?'talk':'',p.info.Experience!=='none'?'xp':''].filter(Boolean).join(' ')}" data-cost="${req.length?'yes':'no'}" data-lock="${w.locks.length?'yes':'no'}">
       <div>${check('done.'+s,'')} ${link(s)} ${state(s)}</div>
       <small>${t('Ch. ','Kap. ')+p.info.Chapter} · ${e(tr(p.info.Camp))} · ${w.giver?link(w.giver):e(tr(p.info.Type))}</small>
       <div>${risk(p)} · ${t('XP','EP')}: ${e(experience(p))}</div>
       ${give.length?`<small>${e(give.slice(0,2).join(' · '))}${give.length>2?' …':''}</small>`:''}</section>`
   }).join('')
   return `<section data-original class="quest-page qdir">${planner?.chapters()||''}<div class="qfilters dir-filter"></div><aside class="qpreview" hidden></aside>
    <p>${t('Quests at risk come first in each chapter.','Quests, die scheitern können, stehen pro Kapitel zuerst.')}</p>
    <p role="status" class="qcount"></p><div class="qcards">${cards}</div></section>`
 }

 function planProgress(p,art,root,chapter,read,save){
   const all=q=>[...root.querySelectorAll(q)]
   if(chapter){
     for(const el of all('[data-plan-chapter]'))if(+el.dataset.planChapter>chapter)el.remove()
     for(const el of all('.qbranch-group,.qbranch-links,#quest-tree').reverse())if(!el.querySelector('li'))el.remove()
   }
   const marks=new Map()
   for(const node of all('[data-check-quest]')){
     const id=node.dataset.checkQuest
     if(!marks.has(id))marks.set(id,[])
     marks.get(id).push(node)
   }
   function paint(id,checked){
     const state=save?.questStates?.[id],info=[]
     if(checked===true)info.push(t('Checked off','Abgehakt'))
     if(['Succeeded','Failed','Running'].includes(state))info.push(t('Save','Spielstand')+' · '+labels[state])
     for(const node of marks.get(id)){
       const standalone=node.parentElement.hasAttribute('data-current-check')
       node.textContent=(info.length&&!standalone?' · ':'')+info.join(' · ')
       if(standalone)node.parentElement.hidden=!info.length
     }
   }
   for(const id of marks.keys())paint(id,read('done.'+id))
   const books=new Map(all('[data-check-book]').map(el=>[el.dataset.checkBook,el]))
   function showBook(key,checked){books.get(key).textContent=checked===true?t(' · Read',' · Gelesen'):''}
   for(const key of books.keys())showBook(key,read(key))
   art.addEventListener('change',ev=>{
     const key=ev.target.dataset.save
     if(key?.startsWith('done.')&&marks.has(key.slice(5)))paint(key.slice(5),ev.target.checked)
     if(books.has(key))showBook(key,ev.target.checked)
   })
   const stats=root.querySelector('[data-check-stats]')
   if(!stats||!save)return
   const oc=t('Old Camp standing','Ruf im Alten Lager'),nc=t('New Camp standing','Ruf im Neuen Lager')
   const lv=t('Level','Stufe'),votes=t('Votes','Stimmen')
   const level5=[lv,save.stats?.Level,5],old=[oc,save.story?.Points_OC,16],raid=[nc,save.story?.Points_NC,45]
   const values={
     'quest-admission-to-the-old-camp':[level5,old],
     'quest-casting-shadows':[old],
     'quest-admission-to-the-new-camp':[level5,raid],
     'quest-the-raid':[level5,raid],
     'quest-admission-to-the-swamp-camp':[level5,[votes,save.story?.Kalom_Counter,4]],
     'quest-joining-the-mercenaries':[[t('Level on the bandit route','Stufe als Bandit'),save.stats?.Level,10]]
   }[p.slug]||[]
   const known=values.filter(([,n])=>Number.isFinite(n)).map(([label,n,target])=>label+' '+n+'/'+target)
   if(known.length)stats.textContent=t('Save','Spielstand')+' · '+known.join(' · ')
 }

 function mount(p,art,{chapter,read}){
   if(!art.querySelector('.quest-page')&&p.walk)art.innerHTML=page(p)
   const root=art.querySelector('.quest-page')
   if(!root)return
   const all=q=>[...root.querySelectorAll(q)],box=root.querySelector('.qpreview'),save=window.ItemPage?.get(),states=save?.questStates||{}
   planProgress(p,art,root,chapter,read,save)
   const add=(el,v)=>{const a=document.createElement('span');a.textContent=' · '+v;el.append(a)}
   for(const a of all('[data-article]'))if(chapter&&Number(by[a.dataset.article]?.info.Chapter)>chapter)a.replaceWith(t('Later quest','Spätere Quest'))
   for(const b of all('[data-save]'))b.checked=read(b.dataset.save)
   if(save){
     box.hidden=false
     box.textContent=t('Save preview','Spielstand')+' · '+t('Chapter ','Kapitel ')+(save.chapter||'?')
     if(p.walk)add(box,labels[states[p.slug]]||labels.Unknown)
     if(!p.walk||states[p.slug]==='Available')add(box,t('Available is a save flag. Check the chapter and faction requirements.','Verfügbar ist ein Spielstandwert. Prüfe Kapitel und Lagerbedingungen.'))
     const clear=document.createElement('button')
     clear.textContent=t('Clear preview','Vorschau löschen')
     clear.onclick=()=>{ItemPage.clear();location.reload()}
     box.append(' ',clear)
     for(const a of all('[data-state]')){
       const v=states[a.dataset.state]
       if(labels[v]&&!(chapter&&+by[a.dataset.state]?.info.Chapter>chapter))a.textContent=' · '+labels[v]
     }
     for(const a of all('.qextras [data-item],details [data-item]')){
       const n=save.inventory?.filter(i=>i.slug===a.dataset.item).reduce((sum,i)=>sum+i.count,0)
       if(n!==undefined)add(a,t('Carried ','Dabei ')+n+'/'+a.dataset.n)
     }
     for(const el of all('[data-person]')){
       const key=el.dataset.person,npc=save.npcs?.[key]
       if(npc?.point)el.insertAdjacentHTML('beforeend',' '+pin([key],t('Saved position','Gespeicherter Ort'),true))
       if(npc?.dead)add(el,t('Recorded dead','Als tot vermerkt'))
     }
     const v=save.story||{},timer=p.walk?.timers
     if(timer&&v[timer]>0&&v.seconds>=v[timer]&&states[p.slug]==='Running')add(box,t('Hours since timer started ','Spielstunden seit Beginn der Wartezeit ')+Math.floor((v.seconds-v[timer])/3600))
     const stat={'quest-admission-to-the-old-camp':'Points_OC','quest-casting-shadows':'Points_OC','quest-admission-to-the-new-camp':'Points_NC','quest-admission-to-the-swamp-camp':'Kalom_Counter','quest-canvassing-customers':'NC_JointsDistributed'}[p.slug]
     if(stat&&v[stat]!=null)add(box,t('Progress ','Fortschritt ')+v[stat]+'/'+({Points_OC:16,Points_NC:45,Kalom_Counter:4,NC_JointsDistributed:10})[stat])
     if(timer==='Wolf_Crafting_Armor'&&v.MCPlatesDelivered===1)add(box,t('Plates delivered','Platten abgegeben'))
   }
   if(root.classList.contains('qdir')){
     const wrap=root.querySelector('.qfilters')
     for(const c of all('.qcard'))if(chapter&&+c.dataset.ch>chapter)c.remove()
     const cards=all('.qcard')
     for(const c of cards){
       c.querySelector('input').setAttribute('aria-label',title(c.dataset.key))
       c.dataset.status=labels[states[c.dataset.key]]||labels.Unknown
     }
     const filters={ch:t('Chapter','Kapitel'),camp:t('Camp','Lager'),type:t('Type','Art'),giver:t('Giver','Auftraggeber'),risk:t('Failure','Risiko'),pay:t('Rewards','Belohnungen'),cost:t('Item checks','Gegenstände'),lock:t('Camp lockout','Lagersperre'),manual:t('Checklist','Checkliste')}
     if(save)filters.status=t('Save state','Spielstand')
     const options={yes:t('Yes','Ja'),no:t('No','Nein'),items:t('Items or supplies','Gegenstände oder Material'),talk:t('Dialogue XP','Dialog-EP'),xp:'XP',recipe:t('Recipes','Rezepte'),skill:t('Skills','Talente')}
     wrap.innerHTML=`<label class="dir-search"><span>${t('Find a quest','Quest suchen')}</span><input type="search" placeholder="${t('Find a quest','Quest suchen')}"></label>`+Object.entries(filters).map(([k,label])=>{
       const values=k==='manual'?['yes','no']:unique(cards.flatMap(x=>k==='pay'?x.dataset.pay.split(' '):[x.dataset[k]])).filter(Boolean).sort()
       return `<label>${label}<select data-k="${k}"><option value="">${t('All','Alle')}</option>${values.map(v=>`<option value="${e(v)}">${e(options[v]||v)}</option>`).join('')}</select></label>`
     }).join('')+`<button type="button" class="dir-reset">${t('Reset filters','Filter zurücksetzen')}</button>`
     const fields=all('select[data-k]'),q=wrap.querySelector('input')
     const fold=document.createElement('details')
     fold.className='qmore more-filters'
     fold.innerHTML='<summary>'+t('Filters','Filter')+'</summary><div class="filter-options"></div>'
     fold.open=!matchMedia('(max-width:760px)').matches
     const searchLabel=wrap.querySelector('.dir-search')
     while(searchLabel.nextSibling)fold.lastChild.append(searchLabel.nextSibling)
     wrap.append(fold)
     function filter(){
       const active=fields.filter(f=>f.value).length
       fold.querySelector('summary').textContent=t('Filters','Filter')+(active?' ('+active+')':'')
       let shown=0,done=0
       for(const c of cards){
         c.dataset.manual=c.querySelector('input').checked?'yes':'no'
         c.hidden=fields.some(f=>f.value&&(f.dataset.k==='pay'?!c.dataset.pay.split(' ').includes(f.value):c.dataset[f.dataset.k]!==f.value))||!(c.textContent+' '+c.dataset.search).toLowerCase().includes(q.value.toLowerCase().trim())
         if(!c.hidden){shown++;if(c.dataset.manual==='yes')done++}
       }
       root.querySelector('.qcount').textContent=shown+' / '+cards.length+t(' quests · Checked ',' Quests · Abgehakt ')+done+(save?' · '+['Running','Succeeded','Failed','Available','Unknown'].map(k=>labels[k]+' '+cards.filter(c=>!c.hidden&&c.dataset.status===labels[k]).length).join(' · '):'')
     }
     wrap.querySelector('button').onclick=()=>{for(const f of [...fields,q])f.value='';filter()}
     root.oninput=filter;filter()
   }else{
     const body=root.querySelector('.qbody')
     const tasks=all('.walk > ol > li')
     // Keep the optional stop attached to the hand-in, including the single-objective view.
     function listHint(){
       const hint=document.createElement('details')
       hint.className='supply-choice'
       const title=document.createElement('summary')
       title.textContent=t('Considering the New Camp? You can make one more stop before giving Diego the list.','Du überlegst, ins Neue Lager zu gehen? Vor der Abgabe bei Diego lohnt sich ein Abstecher.')
       const text=document.createElement('p')
       text.textContent=t('In chapter 1, let Lares change the original list for 10 standing. Give the changed list to Diego and report back to Lares for another 20. You can also give Diego the original and earn standing elsewhere.','Lass Lares in Kapitel 1 die Originalliste ändern. Das bringt 10 Rufpunkte. Gib Diego die geänderte Liste und melde dich für weitere 20 Punkte bei Lares. Du kannst Diego auch das Original geben und den Ruf anderswo sammeln.')
       const a=document.createElement('a')
       a.href=base+by['quest-admission-to-the-new-camp'].route
       a.textContent=t('New Camp admission','Aufnahme im Neuen Lager')
       hint.append(title,text,a)
       return hint
     }
     const handIn=p.slug==='quest-test-of-faith'&&root.querySelector('#step-2')
     if(handIn)handIn.prepend(listHint())
     const choice=root.querySelector('.qpath')
     let refreshHint=()=>{}
     const finish=document.createElement('button')
     finish.type='button'
     finish.className='qconfirm'
     finish.textContent=t('Mark quest complete','Quest abschließen')
     finish.onclick=()=>{
       const box=art.querySelector('.control input[data-save="done.'+p.slug+'"]')
       if(box&&!box.checked)box.click()
     }
     root.querySelector('.walk').append(finish)
     if(chapter){
       const guard=document.createElement('details')
       guard.className='quest-full'
       guard.innerHTML='<summary>'+t('Show full walkthrough and checklist','Ganzen Lösungsweg und Checkliste anzeigen')+'</summary>'
       body.prepend(...all('.qspoiler'))
       body.before(guard);guard.append(body)
       const focus=document.createElement('section')
       focus.className='qfocus'
       focus.id='quest-current'
       const first=body.querySelector('.qfacts > span')?.cloneNode(true)
       if(first){
         first.querySelector('b').textContent=t('Start','Beginn')
         focus.append(first)
       }
       // Keep only chapter, faction and quest type in the infobox.
       root.querySelector('.infobox tr:last-child')?.remove()
       const heading=document.createElement('h3')
       heading.textContent=t('Current objective','Aktuelles Ziel')
       const list=document.createElement('div')
       list.setAttribute('aria-live','polite')
       const notice=document.createElement('p')
       const back=document.createElement('button')
       back.type='button'
       back.textContent=t('Previous objective','Vorheriges Ziel')
       const more=document.createElement('button')
       more.type='button'
       more.textContent=t('Next objective','Nächstes Ziel')
       focus.append(heading,list,notice,back,more,finish)
       guard.before(focus)
       document.querySelector('#navpage').hidden=true
       let current=null
       const done=li=>li.querySelector('input').checked
       const stage=li=>states[li.querySelector('[data-state]').dataset.state]
       const rows=()=>tasks.filter(li=>!li.hidden&&!li.hasAttribute('data-optional'))
       const show=li=>{
         if(!li)return
         current=li
         const group=rows(),index=group.indexOf(li)
         back.hidden=index<=0
         more.hidden=index===group.length-1
         const input=li.querySelector('input')
         const label=document.createElement('label')
         const box=document.createElement('input')
         box.type='checkbox'
         box.checked=input.checked
         box.onchange=()=>{
           input.checked=box.checked
           input.dispatchEvent(new Event('change',{bubbles:true}))
         }
         label.append(box,' ',li.dataset.hint||input.closest('label').textContent.trim())
         list.replaceChildren(label)
         if(li===handIn)list.prepend(listHint())
         for(const opt of tasks.filter(x=>x.hasAttribute('data-optional'))){
           if(index!==0)break
           const option=opt.querySelector('label').cloneNode(true)
           const copy=option.querySelector('input'),original=opt.querySelector('input')
           copy.removeAttribute('data-save')
           copy.checked=original.checked
           copy.onchange=()=>{original.checked=copy.checked;original.dispatchEvent(new Event('change',{bubbles:true}))}
           list.append(option)
         }
       }
       back.onclick=()=>show(rows()[rows().indexOf(current)-1])
       more.onclick=()=>show(rows()[rows().indexOf(current)+1])
       refreshHint=(ev,status)=>{
         const group=rows()
         const next=group.find(li=>!done(li)&&stage(li)==='Running')||group.find(li=>!done(li)&&!['Failed','Succeeded'].includes(stage(li)))
         const changed=ev?.target
         if(!current||current.hidden||changed===choice)show(next||group.at(-1))
         else if(changed?.dataset.save?.startsWith('step.')){
           const visible=list.querySelectorAll('input')
           visible[0].checked=done(current)
           if(visible[1])visible[1].checked=done(tasks.find(li=>li.hasAttribute('data-optional')))
         }
         notice.textContent=status
       }
     }
     const votes=root.querySelector('.qvotes')
     function progress(ev){
       let checked=0,next=null
       const skip=choice?.selectedOptions[0]?.dataset.skip?.split(',')||[]
       if(votes){
         const n=[1,2,3,5,7].filter(i=>root.querySelector('#step-'+i+' input')?.checked).length
         votes.textContent=t('Supporters checked','Markierte Fürsprecher')+' · '+n+' / 4'
       }
       for(const li of tasks){
         li.hidden=skip.includes(li.id.slice(5))
         if(li.hidden)continue
         const done=li.querySelector('input').checked
         li.classList.toggle('qdone',done)
         if(done)checked++
         else if(!next&&states[li.querySelector('[data-state]').dataset.state]==='Running')next=li
       }
       // The full list can contain mutually exclusive objectives.
       const count=choice?.value===''?checked:checked+'/'+tasks.filter(li=>!li.hidden).length
       const status=t('Checked ','Abgehakt ')+count
       root.querySelector('.qcount').textContent=checked?' · '+status:''
       root.querySelector('.qprogress').textContent=status
       const complete=art.querySelector('.control input[data-save="done.'+p.slug+'"]')?.checked??read('done.'+p.slug)
       finish.hidden=complete||!tasks.length||tasks.some(li=>!li.hidden&&!li.hasAttribute('data-optional')&&!li.querySelector('input').checked)
       refreshHint(ev,status)
       root.querySelector('.qactive').innerHTML=next?`<a href="${base+p.route}#${next.id}" data-jump="${next.id.slice(5)}">${t('Next active objective','Nächstes aktives Ziel')}</a>`:''
     }
     root.onchange=progress
     art.addEventListener('change',ev=>{if(ev.target.dataset.save==='done.'+p.slug)progress(ev)})
     progress()
     root.onclick=ev=>{
       const a=ev.target.closest('[data-jump]')
       if(a){ev.preventDefault();const node=root.querySelector('#step-'+a.dataset.jump);if(node?.hidden&&choice){choice.value='';progress()}node?.scrollIntoView({block:'center'});node?.querySelector('input').focus({preventScroll:true})}
     }
   }
 }
 return {page,directory,mount,locations,destinations}
}
if(typeof module!=='undefined')module.exports=questView
