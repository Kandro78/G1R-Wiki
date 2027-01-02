window.Player=(()=>{
const {pages,achievements}=window.WIKI, by=Object.fromEntries(pages.map(p=>[p.slug,p]))
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const url=s=>(document.documentElement.lang==='de'?'de/':'')+(by[s]?.route||'')||'./', link=(s,t)=>`<a href="${url(s)}">${esc(t||by[s].title)}</a>`
const pins=ss=>'map.html?'+ss.map(s=>'pin='+encodeURIComponent(s)).join('&')
const mapLink=p=>{const de=document.documentElement.lang==='de';return p?.pins?`<a href="${pins([p.slug])}${de?'&lang=de':''}">${de?'Karte':'Map'} (${p.pins})</a>`:''}
const store=(k,v)=>{try{(window.RunStore?.local || localStorage).setItem('g1r.'+k,JSON.stringify(v))}catch{$('#storageWarning')?.remove();document.body.insertAdjacentHTML('afterbegin','<div id="storageWarning">Browser storage unavailable. Changes cannot be saved.</div>')}}
const read=(k,d=false)=>{try{return JSON.parse((window.RunStore?.local || localStorage).getItem('g1r.'+k))??d}catch{return d}}
const check=(k,t)=>`<label><input type="checkbox" data-save="${esc(k)}" ${read(k)?'checked':''}> ${esc(t)}</label>`
const chapter=read('safe',false)?1:read('chapter',0), later=p=>chapter && Number(p?.info.Chapter)>chapter
const select=(id,opts,label)=>`<select id="${id}" aria-label="${label}">${opts.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`
const extra=(r,html)=>r.insertAdjacentHTML('afterbegin',html)
const names={schwert:'sword',bogen:'bow',armbrust:'crossbow',erz:'ore',heiltrank:'healing',einhänder:'one handed',zweihänder:'two handed',schlösser:'lockpicking',schlossknacken:'lockpicking','schlösser knacken':'lockpicking','altes lager':'old camp','neues lager':'new camp',sumpflager:'swamp camp',stärke:'strength',geschick:'dexterity',lehrer:'teachers',waffen:'weapons',rüstung:'armor',tränke:'potions',karte:'map'}
const translate=s=>Object.hasOwn(names,s.toLowerCase())?names[s.toLowerCase()]:s
const skills=(window.WIKI.lessons||by.teachers.md).split('\n').filter(l=>l.startsWith('| ')&&/\d+ LP/.test(l)).map(l=>l.split('|').slice(1,4).map(x=>x.trim()))
let category='',q
function init(input){
 q=input
 Field.init(q)
 document.addEventListener('change',e=>{
   const k=e.target.dataset.save
   if(k){store(k,e.target.checked);counts()}
 })
 q.onfocus=()=>{if(!q.value)q.dispatchEvent(new Event('input'))}
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-query]')
   if(b){q.focus();q.value=b.dataset.query;q.dispatchEvent(new Event('input'))}
 })
}
function pick(h,raw){
 if(!h)return
 $('#qres').hidden=true
 if(raw.trim())store('recent',[raw,...read('recent',[]).filter(s=>s!==raw)].slice(0,6))
 if(h.target){location.assign(h.target);return}
 if(h.guide&&h.go&&!chapter&&h.slug===$('[name=wiki-page]')?.content){
   const section=document.getElementById(h.go)
   if(section){
     window.ArticleTabs?.reveal(section)
     for(let group=section.closest('details');group;group=group.parentElement.closest('details'))group.open=true
     section.scrollIntoView({block:'center'})
   }
 }
 location.assign(url(h.slug)+(h.go?'#'+encodeURIComponent(h.go):''))
}
function near(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1)return false
 let i=0
 while(i<a.length&&a[i]===b[i])i++
 return a.slice(i+1)===b.slice(i+1)||a.slice(i)===b.slice(i+1)||a.slice(i+1)===b.slice(i)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)
}
function results(raw,hits,r){
 const v=translate(raw).toLowerCase()
 const de=document.documentElement.lang==='de'
 if(!v){
   category=''
   const recRaw=read('recent',[]),rec=Array.isArray(recRaw)?recRaw.filter(s=>typeof s==='string'):[]
   r.innerHTML=rec.map(s=>`<li><button data-query="${esc(s)}">${esc(s)}</button></li>`).join('')
   r.hidden=!rec.length;return []
 }
 const matchesCategory=p=>p.parent===category||category==='guides'&&(p.nav==='Guides'||['crafting','spells'].includes(p.slug))||category==='recipes'&&p.crafted||category==='teachers'&&p.isTeacher||category==='spells'&&['Runes','Scrolls'].includes(p.info.Category)||category==='equipment'&&p.isGear
 const aliases=pages.filter(p=>near(v,p.title.toLowerCase())).map(p=>({slug:p.slug,label:p.title,sub:p.de||p.parent||'Guide'}))
 const extraHits=Field.relevant(raw,chapter)
 const matchedSteps=new Set(extraHits.filter(h=>h.guide).map(h=>h.slug))
 const seen=new Set()
 hits=[...extraHits,...hits,...aliases].filter(h=>{
   const p=by[h.slug],k=h.slug+'#'+(h.go||'')
   if(matchedSteps.has(h.slug)&&!h.guide&&h.priority===undefined)return false
   if(later(p)||chapter&&h.go&&/spoiler|vision/i.test(h.label)||chapter&&p.parent==='locations'&&h.priority===undefined&&!p.title.toLowerCase().includes(v)&&!p.de.toLowerCase().includes(v)||chapter&&p.parent==='story'&&h.go||chapter&&h.go&&/chapter [1-6]/i.test(h.label)&&+h.label.match(/chapter (\d)/i)[1]>chapter||category&&!matchesCategory(p)&&!(category==='teachers'&&h.lesson)&&!(category==='equipment'&&h.slug==='items'&&h.quick)||seen.has(k))return false
   seen.add(k);return true
 })
 hits=Field.rank(raw,hits,category)
 const skill=!de&&!chapter&&!hits.some(h=>h.quick||h.priority===0)&&v.length>=3&&skills.find(row=>v.includes(row[0].split(' (')[0].toLowerCase()))
 const answer=skill&&!category?`<li class="answer">${link('teachers',skill[0]+' · '+skill[1])}${esc(skill[2].replace(/<br>/g,' / ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'))}</li>`:''
 const cats=['','items','characters','quests','locations','bestiary','guides','recipes','teachers','spells','equipment']
 const labels=de?['Alle Ergebnisse','Gegenstände','Charaktere','Quests','Orte','Bestiarium','Spielhilfen','Rezepte','Lehrer','Zauber','Ausrüstung']
   :['All results','Items','Characters','Quests','Locations','Bestiary','Guides','Recipes','Teachers','Spells','Equipment']
 const picker='<select data-original id="category" aria-label="'+(de?'Suchkategorie':'Search category')+'">'+cats.map((key,i)=>'<option value="'+key+'">'+labels[i]+'</option>').join('')+'</select>'
 const noHits=de?'Keine Treffer. Versuche es mit weniger Wörtern oder einer anderen Kategorie.':'No matches. Try fewer words or another category.'
 r.innerHTML='<li>'+picker+'</li>'+answer+(hits.map((h,i)=>{
  const p=by[h.slug]
  return `<li class="hit${h.quick?' quick-hit':''}"><a href="${url(h.slug)}" data-hit="${i}"${h.quick?' data-original':''}>${p.icon?`<img src="${p.icon}" alt="">`:''}${esc(h.label)}<small>${esc(!h.quick&&p?.parent==='items'&&p.dist?.[+de]||h.sub)}</small></a>${h.quick&&(chapter||h.target.endsWith('#item-sale'))?'':mapLink(p)}</li>`
 }).join('')||'<li role="status">'+noHits+'</li>')
 const cat=$('#category',r);cat.value=category||cats[0]
 cat.onchange=()=>{category=cat.selectedIndex?cat.value:'';q.dispatchEvent(new Event('input'));q.focus()}
 r.hidden=false;Field.results(r,hits,raw);return hits
}
function counts(){
 $$('[data-count]').forEach(n=>{
   const boxes=$$('input[data-save]',n.closest('details'))
   n.textContent=boxes.filter(b=>b.checked).length+' / '+boxes.length
 })
}
const quests=pages.filter(p=>p.parent==='quests'),items=pages.filter(p=>p.parent==='items')
function tools(root){
 const de=document.documentElement.lang==='de'
 const bonus=items.filter(p=>/^(Dexterity|Strength|MaxHeal|Max Health|Max Mana) \+\d+/.test(p.info.Effect||''))
 const saved=pages.filter(p=>read('star.'+p.slug)&&!later(p))
 const t=(en,ger)=>de?ger:en
 const title=p=>{
  const name=de?(window.DE?.[p.title]||p.title):p.title
  const camp=p.info.Camp
  return p.dist?.[Number(de)]&&camp?name+' ('+(de?window.DE?.[camp]||camp:camp)+')':name
 }
 const group=(id,heading,tip,body)=>'<details id="'+id+'"><summary>'+heading+' <output data-count></output></summary><p class="tool-hint">'+tip+'</p>'+body+'</details>'
 const byChapter=new Map()
 for(const p of quests.filter(p=>!later(p))){
  const ch=Number(p.info.Chapter)
  if(!byChapter.has(ch))byChapter.set(ch,[])
  byChapter.get(ch).push(p)
 }
 const questGroups=[...byChapter].sort(([a],[b])=>a-b).map(([ch,list])=>{
  const rows=list.sort((a,b)=>title(a).localeCompare(title(b),de?'de':'en')).map(p=>{
   const key='done.'+p.slug
   const label=t('Completed','Abgeschlossen')+' · '+title(p)
   return '<div class="tracked-quest"><input type="checkbox" data-save="'+esc(key)+'" aria-label="'+esc(label)+'" '+(read(key)?'checked':'')+'>'+link(p.slug,title(p))+'</div>'
  })
  return '<section class="quest-chapter"><h3>'+t('Chapter ','Kapitel ')+ch+'</h3><div>'+rows.join('')+'</div></section>'
 }).join('')
 const finder='<label class="find-quest">'+t('Find a quest','Quest suchen')+' <input id="find-tracked" type="search" autocomplete="off"></label><p id="no-tracked" role="status" hidden>'+t('No matching quests. Try a shorter name or check your chapter limit.','Keine passende Quest gefunden. Kürze den Suchbegriff oder prüfe die Kapitelauswahl.')+'</p>'
 const trackHint=t('Open a quest for its walkthrough. Tick the box when you finish it.','Klicke auf eine Quest, um die Lösung zu lesen. Hake sie ab, wenn du fertig bist.')+
  (chapter?' '+t('Showing quests through chapter ','Du siehst Quests bis Kapitel ')+chapter+'.':'')
 const potions=bonus.map(p=>'<div class="potion-row">'+check('bonus.'+p.slug,p.info.Effect)+' '+link(p.slug)+' '+mapLink(p)+'</div>').join('')
 const achieveHint=t('Tick the achievements you’ve earned. This list contains spoilers.','Hake deine freigeschalteten Erfolge ab. Diese Liste enthält Spoiler.')+' '+link('achievements',t('How to unlock them','So schaltest du sie frei'))+' · <a href="https://steamcommunity.com/achievements/1297900">Steam</a>'
 const reminders=Object.entries(achievements).map(([k,v])=>'<div>'+check(k,v)+'</div>').join('')
 const bookmarkHelp=t('Select Bookmark at the top of an article to keep it here. Clear the same box to remove it.','Setze oben auf einer Seite das Häkchen bei Lesezeichen. Entferne das Häkchen, um die Seite aus dieser Liste zu löschen.')
 root.innerHTML='<div class="tools-heading"><h2>'+t('My playthrough','Mein Spielstand')+'</h2><p>'+t('Tick off what you’ve done. This browser remembers your choices.','Hake ab, was du erledigt hast. Dieser Browser merkt sich deine Auswahl.')+'</p></div>'+
  '<details id="build"><summary>'+t('Character planner','Charakterplaner')+'</summary>'+
  '<p class="tool-hint">'+t('Start with your current stats. Pick a level to see how many learning points (LP) you can spend.','Trag zuerst deine aktuellen Werte ein. Wähle eine Stufe, um dein Budget an Lernpunkten (LP) zu sehen.')+'</p>'+
  '<h3>'+t('Planned increases','Geplante Steigerungen')+'</h3>'+
  '<p>'+t('For example, to raise strength from 20 to 25, enter 20 above and 5 below. Each point costs 1 LP. The planner caps each trained stat at 100.','Für eine Steigerung von 20 auf 25 Stärke trägst du oben 20 und unten 5 ein. Jeder Punkt kostet 1 LP. Der Planer begrenzt das Training auf 100 Punkte je Wert.')+'</p>'+
  '<div class="bar">'+[t('Target level','Zielstufe'),'Strength +','Dexterity +','Max mana +'].map((name,i)=>'<label>'+name+' <input type="number" min="0" max="100" value="'+esc(read('stat'+i,0))+'" data-stat="'+i+'"></label>').join('')+'</div>'+
  '<output id="budget"></output>'+skills.map(([name,cost])=>'<div>'+check('skill.'+name,name+' · '+cost)+'</div>').join('')+link('teachers','Find a teacher')+'</details>'+
  group('tracker',t('Quest tracker','Questliste'),trackHint,finder+questGroups)+
  group('bonus',t('Stat potions','Attributstränke'),t('These potions permanently raise your stats. Tick each type you’ve used. Drinking the same potion twice still counts as one type.','Diese Tränke erhöhen deine Werte dauerhaft. Hake jede Sorte ab, die du getrunken hast. Jede Sorte zählt nur einmal.'),potions)+
  group('achievements',t('Achievements','Erfolge'),achieveHint,reminders)+
  '<details id="saved"><summary>'+t('Bookmarks','Lesezeichen')+' ('+saved.length+')</summary><p class="tool-hint">'+bookmarkHelp+'</p>'+saved.map(p=>'<div>'+link(p.slug)+'</div>').join('')+'</details>'
 const partial=document.createElement('div')
 partial.className='quest-resume'
 $('.find-quest',root).before(partial)
 const progressSave=window.ItemPage?.get()?.questStates||{}
 const resume=()=>{
   partial.replaceChildren()
   for(const p of quests){
     if(later(p)||read('done.'+p.slug)||['Succeeded','Failed'].includes(progressSave[p.slug]))continue
     const n=window.WIKI.questSteps?.[p.slug]||0
     let checked=0
     for(let i=0;i<n;i++)if(read('step.'+p.slug+'.'+i))checked++
     if(!checked)continue
     const a=document.createElement('a')
     a.href=url(p.slug)+(chapter?'#quest-current':'#quest-checklist')
     a.textContent=title(p)+' · '+checked+'/'+n+t(' checked',' abgehakt')
     partial.append(a)
   }
   partial.hidden=!partial.childElementCount
   if(!partial.hidden){
     const h=document.createElement('h3')
     h.textContent=t('Continue a quest','Quest fortsetzen')
     partial.prepend(h)
   }
 }
 resume()
 $('#tracker',root).addEventListener('change',ev=>{
   if(ev.target.dataset.save?.startsWith('done.'))queueMicrotask(resume)
 })
 $('#find-tracked',root).oninput=ev=>{
  const term=ev.target.value.trim().toLowerCase()
  let found=false
  for(const section of $$('.quest-chapter',root)){
   const rows=$$('.tracked-quest',section)
   for(const row of rows)row.hidden=!row.textContent.toLowerCase().includes(term)
   section.hidden=rows.every(row=>row.hidden)
   if(!section.hidden)found=true
  }
  $('#no-tracked',root).hidden=found
 }
 const calc=()=>{
  const [level,...inc]=$$('[data-stat]',root).map(el=>{
   const n=Math.max(0,Math.min(100,Math.floor(+el.value)));store('stat'+el.dataset.stat,n);return n
  })
  let lp=inc.reduce((a,b)=>a+b,0),ore=0
  skills.forEach(([n,c])=>{if(read('skill.'+n)){lp+=parseInt(c);ore+=Number(c.match(/(\d+) ore/)?.[1]||0)}})
  const total=level*10
  const left=total-lp
  const remaining=left>=0?left+t(' LP left',' LP übrig'):-left+t(' LP over budget',' LP zu viel')
  $('#budget').textContent=remaining+' · '+lp+t(' of ',' von ')+total+t(' LP planned · ',' LP verplant · ')+ore+t(' ore',' Erz')
 }
 Field.planner(root,skills,read,store,calc)
 root.addEventListener('input',()=>queueMicrotask(calc))
 root.addEventListener('change',()=>setTimeout(calc))
 calc();counts()
}

