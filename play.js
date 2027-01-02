function playTools(p,art,chapter,de,save){
 const W=window.WIKI,by=Object.fromEntries(W.pages.map(x=>[x.slug,x])),t=(a,b)=>de?b:a
 const tr=x=>de&&Object.hasOwn(window.DE||{},x)?window.DE[x]:x
 const $=(q,r=document)=>r.querySelector(q),all=(q,r=document)=>[...r.querySelectorAll(q)]
 const el=(tag,text='')=>{let v=document.createElement(tag);v.textContent=text;return v}
 const url=k=>(de?'de/':'')+by[k].route
 function link(k,title){const a=el('a',title||tr(by[k].title));a.href=url(k);return a}
 const read=(k,d)=>{try{return JSON.parse((window.RunStore?.local || localStorage).getItem('g1r.'+k))??d}catch{return d}}
 const write=(k,v)=>{try{(window.RunStore?.local || localStorage).setItem('g1r.'+k,JSON.stringify(v))}catch{}}
 const button=(label,fn)=>{const a=el('button',label);a.type='button';a.onclick=fn;return a}
 const section=(title,parent)=>{const d=el('details');d.append(el('summary',title));parent.append(d);return d}
 const s=p.slug,ctrl=$('.control',art),footer=$('#foot')
 const safe=read('safe',false)
 if(ctrl){
   const b=button(t('Spoiler shield','Spoilerschutz'),()=>{write('safe',!safe);location.reload()})
   b.setAttribute('aria-pressed',String(safe));b.title=t('Temporarily use the chapter 1 limit and hide story details. Your saved chapter stays unchanged.','Vorübergehend Kapitel 1 anzeigen und Storydetails verbergen. Dein eingestelltes Kapitel bleibt erhalten.')
   if(s==='main'){
     const label=el('label',t('Chapter limit','Kapitelgrenze'))
     label.htmlFor='chapter'
     label.className='chapter-label'
     ctrl.prepend(label)
   }
   ctrl.append(b)
   if(safe){
     $('#chapter').disabled=true
     b.textContent=t('Turn off spoiler shield','Spoilerschutz ausschalten')
     if(s==='main')ctrl.append(el('small',t('The shield limits all playthroughs to chapter 1.','Der Schutz begrenzt alle Durchgänge auf Kapitel 1.')))
   }
 }
 if(safe){
   document.documentElement.classList.add('safe-mode')
   for(const node of all('.reader details,.spoiler,details[open]',art))if(node.id!=='before-selling'&&!node.closest('#tools,.place-page,.beast-page'))node.removeAttribute('open')
   if(['quest-bugs','factions','updates','spells','combat','builds','returning'].includes(s)){
     const root=$('.handbook,.quest-page,.magic-page',art)
     if(root){const d=section(t('Reveal article details','Artikeldetails anzeigen'),art);d.className='reader-guard';d.append(root)}
   }
   if(s==='main'&&location.hash==='#tracker')$('#tracker').open=true
 }
 const top=button('↑',()=>window.scrollTo(0,0));top.className='up-link';top.setAttribute('aria-label',t('Back to top','Nach oben'));footer.append(top)
 const toggle=()=>top.hidden=window.scrollY<850;toggle();window.addEventListener('scroll',toggle,{passive:true})
 if(s!=='main')footer.append(' · ',button(t('Print article','Artikel drucken'),()=>{
   const collapsed=all('details:not([open])',art).filter(d=>!safe&&!chapter&&!d.closest('.spoiler')&&!d.querySelector('.spoiler'))
   collapsed.forEach(d=>d.open=true)
   window.addEventListener('afterprint',()=>collapsed.forEach(d=>d.open=false),{once:true})
   window.print()
 }))
 if(['quests','items','characters','guides','bestiary','locations'].includes(p.parent))footer.append(' · ',link('updates',t('Version and patch notes','Version und Patchhinweise')))
 const seenRaw=read('history',[]),seen=(Array.isArray(seenRaw)?seenRaw:[]).filter(k=>typeof k==='string'&&by[k]&&k!==s)
 if(!safe&&!['search','main'].includes(s))write('history',[s,...seen].slice(0,10))
 if(s==='main'){
   const home=el('section');home.className='resume'
   const latest=safe?[]:seen.filter(k=>!chapter||Number(by[k].info.Chapter||0)<=chapter)
   if(latest.length){
     home.append(link(latest[0],t('Continue reading · ','Weiterlesen · ')+tr(by[latest[0]].title)))
     const recent=section(t('Recently viewed','Zuletzt angesehen'),home)
     for(const k of latest)recent.append(link(k),' · ')
     recent.append(button(t('Clear history','Verlauf löschen'),()=>{write('history',[]);location.reload()}))
   }
   const quests=W.pages.filter(q=>q.walk||q.parent==='quests').filter(q=>!chapter||+q.info.Chapter<=chapter)
   const left=quests.filter(q=>!read('done.'+q.slug,false)&&!['Succeeded','Failed'].includes(save?.questStates?.[q.slug]))
   const now=left.filter(q=>save?.questStates?.[q.slug]==='Running')
   home.append(link('chapter-check',t('Before changing chapters','Vor dem Kapitelwechsel')))
   if(!safe&&now.length)home.append(link(now[0].slug,t('Resume quest · ','Quest fortsetzen · ')+tr(now[0].title)))
   home.append(link('updates',t('Wiki updates','Wiki-Updates')))
   const resume=!safe&&(now.length||latest.length)
   if(resume){
     const active=now.length?home.querySelector('a[href="'+url(now[0].slug)+'"]'):home.querySelector('a')
     if(active){
       active.className='resume-primary'
       $('.hero .shortcuts').before(active)
       for(const recentLink of home.querySelectorAll('a'))if(recentLink.href===active.href&&recentLink.parentElement===home)recentLink.remove()
     }
   }
   if(ctrl){
     const strip=el('div')
     strip.className='home-controls'
     const toolsLink=ctrl.querySelector('a[href$="#tools"]')
     if(toolsLink)home.prepend(toolsLink)
     ctrl.before(strip)
     strip.append(ctrl,home)
   }
   const offline=section(t('Offline reading','Offline lesen'),$('#tools'))
   const message=el('output')
   offline.append(el('p',t('Download the articles and tools in this language. Keep this tab open until the download finishes. Open any pictures or maps you need while you’re still online.','Lade die Artikel und Werkzeuge in dieser Sprache herunter. Lass diesen Tab offen, bis der Download fertig ist. Öffne Bilder und Karten, die du brauchst, solange du noch online bist.')))
   offline.append(button(t('Download articles','Artikel herunterladen'),async ev=>{
     const action=ev.currentTarget
     if(!navigator.serviceWorker||!window.caches){message.textContent=t('Offline storage unavailable','Offline-Speicher nicht verfügbar');return}
     action.disabled=true
     try{
       await navigator.serviceWorker.ready
       const cache=await caches.open('g1r-wiki-read-v3')
       const files=new Set(W.pages.map(x=>new URL((de?'de/':'')+(x.route||'./'),document.baseURI).href))
       for(const name of ['map.html','leaflet.js','leaflet.css','fonts.css','boot.js','save-reader-worker.js','save-reader.wasm','save-reader-recipes.json','save-reader-npcs.json','save-reader-items.json','save-reader-quests.json',W.searchFile])files.add(new URL(name,document.baseURI).href)
       let bad=0,done=0
       // Article scripts and styles are discovered below. The inline quest map
       // creates its image at runtime, so include it in the initial download.
       files.add(new URL('img/worldmap.webp',document.baseURI).href)
       files.add(new URL('img/worldmap-full.webp',document.baseURI).href)
       for(const a of all('link[rel=stylesheet],script[src]'))files.add(a.src||a.href)
       const queue=[...files]
       let pending=0
       await Promise.all(Array.from({length:3},async()=>{
         while(queue.length){
           const key=queue.shift();pending++
           try{
             const r=await fetch(key)
             if(!r.ok)throw Error()
             if(!navigator.serviceWorker.controller)await cache.put(key,r.clone())
             if(key.endsWith('/')){
               const doc=await r.text()
               for(const [,name] of doc.matchAll(/(?:src|href)="([\w.-]+\.(?:css|js)(?:\?v=[\w]+)?)"/g)){
                 const add=new URL(name,document.baseURI).href
                 if(!files.has(add)){files.add(add);queue.push(add)}
               }
             }
           }catch{bad++}
           pending--;message.textContent=++done+' / '+(done+pending+queue.length)
         }
       }))
       message.textContent=bad?bad+t(' files failed. Retry while online.',' Dateien fehlen. Online erneut versuchen.'):t('Articles available offline.','Artikel offline verfügbar.')
     }catch{message.textContent=t('Download failed','Download fehlgeschlagen')}finally{action.disabled=false}
   }),message)
 }
 const manual=$('.handbook')
 if(manual){
   for(const box of all('.standing-plan',manual)){
     const options=all('select',box)
     const update=ev=>{
       for(const option of options){
         if(ev?.target!==option&&+ev?.target.value&&['quest-out-of-sight','quest-a-new-fence-for-fisk'].includes(ev.target.dataset.standing)&&['quest-out-of-sight','quest-a-new-fence-for-fisk'].includes(option.dataset.standing))option.value='0'
         write('standing.'+option.dataset.standing,option.value)
       }
       const sum=options.reduce((n,a)=>n+Number(a.value),0)
       $('output',box).textContent=sum+' / '+box.dataset.goal+' · '+Math.max(0,box.dataset.goal-sum)+t(' remaining',' fehlen')
     }
     options.forEach(a=>{a.value=read('standing.'+a.dataset.standing,'0');a.onchange=update})
     update()
   }
   for(const tab of all('table',manual)){
     const heads=all('th',tab).map(h=>h.textContent)
     for(const row of all('tbody tr',tab)){
       all('td',row).forEach((td,i)=>{
         td.dataset.col=heads[i]
         const body=document.createElement('div')
         body.append(...td.childNodes);td.append(body)
       })
       if(s==='weapons'&&row.cells.length===7){
         const toggle=button(t('Show traders','Händler anzeigen'),()=>{
           const open=row.classList.toggle('expanded')
           toggle.setAttribute('aria-expanded',String(open))
           toggle.textContent=open?t('Hide traders','Händler ausblenden'):t('Show traders','Händler anzeigen')
         })
         toggle.setAttribute('aria-expanded','false');toggle.className='mobile-expand'
         row.cells[2].firstElementChild.append(toggle)
         row.classList.add('gear-row')
       }
       const key=row.querySelector('input[data-save]')?.dataset.save
       if(key)row.id='track-'+key
     }
   }
   const checks=all('input[data-save]',manual)
   if(checks.length){
     const meter=el('output');meter.className='completion'
     const update=()=>{
       const unique=new Map(checks.map(c=>[c.dataset.save,c.checked]))
       meter.textContent=[...unique.values()].filter(Boolean).length+' / '+unique.size+t(' checked',' abgehakt')
     }
     const firstStep=$('.start-step',manual)
     if(firstStep)firstStep.before(meter)
     else ($('.reading-tools',manual)||$('.reader-guard',manual)||manual).append(meter)
     manual.addEventListener('change',()=>queueMicrotask(update));update()
   }
 }
 if(s==='crafting')workshop()
 function workshop(){
   const data=W.workshop
   const root=el('section');root.className='craft-plan';root.setAttribute('data-original','')
   const recipes=Object.keys(data).filter(k=>data[k].chain.length)
   const name=k=>tr(by[k].title)+(by[k].dist?.[+de]?' · '+by[k].dist[+de]:'')
   const choice=el('select'),runs=el('input'),preset=el('select'),era=el('select'),result=el('div'),permalink=el('a',t('Recipe link','Rezeptlink'))
   const q=new URLSearchParams(location.search)
   recipes.sort((a,b)=>name(a).localeCompare(name(b)))
   for(const k of recipes)choice.add(new Option(name(k),k))
   if(recipes.includes(q.get('make')))choice.value=q.get('make')
   runs.type='number';runs.min=1;runs.max=999;runs.value=String(Math.max(1,Math.min(999,Math.floor(+q.get('runs')||1))))
   for(const v of [t('Novice','Anfänger'),'Gothic',t('Hard','Schwer')])preset.add(new Option(v))
   preset.selectedIndex=1
   for(let i=1;i<=(chapter||6);i++)era.add(new Option(t('Chapter ','Kapitel ')+i,i))
   era.value=String(chapter||save?.chapter||1)
   root.append(el('h2',t('Plan a craft','Herstellung planen')))
   for(const [a,label] of [[choice,t('Result','Ergebnis')],[runs,t('Batches','Durchgänge')],[preset,t('Stock','Bestand')],[era,t('Through','Bis')]]){
     const l=el('label',label+' ');l.append(a);root.append(l);a.oninput=render
   }
   root.append(permalink,result)
   const held={}
   for(const v of save?.inventory||[])held[v.slug]=(held[v.slug]||0)+v.count
   function plan(k,n){
     const stock={...held},need={},steps=[]
     for(const [station,ingredients,normal,master,books,skills] of [...data[k].chain].reverse()){
       const out=[...normal,...master].find(([key])=>key===k||need[key]>0)
       if(!out)continue
       const [key,count]=out
       const batches=key===k?n:Math.ceil((need[key]||0)/count)
       delete need[key]
       if(!batches)continue
       steps.unshift({station,ingredients,normal,master,batches,books,skills,key})
       for(const [id,m] of ingredients){
         const used=Math.min(stock[id]||0,m*batches)
         stock[id]=(stock[id]||0)-used
         need[id]=(need[id]||0)+m*batches-used
       }
     }
     return {steps,need}
   }
   function render(){
     const k=choice.value,n=Math.max(1,Math.min(999,Math.floor(+runs.value||1)))
     permalink.href=url('crafting')+'?make='+k+'&runs='+n
     const {steps,need}=plan(k,n)
     result.replaceChildren()
     const list=el('ol')
     for(const {station,ingredients,normal,master,batches,books,skills,key} of steps){
       const line=el('li',batches+' × '+tr(station)+' · ')
       ingredients.forEach(([id,m],i)=>{if(i)line.append(' + ');line.append(m*batches+' × ',link(id))})
       line.append(' → ',link(key))
       if(master.length){
         const wantMaster=master.some(r=>r[0]===key)
         line.append(' · ',link('smithing',t('Two-Hand Smithing','Zweihand-Schmieden')),
           wantMaster?t(' must be learned before using a regular Whetstone. Avoid the Orc Whetstone.',' vor dem Schleifen lernen. Benutze den normalen Schleifstein, nicht den Ork Schleifstein.'):
             t(' gives the masterwork at a regular Whetstone. The Orc Whetstone gives the regular version.',' ergibt am normalen Schleifstein die Meisterarbeit. Am Ork Schleifstein entsteht die normale Variante.'))
       }
       for(const id of books)if(by[id])line.append(' · ',link(id))
       if(skills.includes('One-Hand Smithing')&&skills.includes('Two-Hand Smithing'))line.append(' · '+t('Schematic · One-Hand Smithing or higher','Bauplan · Einhand-Schmieden oder höher'))
       else if(skills.length===1&&skills[0]==='Two-Hand Smithing')line.append(' · '+t('Schematic · Two-Hand Smithing','Bauplan · Zweihand-Schmieden'))
       else if(skills.length)line.append(' · '+skills.map(tr).join(' / '))
       list.append(line)
     }
     result.append(list,link(k),el('h3',save?t('Still needed after inventory','Fehlend nach Inventarabgleich'):t('Raw materials','Rohstoffe')))
     const missing=Object.keys(need).filter(id=>need[id]>0)
     let total=0,unknown=false
     for(const id of missing){
       const line=el('p',need[id]+' × '),source=data[id]
       line.append(link(id))
       const value=Number(source?.value?.replace(/[^0-9]/g,''))
       const traders={}
       for(const [who,c,...qty] of source?.stock||[])if(c&&c<=+era.value)traders[who]=(traders[who]||0)+qty[preset.selectedIndex]
       let left=need[id]
       for(const [who,m] of Object.entries(traders).sort((a,b)=>b[1]-a[1])){
         if(!left||!m)continue
         const buy=Math.min(left,m);left-=buy
         line.append(' · ',link(who),' × '+buy)
         if(value)total+=buy*value;else unknown=true
       }
       if(left){unknown=true;line.append(t(' · Not covered by stock · ',' · Nicht im Bestand · ')+left)}
       if(source?.world.length)line.append(' · '+source.world.map(([a,,d])=>tr(a)+' ↻ '+d+t(' days',' Tage')).join(', '))
       result.append(line)
     }
     result.append(el('p',t('Estimated purchases','Geschätzter Einkauf')+' · '+total+t(' ore',' Erz')+(unknown?t(' (partial)',' (Teilbetrag)'):'')))
     result.append(el('small',t('Same listed price per trader. Uses cumulative stock, largest supply first. Earlier purchases, access and skills are not checked.','Gleicher Listenpreis je Händler. Kumulierte Bestände, größtes Angebot zuerst. Frühere Käufe, Zugang und Fertigkeiten bleiben unberücksichtigt.')))
     if(missing.length){
       const a=el('a',t('Map missing materials','Fehlende Zutaten auf der Karte'));a.href='map.html?materials=1'+(de?'&lang=de':'')
       a.onclick=()=>{try{(window.RunStore?.session || sessionStorage).setItem('g1r.materials',JSON.stringify(missing))}catch{}}
       result.append(el('br'),a)
     }
     const stationMap=el('a',t('Workstations on map','Werkstätten auf der Karte'))
     stationMap.href='map.html?group=Workstations'+(de?'&lang=de':'')
     result.append(' · ',link('merchants'),' · ',link('exploration'),' · ',stationMap)
     const branches=recipes.filter(id=>id!==k&&data[id].chain.some(r=>r[1].some(v=>v[0]===k)))
     if(branches.length){
       const tree=section(t('What to make next','Weiterverarbeitung'),result)
       for(const id of branches){
         const a=link(id,name(id));a.href=url('crafting')+'?make='+id
         tree.append(a,' · ')
       }
     }
     if(save){
       const ready=section(t('Materials sufficient for one batch','Zutaten für einen Durchgang vorhanden'),result)
       for(const id of recipes)if(!Object.values(plan(id,1).need).some(Boolean))ready.append(link(id),' · ')
     }
   }
   ctrl.after(root);render()
   window.WikiShopping?.mount({root,choice,runs,preset,era,chapter,de,save})
 }
 window.WikiComments?.mount(p,art,chapter,de)
}
