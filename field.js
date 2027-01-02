window.Field=(()=>{
const W=window.WIKI,by=Object.fromEntries(W.pages.map(p=>[p.slug,p]))
const $=(s,r=document)=>r.querySelector(s),all=(s,r=document)=>Array.from(r.querySelectorAll(s))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const de=document.documentElement.lang==='de',prefix=de?'de/':'',route=s=>prefix+(by[s]?.route||'')
const tools=[
 [de?'Durchgänge':'Playthroughs','profiles progress camps profile durchgang spielstände profil','#journeys'],
 [de?'Ausrüstungsplaner':'Equipment planner','equipment planner dressing room wardrobe armor outfit loadout rüstung anprobieren ausrüstung','items/#wardrobe'],
 [de?'Bessere Ausrüstung':'Find upgrades','gear upgrade weapon armor better sword stärkere waffen bessere rüstung','items/#upgrades'],
 [de?'Einkaufsliste':'Shopping list','shopping supply list material quest einkaufsliste bedarf','crafting/#shopping'],
 [de?'Vor dem Kapitelwechsel':'Before leaving a chapter','chapter checklist missable before leaving kapitelwechsel verpassbar','quests/#chapter-checks'],
 [de?'Questkarte':'Quest map','quest objectives active incomplete map aktive ziele questkarte','map.html?objectives=1'],
 [de?'Charakterplaner':'Character build planner','character build planner character builds skill points lp charakterplaner skillung','#build'],
 [de?'Permanente Boni':'Permanent bonuses','permanent bonuses bonus stat potions tränke attributstränke permanente boni','#bonus'],
 [de?'Questfortschritt':'Quest tracker','quest tracker checklist fortschritt','#tracker'],
 [de?'Erfolge':'Achievements','achievement achievements trophies erfolge errungenschaften','#achievements'],
 [de?'Interaktive Karte':'Interactive map','map karte weltkarte interactive map','map.html'],
 [de?'Spielstand einlesen':'Read a save','read a save save savegame spielstand import','#save'],
 [de?'Lesezeichen':'Bookmarks','bookmark bookmarks lesezeichen','#saved'],
 [de?'Herstellungsrechner':'Crafting calculator','craft calculator crafting calculator herstellen rezepte','crafting/'],
 [de?'Lagerbeitritt':'Joining a camp','joining a camp how to join old camp how to join new camp how to join swamp camp lager beitreten','joining-a-camp/'],
 [de?'Spielhilfen':'Player guides','player guides guide tipps ratgeber','guides/']
]
let preview=()=>{};let cursor=-1,ready,grouped=[],full=false
function init(q){
 const r=$('#qres')
 q.addEventListener('keydown',e=>{
  if(r.hidden)return
  const links=all('a[data-hit]',r)
  if(['ArrowDown','ArrowUp'].includes(e.key)&&links.length){
   e.preventDefault();cursor=(cursor+(e.key==='ArrowDown'?1:-1)+links.length)%links.length
   links.forEach((a,i)=>a.classList.toggle('on',i===cursor))
   links[cursor].scrollIntoView({block:'nearest'})
  }else if(e.key==='Enter'&&cursor>=0&&links[cursor]){e.preventDefault();links[cursor].click()}
 },true)
 q.addEventListener('input',()=>{
  cursor=-1
  if(!q.value||ready)return
  const script=document.createElement('script')
  ready=true
  script.src=W.searchFile
  script.onload=()=>{if(q.value&&(!r.hidden||full))q.dispatchEvent(new CustomEvent('input',{detail:'index-ready'}))}
  script.onerror=()=>{ready=false}
  document.head.append(script)
 })
}
// Match the spelling on the page even when a player types "Pruefung" or "Prufung".
const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/ß/g,'ss')
 .replace(/([ao]|(?<!q)u)e/g,'$1').replace(/\bjudgement\b/g,'judgment').replace(/['’]/g,'').replace(/(\d)[., ](?=\d{3}\b)/g,'$1')
 .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const localName=p=>p.npcTitleDe||window.DE?.[p.title]||p.de||p.title
const aliases={
 quests:['Quest guide','Questhilfe','Quest walkthroughs','Questlösungen'],
 items:['Item database','Gegenstandsdatenbank'],
 'item-lockpick':['Lockpicks','Lock picks','Lock pick','Dietriche','Dietrichen'],
 'item-shadow-s-dress':['Shadow Armor','Shadow Armour','Schattenrüstung'],
 'item-arrow':['Arrows','Pfeile','Pfeilen'],
 'item-bolt':['Bolts'],
 'item-torch':['Torches','Fackeln'],
 'item-apple':['Apples','Äpfel','Äpfeln'],
 'item-pickaxe':['Pickaxes','Spitzhacken'],
 'item-ore-nugget':['Ore nuggets'],
 'quest-the-templars-blade':['Templer Klinge'],
 missable:['Verpassbare Quests'],
 'joining-a-camp':['Compare camps','Lager vergleichen'],
 'quest-bugs':['Stuck on a quest','Quest hängt']
}
const filler=new Set(fold('a an the of to in on at for and or how do does i is it my what where who whom can with you your get find me about which when why are be there asks ask want wants der die das ein eine nach zu im am und oder wie was wer wo von ich mir du den dem des ist es kann man mein warum wieso will verlangt').split(' '))
let namesIndex,stepsIndex
function excerpt(text,words){
 if(text.length<=165)return text
 const sentences=text.split(/(?<=[.!?])\s+/)
 const count=s=>words.reduce((n,w)=>n+(fold(s).includes(w)?(/^\d+$/.test(w)?3:1):0),0)
 const line=sentences.sort((a,b)=>count(b)-count(a))[0].trim()
 if(line.length<=165)return line
 const focus=words.find(w=>/^\d+$/.test(w))||words[0]
 const start=Math.max(0,fold(line).indexOf(focus)-60)
 return (start?'…':'')+line.slice(start,start+160).trim()+(line.length>start+160?'…':'')
}
function relevant(raw,chapter){
 const needle=fold(raw),matches=[]
 if(!needle)return matches
 namesIndex??=W.pages.map(p=>{
   const names=[p.title,p.de,localName(p),...(aliases[p.slug]||[])]
   if(p.parent==='quests')names.push(p.title.replace(/['’]s\b/g,''))
   return [p,[...new Set(names.filter(Boolean).map(fold))]]
 })
 if(window.WikiAnswers)matches.push(...window.WikiAnswers.lookup(needle,chapter,namesIndex,fold,raw))
 for(const [p,names] of namesIndex){
   if(chapter&&+p.info.Chapter>chapter||!names.some(n=>n.includes(needle)))continue
   const exact=names.includes(needle),prefixMatch=names.some(n=>n.startsWith(needle+' '))
   const parent=by[p.parent]
   const sub=p.parent==='quests'&&p.dist?p.dist[+de]:parent?(de?localName(parent):parent.title):de?'Übersicht':'Overview'
   matches.push({slug:p.slug,label:de?localName(p):p.title,sub,priority:exact?0:prefixMatch?1:3})
 }
 if(!window.questSearch)return matches
 const words=needle.split(' ').filter(x=>!filler.has(x))
 if(!words.length||words.length===1&&words[0].length<5)return matches
 // One match per guide. Prefer a numbered step to an incidental page mention.
 stepsIndex??=Object.entries(window.questSearch).map(([slug,rows])=>[slug,rows.map(([go,en,ger])=>({
   go, text:de?ger:en, both:[fold(en),fold(ger)]
 }))])
 for(const [slug,rows] of stepsIndex){
   const p=by[slug]
   if(!p||chapter&&+p.info.Chapter>chapter)continue
   const row=rows.find(x=>x.both.some(line=>words.every(w=>/^\d+$/.test(w)?(' '+line+' ').includes(' '+w+' '):line.includes(w))))
   if(!row)continue
   const part=row.go.startsWith('guide-step-')?(de?'Schritt ':'Step ')+row.go.slice(11)
    :row.go.startsWith('step-')?(de?'Hinweis zum Ziel':'Objective warning')
    :row.go==='quest-warning'?(de?'Warnung':'Warning')
    :row.go==='quest-goal'?(de?'Aufgabe':'Goal'):(de?'Hilfe zur Quest':'Quest help')
   const sub=chapter?(de?'Quest · Details ausgeblendet':'Quest · Details hidden'):part+' · '+excerpt(row.text,words)
   matches.push({slug,label:de?localName(p):p.title,sub,go:chapter?'':row.go,priority:words.length>1?2:5,guide:true})
 }
 return matches
}
function rank(raw,hits,category){
 const v=raw.toLowerCase(),matches=category?[]:tools.filter(([label,keys])=>v.length>=2&&((' '+label.toLowerCase()+' '+keys).includes(' '+v))).map(([label,_,target])=>({slug:'main',label,sub:de?'Spielhilfen':'Player tools',target:target.startsWith('map.html')?target+(de?(target.includes('?')?'&':'?')+'lang=de':''):prefix+target}))
 if(/lockpicking|schlösser knacken/.test(v)&&!category){
   if(!hits.some(h=>h.lesson))matches.push({slug:'teachers',label:de?'Schlösser knacken lernen':'Lockpicking lessons',sub:de?'Talente':'Skills',target:route('teachers')+'?skill='+(de?'Schl%C3%B6sser%20knacken':'lockpicking')})
   matches.push({slug:'main',label:de?'Lehrer für Schlösser knacken auf der Karte':'Lockpicking teachers on map',sub:de?'Karte':'Map',target:'map.html?pin=fingers&pin=wedge'+(de?'&lang=de':'')})
 }
 const score=h=>{
   const p=by[h.slug],terms=[p.title,p.de].filter(Boolean).map(x=>x.toLowerCase())
   if(h.priority!==undefined)return h.priority
   if(h.go)return 8
   if(terms.includes(v))return 0
   if(terms.some(x=>x.startsWith(v+' ')))return 1
   if(terms.some(x=>x.split(/[^a-zäöüß0-9]+/).includes(v)))return 2
   if(terms.some(x=>x.startsWith(v)))return 3
   return terms.some(x=>x.includes(v))?4:6
 }
 hits.sort((a,b)=>score(a)-score(b)||(a.priority===1&&b.priority===1?a.label.length-b.label.length:0))
 const exact=hits.filter(h=>h.quick||h.priority===0||by[h.slug].title.toLowerCase()===v&&!h.go)
 grouped=[...exact,...matches,...hits.filter(h=>!exact.includes(h))]
 return grouped.slice(0,15)
}
function results(r,hits,raw){
 const progress=window.ItemPage?.get()
 const status=h=>window.RunStore?.status(by[h.slug],progress)||''
 const target=h=>h.target||route(h.slug)+(h.go?'#'+h.go:'')
 all('a[data-hit]',r).forEach((a,i)=>{
   a.href=target(hits[i])
   const label=status(hits[i])
   if(label)a.querySelector('small')?.append(' · '+label)
 })
 const allLabel=de?'Alle Ergebnisse':'View all results'
 // A fragment stays in the browser when the search page loads.
 r.insertAdjacentHTML('beforeend','<li><a data-all-results href="'+route('search')+'#q='+encodeURIComponent(raw)+'">'+allLabel+'</a></li>')
 const panel=$('#grouped')
 if(full&&panel){
  const groups=new Map()
  for(const h of grouped){
   const parent=by[by[h.slug].parent]
   const group=h.quick?(de?'Direkte Antwort':'Quick answer'):h.target?h.sub:parent?(de?localName(parent):parent.title):(de?'Ratgeber und Übersichten':'Guides and indexes')
   if(!groups.has(group))groups.set(group,[])
   groups.get(group).push(h)
  }
  const empty=de?'Keine Treffer. Versuche es mit weniger Wörtern oder prüfe die Kapitelauswahl.':'No matches. Try fewer words or check your chapter limit.'
  panel.innerHTML=`<h2>${esc(raw)}</h2>`+($('.answer',r)?.innerHTML||'')+([...groups].map(([label,rows])=>`<h3>${esc(label)}</h3>${rows.map(h=>`<div><a href="${esc(target(h))}">${esc(h.label)}</a> · ${esc([h.sub,status(h)].filter(Boolean).join(' · '))}</div>`).join('')}`).join('')||empty)
  r.hidden=true
 }
}
function planner(root,skills,read,store,calc){
 const build=$('#build',root), boxes=all('[data-save]',build)
 const list=W.pages.filter(p=>p.parent==='items'), attrs=['Strength','Dexterity','Magic Circle']
 const attr=(name,i)=>`<label>${name} <input data-base="${i}" min="0" max="${i===2?6:100}" type="number" value="${read('base'+i,0)}"></label>`
 $('.tool-hint',build).insertAdjacentHTML('afterend',` <h3>Current attributes</h3><div class="bar">${attrs.map(attr).join('')}<label>Max mana <input type="number" data-base="3" min="0" max="100" value="${read('base3',0)}"></label>
 <select id="guild" aria-label="Faction"><option>No faction</option><option>Old Camp</option><option>New Camp</option><option>Swamp Camp</option></select></div>`)
 $('#budget').insertAdjacentHTML('afterend','<h3>'+(de?'Welche Waffen kann ich benutzen?':'Which weapons can I use?')+'</h3><section id="options"></section><details><summary>Equipment and total protection</summary><div id="gear" class="bar"></div><output id="protection"></output></details><h3 id="lessons-title">Lessons</h3>')
 const note=de?'Wähle auch die früheren Stufen der Talente aus. Der Planer zählt die Kosten aller markierten Stufen zusammen.':'Include earlier skill ranks too. The planner adds up the cost of every rank you tick.'
 $('#gear',build).closest('details').insertAdjacentHTML('afterend','<h3>'+(de?'Charakterplan speichern oder laden':'Save or load a character plan')+'</h3><p>'+(de?'Hier kannst du deinen Plan als JSON-Datei speichern oder laden. Für einen Spielstand aus dem Spiel wähle Spielstand einlesen.':'Export saves your plan as a JSON file. Import opens a plan you exported. To check a game save, use Read a save.')+'</p><div class="bar"><input id="profile" placeholder="Build name" maxlength="60" aria-label="Build name"><button id="savebuild">Save build</button><select id="profiles" aria-label="Saved builds"></select><button id="loadbuild">Load</button><button id="sharebuild">Copy build link</button><button id="exportbuild">Export</button><label>Import <input id="importbuild" type="file" accept=".json"></label><output id="message"></output></div>')
 $('#lessons-title',build).insertAdjacentHTML('afterend','<p>'+note+'</p>')
 const guild=$('#guild');guild.selectedIndex=read('guild',0)
 const slots=['Armor','Rings and amulets','Rings and amulets','Rings and amulets']
 $('#gear').innerHTML=slots.map((cat,i)=>`<select aria-label="${['Armor','Ring one','Ring two','Amulet'][i]}" data-slot="${i}"><option value="">${['Armor','Ring one','Ring two','Amulet'][i]}</option>${list.filter(p=>p.info.Category===cat&&(!i||(p.slot===(i===3?'Item_Amulet':'Item_Ring')))).map(p=>`<option value="${p.slug}">${esc(p.title)}</option>`).join('')}</select>`).join('')
 const gear=all('[data-slot]',build)
 gear.forEach((x,i)=>x.value=read('slot'+i,''))
 const inputs=all('input[type=number]',build)
 const circles=skills.map(([name],i)=>name.includes('Circle of Magic')?i:-1).filter(i=>i>=0)
 boxes.forEach((el,i)=>{
  const [name,,who]=skills[i]
  const teacher=document.createElement('small')
  teacher.className='lesson'
  teacher.textContent=who.replace(/<br>/g,' / ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1')
  el.parentElement.after(teacher)
  el.addEventListener('change',()=>{
   const rank=circles.indexOf(i)
   const paired=skills.findIndex(([n])=>n===name.replace(el.checked?'(Master)':'(Trained)',el.checked?'(Trained)':'(Master)'))
   const others=rank>=0?(el.checked?circles.slice(+inputs[2].value,rank):circles.slice(rank+1)):[paired]
   for(const j of others)if(j>=0){boxes[j].checked=el.checked;store(boxes[j].dataset.save,el.checked)}
  })
 })
 function refresh(){
  inputs.forEach((x,i)=>{x.value=Math.min(+x.max,Math.max(0,Math.floor(+x.value)));if(i<4)store('base'+i,+x.value)})
  const [str,dex,magic,mana,lv,addS,addD,addM]=inputs.map(x=>+x.value)
  for(const [x,base] of [[inputs[5],str],[inputs[6],dex],[inputs[7],mana]])x.value=Math.min(+x.value,100-base)
  store('guild',guild.selectedIndex)
  const totals={}
  gear.forEach((x,i)=>{
   store('slot'+i,x.value)
   for(const m of (by[x.value]?.info.Protection||'').matchAll(/(\w+) (\d+)/g))totals[m[1]]=(totals[m[1]]||0)+Number(m[2])
  })
  $('#protection').textContent=Object.entries(totals).map(([k,v])=>k+' '+v).join(' · ')||'No protection selected'
  const weapons=list.filter(p=>p.info.Damage&&/weapons|bows/i.test(p.info.Category)).sort((a,b)=>parseInt(b.info.Damage.match(/\d+/)?.[0]||0)-parseInt(a.info.Damage.match(/\d+/)?.[0]||0))
  function gap(p,planned){
   const req=p.info.Requires||''
   if(!req)return 0
   const have=req.startsWith('Strength')?str+(planned?+inputs[5].value:0):dex+(planned?+inputs[6].value:0)
   return Number(req.match(/\d+/)?.[0]||0)-have
  }
  const links=arr=>arr.map(x=>`<a href="${route(x.slug)}">${esc(x.title)} (${esc(x.info.Damage)})</a>`).join(' · ')||'None'
  const lp=lv*10-inputs.slice(5).reduce((a,b)=>a+Number(b.value),0)-skills.reduce((v,row,i)=>v+(boxes[i].checked?parseInt(row[1]):0),0)
  $('#options').innerHTML=`<details><summary>Usable now by attribute</summary>${links(weapons.filter(p=>gap(p,false)<=0))}</details>
  <details><summary>Within the planned build</summary>${links(weapons.filter(p=>gap(p,true)<=0))}</details>
  <details><summary>Within one more level</summary>${links(weapons.filter(p=>gap(p,true)>0&&gap(p,true)<=lp+10&&+p.info.Requires.match(/\d+/)[0]<=100))}</details>
  <p>${lp<0?(de?'Genug LP ab Stufe ':'Enough LP at level ')+Math.ceil(lv-lp/10):(lp+10)+(de?' LP auf der nächsten Stufe übrig':' LP left at the next level')} · <a href="${prefix}#bonus">Permanent bonuses</a></p>`
  all('.lesson',build).forEach(el=>{
    const restrictions=el.textContent.split(' / ')
    const allowed={'Old Camp':/Old Camp|Guards|Fire Mages|Shadows/,'New Camp':/New Camp|Mercenar|Water Mages|Bandits/,'Swamp Camp':/Swamp Camp|Templars|Novices/}
    const campOnly=restrictions.every(s=>/(?:Camp members|Guards|Fire Mages|Water Mages|Mercenaries|Templars|Novices) only/.test(s)&&!allowed[guild.value]?.test(s))
    el.classList.toggle('blocked',campOnly)
    el.parentElement.title=campOnly?'Other camp required':el.textContent
  })
  calc()
 }
 function snapshot(){return {v:1,values:inputs.map(x=>+x.value),guild:guild.selectedIndex,gear:gear.map(x=>x.value),lessons:boxes.map(x=>x.checked)}}
 function apply(data){
   if(data?.v!==1||!Array.isArray(data.values)||data.values.length!==inputs.length||!data.values.every(Number.isFinite)||!Array.isArray(data.lessons)||data.lessons.length!==boxes.length||!data.lessons.every(x=>typeof x==='boolean')||!Array.isArray(data.gear)||!Number.isInteger(data.guild)||data.guild<0||data.guild>3)throw Error('Invalid build')
   inputs.forEach((x,i)=>x.value=data.values[i])
   gear.forEach((x,i)=>x.value=data.gear[i]||'')
   boxes.forEach((x,i)=>{x.checked=data.lessons[i];store(x.dataset.save,x.checked)})
   guild.selectedIndex=data.guild;refresh()
 }
 const rawProfiles=read('profiles',[])
 const profiles=new Map(Array.isArray(rawProfiles)?rawProfiles.filter(e=>Array.isArray(e)&&typeof e[0]==='string'&&e[1]&&typeof e[1]==='object'):[]),message=$('#message')
 const populate=()=>$('#profiles').replaceChildren(...Array.from(profiles.keys(),s=>new Option(s,s)))
 populate()
 $('#savebuild').onclick=()=>{const name=$('#profile').value.trim()||'Build '+(profiles.size+1);profiles.set(name,snapshot());store('profiles',[...profiles]);populate();$('#profiles').value=name;message.textContent='Saved '+name}
 $('#loadbuild').onclick=()=>{if(profiles.size)apply(profiles.get($('#profiles').value))}
 $('#exportbuild').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot())],{type:'application/json'}));a.download='gothic-build.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 $('#importbuild').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>30000)throw Error();apply(JSON.parse(await f.text()));message.textContent='Imported'}catch{message.textContent='Invalid build file'}}
 $('#sharebuild').onclick=async()=>{const uri=new URL(prefix+'?plan='+encodeURIComponent(btoa(JSON.stringify(snapshot())))+'#build',document.baseURI);try{await navigator.clipboard.writeText(uri.href);message.textContent='Link copied'}catch{prompt('Build link',uri.href)}}
 const plan=new URLSearchParams(location.search).get('plan')
 if(plan){const b=document.createElement('button');b.textContent='Apply shared build';b.onclick=()=>{try{if(plan.length>40000)throw Error();apply(JSON.parse(atob(plan)));b.remove()}catch{message.textContent='Invalid link'}};message.after(b)}
 preview=(stats,guilds)=>{
  const panel=$('#savebox')
  const s=stats.Strength??0,d=stats.Dexterity??0,lp=stats.SkillPoints??0
  const permitted=items=>items.filter(p=>{
    const v=p.info.Requires||''
    if(!v)return true
    const req=Number(v.match(/\d+/)?.[0]||0)
    return v.startsWith('Strength')?s>=req:v.startsWith('Dexterity')&&d>=req
  })
  $('#preview')?.remove()
  const items=permitted(list.filter(p=>p.info.Damage&&/weapons|bows/i.test(p.info.Category)))
  const preview=document.createElement('details')
  preview.id='preview';preview.open=true
  preview.innerHTML=`<summary>${de?'Vorschau des Spielstands':'Save preview'} · ${stats.Level} · ${lp} LP</summary><p>${de?'Waffen nach Grundwerten. Gespeicherte Pläne bleiben unverändert.':'Weapons by base attributes. Saved plans are unchanged.'}</p>${items.map(p=>`<a href="${route(p.slug)}">${esc(de?window.DE[p.title]||p.title:p.title)}</a>`).join(' · ')}`
  build.insertBefore(preview,build.querySelector(':scope > summary').nextSibling)
  build.open=true;preview.scrollIntoView()
  panel.querySelector('input').addEventListener('change',()=>preview.remove(),{once:true})
 }
 build.addEventListener('change',refresh)
 refresh()
}

function decorate(p,art,chapter){
 const s=p.slug
 art.dataset.type=p.parent||s
 art.dataset.camp=p.info.Camp||''
 const params=new URLSearchParams(location.search)
 if(p.parent&&by[p.parent])$('#pfrom').innerHTML=`<a href="${prefix||'./'}">G1R Wiki</a> / <a href="${route(p.parent)}">${esc(by[p.parent].title)}</a> / ${chapter&&+p.info.Chapter>chapter?'Later quest':esc(p.title)}`
 if(s==='main'){
  $('.shortcuts').insertAdjacentHTML('beforeend',`<a href="${route('guides')}">Player guides</a><a href="${prefix}#save">Read a save</a>`)
  $('#tools').insertAdjacentHTML('beforeend','<details id="save"><summary>Read a save</summary><section id="savebox"></section></details>')
  window.SaveReader?.mount($('#savebox'),W)
  all('#achievements label').forEach(l=>{
    const goal=document.createElement('span')
    goal.setAttribute('data-original','')
    goal.textContent=' · '+W.goals[$('input',l).dataset.save]
    l.append(goal)
  })
 }
 if(s==='search'){
  art.insertAdjacentHTML('beforeend','<section id="grouped"></section>')
  const q=$('#q')
  function showQuery(){
   const query=new URLSearchParams(location.hash.slice(1)).get('q')||params.get('q')
   if(!query){full=false;$('#grouped').replaceChildren();return}
   q.value=query
   full=true
   q.dispatchEvent(new CustomEvent('input',{detail:'full-results'}))
  }
  q.addEventListener('focus',()=>full=false)
  window.addEventListener('hashchange',showQuery)
  $('#qres').addEventListener('click',ev=>{
   const a=ev.target.closest('a[data-all-results]')
   if(a&&a.href===location.href){ev.preventDefault();showQuery()}
  })
  showQuery()
 }
 if(s==='teachers'&&params.get('skill')){
  const q=$('#teacher');q.value=params.get('skill');q.dispatchEvent(new Event('input'))
  const found=$('tbody tr:not([hidden])',art)?.closest('table')
  if(found)found.id||='lesson-matches'
 }
 if(s==='items'){
  const label=()=>all('#rows tr',art).forEach(row=>Array.from(row.cells).forEach((el,i)=>el.dataset.label=(de?['Vergleich','Gegenstand','Schaden','Voraussetzung','Wert','Gewicht']:['Compare','Item','Damage','Requires','Value','Weight'])[i]))
  label()
  new MutationObserver(label).observe($('#rows'),{childList:true})
 }
 const box=$('.infobox',art)
 if(box){
  if(p.info.Camp&&p.parent==='characters'){
   const path={'Old Camp':'M4 3H28V17L16 30 4 17Z M16 4V27M5 13H27','New Camp':'M3 25L16 4 29 25Z M9 25L16 15 23 25','Swamp Camp':'M16 29V11M16 22Q2 19 4 6Q15 7 16 22M16 22Q30 19 28 6Q17 7 16 22'}
   if(path[p.info.Camp])box.insertAdjacentHTML('afterbegin',`<div class="crest"><svg width="32" height="32" viewBox="0 0 32 32"><path d="${path[p.info.Camp]}" fill="none" stroke="currentColor" stroke-width="2"/></svg>${esc(p.info.Camp)}</div>`)
  }
  if(p.info.Protection||p.info.Damage){
   const vals=[...(p.info.Protection||p.info.Damage).matchAll(/(\w+) (\d+)/g)]
   box.insertAdjacentHTML('beforeend',vals.map(([,k,n])=>`<div class="stat">${k}<meter min="0" max="${Math.max(150,+n)}" value="${n}"></meter>${n}</div>`).join(''))
  }
  if(p.pins&&p.parent!=='bestiary'){
   box.insertAdjacentHTML('beforeend',`<a class="minimap" href="map.html?pin=${s}"><img loading="lazy" src="img/worldmap.webp" alt="Show on map">${(W.coords||[]).map(([x,y])=>`<i style="left:${x*100}%;top:${y*100}%"></i>`).join('')}</a>`)
  }
 }
 if(s==='teachers'){
  const filter=$('#teacher')
  if(filter){
   const current=filter.oninput
   filter.oninput=e=>{
    current(e)
    all('.table-wrap',art).forEach(w=>w.hidden=!w.querySelector('tbody tr:not([hidden])'))
    all('h2,h3',art).forEach(h=>{
     if(!filter.value){h.hidden=false;return}
     let node=h.nextElementSibling,found=false
     while(node&&!node.matches(h.matches('h2')?'h2':'h2,h3')){
      if(node.matches('.table-wrap:not([hidden])'))found=true
      node=node.nextElementSibling
     }
     h.hidden=!found
    })
   }
   if(filter.value)filter.dispatchEvent(new Event('input'))
  }
 }
 if(chapter){
  all('.walk a, .lesson',art).forEach(el=>{
    if(el.classList.contains('lesson')&&/chapter [2-6]/i.test(el.textContent))el.hidden=true
  })
  if(p.parent==='quests'&&p.info.Chapter>chapter)$('#pfrom').textContent='Later quest'
 }
 if(de){
  if(window.DE[p.title]&&s!=='main'&&!(chapter&&+p.info.Chapter>chapter)){
   $('#ptitle').textContent=window.DE[p.title]
   if(p.parent)$('#pfrom').lastChild.textContent=' / '+window.DE[p.title]
  }
  if(p.npcTitleDe){
   $('#ptitle').textContent=p.npcTitleDe
   $('#ptitle').setAttribute('data-original','')
   $('#pfrom').lastChild.textContent=' / '+p.npcTitleDe
  }
  translate(document.body)
  if(p.npcTitleDe)$('#pfrom').lastChild.textContent=' / '+p.npcTitleDe
  const watch=new MutationObserver(changes=>{
    for(const c of changes)for(const el of c.addedNodes)if(el.nodeType===1)translate(el)
  })
  for(const el of [$('#qres'),$('#rows'),$('#compare'),$('#grouped'),$('#options')])if(el)watch.observe(el,{childList:true})
 }
}
function translate(root){
 const dict=window.DE||{}
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 let n
 while(n=walker.nextNode()){
  if(n.parentElement.closest('script,style,pre,code,[data-original]'))continue
  const t=n.data.trim()
  if(!t||!/[A-Za-z]/.test(t))continue
  if(n.parentElement.tagName==='OPTION'&&!n.parentElement.hasAttribute('value'))n.parentElement.value=n.parentElement.value
  let value=Object.hasOwn(dict,t)?dict[t]:t
  if(value===t){
   value=t.replace(/^Map \(/,'Karte (').replace(/ on map$/,' auf der Karte').replace(/^Start with$/,'Beginne bei').replace('These are possible objectives. Some paths exclude others.','Dies sind mögliche Ziele. Manche Wege schließen sich gegenseitig aus.').replace(/^Sold by chapter /,'Erhältlich ab Kapitel ').replace('No recorded next step','Kein weiterer Schritt verzeichnet').replace('Journal total:','Tagebuch insgesamt:').replace('Quest completion:','Questabschluss:').replace('Mutually exclusive steps may reduce this.','Bei alternativen Zielen kann die Summe niedriger ausfallen.').replace(/\b(Strength|Dexterity|Magic Circle|Max Mana|Edge|Blunt|Point|Trained|Master|Lockpicking|Crossbow|Bow|One Handed|Two Handed)\b/g,k=>dict[k]||k).replace(/\bore\b/g,'Erz')
  }
  if(value!==t)n.data=n.data.replace(t,()=>value)
 }
 for(const a of all('a[href]',root)){
  if(a.origin!==location.origin||!a.href.startsWith(document.baseURI)||a.dataset.go)continue
  const tail=a.href.slice(document.baseURI.length)
  if(tail.startsWith('map.html')||tail.startsWith('viewer/')){const u=new URL(a.href);u.searchParams.set('lang','de');a.href=u.href;continue}
  if(tail.startsWith('save-reader-'))continue
  if(!tail.startsWith('de/')&&!tail.startsWith('en/')&&!a.classList.contains('language'))a.href='de/'+tail
 }
 for(const e of all('[placeholder]',root))if(dict[e.placeholder])e.placeholder=dict[e.placeholder]
}
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register(new URL('offline.js',document.baseURI)).catch(()=>{})
return {init,relevant,rank,results,planner,decorate,preview:(...args)=>preview(...args)}
})()
