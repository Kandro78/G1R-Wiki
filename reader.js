function enhanceWiki(p,art,chapter,de){
 const t=(a,b)=>de?b:a,save=window.ItemPage?.get(),extra=save?.extra||{},s=p.slug
 const all=(q,root=art)=>[...root.querySelectorAll(q)]
 const pages=window.WIKI.pages,by=Object.fromEntries(pages.map(x=>[x.slug,x]))
 const read=k=>{try{return !!JSON.parse((window.RunStore?.local || localStorage).getItem('g1r.'+k))}catch{return false}}
 const node=(tag,text)=>{const a=document.createElement(tag);a.textContent=text;return a}
 const link=k=>{const x=by[k],a=node('a',de?window.DE?.[x.title]||x.title:x.title);a.href=(de?'de/':'')+x.route;return a}
 const proof=(k,i)=>save?.questStates?.[i?k+'/'+i:k]
 const state=k=>({Succeeded:t('Completed','Abgeschlossen'),Running:t('Active','Aktiv'),Failed:t('Failed','Gescheitert'),Available:t('Available','Verfügbar')})[k]
 if(p.parent==='items'&&save){
   for(const el of all('[data-objective]')){
     const {objective:k,row,qty}=el.dataset
     if(chapter&&+by[k].info.Chapter>chapter)continue
     const n=save.inventory.filter(i=>i.slug===s).reduce((a,b)=>a+b.count,0)
     const status=proof(k)==='Failed'||proof(k)==='Succeeded'?proof(k):proof(k,row)||proof(k)
     el.append(' · '+[state(status),t('Carried ','Im Inventar ')+n+'/'+qty].filter(Boolean).join(' · '))
   }
   for(const [key,en,ger] of [['books','Read in save','Im Spielstand gelesen'],['recipes','Recipe learned','Rezept gelernt']])if(extra[key]?.includes(s))art.querySelector('#item-profile')?.append(node('p',t(en,ger)))
 }
 const filter=(root,rows)=>{
   if(!rows.length)return
   const bar=node('div',''),field=node('input',''),count=node('output','')
   bar.className='reading-tools';field.type='search';field.placeholder=t('Search this guide','Seite durchsuchen');field.setAttribute('aria-label',field.placeholder)
   const entries=rows.map(r=>[r,r.textContent.toLowerCase()])
   field.oninput=()=>{
     let visible=0
     for(const [r,text] of entries){r.hidden=!text.includes(field.value.trim().toLowerCase());if(!r.hidden)visible++}
     count.textContent=visible+' / '+entries.length+t(' shown',' angezeigt')
     for(const section of all('section[data-era]',root))section.hidden=!section.querySelector('tbody tr:not([hidden])')
     for(const table of all('table',root)){
       const wrap=table.closest('.table-wrap')||table
       wrap.hidden=!table.querySelector('tbody tr:not([hidden])')
       let h=wrap.previousElementSibling
       if(h?.matches('p')&&h.previousElementSibling?.matches('h2')){h.hidden=wrap.hidden;h=h.previousElementSibling}
       if(h?.matches('h2'))h.hidden=wrap.hidden
     }
   }
   field.oninput();bar.append(field,count);root.prepend(bar)
 }
 const guide=art.querySelector('.handbook')
 if(guide){
   if(chapter){
     for(const n of all('[data-era]',guide))if(+n.dataset.era>chapter)n.remove()
     if(s==='chapter-check'){
       for(const row of all('[data-era] tbody tr',guide)){
         const risk=row.cells[4]
         if(!risk||!risk.textContent.trim()||risk.textContent.trim()==='·')continue
         const d=node('details','')
         d.className='chapter-risk'
         d.append(node('summary',t('Show risk','Risiko anzeigen')),...risk.childNodes)
         risk.append(d)
       }
     }
     if(['secrets','rare','unique','quest-bugs','magic','smithing','alchemy','hunting','permanent','ore','achievements'].includes(s)){
       const wrap=node('details','');wrap.className='reader-guard';wrap.append(node('summary',t('Reveal spoilers in this guide','Spoiler in dieser Spielhilfe anzeigen')),...guide.childNodes);guide.append(wrap)
     }
     document.querySelector('#navpage').hidden=true
   }
   for(const c of all('[data-save]',guide)){
     c.checked=read(c.dataset.save)
     c.setAttribute('aria-label',c.parentNode.textContent.trim()||c.closest('tr,li')?.querySelector('a')?.textContent||t('Done','Erledigt'))
   }
   for(const n of all('[data-proof]',guide)){
     const k=n.dataset.proof,v=extra.progress?.[k],goal=window.SaveReader?.goals?.[k]||1
     if(v!=null)n.textContent=Math.min(v,goal)+' / '+goal
     else if(save)n.textContent=k==='ACH_Challenge_01'&&!extra.slept?t('No sleep recorded','Kein Schlaf'):t('Not in slot','Nicht im Slot')
     if(k==='ACH_Challenge_01'&&extra.slept)n.textContent=t('Slept','Geschlafen')
   }
   for(const r of all('tr',guide)){
     const k=r.querySelector('[data-save]')?.dataset.save.slice(5)
     if(k&&state(proof(k)))r.cells[0].append(state(proof(k)))
   }
   const rows=all('tbody tr',guide)
   const scope=guide.querySelector(':scope > .reader-guard')
   if(rows.length>8)filter(scope||guide,rows)
   if(scope)scope.prepend(scope.querySelector('summary'))
   guide.addEventListener('change',ev=>{
     const k=ev.target.dataset.save
     if(k)for(const box of all('[data-save]',guide))if(box.dataset.save===k)box.checked=ev.target.checked
   })
 }
 playTools(p,art,chapter,de,save)
 const story=s==='story'||p.parent==='story',books=s==='game-books',screens=s==='loading-screens'
 if(!(story||books||screens||s==='paintings'))return
 const heads=all(':scope > h2'),groups=[]
 const origin=new Map(pages.map(x=>[new URL((de?'de/':'')+x.route,document.baseURI).pathname,x.slug]))
 const slug=a=>origin.get(a.pathname)
 const main=node('section','');main.className='reader'
 if(!heads.length)return
 heads[0].before(main)
 if(story){
   const paths=node('p','')
   for(const k of ['factions','before-joining','chapter-check','story-old-camp','story-new-camp','story-swamp-camp'])if(k!==s)paths.append(link(k),' · ')
   main.append(paths)
 }else if(books){
   main.append(node('p',t('45 books are published here. The reader test covered 46. Use the item links for sources.','Hier stehen 45 Bücher. Der Lesetest umfasste 46. Die Gegenstandsseiten zeigen die Fundorte.')),link('magic'),' · ',link('quest-the-stranger'))
 }
 for(const [i,head] of heads.entries()){
   const next=heads[i+1],wrap=node('details',''),summary=node('summary','')
   const ch=+(head.textContent.match(/(?:Chapter|Kapitel)\s+(\d)/i)?.[1]||0)
   let n=head.nextElementSibling
   while(n&&n!==next){const a=n.nextElementSibling;wrap.append(n);n=a}
   summary.append(head);wrap.prepend(summary);main.append(wrap)
   if(chapter&&ch>chapter){wrap.remove();continue}
   groups.push(wrap)
   wrap.open=story?(!ch||ch===(chapter||save?.chapter||1)):i===0
   if(books){
     const key=all('a',wrap).map(slug).find(k=>k?.startsWith('item-'))
     if(key){
       const box=node('input',''),lab=node('label','')
       box.type='checkbox';box.dataset.save='read.'+key;box.checked=read(box.dataset.save)
       lab.append(box,t(' Read',' Gelesen'))
       if(extra.books?.includes(key))lab.append(t(' · Read in save',' · Im Spielstand gelesen'))
       summary.after(lab)
       if(/magic|magie/i.test(head.textContent))lab.append(' · ',link('magic'))
     }
   }
   if(screens)summary.after(link('story'))
   if(story&&ch){
     const keys=[...new Set(all('a',wrap).map(slug).filter(k=>k?.startsWith('quest-')))]
     const optional=pages.filter(q=>q.parent==='quests'&&+q.info.Chapter===ch&&q.info.Type==='Side quest'&&(!p.info.Camp||!['Old Camp','New Camp','Swamp Camp'].includes(q.info.Camp)||p.info.Camp===q.info.Camp))
     if(optional.length){
       const list=node('details','')
       list.append(node('summary',t('Side quests in this chapter','Nebenquests in diesem Kapitel')+' ('+optional.length+')'))
       optional.forEach(q=>{const line=node('p','');line.append(link(q.slug),' ',state(proof(q.slug))||'');list.append(line)})
       wrap.append(list)
     }
     const k=keys.find(k=>proof(k)==='Running')||keys.find(k=>!read('done.'+k)&&!['Succeeded','Failed'].includes(proof(k)))
     if(k&&(!ch||ch===1||save?.chapter>=ch)){
       const prompt=node('p',proof(k)==='Running'?t('Active quest · ','Aktive Quest · '):t('First unchecked quest · ','Erste offene Quest · '))
       prompt.append(link(k));summary.after(prompt)
     }
   }
 }
 if(!story)filter(main,groups)
 if(chapter&&!story){
   const guard=node('details','')
   guard.className='reader-guard'
   main.before(guard);guard.append(node('summary',t('Reveal gallery and story details','Galerie und Handlung anzeigen')),main)
   document.querySelector('#navpage').hidden=true
 }
 for(const a of document.querySelectorAll('[data-go]'))a.addEventListener('click',()=>{
   const head=document.getElementById(a.dataset.go)
   if(head?.closest('.reader')){const d=head.closest('details');d.hidden=false;d.open=true}
 },true)
 const img=document.getElementById('lbimg')
 let start
 img.addEventListener('touchstart',ev=>{start=ev.touches[0].clientX},{passive:true})
 img.addEventListener('touchend',ev=>{
   const dx=ev.changedTouches[0].clientX-start
   if(Math.abs(dx)>55)document.getElementById(dx>0?'lbprev':'lbnext').click()
 })
}
