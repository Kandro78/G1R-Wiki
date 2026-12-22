window.Player=(()=>{
const {pages,achievements}=window.WIKI, by=Object.fromEntries(pages.map(p=>[p.slug,p]))
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const url=s=>(document.documentElement.lang==='de'?'de/':'')+(by[s]?.route||'')||'./', link=(s,t)=>`<a href="${url(s)}">${esc(t||by[s].title)}</a>`
const pins=ss=>'map.html?'+ss.map(s=>'pin='+encodeURIComponent(s)).join('&')
const mapLink=p=>p?.pins?`<a href="${pins([p.slug])}">Map (${p.pins})</a>`:''
const store=(k,v)=>{try{localStorage.setItem('g1r.'+k,JSON.stringify(v))}catch{$('#storageWarning')?.remove();document.body.insertAdjacentHTML('afterbegin','<div id="storageWarning">Browser storage unavailable. Changes cannot be saved.</div>')}}
const read=(k,d=false)=>{try{return JSON.parse(localStorage.getItem('g1r.'+k))??d}catch{return d}}
const check=(k,t)=>`<label><input type="checkbox" data-save="${esc(k)}" ${read(k)?'checked':''}> ${esc(t)}</label>`
const chapter=read('chapter',0), later=p=>chapter && Number(p?.info.Chapter)>chapter
const select=(id,opts,label)=>`<select id="${id}" aria-label="${label}">${opts.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`
const extra=(r,html)=>r.insertAdjacentHTML('afterbegin',html)
const names={schwert:'sword',bogen:'bow',armbrust:'crossbow',erz:'ore',heiltrank:'healing',einhänder:'one handed',zweihänder:'two handed',schlösser:'lockpicking',schlossknacken:'lockpicking','schlösser knacken':'lockpicking','altes lager':'old camp','neues lager':'new camp',sumpflager:'swamp camp',stärke:'strength',geschick:'dexterity',lehrer:'teachers',waffen:'weapons',rüstung:'armor',tränke:'potions',karte:'map'}
const translate=s=>names[s.toLowerCase()]||s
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
 if(raw.trim())store('recent',[raw,...read('recent',[]).filter(s=>s!==raw)].slice(0,6))
 if(h.target){location.assign(h.target);return}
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
 if(!v){
   category=''
   const rec=read('recent',[])
   r.innerHTML=rec.map(s=>`<li><button data-query="${esc(s)}">${esc(s)}</button></li>`).join('')
   r.hidden=!rec.length;return []
 }
 const aliases=pages.filter(p=>p.de&&p.de.toLowerCase().includes(v)||near(v,p.title.toLowerCase())).map(p=>({slug:p.slug,label:p.title,sub:p.de||p.parent||'Guide'}))
 const seen=new Set()
 hits=[...hits.filter(h=>h.label.toLowerCase()===v),...aliases,...hits].filter(h=>{
   const p=by[h.slug],k=h.slug+'#'+(h.go||'')
   if(later(p)||chapter&&h.go&&/spoiler|vision/i.test(h.label)||chapter&&p.parent==='locations'&&!p.title.toLowerCase().includes(v)&&!p.de.toLowerCase().includes(v)||chapter&&p.parent==='story'&&h.go||chapter&&h.go&&/chapter [1-6]/i.test(h.label)&&+h.label.match(/chapter (\d)/i)[1]>chapter||category&&p.parent!==category||seen.has(k))return false
   seen.add(k);return true
 }).slice(0,90)
 hits=Field.rank(raw,hits,category)
 const skill=v.length>=3&&skills.find(row=>v.includes(row[0].split(' (')[0].toLowerCase()))
 const answer=skill&&!category?`<li class="answer">${link('teachers',skill[0]+' · '+skill[1])}${esc(skill[2].replace(/<br>/g,' / ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'))}</li>`:''
 const cats=['All results','items','characters','quests','locations','bestiary']
 r.innerHTML='<li>'+select('category',cats,'Search category')+'</li>'+answer+(hits.map((h,i)=>{
  const p=by[h.slug]
  return `<li class="hit"><a href="${url(h.slug)}" data-hit="${i}">${p.icon?`<img src="${p.icon}" alt="">`:''}${esc(h.label)}<small>${esc(h.sub)}</small></a>${mapLink(p)}</li>`
 }).join('')||'<li>No results in this category.</li>')
 const cat=$('#category',r);cat.value=category||cats[0]
 cat.onchange=()=>{category=cat.selectedIndex?cat.value:'';q.dispatchEvent(new Event('input'));q.focus()}
 Field.results(r,hits,raw);r.hidden=false;return hits
}
function counts(){
 $$('[data-count]').forEach(n=>{
   const boxes=$$('input[data-save]',n.parentElement)
   n.textContent=boxes.filter(b=>b.checked).length+' / '+boxes.length
 })
}
const quests=pages.filter(p=>p.parent==='quests'),items=pages.filter(p=>p.parent==='items')
function tools(root){
 const bonus=items.filter(p=>/^(Dexterity|Strength|MaxHeal|Max Health|Max Mana) \+\d+/.test(p.info.Effect||''))
 const saved=pages.filter(p=>read('star.'+p.slug)&&!later(p))
 const group=(title,body,id)=>`<details id="${id}"><summary>${title} <output data-count></output></summary>${body}</details>`
 root.innerHTML=`<h2>My playthrough</h2><p>Saved in this browser on this device.</p>
 <details id="build"><summary>Character planner</summary><p>Enter planned attribute increases. Training costs one LP per point and stops at 100 base points. Include earlier skill ranks when budgeting.</p>
 <div class="bar">${['Level','Strength +','Dexterity +','Max mana +'].map((t,i)=>`<label>${t} <input type="number" min="0" max="100" value="${read('stat'+i,0)}" data-stat="${i}"></label>`).join('')}</div>
 <output id="budget"></output>${skills.map(([name,cost])=>`<div>${check('skill.'+name,name+' · '+cost)}</div>`).join('')}${link('teachers','Find a teacher')}</details>
 ${group('Quests',quests.filter(p=>!later(p)).map(p=>`<div>${check('done.'+p.slug,'Ch. '+p.info.Chapter)} ${link(p.slug)}</div>`).join(''),'tracker')}
 ${group('Permanent stat bonuses',bonus.map(p=>`<div>${check('bonus.'+p.slug,p.info.Effect)} ${link(p.slug)} ${mapLink(p)}</div>`).join(''),'bonus')}
 ${group('Achievements','<p>Manual checklist from <a href="https://steamcommunity.com/achievements/1297900">Steam</a>. Includes spoilers.</p>'+Object.entries(achievements).map(([k,v])=>`<div>${check(k,v)}</div>`).join(''),'achievements')}
 <details id="saved"><summary>Bookmarks (${saved.length})</summary>${saved.map(p=>'<div>'+link(p.slug)+'</div>').join('')||'Bookmark an article to keep it here.'}</details>`
 const calc=()=>{
  const [level,...inc]=$$('[data-stat]',root).map(el=>{
   const n=Math.max(0,Math.min(100,Math.floor(+el.value)));store('stat'+el.dataset.stat,n);return n
  })
  let lp=inc.reduce((a,b)=>a+b,0),ore=0
  skills.forEach(([n,c])=>{if(read('skill.'+n)){lp+=parseInt(c);ore+=Number(c.match(/(\d+) ore/)?.[1]||0)}})
  $('#budget').textContent=`${level*10-lp} LP left · ${lp} of ${level*10} LP planned · ${ore} ore`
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
 const display=p=>link(p.slug)+(p.variant?' <small>'+(german?'Variante ':'Variant ')+p.variant+'</small>':'')
 const attrs=['Damage','Requires','Protection','Super armor','Bonus','Effect','Value','Weight']
 const numbers=v=>Number(v?.match(/\d+(\.\d+)?/)?.[0]||0)
 const chosen=new Set(read('compare',[]).filter(s=>by[s]))
 section.innerHTML=`<h2>Find equipment</h2><div class="bar">
 <input id="finditem" type="search" placeholder="Item name" aria-label="Item name">
 ${select('kind',['All categories',...new Set(items.map(p=>p.info.Category))],'Item category')}
 ${select('dtype',['Damage type',...new Set(items.filter(p=>p.info.Damage).flatMap(p=>p.info.Damage.split(', ').map(v=>v.split(' ')[0])))],'Damage type')}
 <label>Min. damage <input type="number" min="0" id="dmg"></label>
 <label>Strength <input type="number" min="0" id="str"></label><label>Dexterity <input type="number" min="0" id="dex"></label><label>Magic circle <input id="magic" type="number" min="0" max="6"></label>
 ${select('vendor',['Any merchant',...distinct(0)],'Merchant')}
 ${select('camp',['Any trader camp',...distinct(1)],'Trader camp')}
 ${select('availability',['Any stock',...Array.from({length:6},(_,i)=>'Sold by chapter '+(i+1))],'Merchant chapter')}
 <label><input id="made" type="checkbox"> Craftable</label>
 <label><input id="sold" type="checkbox"> Sold</label>
 </div><small>Chapter and camp refer to traders. The item data has no faction requirement field. A merchant’s camp does not imply a membership requirement.</small>
 <div id="compare"></div><p id="matches" aria-live="polite"></p>
 <div class="table-wrap"><table class="wikitable"><thead><tr><th>Compare</th>${['Name','Damage','Requires','Value','Weight'].map(k=>`<th><button data-sort="${k}">${k}</button></th>`).join('')}</tr></thead><tbody id="rows"></tbody></table></div>`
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
  rows.sort((a,b)=>dir*(sort==='Name'?a.title.localeCompare(b.title):numbers(a.info[sort])-numbers(b.info[sort])))
  $('#matches').textContent=rows.length+' items · '+sort+(dir>0?' ↑':' ↓')
  $('#rows').innerHTML=rows.map(p=>`<tr><td><input type="checkbox" aria-label="Compare ${esc(p.title)}" data-compare="${p.slug}" ${chosen.has(p.slug)?'checked':''}></td><td>${p.icon?`<img class="ico" loading="lazy" src="${p.icon}" alt="">`:''} ${display(p)}</td>${['Damage','Requires','Value','Weight'].map(k=>`<td>${esc(p.info[k]||'')}</td>`).join('')}</tr>`).join('')
 }
 $('.bar',section).oninput=update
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
 const remember=()=>history.replaceState({...history.state,filters:controls.map(el=>el.type==='checkbox'?el.checked:el.value),sort,dir},'')
 function restore(){
   const state=history.state
   if(state?.filters){
     controls.forEach((el,i)=>{if(el.type==='checkbox')el.checked=state.filters[i];else el.value=state.filters[i]})
     sort=state.sort;dir=state.dir
   }
   update()
 }
 section.addEventListener('input',remember)
 section.addEventListener('click',e=>{if(e.target.dataset.sort)remember()})
 addEventListener('pageshow',()=>setTimeout(restore,0))
 compare();restore()
}
function walkthrough(p,art){
 const steps=$$('ol:not(.toc ol) > li',art).filter(li=>!li.closest('.toc'))
 if(!steps.length)return
 const text=el=>el.textContent.replace(/\s+/g,' ').trim()
 const routes=[],targets=new Set()
 const giver=p.info['Given by']?.match(/href="#([^"]+)/)?.[1]
 if(by[giver]?.pins)targets.add(giver)
 const rows=steps.map((li,i)=>{
  const copy=li.cloneNode(true)
  $$('ul,ol',copy).forEach(n=>n.remove())
  const line=text(copy)
  const next=text(li).match(/Then:\s*steps? ([\d, ]+)/i)?.[1].match(/\d+/g)||[]
  if(next.length)routes.push(`<div>${i+1} → ${next.map(n=>`<button data-go="step-${n}">${n}</button>`).join(' or ')}</div>`)
  const pinsHere=pages.filter(x=>x.pins&&x.title.length>=3&&new RegExp('\\b'+x.title.replace(/[.*+?^$`{}()|[\]\\]/g,'\\$&')+'\\b','i').test(line))
  pinsHere.forEach(x=>targets.add(x.slug))
  return `<li id="step-${i+1}">${check('step.'+p.slug+'.'+i,line)} ${pinsHere.map(x=>`<a href="${pins([x.slug])}">${esc(x.title)} on map</a>`).join(' ')}${text(li).includes('Fails:')?' <small>Can fail. Check conditions below.</small>':''}</li>`
 })
 const details=document.createElement('details')
 details.innerHTML='<summary>Technical details, outcomes and journal</summary>'
 const start=$('.toc',art)||$('h2',art)
 if(!start)return
 while(start.nextSibling)details.append(start.nextSibling)
 details.prepend(start)
 const walk=document.createElement(chapter?'details':'section')
 walk.className='player walk'
 walk.innerHTML=`${chapter?'<summary>Reveal walkthrough and possible paths</summary>':'<h2>Walkthrough</h2>'}<p>${p.info['Given by']?'Start with '+p.info['Given by']+' '+mapLink(by[giver])+'. ':''}These are possible objectives. Some paths exclude others.</p><ol>${rows.join('')}</ol>${targets.size?`<a href="${pins([...targets])}">Map of people and places mentioned</a>`:''}${routes.length?'<details><summary>Quest flow</summary><div class="bar">'+routes.join('')+'</div></details>':''}`
 art.append(walk,details)
 Field.quest(p,walk,steps,details)
 const show=$('.spall',art)
 if(show)details.querySelector('summary').after(show)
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
  $('output',box).textContent=rows.filter(r=>!r.hidden).length+' recipes · quantities per batch of '+n
 }
 box.oninput()
}

function mount(p,art){
 const s=p.slug
 if(later(p)){
  $('#ptitle').textContent='Later quest'
  document.title='Later quest | G1R Wiki'
  $('#navsec').replaceChildren()
  art.innerHTML='<p>Hidden until chapter '+p.info.Chapter+'. Change your chapter to read this quest.</p>'
 }else if(s==='main'){
  $('.hero h1').innerHTML='Gothic 1 Remake <span class="hl">Wiki</span>'
  $('.hero .sub').textContent='Find a teacher, follow a quest or explore the Valley of Mines.'
  $('.hero').insertAdjacentHTML('beforeend',`<div class="shortcuts"><a href="map.html">Interactive map</a>${link('quests','Quest guide')}${link('items','Item database')}</div>`)
  $('.hero').insertAdjacentHTML('afterend',`<div class="welcome"><section><h2>Getting started</h2>${link('joining-a-camp','Compare camps')}${link('teachers','Teachers and learning points')}${link('difficulty')}${link('missable')}</section><section><h2>Player tools</h2><a href="#build">Character planner</a><a href="#tracker">Quest tracker</a>${link('crafting','Crafting calculator')}<a href="#bonus">Permanent bonuses</a></section><section><h2>Recently edited</h2>${pages.filter(x=>x.slug!=='main'&&!later(x)).sort((a,b)=>b.edited-a.edited).slice(0,4).map(x=>link(x.slug)).join('')}</section></div><section class="player" id="tools"></section>`)
  tools($('#tools'))
 }else if(s==='items')catalog(art)
 else if(p.parent==='quests')walkthrough(p,art)
 else if(s==='crafting')recipe(art)
 else if(s==='teachers'){
  extra(art,'<div class="player bar"><input id="teacher" type="search" aria-label="Find teacher" placeholder="Skill or teacher"><a href="./#build">Plan learning points</a></div>')
  $('#teacher').oninput=e=>$$('tbody tr',art).forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase()))
 }else if(s==='joining-a-camp'){
  const entry={'Old Camp':'Level 5 · More than 15 standing points','New Camp':'Level 5 · 45 standing points and a special job','Swamp Camp':'Level 5 · Support from four of five baals'}
  const paths=p.md.split(/^## /m).slice(1).filter(t=>t.includes('Ranks:'))
  extra(art,'<div class="welcome">'+paths.map(t=>`<section><h3>${esc(t.split('\n')[0])}</h3><p>${entry[t.split('\n')[0]]||''}</p>${esc(t.match(/Ranks: (.+)/)[1])}</section>`).join('')+'</div>')
 }
 if(chapter){
  document.documentElement.classList.add('limited')
  if(later(p))$('#navpage').hidden=true
  if(['locations','loading-screens','missable','joining-a-camp','time-and-weather','paintings','game-books'].includes(s)||p.parent==='guides'){
    const guard=document.createElement('details')
    guard.innerHTML='<summary>Reveal entries from all chapters</summary>'
    guard.append(...art.childNodes);art.append(guard)
    $('#navpage').hidden=true
  }
  if(p.parent==='characters'||p.parent==='locations'||p.parent==='bestiary'){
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
 const bar=`<div class="player bar control">${select('chapter',['All chapters',...Array.from({length:6},(_,i)=>'Chapter '+(i+1))],'Spoiler limit')}${s==='main'?'':check('star.'+s,'Bookmark')} ${p.parent==='quests'&&!later(p)?check('done.'+s,'Quest complete'):''} ${mapLink(p)} ${p.pins&&p.parent==='characters'?`<small>${document.documentElement.lang==='de'?'Anfangsort mittags':'Starting routine at noon'}</small>`:''}<a href="./#tools">My playthrough</a></div>`
 if(s==='quests'){
   $$('tbody tr',art).forEach(row=>{
     const a=$('a[href^="#quest-"]',row)
     if(a)a.insertAdjacentHTML('beforebegin',check('done.'+a.hash.slice(1),''))
   })
 }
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
   if(el){if(el.matches('details'))el.open=true;el.closest('details')?.setAttribute('open','');requestAnimationFrame(()=>el.scrollIntoView())}
 }
}
return {mount,init,pick,translate,results}
})()
