// First chapter admission planner. Keep trial choices on this page and never edit save data.
;(()=>{
 'use strict'
 const page=document.querySelector('meta[name=wiki-page]')?.content
 const match=/^quest-admission-to-the-(old|new|swamp)-camp$/.exec(page)
 if(!match&&!['joining-a-camp','before-joining'].includes(page))return
 const de=document.documentElement.lang==='de', t=(en,ger)=>de?ger:en
 const by=new Map(window.WIKI.pages.map(p=>[p.slug,p]))
 const admission=k=>'quest-admission-to-the-'+k+'-camp'
 const names={old:t('Old Camp','Altes Lager'),new:t('New Camp','Neues Lager'),swamp:t('Swamp Camp','Sumpflager')}
 const targets={old:16,new:45,swamp:4}
 const fields={old:'Points_OC',new:'Points_NC',swamp:'Kalom_Counter'}
 const outfits={old:'item-shadow-s-dress',new:'item-bandit-s-dress',swamp:'item-novice-s-armor'}
 const q=k=>'quest-'+k
 const listQuest=q('something-the-matter'),faith=q('test-of-faith'),raid=q('the-raid')
 // Admission articles include only their own lockouts. Mirror the other two
 // sets from the joining guide so comparing camps needs no requests.
 const risks={
   old:['the-raid','a-ring-for-fingers','out-of-sight'],
   new:['test-of-faith','casting-shadows','a-ring-for-fingers','a-new-fence-for-fisk','the-cults-recipe','out-of-sight'],
   swamp:['the-raid','test-of-faith','casting-shadows','a-ring-for-fingers','a-new-fence-for-fisk','the-cults-recipe','out-of-sight']
 }
 function lockouts(c){
   if(window.WIKI.campLocks)return window.WIKI.campLocks.filter(([,a])=>a.includes(admission(c))).map(([s])=>s)
   return by.get(admission(c))?.walk?.risks || [...risks[c].map(q),...Object.keys(names).filter(k=>k!==c).map(admission)]
 }
 function el(tag,label,cls){
   const n=document.createElement(tag)
   if(label!=null)n.textContent=label
   if(cls)n.className=cls
   return n
 }
 function link(s){
   const p=by.get(s)
   if(!p)return document.createTextNode('')
   const a=el('a',de?p.npcTitleDe||p.de||window.DE?.[p.title]||p.title:p.title)
   a.href=(de?'de/':'')+p.route
   return a
 }
 function detail(label,cls){
   const d=el('details',null,cls)
   d.append(el('summary',label))
   return d
 }
 function checked(s){
   try{return (window.RunStore?.local||localStorage).getItem('g1r.done.'+s)==='true'}catch{return false}
 }
 function mount(){
   const art=document.getElementById('art')
   if(!art||document.getElementById('camp-planner'))return
   const entry=art.querySelector('#quest-checklist')
   if(match&&!entry)return
   const box=detail(t('Plan your camp admission','Lagerbeitritt planen'),'camp-planner')
   box.id='camp-planner'
   if(entry){
     const prev=entry.previousElementSibling
     const before=prev?.matches('.qvotes')||prev?.querySelector('input[data-save^="done.quest-"]')
     ;(before?prev:entry).before(box)
   }else{
     const host=art.querySelector('.camp-choices,.handbook')
     if(host)host.before(box)
     else if(art.querySelector('.control'))art.querySelector('.control').after(box)
     else art.prepend(box)
   }
   const body=el('div',null,'cp-body')
   box.append(body)
   const shield=document.documentElement.classList.contains('safe-mode')
   const saved=window.ItemPage?.get()
   let fresh=false,c=match?.[1]||'old',plans={},level
   function state(id){
     if(fresh)return ''
     const s=saved?.questStates?.[id]
     if(s==='Succeeded'||s==='Failed'||s==='Running')return s
     if(saved?.completed?.includes(id))return 'Succeeded'
     if(saved?.failed?.includes(id))return 'Failed'
     if(checked(id))return 'Checked'
     return s||''
   }
   const done=id=>['Succeeded','Checked'].includes(state(id))
   const unavailable=id=>state(id)==='Failed'||done(id)
   function init(){
     level=!fresh&&Number.isFinite(saved?.stats?.Level)?Math.floor(saved.stats.Level):''
     plans={}
     for(const k of Object.keys(names)){
       const score=!fresh?saved?.story?.[fields[k]]:null
       const step=state(listQuest)
       const list=step==='Running'?'changed':unavailable(listQuest)||unavailable(faith)?'closed':'original'
       plans[k]={score:Number.isFinite(score)?score:0,known:Number.isFinite(score),skip:new Map(),list}
     }
     render()
   }
   // Diego recalculates points in conversation. Cor Kalom checks the five
   // individual conversations. Loaded values can predate those checks.
   function jobs(){
     const job=(key,n,text,off=false,group='')=>({key,n,text,off,group})
     const quest=(key,n,text,group='')=>job(q(key),n,text,unavailable(q(key)),group)
     if(c==='old'){
       const thorus=state(q('out-of-sight'))
       return [
         quest('whistlers-sword',3,t('Bring Whistler the sword.','Bring Whistler das Schwert.')),
         quest('the-vanished-warder',4,t('Report back to Sly.','Melde dich bei Sly.')),
         quest('a-ring-for-fingers',3,t('Bring Scatty’s ring to Fingers.','Bring Fingers Scattys Ring.')),
         quest('the-cults-recipe',5,t('Bring Dexter the recipe.','Bring Dexter das Rezept.')),
         job('kirgo',2,t('Win in the arena. A loss costs 1 point.','Gewinne in der Arena. Eine Niederlage kostet 1 Punkt.')),
         job('kharim',5,t('Win in the arena. A loss gives 2 points.','Gewinne in der Arena. Eine Niederlage bringt 2 Punkte.')),
         quest('out-of-sight',5,t('Help Thorus. Failure costs 5 points.','Hilf Thorus. Ein Fehlschlag kostet 5 Punkte.'),'mordrag'),
         job(q('a-new-fence-for-fisk'),5,t('Only count Fisk if you skipped the Mordrag job.','Fisk zählt nur, wenn du den Mordrag-Auftrag ausgelassen hast.'),unavailable(q('a-new-fence-for-fisk'))||['Succeeded','Checked','Running','Failed'].includes(thorus),'mordrag')
       ]
     }
     if(c==='new'){
       const stage=plans.new.list, given=done(faith)||done(listQuest+'/0')
       return [
         job(listQuest,stage==='changed'?20:30,stage==='changed'?
           given?t('Report back to Lares for the remaining 20 points.','Melde dich für die übrigen 20 Punkte bei Lares.'):
             t('Give Diego the changed list. Report back to Lares for 20 points.','Gib Diego die geänderte Liste. Melde dich für 20 Punkte bei Lares.'):
           t('Take Ian’s original list to Lares first (+10). Give Diego the changed list and report back to Lares (+20).','Zeig zuerst Lares Ians Originalliste (+10). Gib Diego die geänderte Liste und melde dich bei Lares (+20).'),stage==='closed'),
         quest('up-to-his-neck',20,t('Find Bran and report back to the Rice Lord.','Finde Bran und melde dich beim Reislord.')),
         quest('the-dam-lurker',5,t('Help Homer at the dam.','Hilf Homer am Damm.')),
         quest('thirsty-farmers',5,t('Help Lefty with the water delivery.','Hilf Lefty beim Wasserholen.')),
         job('mordrag',5,t('Give his ring to Lares.','Gib Lares seinen Ring.')),
         quest('a-piece-of-the-pie',5,t('Optional. Pay Lares 400 ore from the weed deal.','Optional. Zahle Lares 400 Erz aus dem Krautgeschäft.'))
       ].filter(j=>j.key!==listQuest||stage!=='closed')
     }
     const vote=(key,i,text,more)=>({...job('baal-'+key,1,text,unavailable(admission('swamp')+'/'+i)),more:more&&q(more)})
     return [
       vote('namib',6,t('Ask Lester in private. Then discuss your faith in Namib’s hearing.','Frag Lester unter vier Augen. Sprich dann vor Namib mit Lester über deinen Glauben.')),
       vote('orun',0,t('Find a replacement for Ghorim. Deliver the harvest and report back to Orun for Sleep.','Finde eine Ablösung für Ghorim. Liefere die Ernte ab und hol dir die Schlafrolle bei Orun.'),'swampweed-harvest'),
       vote('cadar',4,t('Cast Sleep on a novice where Cadar can see you.','Wirke Schlaf auf einen Novizen, während Cadar zusieht.')),
       vote('tondral',1,t('Bring Dusty from the Old Camp. Take 100 ore for the guards.','Bring Dusty aus dem Alten Lager mit. Nimm 100 Erz für die Wachen mit.'),'new-souls-for-the-brotherhood'),
       vote('tyon',2,t('Ask Kagan for help joining. Give his prepared Dreamcall to Tyon.','Bitte Kagan um Hilfe beim Beitritt. Gib Tyon den präparierten Traumruf.'),'canvassing-customers')
     ]
   }
   function riskRows(){
     const list=lockouts(c).filter(k=>by.has(k)&&+by.get(k).info.Chapter===1&&!unavailable(k))
     const pane=detail(t('Before you commit','Vor dem Beitritt')+' ('+list.length+')','cp-risks')
     pane.append(el('p',t('Save before accepting. These quests can close if still open. XP is the listed reward and can depend on choices. Only one admission is possible.','Speichere vor der Zusage. Diese Quests können dann enden. Die angegebenen EP hängen teils von deinen Entscheidungen ab. Du kannst nur einem Lager beitreten.')))
     const ul=el('ul')
     for(const id of list){
       const xp=by.get(id).info.Experience
       const item=el('li')
       item.append(link(id))
       if(state(id)==='Running')item.append(' · '+t('Active','Aktiv'))
       if(xp&&xp!=='none'){
         const label=xp==='only in talks'?t('Dialogue XP','Dialog-EP'):
           (de?xp.split(' ')[0].replaceAll(',','.'):xp.split(' ')[0])+t(' XP',' EP')+(xp.includes('plus talks')?t(' + dialogue',' + Dialoge'):'')
         item.append(' · '+label)
       }
       const alt=Object.keys(names).find(k=>admission(k)===id)
       if(alt)item.append(' · ',link(outfits[alt]))
       ul.append(item)
     }
     if(list.length)pane.append(ul)
     else pane.append(el('p',t('No open quests from the lockout list.','Keine offenen Quests auf dieser Liste.')))
     return pane
   }
   function render(){
     body.replaceChildren()
     const joined=Object.keys(names).find(k=>done(admission(k)))
     if(!fresh&&(joined||saved?.chapter>1)){
       const msg=joined?t('Already joined or checked off','Schon beigetreten oder abgehakt')+' · '+names[joined]:t('Your save is past chapter 1.','Dein Spielstand liegt nach Kapitel 1.')
       const start=el('button',t('Plan a new playthrough','Neuen Durchgang planen'))
       start.type='button'
       start.onclick=()=>{fresh=true;init();body.querySelector('select')?.focus()}
       body.append(el('p',msg),start)
       return
     }
     const plan=plans[c], swamp=c==='swamp'
     const controls=el('div',null,'cp-controls')
     function field(name,node){
       const label=el('label',name)
       label.append(node)
       controls.append(label)
       return node
     }
     const camp=field(t('Camp','Lager'),el('select'))
     for(const k of Object.keys(names))camp.add(new Option(names[k],k))
     camp.value=c
     camp.onchange=()=>{c=camp.value;render();body.querySelector('select').focus()}
     const lv=field(t('Level','Stufe'),el('input'))
     const current=field(swamp?t('Current votes','Stimmen bisher'):t('Current standing','Ruf bisher'),el('input'))
     lv.type=current.type='number'
     lv.min='0'
     lv.value=level
     lv.placeholder='?'
     current.min=c==='old'?'-100':'0'
     if(swamp)current.max='5'
     current.value=plan.score
     const reset=el('button',t('Reset','Zurücksetzen'))
     reset.type='button'
     reset.onclick=()=>{fresh=false;init();body.querySelector('select,button')?.focus()}
     controls.append(reset)
     const result=el('div',null,'cp-result')
     result.setAttribute('role','status')
     const next=detail(t('Suggested steps','Vorgeschlagene Schritte'),'cp-next')
     next.open=!shield
     const steps=el('div')
     next.append(steps)
     const edit=detail(t('Choose available jobs','Verfügbare Aufgaben wählen'),'cp-edit')
     edit.append(el('p',t('Leave only jobs you can still do checked. Untick any already included in your total. Your save and quest checklists stay unchanged.','Lass nur Aufgaben angehakt, die du noch erledigen kannst. Entferne Haken für bereits gezählte Punkte. Spielstand und Checklisten bleiben unverändert.')))
     const options=el('div',null,'cp-options')
     if(c==='new'){
       const field=el('label',t('Ian’s supply list','Ians Bedarfsliste'))
       const stage=el('select')
       stage.add(new Option(t('Original available','Original verfügbar'),'original'))
       stage.add(new Option(t('Changed (+10 counted)','Geändert (+10 gezählt)'),'changed'))
       stage.add(new Option(t('Finished or missed','Erledigt oder verpasst'),'closed'))
       stage.value=plan.list
       stage.onchange=()=>{plan.list=stage.value;plan.skip.delete(listQuest);choices();update()}
       field.append(stage)
       edit.append(field)
     }
     edit.append(options)
     const hint=el('small',null,'cp-hint')
     hint.textContent=!fresh&&plan.known?t('Save estimate. Adjust if needed.','Schätzwert aus dem Spielstand. Bei Bedarf anpassen.'):
       t('Enter your total. Leave it at zero for a fresh start.','Trag deinen Stand ein. Für einen Neustart lass ihn auf null.')
     if(c==='old')hint.append(' '+t('Diego recounts when you ask.','Diego zählt auf Nachfrage neu.'))
     if(swamp)hint.append(' '+t('Cor Kalom checks individual votes.','Cor Kalom prüft die Stimmen einzeln.'))
     body.append(controls,hint,result,next,edit,riskRows())
     if(admission(c)!==page){
       const finish=el('p',null,'cp-link')
       finish.append(link(admission(c)))
       body.append(finish)
     }
     function choices(){
       options.replaceChildren()
       for(const j of jobs()){
         const label=el('label')
         const toggle=el('input')
         toggle.type='checkbox'
         toggle.checked=!(plan.skip.get(j.key)??j.off)
         toggle.onchange=()=>{plan.skip.set(j.key,!toggle.checked);update()}
         label.append(toggle,link(j.key).textContent+' (+'+j.n+')')
         options.append(label)
       }
     }
     function update(){
       result.replaceChildren()
       steps.replaceChildren()
       if(!lv.validity.valid||!current.validity.valid||current.value===''){
         result.textContent=t('Check the numbers above. Use whole numbers.','Prüfe die Eingaben. Verwende ganze Zahlen.')
         return
       }
       const goal=targets[c], now=Number(current.value), gap=Math.max(0,goal-now)
       const status=gap?(swamp?t('Votes needed','Fehlende Stimmen'):t('Standing needed','Fehlende Rufpunkte'))+' · '+gap:
         (swamp?t('Enough votes','Genug Stimmen'):t('Enough standing','Genug Rufpunkte'))
       result.append(el('strong',status))
       result.append(el('span',now+' / '+goal))
       result.append(el('span',lv.value===''?t('Level 5 required','Stufe 5 nötig'):Number(lv.value)<5?t('Reach level 5','Erreiche Stufe 5'):t('Level met','Stufe erreicht')))
       if(state(admission(c))==='Failed'){
         steps.append(el('p',t('Your save marks this admission as failed. Check an earlier save.','Die Aufnahme ist im Spielstand gescheitert. Prüfe einen früheren Spielstand.')))
         return
       }
       const required=c==='old'?faith:c==='new'?raid:null
       if(required&&state(required)==='Failed'){
         const warn=el('p')
         warn.append(link(required),' · '+t('Failed in your save. Check an earlier save before trying this camp.','Im Spielstand gescheitert. Prüfe vor dem Beitritt einen früheren Spielstand.'))
         steps.append(warn)
         return
       }
       if(c==='old'&&!done(faith)){
         const before=el('p')
         before.append(link(faith),' · '+t('Bring Ian’s list to Diego. Show it to Lares first if you want to keep both paths open.','Bring Diego Ians Liste. Zeig sie vorher Lares, wenn du dir beide Wege offenhalten willst.'))
         steps.append(before)
       }
       const possible=jobs().filter(j=>!(plan.skip.get(j.key)??j.off))
       const used=new Set(),chosen=[]
       let need=gap
       // Keep the walkthrough order. If a smaller job covers the remaining gap,
       // prefer it to a longer detour. The two Mordrag outcomes never stack.
       while(need>0){
         const pool=possible.filter(j=>!chosen.includes(j)&&!used.has(j.group))
         if(!pool.length)break
         const exact=pool.find(j=>j.n===need)
         const j=exact||pool.find(j=>j.n>=need&&j.n<=5)||pool[0]
         chosen.push(j)
         if(j.group)used.add(j.group)
         need-=j.n
       }
       if(c==='new'&&plan.list==='changed'&&!chosen.some(j=>j.key===listQuest)&&!done(listQuest)){
         steps.append(el('p',t('If Lares changed the list, finish the delivery and report back even if you have enough standing.','Wenn Lares die Liste geändert hat, schließe die Lieferung ab und melde dich bei ihm, auch wenn dein Ruf schon ausreicht.')))
       }
       if(chosen.length){
         const ol=el('ol')
         for(const j of chosen){
           const li=el('li')
           li.append(link(j.key),el('strong',' +'+j.n),' · '+j.text)
           if(j.more)li.append(' ',link(j.more))
           ol.append(li)
         }
         steps.append(ol)
         if(swamp&&chosen.some(j=>j.key==='baal-cadar')&&chosen.some(j=>j.key==='baal-tyon'))steps.append(el('p',t('Get Sleep from Orun so Kagan can give you the prepared Dreamcall.','Hol dir Schlaf bei Orun, damit du von Kagan den präparierten Traumruf nehmen kannst.')))
         steps.append(el('p',t('Projected total','Geplanter Stand')+' · '+(goal-need)+' / '+goal,'cp-total'))
       }
       if(need>0){
         steps.append(el('p',t('Still short by ','Es fehlen noch ')+need+'. '+t('Check your total and available jobs.','Prüfe deinen Stand und die verfügbaren Aufgaben.')))
         return
       }
       const end=el('p')
       if(c==='old')end.append(t('At level 5, ask Diego for his recommendation. Speak to Thorus at the castle gate, then Gomez.','Bitte Diego ab Stufe 5 um seine Empfehlung. Sprich am Burgtor mit Thorus und dann mit Gomez.'))
       if(c==='new'){
         if(!done(raid))end.append(link(raid),' · '+t('At level 5, ask Lares for the assignment. Join Wedge and report back to Lares.','Frag Lares ab Stufe 5 nach dem Auftrag. Schließ dich Wedge an und melde dich bei Lares.'))
         else end.append(t('Return to Lares after the raid.','Kehre nach dem Überfall zu Lares zurück.'))
       }
       if(swamp)end.append(t('At level 5, ask Cor Kalom in his laboratory to admit you.','Bitte Cor Kalom ab Stufe 5 in seinem Labor um die Aufnahme.'))
       steps.append(end)
     }
     lv.oninput=()=>{level=lv.value;update()}
     current.oninput=()=>{plan.score=current.value;update()}
     choices()
     update()
   }
   function open(){
     if(location.hash!=='#camp-planner'||shield)return
     box.open=true
     requestAnimationFrame(()=>box.scrollIntoView({block:'start'}))
   }
   init()
   open()
   window.addEventListener('hashchange',open)
   art.addEventListener('change',e=>{
     if(e.target.dataset.save?.startsWith('done.quest-'))queueMicrotask(()=>{if(box.isConnected)render()})
   })
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true})
 else mount()
})()

