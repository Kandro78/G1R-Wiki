(() => {
 'use strict'
 const el=(tag,cls,label)=>{
   const n=document.createElement(tag)
   if(cls)n.className=cls
   if(label)n.textContent=label
   return n
 }
 function action(label,fn){
   const b=el('button','walk-link',label)
   b.type='button'
   b.onclick=fn
   return b
 }
 function href(title,url){
   const a=el('a','',title)
   a.href=url
   return a
 }
 function decide(p,art,t,de){
   const d=p.walkDecision
   if(!d)return
   const id=p.slug.slice(6),camps=!d.step||id.startsWith('admission-to-')
   const step=d.step?art.querySelector('#guide-step-'+d.step):art.querySelector('h2')
   if(!step||art.querySelector('.walk-decision'))return
   const select=art.querySelector('.qpath')
   const panel=el('details','walk-decision')
   panel.id='compare-choices'
   const title=camps?t('Compare camps','Lager vergleichen'):id==='casting-shadows'?t('Compare standing points','Rufpunkte vergleichen'):t('Options and consequences','Möglichkeiten und Folgen')
   panel.append(el('summary','',title+t(' (spoilers)',' (Spoiler)')))
   if(camps)panel.append(el('p','',t('Accepting membership closes the other two admission quests. Finish any jobs you want from the other camps first.','Mit dem Beitritt enden die Aufnahmequests der beiden anderen Lager. Erledige vorher noch offene Aufträge, die du dort machen willst.')))
   if(id==='the-path-chosen')panel.append(el('p','',t('Opening the temple ends both Muk’s and Ur-Nazkrog’s quests.','Öffnest du den Tempel, enden die Aufträge von Muk und Ur-Nazkrog.')))
   if(id==='casting-shadows')panel.append(el('p','',t('You need 16 points. The first five jobs here give 17 in total.','Du brauchst 16 Punkte. Die ersten fünf Aufträge bringen zusammen 17.')))
   const table=el('table'),head=table.createTHead().insertRow()
   const labels=[camps?t('Camp','Lager'):t('Choice','Wahl'),t('What you need','Voraussetzung'),t('What changes','Folge')]
   for(const label of labels){
     const th=el('th','',label)
     th.scope='col'
     head.append(th)
   }
   const body=table.createTBody()
   for(const [i,row] of d.rows.entries()){
     const tr=body.insertRow(),th=el('th')
     th.scope='row'
     tr.append(th)
     if(camps){
       const slug='admission-to-the-'+['old','new','swamp'][i]+'-camp'
       th.append(slug===id?row[0]:href(row[0],(de?'de/':'')+'quests/'+slug+'/'))
     }else th.append(row[0])
     for(const j of [1,2]){
       const td=tr.insertCell()
       td.dataset.title=labels[j]
       td.textContent=row[j]
     }
     if(select?.options[i+1]&&select.options.length===d.rows.length+1){
       th.append(action(t('View steps','Schritte zeigen'),()=>{
         select.value=String(i)
         select.dispatchEvent(new Event('change',{bubbles:true}))
         for(let box=select.closest('details');box;box=box.parentElement.closest('details'))box.open=true
         select.focus({preventScroll:true})
         select.scrollIntoView({block:'center'})
       }))
     }
   }
   panel.append(table)
   const marker=step.closest('li')
   if(!d.step)step.before(panel)
   else if(marker){
     const nested=[...marker.children].find(n=>n.matches('ol,ul,details,.quest-pictures'))
     if(nested)nested.before(panel)
     else marker.append(panel)
   }
   const items=[...art.querySelectorAll('.qquick details:first-of-type .qitem')]
   const or=(a,b)=>{if(items[a]&&items[b])items[b].before(el('span','walk-or',t(' or ',' oder ')))}
   if(['the-herb-merchant','ulberts-storage-shed'].includes(id)){or(0,1);or(1,2)}
   if(id==='ulberts-storage-shed'){items[3]?.before(el('br'));or(3,4)}
   if(id==='forged-rivalries')or(0,1)
 }

 // Story anchors refer to schedule variants, not to an automatic chapter switch.
 const mine=[2,'the-minecrawler-nest',1,'During the search for the nest','Bei der Suche nach dem Nest']
 const moves={
   diego:[[1,'test-of-faith',1,'After Diego gives you the glossary','Nach Erhalt des Glossars von Diego'],[2,mine[1],3,...mine.slice(3)],[3,'the-focus-below-the-stone-circle',9,'During the focus quest at the stone circle','Bei der Fokussuche am Steinkreis']],
   lester:[[2,mine[1],3,...mine.slice(3)],[3,'the-focus-at-the-mountain-fortress',15,'During the focus quest at the mountain fortress','Bei der Fokussuche in der Bergfestung']],
   milten:[[1,'a-letter-from-the-fire-mages',1,'When delivering the letter','Bei der Übergabe des Briefs'],[2,mine[1],2,...mine.slice(3)],[3,'the-focus-in-the-troll-canyon',8,'During the troll hunt with Milten','Bei der Trolljagd mit Milten']],
   gorn:[mine,[3,'the-focus-in-the-monastery-ruins',11,'During the focus quest at the monastery','Bei der Fokussuche am Kloster'],[4,'recovering-the-free-mine',17,'During the fight for the Free Mine','Bei der Befreiung der Freien Mine']],
   mordrag:[[1,'admission-to-the-new-camp',1,'After Mordrag moves to the New Camp','Nach Mordrags Umzug ins Neue Lager']]
 }
 function locate(p,art,limit,t,de){
   const selector=art.querySelector('#npc-routine'),day=art.querySelector('#npc-day')
   if(!selector||!day||art.querySelector('.walk-find'))return
   const get=(r,k)=>k==='place'&&p.finder?.[r.way]?.label?.[+de]||de&&r[k+'De']||r[k]
   const at=(rows,time)=>rows.filter(r=>r.time<=time).at(-1)||rows.at(-1)
   const url='map.html?pin='+p.slug+(de?'&lang=de':'')
   const spot=(label,xy)=>href(label,url+'#spot='+xy.join(','))
   const save=window.ItemPage?.get(),npc=save?.npcs?.[p.slug]
   const block=el('div','walk-find'),main=el('div')
   const origin=at(p.routines[0].rows,'12:00')
   const name=de&&p.npcTitleDe||p.title
   const intro=el('p')
   const lead=(a,b)=>intro.append(el('strong','',t(a,b)),' ')
   if(npc?.dead){
     lead('Recorded dead in your save.','Im Spielstand als verstorben vermerkt.')
     intro.append(t('The schedule below is for reference.','Der Tagesablauf dient nur als Vergleich.'))
   }else if(npc?.point){
     lead('Check your save first.','Sieh zuerst im Spielstand nach.')
     intro.append(href(t('Open saved position','Gespeicherte Position öffnen'),url+'#saved'))
   }else if(!p.finder){
     lead('Where to look first','Erste Anlaufstelle')
     intro.append(spot(get(origin,'place'),origin.xy),t(' around noon on the usual schedule.',' gegen Mittag im normalen Tagesablauf.'))
   }
   if(p.slug==='diego'&&!npc?.dead&&!npc?.point&&!selector.hidden)intro.append(' ',t('Already have his glossary? Check the ','Schon das Glossar erhalten? Suche im '),spot(t('Old Camp','Alten Lager'),at(p.routines[1].rows,'12:00').xy),'.')
   if(intro.childNodes.length)main.append(intro)
   const alt=el('details','walk-missing')
   alt.append(el('summary','',t('Can’t find ','Wo ist ')+name+'?'))
   const list=el('ul'),add=(...bits)=>{const li=el('li');li.append(...bits);list.append(li)}
   const options=new Set([...selector.options].map(o=>+o.value))
   const pick=(k,label,minutes)=>action(label,()=>{
     selector.value=String(k)
     if(minutes!=null)art.querySelector('#npc-hour').value=String(minutes)
     art.querySelector('#npc-rain').checked=false
     selector.dispatchEvent(new Event('change',{bubbles:true}))
     day.scrollIntoView({block:'nearest'})
   })
   const capped=()=>selector.hidden&&selector.options.length>1
   const refresh=()=>{
     list.replaceChildren()
     const k=+selector.value,s=p.routines[k]
     const home=at(s.rows,'12:00'),key=r=>r.xy?.map(n=>n.toFixed(3)).join()
     const rest=s.rows.find(r=>r.xy&&key(r)!==key(home)&&r.activity==='Sleeps')||s.rows.find(r=>r.xy&&key(r)!==key(home))
     if(rest){
       const [h,m]=rest.time.split(':').map(Number)
       const label=rest.time+' · '+get(rest,'activity')+' · '+get(rest,'place')
       add(t('Another stop on this schedule is at ','Ein weiterer Halt in diesem Ablauf ist um '),pick(k,label,h*60+m),'.')
     }
     if(s.rainRows)add(t('If it’s raining, check Rain below for the wet weather schedule.','Aktiviere bei Regen unten das Feld Regen für den geänderten Ablauf.'))
     if(capped()){
       add(t('Story routines are hidden. Reveal them below to check other locations.','Weitere Tagesabläufe sind ausgeblendet. Zeige sie unten an, um andere Orte zu prüfen.'))
     }else{
       const seen=new Set([key(home)]),story=moves[p.slug]||[]
       const candidates=[]
       for(const [ch,q,i,en,ger] of story){
         if(!options.has(i)||i===k||limit&&ch>limit)continue
         const row=at(p.routines[i].rows,'12:00')
         if(!row.xy||seen.has(key(row)))continue
         seen.add(key(row))
         const active=save?.questStates?.['quest-'+q]==='Running'
         candidates.push({i,row,n:active?0:save?.chapter===ch?1:2,label:t(en,ger),ch})
       }
       if(k&&origin.xy&&!seen.has(key(origin))){
         seen.add(key(origin))
         candidates.push({i:0,row:origin,n:3,label:t('Usual day','Normaler Tagesablauf')})
       }
       if(!story.length)for(const i of options){
         if(!i)continue
         const row=at(p.routines[i].rows,'12:00')
         if(!row.xy||seen.has(key(row))||/unknown|away\)/.test(row.place)&&/\d{3,} m/.test(row.place))continue
         const trigger=(get(p.routines[i],'trigger')||'').split(' · ')[0]
         const label=!trigger||p.routines[i].trigger==='Trigger unconfirmed'?t('Other possible stop','Möglicher weiterer Ort'):trigger
         candidates.push({i,row,n:4,label})
         seen.add(key(row))
         if(candidates.length>=3)break
       }
       for(const {i,row,label,ch} of candidates.sort((a,b)=>a.n-b.n)){
         add(ch?t('Chapter ','Kapitel ')+ch+' · ':'',label+' · ',pick(i,get(row,'place'),720))
       }
     }
     if(!list.children.length||s.rows.length===1)add(t('Check the marked spot at midday. A conversation or a quest can interrupt the routine.','Prüfe die Markierung mittags. Gespräche oder Aufträge können den Ablauf unterbrechen.'))
   }
   alt.append(list)
   alt.ontoggle=()=>{if(alt.open)refresh()}
   if(!npc?.dead)main.append(alt)
   block.append(main)
   const photo=p.walkPhoto
   if(photo&&!npc?.dead){
     const fig=el('figure','walk-photo'),img=el('img')
     fig.dataset.gallery=''
     const caption=(p.slug==='mordrag'?t('After moving camps','Nach dem Lagerwechsel')+' · ':'')+photo.label+' · '+t('Midday','Mittags')
     img.alt=name+' · '+caption
     img.dataset.cap=img.alt
     img.src=photo.src;img.width=1280;img.height=720;img.loading='lazy';img.tabIndex=0
     const cap=el('figcaption')
     cap.append(spot(t('Photo location','Aufnahmeort'),photo.xy),' · '+caption)
     fig.append(img,cap)
     block.append(fig)
   }
   selector.closest('.npc-controls').before(block)
   function update(){
     const photoEl=block.querySelector('figure')
     if(photoEl)photoEl.hidden=!!(photo.index&&capped())
     if(alt.open)refresh()
     // Use the very same coordinates as the day table and its map link.
     const a=day.querySelector('.minimap'),pin=a?.querySelector('i')
     if(!pin)return
     const xy=[parseFloat(pin.style.left),parseFloat(pin.style.top)]
     if(!xy.every(Number.isFinite))return
     const scale=7
     a.classList.add('walk-detail-map')
     for(const [axis,n] of ['left','top'].entries()){
       const offset=Math.min(0,Math.max(100-scale*100,50-xy[axis]*scale))
       a.querySelector('img').style[n]=offset+'%'
       pin.style[n]=(offset+xy[axis]*scale)+'%'
     }
   }
   new MutationObserver(update).observe(day,{childList:true})
   new MutationObserver(()=>{if(alt.open)refresh();const fig=block.querySelector('figure');if(fig)fig.hidden=!!(photo.index&&capped())}).observe(selector,{attributes:true,attributeFilter:['hidden']})
   update()
 }
 window.WalkHelp={mount(p,art,limit,de){
   const t=(a,b)=>de?b:a
   if(p.routines?.length)locate(p,art,limit,t,de)
   if(p.walkDecision)decide(p,art,t,de)
 }}
})()