function catalog(art){
 const section=document.createElement('section')
 section.className='player'
 $('.toc',art)?.remove()
 const first=$('h2',art)
 if(!first)return
 const orig=document.createElement('details')
 orig.innerHTML='<summary>Browse by category</summary>'
 while(first.nextSibling)orig.append(first.nextSibling)
 orig.prepend(first);art.append(section,orig)
 const distinct=k=>[...new Set(items.flatMap(p=>p.vendors.map(v=>v[k])).filter(Boolean))].sort()
 const german=document.documentElement.lang==='de'
 const collator=new Intl.Collator(german?'de':'en',{numeric:true,sensitivity:'base'})
 const itemName=p=>(german&&window.DE?.[p.title])||p.title
 const display=p=>`<a href="${url(p.slug)}" data-original>${esc(itemName(p))}</a>`+(p.variant?' <small>'+(german?'Variante ':'Variant ')+p.variant+'</small>':'')
 const attrs=['Damage','Requires','Protection','Super armor','Bonus','Effect','Value','Weight']
 const numbers=v=>Number(v?.match(/\d+(\.\d+)?/)?.[0]||0)
 const cmpRaw=read('compare',[]),chosen=new Set((Array.isArray(cmpRaw)?cmpRaw:[]).filter(s=>typeof s==='string'&&by[s]))
 section.innerHTML=`<h2>Find equipment</h2><div class="bar dir-filter">
 <label class="dir-search"><span>${german?'Gegenstand suchen':'Find an item'}</span><input id="finditem" type="search" placeholder="${german?'Gegenstandsname':'Item name'}"></label>
 <details class="more-filters"><summary>${german?'Filter':'Filters'}</summary><div class="filter-options">
 ${select('kind',['All categories',...new Set(items.map(p=>p.info.Category))],'Item category')}
 ${select('dtype',['Damage type',...new Set(items.filter(p=>p.info.Damage).flatMap(p=>p.info.Damage.split(', ').map(v=>v.split(' ')[0])))],'Damage type')}
 <label>Min. damage <input type="number" min="0" id="dmg"></label>
 <label>Strength <input type="number" min="0" id="str"></label><label>Dexterity <input type="number" min="0" id="dex"></label><label>${german?'Magiekreis':'Magic circle'} <input id="magic" type="number" min="0" max="6"></label>
 ${select('vendor',['Any merchant',...distinct(0)],'Merchant')}
 ${select('camp',['Any trader camp',...distinct(1)],'Trader camp')}
 ${select('availability',['Any stock',...Array.from({length:6},(_,i)=>'Sold by chapter '+(i+1))],'Merchant chapter')}
 <label><input id="made" type="checkbox"> Craftable</label>
 <label><input id="sold" type="checkbox"> Sold</label>
 <button type="button" id="item-reset" class="dir-reset">${german?'Zurücksetzen':'Reset'}</button>
 </div><small>${german?'Kapitel und Lager beziehen sich auf Händler.':'Chapter and camp refer to traders.'}</small></details></div>
 <div id="compare"></div><p id="matches" aria-live="polite"></p>
 <div class="table-wrap"><table class="wikitable"><thead><tr><th>Compare</th>${['Name','Damage','Requires','Value','Weight'].map(k=>`<th aria-sort="none"><button data-sort="${k}">${k}</button></th>`).join('')}</tr></thead><tbody id="rows"></tbody></table></div>`
 const foldFilters=document.querySelector('.more-filters')
 // Reuse the item sheet's wording, including alternative hand-ins. Do not
 // sum quantities across quest branches or assume that extras can be sold.
 const uses=window.WIKI.questUses||[]
 if(uses.length){
  const sale=document.createElement('details')
  sale.id='before-selling'
  sale.dataset.original=''
  const t=(en,de)=>german?de:en
  sale.innerHTML='<summary>'+t('Before you sell','Vor dem Verkauf')+'</summary>'+
    '<p>'+t('Check which quests use an item. The same item can count for more than one quest. Check crafting uses on the item page.','Sieh nach, wofür du einen Gegenstand brauchst. Ein Stück kann für mehrere Quests zählen. Zutaten für die Herstellung stehen auf der Gegenstandsseite.')+'</p>'+
    '<label>'+t('Item or quest','Gegenstand oder Quest')+' <input type="search" autocomplete="off"></label> <output aria-live="polite"></output><ul></ul>'
  const field=$('input',sale),list=$('ul',sale)
  const saved=window.ItemPage?.get()?.questStates||{}
  const fold=s=>s.toLocaleLowerCase().replace(/[’']/g,'').replace(/ä|ae/g,'a').replace(/ö|oe/g,'o').replace(/ü|ue/g,'u').replace(/ß/g,'ss')
  const entries=uses.map(([slug,lines])=>[by[slug],lines]).sort(([a],[b])=>collator.compare(itemName(a),itemName(b)))
  const refresh=()=>{
   if(!sale.open)return
   const term=fold(field.value.trim())
   const rows=[]
   for(const [item,lines] of entries){
    const itemHit=fold(itemName(item)+' '+item.title).includes(term)
    const shown=lines.filter(([q])=>!later(by[q])&&(itemHit||!chapter&&fold(itemName(by[q])+' '+by[q].title).includes(term)))
    if(!shown.length)continue
    const body=shown.map(([q,line])=>{
     const closed=['Succeeded','Failed'].includes(saved[q])||saved[q]!=='Running'&&read('done.'+q)
     if(closed)return '<p>'+t('Quest marked as finished','Quest als beendet markiert')+(chapter?'':' · '+link(q,itemName(by[q])))+'</p>'
     if(!chapter)return line
     return '<details><summary>'+t('Quest in chapter ','Quest in Kapitel ')+Number(by[q].info.Chapter)+'</summary>'+line+'</details>'
    }).join('')
    rows.push('<li>'+display(item)+body+'</li>')
   }
   list.innerHTML=rows.join('')
   $('output',sale).textContent=rows.length?t('Matches · ','Treffer · ')+rows.length:t('No matching entries. Check the item page before selling.','Kein Treffer. Prüfe vor dem Verkauf die Gegenstandsseite.')
  }
  if(chapter)$('label',sale).firstChild.textContent=t('Item name','Gegenstandsname')+' '
  field.addEventListener('input',refresh)
  sale.addEventListener('toggle',refresh)
  section.querySelector('.dir-filter').after(sale)
 }
 if(foldFilters)foldFilters.open=matchMedia('(min-width:761px)').matches
 const accessories=list=>{
   if(list.length<2||list.some(p=>!['Item_Ring','Item_Amulet'].includes(p.slot)))return ''
   if(list.filter(p=>p.slot==='Item_Ring').length>2||list.filter(p=>p.slot==='Item_Amulet').length>1)return '<p data-original>'+(german?'Zwei Ringplätze und ein Amulettplatz verfügbar.':'Two ring slots and one amulet slot available.')+'</p>'
   const total=new Map()
   for(const p of list)for(const k of ['Protection','Bonus'])for(const stat of (p.info[k]||'').split(', ')){
      const m=stat.match(/^(.+?) ([+-]?\d+)$/)
      if(m)total.set(m[1],(total.get(m[1])||0)+Number(m[2]))
   }
   if(!total.size)return ''
   return '<p data-original>'+(german?'Summe der aufgeführten Boni':'Sum of listed bonuses')+' · '+[...total].map(([key,n])=>esc(german?window.DE[key]||key:key)+' +'+n).join(', ')+'<br><small>'+(german?'Ob sich gleiche Effekte im Spiel addieren, ist unbestätigt.':'Stacking of matching effects in game is unverified.')+'</small></p>'
 }
 const compare=()=>{
  const list=[...chosen].map(s=>by[s])
  const extra=list.map(p=>document.documentElement.lang==='de'?p.extraDe:p.extra)
  const more=[...new Set(extra.flatMap(obj=>Object.keys(obj||{})))].map(k=>'<tr data-original><th>'+esc(k)+'</th>'+extra.map(o=>'<td>'+esc(o?.[k]||'')+'</td>').join('')+'</tr>').join('')
  store('compare',[...chosen])
  $('#compare').innerHTML=list.length?`<h3>Comparison</h3><div class="table-wrap"><table class="wikitable"><thead><tr><th>Stat</th>${list.map(p=>`<th>${display(p)} <button data-remove="${p.slug}">Remove</button></th>`).join('')}</tr></thead><tbody>${attrs.filter(k=>list.some(p=>p.info[k])).map(k=>`<tr><th>${k}</th>${list.map(p=>`<td>${esc(p.info[k]||'')}</td>`).join('')}</tr>`).join('')}${more}</tbody></table></div>${accessories(list)}`:'Select items below to compare their stats.'
 }
 let sort='Name',dir=1
 function update(){
  const val=id=>$('#'+id).value, active=id=>$('#'+id).selectedIndex
  const rows=items.filter(p=>{
   const i=p.info,r=i.Requires||''
   if(!(p.title+' '+p.de+' '+(window.DE?.[p.title]||'')).toLowerCase().includes(val('finditem').toLowerCase())||active('kind')&&i.Category!==val('kind')||active('dtype')&&!i.Damage?.split(', ').some(v=>v.startsWith(val('dtype'))&&numbers(v)>=+val('dmg'))||!active('dtype')&&numbers(i.Damage)<+val('dmg'))return false
   if((r.startsWith('Magic')&&val('magic')!==''&&numbers(r)>+val('magic'))||(r.startsWith('Strength')&&val('str')!==''&&numbers(r)>+val('str'))||(r.startsWith('Dexterity')&&val('dex')!==''&&numbers(r)>+val('dex')))return false
   if($('#made').checked&&!p.crafted)return false
   return !($('#sold').checked||active('vendor')||active('camp')||active('availability'))||p.vendors.some(([n,c,ch])=>
    (!active('vendor')||n===val('vendor'))&&(!active('camp')||c===val('camp'))&&(!active('availability')||ch&&ch<=active('availability')))
  })
  rows.sort((a,b)=>dir*(sort==='Name'?collator.compare(itemName(a),itemName(b)):numbers(a.info[sort])-numbers(b.info[sort])))
  $$('th[aria-sort]',section).forEach(th=>th.setAttribute('aria-sort',th.querySelector('button')?.dataset.sort===sort?(dir>0?'ascending':'descending'):'none'))
  const count=[...foldFilters.querySelectorAll('input,select')].filter(el=>el.type==='checkbox'?el.checked:el.tagName==='SELECT'?el.selectedIndex>0:el.value!=='').length
  foldFilters.querySelector('summary').textContent=(german?'Filter':'Filters')+(count?' ('+count+')':'')
  $('#matches').textContent=rows.length+(german?' Gegenstände · ':' items · ')+(german?window.DE[sort]||sort:sort)+(dir>0?' ↑':' ↓')
  $('#rows').innerHTML=rows.map(p=>`<tr><td>${p.isGear||p.extra?`<input type="checkbox" aria-label="${german?'Vergleichen: ':'Compare '}${esc(itemName(p))}" data-compare="${p.slug}" ${chosen.has(p.slug)?'checked':''}>`:''}</td><td>${p.icon?`<img class="ico" loading="lazy" src="${p.icon}" alt="">`:''} ${display(p)}</td>${['Damage','Requires','Value','Weight'].map(k=>`<td>${esc(p.info[k]||'')}</td>`).join('')}</tr>`).join('')
 }
 $('.bar',section).oninput=update
 $('#item-reset',section).onclick=()=>{
  controls.forEach(el=>{if(el.type==='checkbox')el.checked=false;else if(el.tagName==='SELECT')el.selectedIndex=0;else el.value=''})
  sort='Name';dir=1;update();remember()
 }
 section.onclick=e=>{
  const {sort:k,remove:s}=e.target.dataset
  if(k){dir=k===sort?-dir:k==='Name'?1:-1;sort=k;update()}
  if(s){chosen.delete(s);compare();update()}
 }
 section.onchange=e=>{
  const s=e.target.dataset.compare
  if(s){e.target.checked?chosen.add(s):chosen.delete(s);compare()}
 }
 const controls=$$('.bar input,.bar select',section)
 const remember=()=>history.replaceState({...history.state,filterOpen:foldFilters.open,filters:controls.map(el=>el.type==='checkbox'?el.checked:el.value),sort,dir},'')
 function restore(){
   if(!section.isConnected)return
   const state=history.state
   if(state?.filters){
     controls.forEach((el,i)=>{if(el.type==='checkbox')el.checked=state.filters[i];else el.value=state.filters[i]})
     if(state.filterOpen!=null)foldFilters.open=state.filterOpen
     sort=state.sort;dir=state.dir
   }
   update()
 }
 section.addEventListener('input',remember)
 section.addEventListener('click',e=>{if(e.target.dataset.sort)remember()})
 addEventListener('pageshow',()=>setTimeout(restore,0))
 compare();restore()
}
function recipe(art){
 const rows=$$('tbody tr',art).filter(r=>r.cells.length>=3)
 const box=document.createElement('div')
 box.className='player bar'
 box.innerHTML='<input id="recipe" type="search" aria-label="Filter recipes" placeholder="Recipe or ingredient"><label>Crafts <input id="qty" type="number" min="1" value="1"></label><output></output>'
 art.prepend(box)
 const source=rows.map(r=>r.cells[2].innerHTML)
 box.oninput=()=>{
  const n=Math.max(1,Math.floor(+$('#qty').value)),term=$('#recipe').value.toLowerCase()
  rows.forEach((r,i)=>{
   r.hidden=!r.textContent.toLowerCase().includes(term)
   r.cells[2].innerHTML=source[i].replace(/(?:(\d+) × )?<a /g,(_,v)=>n*(v||1)+' × <a ')
  })
  const count=rows.filter(r=>!r.hidden).length
  $('output',box).textContent=document.documentElement.lang==='de'?count+' Rezepte · Mengen für '+n+(n===1?' Durchgang':' Durchgänge'):count+' recipes · quantities for '+n+(n===1?' batch':' batches')
 }
 box.oninput()
}

function campOptions(art,s,limit){
 const de=document.documentElement.lang==='de',t=(en,ger)=>de?ger:en
 const camps=[
  ['old',t('Old Camp','Altes Lager'),t('Reach level 5, pass Diego’s test and earn at least 16 standing in the Outer Ring.','Erreiche Stufe 5, bestehe Diegos Prüfung und sammle mindestens 16 Rufpunkte im Außenring.')],
  ['new',t('New Camp','Neues Lager'),t('Reach level 5, earn 45 standing and complete the raid for Lares.','Erreiche Stufe 5, sammle 45 Rufpunkte und erledige den Überfall für Lares.')],
  ['swamp',t('Swamp Camp','Sumpflager'),t('Reach level 5 and win the support of four of the five gurus.','Erreiche Stufe 5 und gewinne vier der fünf Gurus für dich.')]
 ]
 const box=document.createElement('section')
 box.className='camp-choices'
 const joining=s==='joining-a-camp'
 const training={
   old:t('Choose between the Guard and the Fire Mages. For magic, learn alchemy and scroll writing before the trial.','Entscheide dich zwischen Garde und Feuermagiern. Für die Magierprüfung brauchst du Alchemie und Schriftrollenherstellung.'),
   new:t('Train as a mercenary on the way to the Water Mages. This path gives you access to the fifth and sixth circles of magic.','Als Söldner kannst du später Wassermagier werden. Dieser Weg öffnet dir den fünften und sechsten Magiekreis.'),
   swamp:t('Combine a Templar’s weapons with rune magic. Baal Cadar teaches members up to the fourth circle.','Verbinde die Waffen eines Templers mit Runenmagie. Baal Cadar unterrichtet Mitglieder bis zum vierten Kreis.')
 }
 const lead=t('Finish any jobs you want to keep before accepting membership. Check the camp you plan to join.','Erledige offene Aufgaben vor der Aufnahme. Prüfe, welchem Lager du beitreten möchtest.')
 box.innerHTML='<p>'+lead+'</p><div class="welcome">'+camps.map(([key,name,entry])=>{
   const route='quest-admission-to-the-'+key+'-camp'
   const jobs=(window.WIKI.campLocks||[]).filter(([id,locks])=>locks.includes(route)&&!later(by[id]))
   const list=jobs.map(([id])=>{
     const title=de?by[id].de||window.DE?.[by[id].title]||by[id].title:by[id].title
     const done=read('done.'+id)
     return '<li>'+link(id,title)+(done?t(' · Checked off',' · Abgehakt'):'')+'</li>'
   }).join('')
   return '<section><h3>'+link(route,name)+'</h3>'+(joining?'<p>'+training[key]+'</p><p>'+entry+'</p>':'')+
    '<details><summary>'+t('Quests that close on joining','Quests, die beim Beitritt enden')+' ('+jobs.length+')</summary><ul>'+list+'</ul></details></section>'
 }).join('')+'</div>'
 if(limit){
   const more=document.createElement('details')
   more.className='camp-full'
   more.innerHTML='<summary>'+t('Show all chapters and story consequences','Alle Kapitel und Folgen für die Handlung anzeigen')+'</summary>'
   more.append(...art.childNodes)
   art.append(box,more)
   $('#navpage').hidden=true
 }else extra(art,box.outerHTML)
}

function mount(p,art){
 const s=p.slug
 if(later(p)){
  $('#ptitle').textContent='Later quest'
  document.title='Later quest | G1R Wiki'
  $('#navsec').replaceChildren()
  art.innerHTML='<p>Hidden until chapter '+p.info.Chapter+'. Change your chapter to read this quest.</p>'
 }else if(s==='main'){
  $('#q').placeholder=document.documentElement.lang==='de'?'Diego, Uriziel, Alte Mine …':'Diego, Uriziel, Old Mine …'
  $('.hero h1').innerHTML='Gothic 1 Remake <span class="hl">Wiki</span>'
  $('.hero .sub').textContent='Find a teacher, follow a quest or explore the Valley of Mines.'
  const german=document.documentElement.lang==='de'
  $('.hero').insertAdjacentHTML('beforeend',`<div class="shortcuts"><a href="map.html">Interactive map</a>${link('quests','Quest guide')}${link('items',german?'Gegenstände':'Item database')}</div>`)
  const group=(title,links)=>'<section><h2>'+title+'</h2>'+links.join('')+'</section>'
  const start=group('Getting started',[
   link('first-hours'),link('joining-a-camp','Compare camps'),link('teachers',german?'Wer bringt mir was bei?':'Who can teach me?'),link('missable',german?'Verpassbare Quests':'Quests you can miss'),link('difficulty')
  ])
  const world=group(german?'Das Minental':'Valley of Mines',[
   link('story'),link('characters'),link('locations'),link('bestiary',german?'Kreaturen':'Creatures'),link('game-books')
  ])
  const toolsList=group(german?'Werkzeuge':'Player tools',[
   '<a href="#build">Character planner</a>','<a href="#tracker">Quest tracker</a>',link('crafting','Crafting calculator'),
   '<a href="#bonus">'+(german?'Attributstränke':'Stat potions')+'</a>',link('merchants',german?'Wer verkauft was?':'Who sells what?')
  ])
  $('.hero').insertAdjacentHTML('afterend','<nav class="welcome" aria-label="'+(german?'Schnellzugriff':'Quick links')+'">'+start+world+toolsList+'</nav><section class="player" id="tools"></section>')
  tools($('#tools'))
 }else if(s==='items')catalog(art)
 else if(p.parent==='quests'||s==='quests')questView(window.WIKI,document.documentElement.lang==='de',window.DE||{}).mount(p,art,{chapter,read})
 else if(s==='crafting')recipe(art)
 else if(s==='teachers'){
  extra(art,'<div class="player bar"><input id="teacher" type="search" aria-label="Find teacher" placeholder="Skill or teacher"><a href="./#build">Plan learning points</a></div>')
  $('#teacher').oninput=e=>$$('tbody tr',art).forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
 }else if(s==='joining-a-camp'||s==='missable'||chapter&&s==='before-joining')campOptions(art,s,chapter)
 if(chapter){
  document.documentElement.classList.add('limited')
  if(later(p))$('#navpage').hidden=true
  if(s==='time-and-weather'){
    const guard=document.createElement('details')
    guard.innerHTML='<summary>Reveal entries from all chapters</summary>'
    guard.append(...art.childNodes);art.append(guard)
    $('#navpage').hidden=true
  }
  if(p.parent==='characters'){
   const gallery=$('ul.gallery.card',art)
   if(gallery){
     const details=document.createElement('details')
     details.innerHTML='<summary>Reveal unlocked glossary notes</summary>'
     gallery.replaceWith(details);details.append(gallery)
   }
  }
  if(s==='story'||p.parent==='story'){
   let hide=false
   for(const node of [...art.children]){
    if(node.matches('h2')&&/Chapter (\d)/.test(node.textContent))hide=+node.textContent.match(/Chapter (\d)/)[1]>chapter
    if(hide)node.remove()
   }
   $$('.toc,#navsec').forEach(el=>el.replaceChildren());$('#navpage').hidden=true
  }
  $$('.spoiler',art).forEach(sp=>{sp.classList.remove('shown');sp.setAttribute('aria-expanded','false')})
  $$('.spall',art).forEach(b=>b.remove())
  $$('a[href^="#"]',art).forEach(a=>{
    if(later(by[a.hash.slice(1)])){
     if(a.closest('tr'))a.closest('tr').remove()
     else a.replaceWith('Later quest')
    }
  })
 }
 const de=document.documentElement.lang==='de',homeHref=de?'de/':'./'
 const bar=`<div class="player bar control">${select('chapter',[de?'Alle Kapitel':'All chapters',...Array.from({length:6},(_,i)=>(de?'Kapitel ':'Chapter ')+(i+1))],de?'Spoilergrenze':'Spoiler limit')}${s==='main'?'':check('star.'+s,de?'Lesezeichen':'Bookmark')} ${p.parent==='quests'&&!later(p)?check('done.'+s,de?'Quest abgeschlossen':'Quest complete'):''} ${mapLink(p)} ${p.pins&&p.parent==='characters'?`<small>${de?'Üblicher Ort mittags':'Usual location at noon'}</small>`:''}<a href="${homeHref}#tools">${de?'Mein Spielstand':'My playthrough'}</a>${s==='main'?'':` <a href="${homeHref}#save">${de?'Spielstand einlesen':'Read a save'}</a>`}</div>`
 if(s==='quests'){
   $$('tbody tr',art).forEach(row=>{
     const a=$('a[href^="#quest-"]',row)
     if(a)a.insertAdjacentHTML('beforebegin',check('done.'+a.hash.slice(1),''))
   })
 }
 art.querySelector(':scope > .player.bar.control')?.remove()
 if(s==='main')$('.hero').insertAdjacentHTML('afterend',bar)
 else extra(art,bar)
 $('#chapter').selectedIndex=chapter
 $('#chapter').onchange=e=>{store('chapter',e.target.selectedIndex);location.reload()}
 $$('a[href^="#"]').forEach(a=>{
   const id=a.hash.slice(1)
   if(by[id]&&!a.dataset.go)a.href=url(id)
 })
 Field.decorate(p,art,chapter,by)
 document.documentElement.classList.remove('waiting')
 const id=location.hash.slice(1)
 if(id){
   const el=document.getElementById(id)
   // A native fragment jump can open a closed details element without a click.
   // A link copied by an unrestricted reader should respect this reader's limit.
   if(chapter&&(el?.closest('.quest-full,.camp-full')||p.parent==='quests'&&/^info-/.test(id))){
     const focus=document.getElementById('quest-current')
     history.replaceState(null,'',location.pathname+location.search+(focus?'#quest-current':''))
     return
   }
   if(el&&!el.closest('.quest-full,.camp-full')){
     if(el.matches('details'))el.open=true
     el.closest('details')?.setAttribute('open','')
     requestAnimationFrame(()=>el.scrollIntoView())
   }
 }
}
return {mount,init,pick,translate,results}
})()
