// Item directory, recipe sources and the optional smithing shortlist.
// Uses only the loaded item directory and the existing, opt-in save preview.
;(() => {
 'use strict'
 const db=window.WikiCraftData
 if(!db||!window.WIKI?.pages)return
 const de=document.documentElement.lang==='de', t=(en,ger)=>de?ger:en
 const pages=new Map(WIKI.pages.map(p=>[p.slug,p]))
 const item=JSON.parse(document.getElementById('wiki-boot')?.textContent||'{}').d
 if(!item||item.slug!=='items'&&item.parent!=='items')return
 const prefix=de?'de/':'', el=(name,text='',cls='')=>{
   const n=document.createElement(name)
   if(text)n.textContent=text
   if(cls)n.className=cls
   return n
 }
 const nameOf=k=>{
   const p=pages.get(k)
   return p&&((de&&(p.npcTitleDe||p.de||window.DE?.[p.title]))||p.title)
 }
 const link=(k,name)=>{
   const a=el('a',name||nameOf(k))
   a.href=prefix+pages.get(k).route
   return a
 }
 const labelChapter=n=>t('Ch. ','Kap. ')+n
 const shield=()=>document.documentElement.classList.contains('safe-mode')
 const chapter=()=>document.querySelector('#chapter')?.selectedIndex||0
 const hidden=()=>Boolean(shield()||chapter())
 const words={
   stock:t('Sold by merchants','Händlerware'),world:t('World pickup','Fundort'),loot:t('Container or body','Behälter oder Leiche'),
   beasts:t('Creature loot','Jagdbeute'),reward:t('Dialogue reward','Gesprächsbelohnung'),grants:t('Quest item','Questgegenstand'),
   story:t('Story reward','Storybelohnung'),carry:t('NPC inventory, access unconfirmed','NPC-Inventar, Erhalt unbestätigt'),
   marvin:t('Only known source is cheats','Nur per Cheat bekannt'),unknown:t('Source unconfirmed','Herkunft unbestätigt'),
   master:t('Masterwork · Two-Hand Smithing at a regular Whetstone','Meisterarbeit · Zweihand-Schmieden am normalen Schleifstein'),missing:t('Recipe source unconfirmed','Rezeptquelle unbestätigt'),
   craft:t('Crafting','Herstellung')
 }
 const areas={'near Stonehenge':'bei Stonehenge','Stonehenge':'Stonehenge','exchange place':'Austauschplatz',
    'near New Camp':'beim Neuen Lager','tundra':'Tundra','Old Mine':'Alte Mine','eastern forest':'östlicher Wald',
    'monastery ruins':'Klosterruine','Free Mine':'Freie Mine'}
 const area=v=>de?areas[v]||window.DE?.[v]||v:v
 const smith=n=>n===1?t('One-Hand Smithing','Einhand-Schmieden'):t('Two-Hand Smithing','Zweihand-Schmieden')
 const normal=k=>k.replace(/-crafted-master$/,'-crafted')
 const matching=(plan,era=6,level=1)=>plan?.stock.filter(([,ch,...v])=>ch>0&&ch<=era&&v[level]>0)||[]
 function gearLabel(k){
   const code=db.sources[k]
   if(!code)return ''
   if(code==='stock'||code==='craft'){
      const rows=code==='stock'?WIKI.wardrobe?.[k]?.stock:db.plans[db.needs[k]]?.stock
      const ch=Math.min(...(rows||[]).filter(r=>r[1]>0&&r[3]>0).map(r=>r[1]))
      if(Number.isFinite(ch)&&(!chapter()||ch<=chapter())&&!shield())
        return (code==='stock'?t('Merchant','Händler'):t('Schematic for sale','Bauplan im Handel'))+' · '+labelChapter(ch)+' (Gothic)'
   }
   if(hidden()&&['story','reward','grants','carry'].includes(code))return t('Check source','Herkunft prüfen')
   return words[code]
 }
 function recipeSource(){
   const how=document.getElementById('item-how'),slug=item.slug
   if(!how||how.querySelector('.craft-source'))return
   const base=normal(slug),weapon=db.weapons[base],book=db.needs[slug],plan=db.plans[book]
   if(!weapon&&!plan)return
   const box=el('div','','craft-source')
   box.dataset.original=''
   const line=(...children)=>{const div=el('div');div.append(...children);box.append(div)}
   const known=window.ItemPage?.get()?.extra?.recipes
   const learned=Array.isArray(known)&&known.includes(base)
   if(learned)line(t('Recipe learned in your save.','Rezept im Spielstand gelernt.'))
   if(book){
     const rows=matching(plan,chapter()||6)
     const first=rows[0]?.[1]
     const vendors=[...new Set(rows.filter(r=>r[1]===first).map(r=>r[0]))]
     const buy=el('span')
     if(!shield()&&first){
        buy.append(t(' · First listed sale in chapter ',' · Erster gelisteter Verkauf in Kapitel ')+first+' (Gothic) · ')
        vendors.forEach((v,i)=>{if(i)buy.append(', ');buy.append(link(v))})
     }else if(!shield()&&chapter()&&matching(plan).length)buy.append(t(' · Sale beyond chapter limit',' · Verkauf nach Kapitelgrenze'))
     if(!hidden()&&plan.find)buy.append(t(' · Pickup in ',' · Fundort ')+area(plan.find))
     if(!hidden()&&plan.loot){
       const [where,type]=plan.loot
       buy.append(' · '+(type==='CHEST'?t('Chest','Truhe'):t('Body','Leiche'))+' ('+area(where)+')')
     }
     line(link(book),buy)
     if(!hidden()&&vendors.includes('darrion'))box.append(el('small',
        t('Darrion may refuse to trade after the second part of Forged Rivalries.','Nach dem zweiten Teil von Schmiederivalen kann Darrion den Handel verweigern.')))
     if(!hidden()&&vendors.includes('skip'))box.append(el('small',
        t('Skip trades with Shadows, Guards and Fire Mages. You can also pressure him when discussing Thorus.','Skip handelt mit Schatten, Gardisten und Feuermagiern. Im Gespräch über Thorus kannst du ihn auch unter Druck setzen.')))
   }
   const lessons=db.lessons[base]||[]
   if(weapon&&book)line(t('Schematic · ','Bauplan · '),link('smithing',weapon===1?smith(1)+t(' or higher',' oder höher'):smith(2)))
   if(lessons.length&&!hidden()){
     const tag=lessons[0][1]
     if(tag==='dialogue'){
       const teachers=el('span')
       lessons.forEach(([npc],i)=>{if(i)teachers.append(t(' or ',' oder '));teachers.append(link(npc))})
       line(t('Recipe available in dialogue with ','Rezept im Gespräch mit '),teachers,t(' if the story allows it.',' je nach Storyfortschritt.'))
     }else{
       line(t('Learn the recipe with ','Rezept beim Erlernen von '),link('smithing',smith(tag==='1h'?1:2)),t(' from ',' bei '),link(lessons[0][0]),'.')
     }
   }else if(lessons.length&&!book)line(t('Taught in dialogue. Check your chapter and story progress.','Im Gespräch erlernbar. Prüfe Kapitel und Storyfortschritt.'))
   if(weapon&&!book&&!lessons.length&&!learned)line(t('The recipe exists, but how to learn it is unconfirmed.','Das Rezept ist bekannt. Wie du es lernst, ist unbestätigt.'))
   if(weapon){
     const other=slug===base?link(base+'-master',t('masterwork','Meisterarbeit')):link(base,t('regular version','normale Variante'))
     if(slug===base)line(t('For the ','Für die '),other,t(', learn ',' musst du '),link('smithing',smith(2)),t(' before using a regular Whetstone.',' vor dem Schleifen am normalen Schleifstein lernen.'))
     else line(t('For a masterwork, learn ','Lerne für eine Meisterarbeit '),link('smithing',smith(2)),t(' before using a regular Whetstone. Use the same recipe as for the ', ', bevor du den normalen Schleifstein benutzt. Das Rezept ist dasselbe wie für die '),other,'.')
     line(t('The Orc Whetstone always gives the regular version.','Am Ork Schleifstein entsteht immer die normale Variante.'))
   }
   how.append(box)
 }
 function catalog(){
   const rows=document.getElementById('rows'),compare=document.getElementById('compare')
   if(!rows||!compare||rows.dataset.sourceLabels)return
   rows.dataset.sourceLabels='1'
   const draw=()=>{
     for(const check of rows.querySelectorAll('input[data-compare]')){
       const cell=check.closest('tr')?.cells[1], k=check.dataset.compare, msg=gearLabel(k)
       if(!msg||!cell||cell.querySelector('.craft-tag'))continue
       const tag=el('small',msg,'craft-tag')
       tag.dataset.original=''
       cell.append(tag)
     }
   }
   const table=()=>{
     const body=compare.querySelector('tbody')
     if(!body||body.querySelector('.craft-compare'))return
     const codes=Array.from(compare.querySelectorAll('[data-remove]'),b=>gearLabel(b.dataset.remove))
     if(!codes.some(Boolean))return
     const row=el('tr','','craft-compare')
     row.dataset.original=''
     row.append(el('th',t('Source','Herkunft')),...codes.map(msg=>el('td',msg||t('See item','Siehe Gegenstand'))))
     body.prepend(row)
   }
   for(const [node,paint] of [[rows,draw],[compare,table]]){
     paint()
     new MutationObserver(paint).observe(node,{childList:true})
   }
 }
 function upgrades(){
   const host=document.getElementById('upgrades'),field=id=>host?.querySelector('#gear-'+id)
   if(!host||host.querySelector('.craft-options')||!field('era'))return
   const result=host.querySelector('.upgrade-results'),strength=field('era').closest('.equipment-fields').querySelector('input[type=number]')
   if(!result||!strength)return
   const block=el('details','','craft-options'),heading=el('summary'),list=el('div')
   block.dataset.original=''
   block.append(heading,list)
   result.before(block)
   const damage=p=>(p?.info?.Damage||'').split(', ').reduce((n,s)=>n+Number(s.match(/\d+$/)?.[0]||0),0)
   const save=window.ItemPage?.get()
   const learned=new Set(Array.isArray(save?.extra?.recipes)?save.extra.recipes:[])
   const inventory=new Set(Array.isArray(save?.inventory)?save.inventory.filter(i=>i?.count>0).map(i=>i.slug):[])
   function render(){
     block.hidden=field('slot').value!=='1'
     if(block.hidden)return
     const era=+field('era').value,level=+field('level').value
     const equipped=field('current').value, start=damage(pages.get(equipped))
     const options=[]
     for(const [slug,kind] of Object.entries(db.weapons)){
       const p=pages.get(slug),req=p?.info.Requires?.match(/^Strength (\d+)$/)
       if(!req||Number(req[1])>Number(strength.value)||slug===equipped||damage(p)<=start||inventory.has(slug))continue
       const book=db.needs[slug], merchant=matching(db.plans[book],era,level)[0]
       const lesson=db.lessons[slug]?.find(([,tag])=>tag==='1h')
       const learnedHere=learned.has(slug)
       if(!learnedHere&&!inventory.has(book)&&!merchant&&!lesson)continue
       const source=learnedHere?[t('Recipe learned','Rezept gelernt')]:inventory.has(book)?[link(book),t(' in inventory',' im Inventar')]:
          merchant?[link(book), ' · ',link(merchant[0]),' · '+labelChapter(merchant[1])]:[t('Train with ','Unterricht bei '),link(lesson[0])]
       options.push({p,req:req[1],gain:damage(p)-start,source,kind,learnedHere})
     }
     options.sort((a,b)=>Number(b.learnedHere)-Number(a.learnedHere)||b.gain-a.gain||a.req-b.req)
     heading.textContent=t('Smithing options','Schmiedemöglichkeiten')+' ('+options.length+')'
     list.replaceChildren(el('small',t('Uses regular weapon stats, learned recipes, carried schematics, listed sales and Huno’s basic lessons. Check training, materials and access before crafting.',
         'Vergleicht normale Waffenwerte mit erlernten Rezepten, mitgeführten Bauplänen, Händlerlisten und Hunos Grundkurs. Prüfe Talent, Material und Zugang.')))
     if(!options.length)list.append(el('p',t('No matching smithing upgrades for these settings.','Keine passenden Schmiedeverbesserungen für diese Auswahl.')))
     for(const row of options){
       const box=el('div','','craft-row'),title=el('div'),detail=el('div')
       title.append(link(row.p.slug),el('strong',' +'+row.gain),el('small',damage(row.p)+t(' damage · Strength ',' Schaden · Stärke ')+row.req))
       detail.append(...row.source,el('small',smith(row.kind)))
       box.append(title,detail)
       list.append(box)
     }
   }
   new MutationObserver(render).observe(result,{childList:true})
   render()
 }
 function mount(){
   if(item.slug==='items'){catalog();upgrades()}
   else recipeSource()
 }
 mount()
 const art=document.getElementById('art')
 if(art)new MutationObserver(mount).observe(art,{childList:true})
})()

