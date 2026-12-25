function questView(W,de,dict={}){
 const by=Object.fromEntries(W.pages.map(p=>[p.slug,p])),t=(a,b)=>de?b:a
 const tr=x=>de?dict[x]||x:x
 const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 const title=s=>{const p=by[s];return p?(de?p.npcTitleDe||p.de||tr(p.title):p.title):s}
 const base=de?'de/':''
 const link=(s,text=title(s))=>by[s]?`<a href="${base+by[s].route}" data-article="${s}">${e(text)}</a>`:e(text)
 const pin=(ss,label=t('Map','Karte'),saved=false)=>ss.length?`<a class="qpin" href="map.html?${de?'lang=de&':''}${ss.map(s=>'pin='+encodeURIComponent(s)).join('&')}${saved?'#saved':''}">${e(label)}</a>`:''
 const actor=s=>`<span class="qactor" data-person="${s}">${link(s)} ${by[s]?.pins?pin([s]):''}</span>`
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
 const focus=['the-focus-in-the-monastery-ruins','the-focus-below-the-stone-circle','the-focus-in-the-troll-canyon','the-focus-at-the-mountain-fortress'].map((k,i)=>['quest-'+k,['gorn','diego','milten','lester'][i],'item-focus-from-'+['monastery-ruins','stone-circle','troll-canyon','mountain-fortress'][i]])
 function special(p){
   if(p.slug==='quest-the-focus-in-the-troll-canyon')return '<p>'+t('One skin opens the dialogue. Keep the adult troll alive and bring three skins for the hand-in.','Ein Fell öffnet den Dialog. Lass den ausgewachsenen Troll leben und bring drei Felle mit.')+'</p>'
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
 function page(p){
   const w=p.walk,s=p.slug,r=p.rewards
   const who=w.giver
   const group=(a,b,ss)=>ss?.length?`<p><b>${t(a,b)}</b> · ${ss.map(k=>link(k)+state(k)).join(' · ')}</p>`:''
   const hits=unique([who,...w.rows.flatMap(x=>x.targets),...w.rows.flatMap(x=>x.items.map(a=>a[0])).filter(k=>by[k].pins===1)].filter(k=>by[k]?.pins))
   const danger=[w.deaths.length?t('Keep alive','Am Leben halten')+' · '+w.deaths.map(x=>e(tr(x))).join(', ')+'.':'',s==='quest-whistlers-sword'?'':bilingual(w.fail)].filter(Boolean)
   const paths={
    'quest-bar-the-truth':[[t('Free Arlin','Arlin befreien'),[]],[t('Leave him in prison','Im Kerker lassen'),[4,5]]],
    'quest-between-a-rock-and-a-hard-place':[[t('Forged key','Geschmiedeter Schlüssel'),[6]],[t('Stolen key','Gestohlener Schlüssel'),[1,2]]],
    'quest-forged-rivalries':[[t('Supply steel','Stahl liefern'),[3]],[t('Pay ore','Erz zahlen'),[1]]],
    'quest-the-templars-blade':[[t('Get the sword','Schwert besorgen'),[4,5,6]],[t('Forge it','Selbst schmieden'),[2]]],
    'quest-the-focus-in-the-troll-canyon':[[t('Keep the troll alive','Troll am Leben lassen'),[4]],[t('Kill the troll','Troll töten'),[3]]],
    'quest-the-path-chosen':[[t('Permission from Ur-Nazkrog','Erlaubnis von Ur-Nazkrog'),[4,5]],[t("Muk's secret path",'Muks geheimer Weg'),[3,6,7,8]]]
   }[s]
   const order=s==='quest-the-path-chosen'?[1,2,5,6,7,4,3,0]:w.order
   const choice=paths?'<p><label>'+t('Show route','Weg anzeigen')+' <select class="qpath"><option value="">'+t('All objectives','Alle Ziele')+'</option>'+paths.map(([name,skip])=>'<option value="'+skip.join(',')+'">'+name+'</option>').join('')+'</select></label></p>':''
   const failNote=(i,x)=>{
     if(!x.fail)return ''
     if(s==='quest-casting-shadows'&&i===6)return t('Fails if the Mordrag job for Thorus fails (such as mentioning Thorus to Mordrag), costing 5 Old Camp standing.','Scheitert, wenn Thorus’ Auftrag gegen Mordrag fehlschlägt (etwa wenn du Thorus gegenüber Mordrag erwähnst), und kostet 5 Rufpunkte im Alten Lager.')
     if(s==='quest-casting-shadows'&&i===7)return t('Fails if you give Whistler back his ore instead of the sword. Bringing the sword gives +3 standing; keeping the ore for two days gives +2.','Scheitert, wenn du Whistler sein Erz statt des Schwerts zurückgibst. Das Schwert bringt +3 Ruf, das Erz zwei Tage zu behalten +2.')
     if(s==='quest-whistlers-sword'&&i===0)return t('Fails if you challenge Fisk with "Weren\'t you going to sell it for a hundred?", which raises his price to 500 ore.','Scheitert, wenn du Fisk vorhältst, dass er das Schwert für 100 Erz verkaufen wollte; er erhöht den Preis dann auf 500 Erz.')
     if(s==='quest-between-a-rock-and-a-hard-place'&&i===0)return t('Fails if Darrion is angry from Forged Rivalries or you provoke him. Stealing Gomez\'s dungeon key still completes the rescue.','Scheitert, wenn Darrion wegen Schmiederivalen verärgert ist oder du ihn provozierst. Mit Gomez’ Kerkerschlüssel kannst du Stone trotzdem befreien.')
     if(s==='quest-the-almanac')return t('If this step fails in Milten\'s talk (exact dialogue trigger unconfirmed), Cor Kalom sends you to buy the book from Cronos instead.','Falls dieser Schritt im Gespräch mit Milten scheitert (genauer Auslöser nicht bestätigt), schickt dich Cor Kalom stattdessen zu Cronos, um das Buch zu kaufen.')
     return ''
   }
   let prevRoute=''
   const routeTag=stepNum=>{
     if(!paths)return ''
     const inA=!paths[1][1].includes(stepNum),inB=!paths[0][1].includes(stepNum)
     const cur=inA&&!inB?paths[0][0]:!inA&&inB?paths[1][0]:''
     const show=cur&&cur!==prevRoute?`<span class="qroute-tag">${e(cur)}</span>`:''
     prevRoute=cur
     return show
   }
   const tasks=order.map(i=>{
     const x=w.rows[i], next=x.then.map(n=>`<a href="${base+p.route}#step-${n+1}" data-jump="${n+1}">${e(w.rows[n].text[+de])}</a>`)
     const extras=x.targets.map(actor).concat(x.items.map(row=>item(row)+(by[row[0]].pins===1?pin([row[0]]):'')))
     const fNote=failNote(i,x)
     return `<li id="step-${i+1}">${routeTag(i+1)}${check('step.'+s+'.'+i,x.text[+de])} ${x.xp?`<b>+${x.xp} XP</b>`:''} ${state(s+'/'+i)}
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
   const costs=s==='quest-test-of-faith'?t('Optional map from Graham · 20 ore. Threaten him to get it for free.','Karte von Graham · 20 Erz. Wenn du ihm drohst, bekommst du sie umsonst.'):
     s==='quest-forged-rivalries'?t('Pay Stone 1,000 ore or bring 5 steel.','Zahle Stone 1.000 Erz oder bring ihm 5 Stahl.')+' '+w.take.filter(([k])=>!['item-ore-nugget','item-steel'].includes(k)).map(item).join(' '):w.take.map(item).join(' ')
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
   ${who?`<p>${t('Speak to','Sprich mit')} ${actor(who)}</p>`:''}
   ${w.note?'<p class="qspoiler">'+bilingual(w.note)+'</p>':''}${group('Required along the way','Im Verlauf erforderlich',w.require)}`
   return `<section class="quest-page" data-original>${intro}
   <aside class="qpreview" hidden></aside>
   <div class="qbody">
   ${danger.length||w.locks.length?`<div class="qwarn">${danger.join(' ')}${group('Finish before joining','Vor dem Beitritt abschließen',w.locks)}</div>`:''}
   ${group('Joining closes these quests','Beim Beitritt scheitern diese Quests',w.risks)}
   ${typeof module!=='undefined'&&module.exports?require('./tutorial.cjs')(by,de,link,dict).render(s):''}
   ${w.take.length?disclosure(t('Possible hand-ins and costs by route','Mögliche Abgaben und Kosten je nach Weg'),costs):''}
   ${special(p)}
   <section class="walk"><h2>${t('Objective checklist','Checkliste der Ziele')}</h2>
   ${paths?t('Choose your route to hide steps that do not apply.','Wähle deinen Weg, um die anderen Ziele auszublenden.'):''}
   <p>${pin(hits,t('Map of quest targets','Ziele auf der Karte'))} <span class="qprogress"></span></p>
   ${choice}<ol>${tasks}</ol></section>
   <h2>${t('Rewards','Belohnungen')}</h2>
   ${xpBlock}
   ${talkBlock}
   ${w.recipe?'<p>'+t('Recipe','Rezept')+' · '+link(w.recipe)+'</p>':''}
   ${w.skill?'<p>'+t('Hunting lesson','Jagdtalent')+' · '+bilingual(w.skill)+'</p>':''}
   ${w.give.length?`<h3>${t('Possible rewards and supplies during the quest','Mögliche Belohnungen und Hilfsmittel im Verlauf')}</h3>${w.give.map(item).join(' ')}`:''}
   <h2>${t('Quest links','Verknüpfte Quests')}</h2>
   ${group('Earlier leads','Vorgeschichte',w.before.filter(k=>!w.require?.includes(k)))}${group('Where to go next','Danach',w.next)}${group('Related','Siehe auch',w.related.filter(k=>![...w.before,...w.next||[],...w.locks,...w.risks,...w.require||[]].includes(k)))}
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
   return `<section data-original class="quest-page qdir"><div class="qfilters dir-filter"></div><aside class="qpreview" hidden></aside>
    <p>${t('Quests at risk come first in each chapter.','Quests, die scheitern können, stehen pro Kapitel zuerst.')}</p>
    <p role="status" class="qcount"></p><div class="qcards">${cards}</div></section>`
 }

 function mount(p,art,{chapter,read}){
   if(!art.querySelector('.quest-page')&&p.walk)art.innerHTML=page(p)
   const root=art.querySelector('.quest-page')
   if(!root)return
   const all=q=>[...root.querySelectorAll(q)],box=root.querySelector('.qpreview'),save=window.ItemPage?.get(),states=save?.questStates||{}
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
     if(chapter){
       const guard=document.createElement('details')
       guard.innerHTML='<summary>'+t('Reveal walkthrough and outcomes','Lösungsweg und Folgen anzeigen')+'</summary>'
       for(const el of all('.qspoiler'))body.prepend(el)
       body.before(guard);guard.append(body)
     }
     const tasks=all('.walk li')
     const choice=root.querySelector('.qpath')
     const votes=root.querySelector('.qvotes')
     function progress(){
       let checked=0,next=null
       const skip=choice?.value.split(',')||[]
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
       const part=root.querySelector('.qprogress')
       part.textContent=t('Checked ','Abgehakt ')+checked+'/'+tasks.filter(li=>!li.hidden).length
       if(next)part.insertAdjacentHTML('beforeend',` · <a href="${base+p.route}#${next.id}" data-jump="${next.id.slice(5)}">${t('Next active objective','Nächstes aktives Ziel')}</a>`)
     }
     root.onchange=progress;progress()
     root.onclick=ev=>{
       const a=ev.target.closest('[data-jump]')
       if(a){ev.preventDefault();const node=root.querySelector('#step-'+a.dataset.jump);if(node?.hidden&&choice){choice.value='';progress()}node?.scrollIntoView({block:'center'});node?.querySelector('input').focus({preventScroll:true})}
     }
   }
 }
 return {page,directory,mount}
}
if(typeof module!=='undefined')module.exports=questView
