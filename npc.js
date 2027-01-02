// Shared by the static route generator and the browser. Save previews run only in mount().
function npcView(W,de,dict,photos){
const by=Object.fromEntries(W.pages.map(p=>[p.slug,p])),base=de?'de/':'',t=(en,ger)=>de?ger:en
const words={Dialogue:'Gespräch','Quest giver':'Auftraggeber',Merchant:'Händler',Teacher:'Lehrer',Guard:'Wache',Blacksmith:'Schmied',Companion:'Begleiter',Arena:'Arena',Leader:'Anführer',Alchemist:'Alchemist',Hunter:'Jäger',Outsiders:'Außenseiter',Level:'Stufe',Health:'Lebensenergie','Defeat XP':'EP für Sieg','Execution XP':'EP für Hinrichtung',Melee:'Nahkampf',Ranged:'Fernkampf',Torch:'Fackel',Giver:'Auftraggeber',Participant:'Beteiligt',Reward:'Belohnung',Failure:'Scheitert beim Tod dieser Person',Friend:'Freund',Friendly:'Freundlich',Angry:'Verärgert',Enemy:'Feind',Neutral:'Neutral',Hostile:'Feindselig',Diving:'Tauchen',Fists:'Faustkampf',Acrobatics:'Akrobatik',Climbing:'Klettern',Pickpocketing:'Taschendiebstahl',Lockpicking:'Schlösser knacken','One Handed':'Einhand','Two Handed':'Zweihand','Orc Weapons':'Orkwaffen',Bow:'Bogen',Crossbow:'Armbrust',Orcish:'Orkisch','Novice Magician':'Magie für Anfänger','Extract Claw':'Krallen ziehen','Take Skin':'Häuten','Extract Teeth':'Zähne ziehen','Take Fur':'Felle abziehen','Take Plates':'Panzerplatten nehmen','Extract Secretion':'Sekret entnehmen','Take Ulu-Mulu':'Ulu-Mulu nehmen','Take Shark Skin':'Sumpfhaie häuten','Extract Spine':'Stacheln ziehen','Take Skull Armor':'Schädelpanzer nehmen','Take Scutes':'Schuppen nehmen','Extract Organ':'Organe entnehmen','Scavenger Riding':'Scavenger reiten'}
;['First','Second','Third','Fourth','Fifth','Sixth'].forEach((v,i)=>words[v+' Circle of Magic']=(i+1)+'. Kreis der Magie')
const tr=x=>de?words[x]||dict[x]||x:x
const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const val=(r,k)=>de&&r[k+'De']||r[k]
const skill=x=>{const [key,rank]=x.split(' (');return tr(key)+(rank?' ('+t(rank,rank==='Master)'?'Meister)':'Geübt)'):'')}
const title=p=>de&&p.npcTitleDe||p.title
const rank=a=>({None:'Unaffiliated','Woman slave':'Captive','Sklavin':'Gefangene','Keine':'Gildenlos'}[val(a,'guild')]||val(a,'guild'))
const link=(s,label,query='')=>by[s]?`<a href="${base+by[s].route+query}">${e(label|| (by[s].parent==='characters'?title(by[s]):tr(by[s].title)))}</a>`:e(label||s)
const table=(heads,rows)=>`<div class="table-wrap"><table class="wikitable"><thead><tr>${heads.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(a=>'<tr>'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
const note=s=>'<p class="npc-note">'+s+'</p>'
const option=(v,x)=>`<option value="${e(v)}">${e(x)}</option>`
const select=(id,label,pairs)=>`<label>${label}<select id="${id}">${pairs.map(([v,x])=>option(v,x)).join('')}</select></label>`
const chapterOptions=Array.from({length:6},(_,i)=>[i+1,t('Chapter ','Kapitel ')+(i+1)])
const search=(id,label)=>`<label>${label}<input type="search" id="${id}" autocomplete="off"></label>`
const tags=a=>'<div class="npc-tags">'+a.map(x=>'<span>'+e(x)+'</span>').join('')+'</div>'
const badges=p=>tags([tr(p.info.Camp),...p.npc.roles.map(tr)])
const stats=obj=>'<dl class="facts">'+Object.entries(obj).map(([k,v])=>`<div><dt>${e(tr(k))}</dt><dd>${e(v)}</dd></div>`).join('')+'</dl>'
const loc=r=>r.place==='No fixed location'?t('Varies','Wechselt'):val(r,'place')
const action=r=>r.activity==='Stands around'?t('Waiting','Wartet'):r.activity==='Sits around'?t('Sitting','Sitzt'):val(r,'activity')
const current=(rows,time)=>rows.filter(r=>r.time<=time).at(-1)||rows.at(-1)
const map=(slug,xy,saved=false)=>'map.html?pin='+slug+(de?'&amp;lang=de':'')+(saved?'#saved':xy?'#spot='+xy.join(','):'')
const way=(p,r)=>p.finder?.[r.way]
const localName=(p,r)=>{
 const w=way(p,r)
 if(w?.label)return w.label[+de]
 if(!w)return loc(r)
 const a=w.landmark[+de]
 if(w.distance<=5)return t('By ','Bei ')+a
 const direction=t(['N','NE','E','SE','S','SW','W','NW'],['N','NO','O','SO','S','SW','W','NW'])[w.bearing]
 return w.distance+' m '+direction+t(' of ',' von ')+a
}
const position=(p,r)=>r.xy?`<a href="${map(p.slug,r.xy)}">${e(r.local?.label?.[+de]||localName(p,r))} ↗</a>`:e(loc(r))
function spanAt(rows,r){
 if(!r.xy)return ''
 const same=x=>x.xy&&x.xy[0]===r.xy[0]&&x.xy[1]===r.xy[1]
 if(rows.every(same))return t('All day','Ganztägig')
 let i=rows.indexOf(r),j=i
 while(same(rows[(i+rows.length-1)%rows.length]))i=(i+rows.length-1)%rows.length
 while(same(rows[j]))j=(j+1)%rows.length
 const a=rows[i].time,b=rows[j].time
 return a+t(' to ',' bis ')+b+(a>b?t(' next day',' am Folgetag'):'')
}
function nearby(p,r){
 const w=way(p,r)
 if(w?.tip)return e(w.tip[+de])
 if(!w)return ''
 const a=e(w.landmark[+de]), d=w.distance
 const dir=t(['north','northeast','east','southeast','south','southwest','west','northwest'],['nördlich','nordöstlich','östlich','südöstlich','südlich','südwestlich','westlich','nordwestlich'])[w.bearing]
 let tip=d<=5?t('Look right by ','Such direkt bei ')+a+'.':t('Look about '+d+' m '+dir+' of '+a+'.','Such etwa '+d+' m '+dir+' von '+a+'.')
 if(Math.abs(w.height)>=3)tip+=' '+(w.height>0?t('Check the level above.','Schau eine Ebene höher nach.'):t('Check the level below.','Schau eine Ebene tiefer nach.'))
 return tip
}
function closeMap(p,r,href,time){
 const [x,y]=r.xy,w={...way(p,r),...r.local},a=w.anchor||r.xy
 const pin=r.local?r.local.plan:w.plan||w.sleepPlan
 const index=base+'locations/'+(w?.region==='locations'?'':w?.region+'/')+'?'+(w?.district?'area='+w.district+'&amp;':'')+'person='+encodeURIComponent(p.slug)+(time==='12:00'?'':'&amp;time='+encodeURIComponent(time))+'#camp-map'
 const caption=t('Local map at ','Ortskarte um ')+time
 if(pin){
   const image=w.layer?w.layer+'.svg':({'new-camp':'nc','old-camp':'oc','swamp-camp':'sc','orc-enclave':'orc'})[w.region]+'-plan.webp'
   const hint=t('Approximate spot','Ungefährer Ort')
   const entrance=!r.local&&['to-churnagg','ur-nazkrog'].includes(p.slug)
   const key=w.sleepPlan?t('Sleeping spot','Schlafplatz'):entrance?t('Entrance','Eingang'):e(title(p))+(w.layer?' · '+e(w.area[+de]):'')
   return `<a class="npc-close npc-camp" href="${index}" aria-label="${e(title(p))} · ${caption}">
   <span class="npc-vicinity"><img src="img/${image}" alt="${hint} · ${key}">
   ${w.region==='swamp-camp'?'<span class="npc-north" aria-hidden="true">N →</span>':''}
   <i class="npc-target" style="left:${pin[0]/14}%;top:${pin[1]/8.6}%" title="${key}"></i></span>
   <span class="npc-key"><span>${key}</span><u>${caption}</u></span></a>`
 }
 const dx=(a[0]-x)*2214.24,dy=(a[1]-y)*1187.28
 const other=w&&Math.hypot(dx,dy)>=9
 const width=Math.max(143,Math.abs(dx)*2.8,Math.abs(dy)*4.4)
 const sx=width/2214.24,sy=width/1.6/1187.28
 const l=Math.max(0,Math.min(1-sx,(other?(x+a[0])/2:x)-sx/2)),top=Math.max(0,Math.min(1-sy,(other?(y+a[1])/2:y)-sy/2))
 const coords=([u,v])=>'left:'+((u-l)*100/sx).toFixed(3)+'%;top:'+((v-top)*100/sy).toFixed(3)+'%'
 const landmark=other?e(w.landmark[+de]):''
 return `<a class="npc-close${w?.region?' npc-region':''}" href="${w?.region?index:href}" aria-label="${e(t('Open map for ','Karte öffnen für ')+title(p))}">
 <span class="npc-vicinity"><img src="img/worldmap-full.webp" alt="" style="width:${100/sx}%;height:${100/sy}%;left:${-l*100/sx}%;top:${-top*100/sy}%">
 <span class="npc-north" aria-hidden="true">↑ N</span>
 ${other?'<i class="npc-ref" style="'+coords(a)+'" title="'+landmark+'"></i>':''}<i class="npc-target" style="${coords(r.xy)}" title="${e(title(p))}"></i></span>
 <span class="npc-key"><span>${e(title(p))}</span>${other?'<span>'+landmark+'</span>':''}${w?.region?'<u>'+caption+'</u>':''}</span></a>`
}
function locationBlock(p,sched,time='12:00',rain=false){
 const rows=rain&&sched.rainRows||sched.rows,r=current(rows,time)
 const when=spanAt(rows,r),href=map(p.slug,r.xy),tip=r.local?.warning||r.local?.tip?e((r.local.warning||r.local.tip)[+de]):nearby(p,r)
 const bed=rows.find(x=>x.activity==='Sleeps'&&x.xy)
 const next=rows.find(x=>x.time>time&&x.xy&&x.activity!=='Sleeps')||rows.find(x=>x.xy&&x.activity!=='Sleeps')
 const name=r.local?.label?.[+de]||(r.xy?(way(p,r)?.label?localName(p,r):r.place==='Bed'?t('Sleeping place','Schlafplatz'):way(p,r)?action(r):loc(r)):loc(r))
 const fallback=next?t('Try again at ','Versuche es um ')+`<button type="button" class="npc-next" data-time="${next.time}">${next.time}</button>`+t(' at ',' bei ')+position(p,next)+'.':''
 const activity=action(r)
 const trigger=sched.trigger?`<details class="npc-trigger"><summary>${t('When does this change?','Wann ändert sich der Ablauf?')}</summary>${e(val(sched,'trigger'))}</details>`:''
 const note=!r.xy?t('There is no confirmed spot at this time. ','Für diese Zeit ist kein genauer Ort bekannt. ')+fallback:tip+(r.local?.approx&&!r.local.warning?' '+t('The local pin is approximate.','Die Markierung auf der Ortskarte ist ungefähr.'):'')
 return `<div class="npc-where"><div class="npc-route"><h3>${e(name)}</h3>
 ${when?'<p class="npc-window">'+when+(activity&&name!==activity?' <span class="npc-at">'+e(activity)+t(' at ',' um ')+time+'</span>':'')+'</p>':''}
 ${note?'<p>'+note+'</p>':''}
 ${r.xy?'<a class="npc-map-link" href="'+href+'">'+t('Valley map','Talkarte')+'</a>':''}
 ${bed&&r.activity!=='Sleeps'?`<button type="button" class="npc-next npc-bed" data-time="${bed.time}">${t('Sleeping spot','Schlafplatz')}</button>`:''}
 ${r.activity==='Sleeps'&&next&&r.xy?'<p class="npc-wake">'+t('Asleep. Return at ','Schläft. Komm um ')+`<button type="button" class="npc-next" data-time="${next.time}">${next.time}</button>`+t('.',' wieder.')+'</p>':''}
 ${trigger}</div>${r.xy?closeMap(p,r,href,time):''}</div>`
}
function timetable(p,sched,time='12:00',rain=false){
 const rows=rain&&sched.rainRows||sched.rows,r=current(rows,time)
 return table([t('From','Ab'),t('Activity','Tätigkeit'),t('Location','Ort')],rows.map(x=>[x===r?'<strong aria-current="time">'+x.time+'</strong>':x.time,e(action(x)),position(p,x)]))
}
function rules(p,l){
 const s=p.slug
 if(s==='cavalorn'&&l.name==='Take Fur')return t('Free when you offer to bring him the pelt during the shadowbeast conversation, if you have not learned it yet.','Kostenlos, wenn du ihm im Gespräch über den Schattenläufer das Fell versprichst und die Fertigkeit noch nicht beherrschst.')
 if(s==='diego')return t('Ask Diego about teachers and hear his advice about Fingers, or reach chapter 2.','Frage Diego nach Lehrern und höre seinen Rat zu Fingers an. Ab Kapitel 2 entfällt das Gespräch.')
 if(s==='fingers')return (l.name.startsWith('Lock')?t('Ask Diego about teachers, then speak to Fingers before joining a camp. ','Frage Diego nach Lehrern und sprich vor dem Lagerbeitritt mit Fingers. '):'')+t('Once Fingers agrees to train you, return before chapter 4.','Nach seiner Zusage kannst du bis Ende Kapitel 3 zurückkehren.')
 if(s==='chokta')return l.name.includes('Master')?t('Defeat the arena fire lizards. Three provocations block this lesson.','Besiege die Feuerwarane der Arena. Drei Provokationen sperren diese Lektion.'):t('Defeat the arena biters without angering Chokta.','Besiege die Beißer der Arena, ohne Chokta zu verärgern.')
 if(s==='scorpio'&&l.name.includes('Crossbow'))return t('Guards in chapters 2 and 3.','Gardisten in Kapitel 2 und 3.')+'<details><summary>'+t('Other route','Weitere Möglichkeit')+'</summary>'+t('Also available after the death of the Fire Mages.','Auch nach dem Tod der Feuermagier möglich.')+'</details>'
 if(s==='baal-cadar'&&l.attr)return t('Join the Swamp Camp or get Baal Cadar to respond to you.','Schließe dich dem Sumpflager an oder bringe Baal Cadar dazu, mit dir zu sprechen.')
 if(s==='lares'&&l.attr)return t('During admission while unaffiliated, or as a New Camp member.','Während der Aufnahme ohne Lagerzugehörigkeit oder als Mitglied des Neuen Lagers.')
 if(s==='darrion'&&l.requires[0]?.startsWith('either'))return t('Swamp Camp members from chapter 2, others from chapter 3.','Für Mitglieder des Sumpflagers ab Kapitel 2, sonst ab Kapitel 3.')
 const more={cavalorn:t('Bring 3 lizard bone scutes','Bringe 3 Knochenschuppen von Echsen mit'),cohsel:t('Wait at least one day after preparation','Warte nach der Vorbereitung mindestens einen Tag'),stone:t('Unavailable during his alternate duty','Während seines Sondereinsatzes nicht verfügbar'),'cor-angar':t('Defeat Gor Na Dun','Besiege Gor Na Dun')}
 return l.requires.map(cond=>cond.split('; ').map(x=>{
   if(x==='plus other story conditions')return more[s]||t('First circle must still be unlearned','Der erste Kreis darf noch nicht erlernt sein')
   const m=x.match(/\]\((quest-[\w-]+).md\)/)
   if(m){
     const q=link(m[1])
     if(x.startsWith('until'))return t('Before starting ','Vor Beginn von ')+q
     if(x.startsWith('after'))return t('After completing ','Nach Abschluss von ')+q
     if(x.startsWith('not while'))return t('Unavailable while ','Kein Unterricht, solange „')+q+t(' is active.','“ läuft.')
     return t('During a step of ','Während eines Abschnitts von ')+q
   }
   if(x.startsWith('after learning '))return t('Learn first · ','Zuvor lernen · ')+e(skill(x.slice(15)))
   if(x==='until chapter 3')return t('Through chapter 3','Bis Ende Kapitel 3')
   if(!de)return e(x[0].toUpperCase()+x.slice(1))
   return e(({'Guards only':'Nur Gardisten','Water Mages only':'Nur Wassermagier','Fire Mages only':'Nur Feuermagier','Swamp Camp members only':'Nur Mitglieder des Sumpflagers','New Camp members only':'Nur Mitglieder des Neuen Lagers','chapters 2 to 3':'Kapitel 2 bis 3'})[x]||x.replace('from chapter','Ab Kapitel'))
 }).join(' · ')).join('<br>')
}
function goods(p,state={},save){
 const {chapter='all',mode='sum',diff=1,category='',q='',sort='name'}=state
 const rows=new Map()
 for(const [s,ch,...rest] of p.npc.stock){
   if(chapter==='event'?ch!==0:chapter!=='all'&&(!ch||(mode==='sum'?ch>+chapter:ch!==+chapter)))continue
   const id=chapter==='all'?s+'-'+ch:s
   const row=rows.get(id)||{s,ch,count:0,value:rest[3],damage:rest[4],requires:rest[5]}
   row.count+=rest[diff];rows.set(id,row)
 }
 const ore=[...rows.values()].filter(r=>r.s==='item-ore-nugget')
 const list=[...rows.values()].filter(({s})=>s!=='item-ore-nugget'&&(!category||by[s].info.Category===category)&&[by[s].title,by[s].de].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 const num=x=>Number(x.match(/\d+/)?.[0]||0)
 list.sort((a,b)=>(chapter==='all'?(a.ch||9)-(b.ch||9):0)||(sort==='name'?0:num(b[sort])-num(a[sort]))||tr(by[a.s].title).localeCompare(tr(by[b.s].title)))
 const ch=x=>x||t('Orc enclave battle','Kampf in der Orkenklave')
 const price=ore.map(r=>(chapter==='all'?ch(r.ch)+' · ':'')+r.count).join(' / ')
 return note(t('Merchant ore','Erz des Händlers')+' · '+(price||t('No entry','Keine Angabe'))+' &nbsp; | &nbsp; '+list.length+t(' stock entries',' Warenposten'))+
 table([...(chapter==='all'?[t('Chapter','Kapitel')]:[]),t('Item','Gegenstand'),t('Added','Zugang'),tr('Value'),tr('Damage'),tr('Requires'),...(save?[t('Owned','Besitz')]:[])],list.map(r=>[
 ...(chapter==='all'?[ch(r.ch)]:[]),`${by[r.s].icon?'<img class="ico" loading="lazy" src="'+by[r.s].icon+'" alt="">':''} ${link(r.s)}`,r.count,e(tr(r.value)),e(tr(r.damage)),e(tr(r.requires)),...(save?[held(save,r.s)]:[])]))
}
const held=(save,s)=>save.inventory.reduce((n,x)=>n+(x.slug===s?x.count:0),0)
function shop(p){
 const cats=[...new Set(p.npc.stock.filter(a=>a[0]!=='item-ore-nugget').map(a=>by[a[0]].info.Category))].sort()
 return `<div class="npc-controls" id="shop-controls">${search('shop-q',t('Find an item','Ware suchen'))}
 ${select('shop-category',tr('Category'),[['',t('All categories','Alle Kategorien')],...cats.map(v=>[v,tr(v)])])}
 ${select('shop-chapter',t('Stock period','Zeitraum'),[['all',t('All additions','Alle Zugänge')],...chapterOptions,...(p.npc.stock.some(a=>!a[1])?[['event',t('Orc enclave battle','Kampf in der Orkenklave')]]:[])])}
 ${select('shop-mode',t('Quantities','Mengen'),[['sum',t('Through chapter','Bis zum Kapitel')],['new',t('Added this chapter','Neu im Kapitel')]])}
 ${select('shop-diff',t('Difficulty','Schwierigkeit'),[[1,'Gothic'],[0,t('Novice','Anfänger')],[2,t('Hard','Schwer')]])}
 ${select('shop-sort',t('Sort by','Sortieren nach'),[['name',t('Name','Name')],['value',tr('Value')],['damage',tr('Damage')],['requires',tr('Requires')]])}</div>
 ${p.npc.tradeNote?note(e(p.npc.tradeNote[+de])):''}
 ${link('merchants',t('How stock and prices work','Wie Vorräte und Preise funktionieren'))}
 <p>${link('characters',t('Compare merchants','Händler vergleichen'),'?role=Merchant')}</p><div id="shop-results">${goods(p)}</div>`
}

const cleanRoutine=s=>String(s||'').replace(/\s+\(\d+\)$/,'').trim()
function describeRoutines(p){
 const rs=p.routines,alias=new Map(),groups=new Map(),kept=[]
 const sig=r=>[cleanRoutine(r.name),r.trigger||'',...(r.rows||[]).map(x=>[x.time,x.activity,x.place,x.xy].join('|')),'R',...(r.rainRows||[]).map(x=>[x.time,x.activity,x.place,x.xy].join('|'))].join(';')
 const seen=new Map()
 rs.forEach((r,i)=>{
  const k=sig(r)
  if(seen.has(k)){alias.set(r.id,seen.get(k));return}
  seen.set(k,i);alias.set(r.id,i)
  const at=current(r.rows,'12:00')
  const raw=!i?t('Usual day','Normaler Tagesablauf'):/Stands around|No fixed location/.test(r.name)?[at.place==='No fixed location'?'':val(at,'place'),at.activity==='Stands around'?t('Waiting','Wartet'):val(at,'activity')].filter(Boolean).join(' · '):cleanRoutine(val(r,'name'))
  const item={i,r,base:raw||t('Schedule','Ablauf'),label:raw||t('Schedule','Ablauf')}
  kept.push(item)
  if(!groups.has(item.base))groups.set(item.base,[])
  groups.get(item.base).push(item)
 })
 for(const grp of groups.values()){
  if(grp.length<2)continue
  const triggers=grp.map(x=>val(x.r,'trigger')||'')
  if(new Set(triggers).size===grp.length&&triggers.every(Boolean)){
   grp.forEach((x,j)=>x.label=x.base+' · '+triggers[j].slice(0,48))
   continue
  }
  const rowDiff=grp.map(x=>{
   const rows=x.r.rows||[]
   const otherSets=grp.filter(o=>o!==x).map(o=>new Set((o.r.rows||[]).map(z=>z.time+' '+action(z)+' '+loc(z))))
   const uniq=rows.find(z=>otherSets.every(s=>!s.has(z.time+' '+action(z)+' '+loc(z))))
   if(!uniq)return ''
   return uniq.time+' · '+(loc(uniq)||action(uniq))
  })
  if(new Set(rowDiff).size===grp.length&&rowDiff.every(Boolean)){
   grp.forEach((x,j)=>x.label=x.base+' · '+rowDiff[j])
   continue
  }
  const pts=grp.map(x=>current(x.r.rows,'12:00').xy)
  if(pts.every(Boolean)){
   const cx=pts.reduce((a,b)=>a+b[0],0)/pts.length,cy=pts.reduce((a,b)=>a+b[1],0)/pts.length
   const dirs=pts.map(([x,y])=>{
    const dx=x-cx,dy=y-cy
    if(Math.abs(dx)>=Math.abs(dy))return dx>=0?t('east','Ost'):t('west','West')
    return dy>=0?t('south','Süd'):t('north','Nord')
   })
   if(new Set(dirs).size===grp.length){
    grp.forEach((x,j)=>x.label=x.base+' · '+dirs[j])
    continue
   }
  }
  const fallback=grp.map(x=>{const at=current(x.r.rows,'12:00');return at.time+' · '+action(at)+' · '+loc(at)})
  grp.forEach((x,j)=>{
   const suffix=new Set(fallback).size===grp.length?fallback[j]:String(j+10)
   x.label=x.base+' · '+(suffix===fallback[j]?suffix:[t('early','früh'),t('mid','Mitte'),t('late','spät'),t('alternate','alternativ')][j%4])
  })
 }
 return {options:kept.map(x=>[x.i,x.label]),alias}
}
// Build from the same armor and weapon records as the item galleries. The
// browser receives the rendered equipment, not the full combat record.
function outfitPreview(c,look){
 const shots=q=>q&&photos?.(q,de)||[]
 const armor=by[look?.slug]
 const front=shots(armor).find(s=>s.kind==='armor'&&s.link)
 const query=front&&new URLSearchParams(front.link.split('?')[1])
 const row=(slot,s,text,pictures='')=>{
   const icon=by[s]?.icon
   return '<div class="npc-piece">'+(icon?'<img loading="lazy" src="'+e(icon)+'" alt="" width="42" height="42">':'')+
    '<div><span>'+e(slot)+'</span>'+text+'</div>'+pictures+'</div>'
 }
 let gear='',pictured=0
 if(c.outfit&&!look?.exact)gear+=row(t('Appearance','Aussehen'),null,e(c.outfit))
 if(look)gear+=row(look.exact?t('Appearance','Aussehen'):t('Similar armor','Ähnliche Rüstung'),look.slug,link(look.slug))
 for(const [slot,s,n,label] of c.gear){
   let pictures=''
   if(s&&(slot==='Melee'||slot==='Ranged')){
     query?.set(slot.toLowerCase(),s)
     const views=shots(by[s]).filter(s=>s.kind==='weapon')
     if(views.length){
       pictured++
       pictures='<div class="npc-weapon-views">'+views.map(v=>{
         const caption=e(tr(by[s].title)+' · '+v.caption)
         return '<img loading="lazy" tabindex="0" role="button" src="'+e(v.src)+'" data-cap="'+caption+'" alt="'+caption+'" title="'+caption+'" width="56" height="80">'
       }).join('')+'</div>'
     }
   }
   const missing=front&&!s&&(slot==='Melee'||slot==='Ranged')?'<span>'+t('Not shown in the preview','Nicht in der Vorschau')+'</span>':''
   gear+=row(tr(slot),s,(n===1?'':n+' × ')+link(s,s?'':label)+missing,pictures)
 }
 if(!front&&!pictured)return
 const weapons=['melee','ranged'].map(s=>query?.get(s)).filter(Boolean)
 let src=front?.src
 if(front&&weapons.length){
   const prefix='img/outfits/'+[query.get('armor'),...weapons.map(s=>s.replace(/^item-/,''))].join('_')
   photos.outfit?.(prefix)
   src=prefix+'-0.webp'
 }
 const intro=look?.exact?t('On the Nameless Hero','Am namenlosen Helden'):t('Similar armor on the Nameless Hero','Ähnliche Rüstung am namenlosen Helden')
 const caption=front&&e([armor,...weapons.map(s=>by[s])].map(q=>tr(q.title)).join(', '))
 const turntable=front?`<div class="npc-turntable">
   <div class="npc-model-label">${intro}</div>
   <img loading="lazy" draggable="false" tabindex="0" width="270" height="510" src="${e(src)}" alt="${caption}" aria-describedby="npc-turn-hint">
   <div class="npc-turn-controls" hidden>
    <button type="button" data-step="-1" aria-label="${t('Rotate left','Nach links drehen')}">↶</button>
    <button type="button" data-step="0">${t('Back','Hinten')}</button>
    <button type="button" data-step="1" aria-label="${t('Rotate right','Nach rechts drehen')}">↷</button>
   </div>
 </div>`:''
 const viewer=front?`<a class="npc-show-set" href="viewer/?${e(query)}">${t('Open 3D viewer','3D-Ansicht öffnen')}</a>`:''
 const help=t('Select a weapon photo to see it up close.','Wähle ein Waffenbild zum Vergrößern.')
 const files=t('Interactive 3D requires your game files.','Für die interaktive 3D-Ansicht brauchst du deine Spieldateien.')
 return {label:front?t('Preview outfit','Ausrüstung ansehen'):t('Preview weapons','Waffen ansehen'),
   html:`<div class="npc-loadout">${turntable}<div class="npc-pieces">
   <h3>${t('Starting equipment','Startausrüstung')}</h3>${gear}
   ${front?`<p id="npc-turn-hint" class="npc-note">${t('Drag or use the arrow keys to rotate.','Zum Drehen ziehen oder Pfeiltasten nutzen.')} ${pictured?help:''}</p>
   ${viewer}${note(files)}`:note(help)}</div></div>`}
}
function profile(p){
 const g=p.npc,c=de?{...p.combat,...p.combat.de}:p.combat
 const jumps=[]
 function section(id,title,html){
   jumps.push([id,title])
   return `<section class="npc-section" id="${id}"><h2>${title}</h2>${html}</section>`
 }
 const list=arr=>'<ul>'+arr.map(x=>'<li>'+x+'</li>').join('')+'</ul>'
 const item=([s,n,label])=>n+' × '+link(s,s?'':label)
 const qlink=(q,html)=>`<div class="npc-q" data-q="${q}" data-ch="${+by[q].info.Chapter||0}">${link(q)} ${html}<small></small></div>`
 const quests=Object.entries(g.quests).map(([q,a])=>{
   const ch=by[q].info.Chapter
   return qlink(q,[ch?t('Chapter ','Kapitel ')+ch:'',a.filter(x=>x!=='Failure').map(tr).join(', ')].filter(Boolean).join(' · ')+(a.includes('Failure')?' <details><summary>'+t('Failure condition','Grund für Fehlschlag')+'</summary>'+tr('Failure')+'</details>':''))
 }).join('')
 const where=section('where',t('Where to find '+p.title,'Wo du '+title(p)+' findest'),`<div id="npc-day">${locationBlock(p,p.routines[0])}</div>
 <div class="npc-controls">
 ${select('npc-routine',t('Routine','Tagesablauf'),describeRoutines(p).options)}
 <label id="npc-weather"><input type="checkbox" id="npc-rain"> ${t('Rain','Regen')}</label></div>
 <div class="npc-hours"><label for="npc-hour">${t('Time','Uhrzeit')}</label><input id="npc-hour" type="range" min="0" max="1439" step="1" value="720"><output id="npc-time">12:00</output></div>
 <div class="npc-quick">${[6,12,18,23].map((h,i)=>`<button data-hour="${h}">${t(['Morning','Noon','Evening','Night'][i],['Morgens','Mittags','Abends','Nachts'][i])}</button>`).join('')}</div>
 <details class="npc-timetable"><summary>${t('Full daily schedule','Vollständiger Tagesablauf')}</summary><div id="npc-schedule">${timetable(p,p.routines[0])}</div>
 ${note(t('Travel, rain and quests can change these times.','Wege, Regen und Quests können die Zeiten verschieben.'))}</details>`)
 let content=''
 if(quests||g.rewards.length){
   const gifts=g.rewards.map(([s,n,q])=>q?qlink(q,' · '+item([s,n])):'<div>'+item([s,n])+'</div>').join('')
   content+=section('quests-npc',t('Quests and dialogue','Quests und Gespräche'),quests+(gifts?'<details><summary>'+t('Possible dialogue rewards','Mögliche Gesprächsbelohnungen')+'</summary>'+gifts+'</details>':''))
 }
 if(g.lessons.length)content+=section('training',t('Training','Unterricht'),table([t('Skill','Talent'),'LP',t('Ore','Erz'),t('Access','Zugang')],g.lessons.map((l,i)=>[e(skill(l.name))+`<small data-lesson="${i}"></small>`,l.lp+(l.attr?t(' per point',' je Punkt'):''),l.ore,(l.attr?t('1 or 5 points, up to 100. ','1 oder 5 Punkte, bis 100. '):'')+rules(p,l)]))+link('teachers',t('All teachers','Alle Lehrer')))
 if(g.stock.length)content+=section('trade',t('Trade goods','Handelswaren'),shop(p))
 content+=section('combat',t('Combat','Kampf'),stats(c.stats).replace(/(Defeat XP|EP für Sieg|Execution XP|EP für Hinrichtung)/g,'<abbr title="'+t('XP can vary by encounter.','Die EP hängen vom Kampf ab.')+'">$1</abbr>')+
 (c.flags.length?'<p>'+t('Protected against death at the start of the game.','Zu Spielbeginn vor dem Tod geschützt.')+'</p>':'')+
 '<h3>'+t('Resistances','Widerstände')+'</h3>'+stats(c.res)+(Object.keys(c.skills).length?'<h3>'+t('Skills','Talente')+'</h3>'+stats(c.skills):'')+
 (c.personality?note(t('AI profile','KI-Profil')+' · '+e(c.personality)):''))
 const gear=c.gear.map(([slot,...a])=>e(tr(slot))+' · '+item(a))
 const look=npcView.outfitFor(p.combat.outfit)
 const preview=outfitPreview(c,look)
 if(c.outfit)gear.push(t('Appearance','Aussehen')+' · '+(look?.exact?link(look.slug):e(c.outfit)))
 if(look&&!look.exact)gear.push(t('Similar armor','Ähnliche Rüstung')+' · '+link(look.slug))
 if(gear.length||c.inventory.length||c.pouch.length){
   const questItems=[...c.inventory,...c.pouch].filter(([s])=>by[s]?.info.Category==='Quest items')
   content+=section('equipment',t('Equipment and inventory','Ausrüstung und Inventar'),
    (preview?.html||(gear.length?'<h3>'+t('Starting equipment','Startausrüstung')+'</h3>'+list(gear):''))+
    note(t('Some items cannot be looted.','Du kannst nicht alle Gegenstände erbeuten.'))+(c.inventory.length?'<h3>'+t('Inventory','Inventar')+'</h3>'+list(c.inventory.map(item)):'')+
    (questItems.length?'<h3>'+t('Quest items','Questgegenstände')+'</h3>'+list(questItems.map(item)):'')+
    (c.pouch.length?'<h3>'+t('Pouch','Beutel')+'</h3>'+list(c.pouch.map(item))+
    note(t('Possible pickpocket loot','Mögliche Beute beim Taschendiebstahl')+' · '+link('theft',t('Detection and training','Entdeckung und Unterricht'))):''))
 }
 const card=p.md.match(/<ul class="gallery card"[^>]*>.*?<\/ul>/)?.[0]||''
 content+=section('story-notes',t('Story and glossary','Geschichte und Glossar'),'<details><summary>'+t('Reveal journal entries and the complete glossary card','Tagebucheinträge und vollständige Glossarkarte anzeigen')+'</summary>'+g.notes.map(x=>'<p>'+e(de&&Object.hasOwn(dict,x)?dict[x]:x)+'</p>').join('')+card+'</details>')
 if(g.related.length)content+=section('related-people',t('Related characters','Weitere Personen'),g.related.map(s=>link(s)).join(' · '))
 return `<div class="npc-page" data-original><div class="npc-intro"><img src="${e(p.icon)}" tabindex="0" data-cap="${e(title(p))}" alt="${e(title(p))}"><div><div class="crest">${e(rank(c))}</div>${badges(p)}<p>${e(val(g,'bio'))}</p>
 </div></div>
 ${where}
 <div class="npc-quick npc-actions">${preview?`<a class="npc-show-set" href="${base+p.route}#equipment" data-go="equipment">${preview.label}</a>`:''}<button id="npc-compare">${t('Compare','Vergleichen')}</button>${link('characters',t('View comparison','Vergleich öffnen'),'#npc-comparison')}</div><div id="npc-preview"></div>
 <nav class="npc-jumps">${jumps.map(([id,n])=>`<a href="${base+p.route}#${id}">${n}</a>`).join('')}</nav>${content}</div>`
}
const compact=p=>({noon:current(p.routines[0].rows,"12:00").place,noonDe:current(p.routines[0].rows,"12:00").placeDe,slug:p.slug,guild:p.combat.guild,guildDe:p.combat.de.guild,stats:p.combat.stats,res:p.combat.res,roles:p.npc.roles,lessons:p.npc.lessons.map(l=>l.name),stock:p.npc.stock.map(([s,ch,...n])=>[s,ch,...n.slice(0,3)]),quests:Object.keys(p.npc.quests),places:[...new Set(p.routines[0].rows.map(r=>r.place))],placesDe:[...new Set(p.routines[0].rows.map(r=>r.placeDe))]})
function directory(people){
 const choices=(fn,format=tr)=>[['',t('All','Alle')],...[...new Set(people.flatMap(fn))].filter(Boolean).map(x=>[x,format(x)]).sort((a,b)=>a[1].localeCompare(b[1]))]
 const cards=people.map(a=>{
   const p=by[a.slug]
   return `<section data-person="${p.slug}"><a href="${base+p.route}"><img src="${e(p.icon)}" alt="" loading="lazy"><strong>${e(title(p))}</strong></a><small>${e(tr(p.info.Camp))} · ${e(rank(a))}</small>${tags(a.roles.map(tr))}<label><input type="checkbox" data-vs="${p.slug}"> ${t('Compare','Vergleichen')}</label></section>`
 }).join('')
 return `<div class="npc-page" data-original><div class="npc-controls dir-filter" id="npc-filter">
 <label class="dir-search"><span>${t('Name','Name')}</span><input type="search" id="person-name" autocomplete="off" placeholder="${t('Find a character','Figur suchen')}"></label><details class="more-filters"><summary>${t('Filters','Filter')}</summary><div class="filter-options">${select('person-camp',t('Camp','Lager'),choices(a=>by[a.slug].info.Camp))}
 ${select('person-guild',t('Guild','Gilde'),choices(a=>rank(a),x=>x))}
 ${select('person-role',t('Role','Rolle'),choices(a=>a.roles))}
 ${select('person-skill',t('Teaches','Unterrichtet'),choices(a=>a.lessons,skill))}
 ${search('person-item',t('Sells item','Verkauft Gegenstand'))}
 ${select('person-location',t('Starting locations','Anfangsorte'),choices(a=>val(a,'places'),x=>x))}
 ${select('person-ch',t('Quest or stock chapter','Quest- oder Handelskapitel'),[['',t('All','Alle')],...chapterOptions])}
 <button type="button" id="person-reset" class="dir-reset">${t('Reset','Zurücksetzen')}</button></div></details></div><div class="npc-quick"><output id="npc-count"></output><a id="npc-map" href="map.html">${t('Usual locations at noon','Übliche Orte um 12 Uhr')}</a></div>
 ${npcView.mapLinks(de)}
 <section id="npc-comparison"></section><div id="merchant-match"></div><div class="npc-grid">${cards}</div></div>`
}

function mountOutfit(art,p){
 for(const photo of art.querySelectorAll('.npc-weapon-views img'))photo.onkeydown=event=>{
   if(event.key===' '){event.preventDefault();photo.click()}
 }
 const table=art.querySelector('.npc-turntable')
 if(!table)return
 const image=table.querySelector('img'),controls=table.querySelector('.npc-turn-controls')
 const viewer=art.querySelector('.npc-pieces .npc-show-set')
 const front=image.getAttribute('src'),label=image.alt,link=viewer.getAttribute('href')
 let angle=0,drag
 function rotate(n){
   angle=(n%8+8)%8
   image.src=front.replace(/-0\.webp$/,'-'+angle+'.webp')
   image.alt=label+', '+angle*45+'°'
   controls.querySelector('[data-step="0"]').textContent=angle?t('Front','Vorne'):t('Back','Hinten')
   viewer.setAttribute('href',link+(angle?'&turn='+angle:''))
 }
 controls.hidden=false
 controls.onclick=event=>{
   const step=Number(event.target.dataset.step)
   if(Number.isFinite(step))rotate(step?angle+step:angle?0:4)
 }
 table.onkeydown=event=>{
   if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return
   event.preventDefault()
   rotate(angle+(event.key==='ArrowRight'?1:-1))
 }
 image.onpointerdown=event=>{
   if(!event.isPrimary||event.button!==0)return
   image.setPointerCapture(event.pointerId)
   drag={x:event.clientX,angle}
 }
 image.onpointermove=event=>{
   if(!drag||!image.hasPointerCapture(event.pointerId))return
   const next=drag.angle+Math.round((event.clientX-drag.x)/40)
   if((next%8+8)%8!==angle)rotate(next)
 }
 image.onlostpointercapture=()=>{drag=null}
 if(!window.HTMLDialogElement?.prototype.showModal)return
 viewer.setAttribute('aria-haspopup','dialog')
 viewer.onclick=event=>{
   if(event.button||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
   event.preventDefault()
   const dialog=document.createElement('dialog'),heading=title(p)+' · '+t('Equipment','Ausrüstung')
   dialog.className='npc-viewer'
   dialog.setAttribute('aria-label',heading)
   dialog.innerHTML=`<div><strong>${e(heading)}</strong><a target="_blank" rel="noopener">${t('Open separately','Separat öffnen')}</a><button type="button" autofocus>${t('Close','Schließen')}</button></div>`
   const frame=document.createElement('iframe')
   frame.title=heading
   frame.allowFullscreen=true
   frame.src=dialog.querySelector('a').href=viewer.href
   frame.onload=()=>{
     const doc=frame.contentDocument
     if(!doc)return
     // Keep the wiki navigation outside this embedded viewer.
     const header=doc.querySelector('main > header')
     if(header)header.hidden=true
     for(const a of doc.querySelectorAll('a[href^="../"]'))a.target='_blank'
   }
   dialog.querySelector('button').onclick=()=>dialog.close()
   dialog.onclose=()=>dialog.remove()
   dialog.append(frame)
   document.body.append(dialog)
   dialog.showModal()
 }
}
function mount(p,art){
 const $=s=>art.querySelector(s),all=s=>[...art.querySelectorAll(s)]
 const save=window.ItemPage.get(),limit=document.querySelector('#chapter')?.selectedIndex||0
 const params=new URLSearchParams(location.search)
 const key='g1r.npcCompare'
 let chosen=new Set()
 try{chosen=new Set(JSON.parse((window.RunStore?.local || localStorage).getItem(key)||'[]').filter(s=>by[s]?.parent==='characters'))}catch{}
 function toggle(s){
   if(chosen.has(s))chosen.delete(s);else chosen.add(s)
   try{(window.RunStore?.local || localStorage).setItem(key,JSON.stringify([...chosen]))}catch{alert(t('Storage unavailable','Speicher nicht verfügbar'))}
 }
 if(p.slug==='characters'){
   const people=W.people
   if(save?.npcs){
     const ctx=window.campContext(save)
     for(const a of people){
       const entry=save.npcs[a.slug]
       if(!entry)continue
       const card=$('[data-person="'+a.slug+'"]')
       const badge=document.createElement('small')
       if(entry.dead)badge.textContent=t('Recorded dead','Als verstorben erfasst')
       else if(ctx.status(a.slug,true,true)==='away')badge.textContent=ctx.reason('away',de)
       else if(entry.point){
         const anchor=document.createElement('a')
         anchor.href='map.html?pin='+a.slug+(de?'&lang=de':'')+'#saved'
         anchor.textContent=t('Saved position','Gespeicherte Position')
         badge.append(anchor)
       }
       card.querySelector('label').before(badge)
     }
     const remove=document.createElement('button')
     remove.textContent=t('Clear preview','Vorschau löschen')
     remove.onclick=()=>{window.ItemPage.clear();location.reload()}
     $('#npc-map').after(remove)
   }
   const set=(id,x)=>{const a=$('#person-'+id);if(x&&[...a.options].some(o=>o.value===x))a.value=x}
   set('role',params.get('role'))
   set('skill',[...$('#person-skill').options].find(o=>params.has('skill')&&o.value.startsWith(params.get('skill')))?.value)
 const foldFilters=document.querySelector('.more-filters')
 if(foldFilters)foldFilters.open=matchMedia('(min-width:761px)').matches
   const controls=$('#npc-filter'),get=k=>$('#person-'+k).value
   const compare=()=>{
     const group=people.filter(a=>chosen.has(a.slug))
     const merchants=group.filter(a=>a.stock.length)
     const rows=[]
     if(group.length){
       for(const field of ['stats','res'])for(const stat of Object.keys(group[0][field]))rows.push([e(tr(stat)),...group.map(a=>a[field][stat])])
       rows.push([t('Starting location at noon','Anfangsort mittags'),...group.map(a=>e(val(a,'noon')))])
       rows.push([t('Trader ore at start (Gothic)','Händlererz zu Beginn (Gothic)'),...group.map(a=>a.stock.find(([s,ch])=>s==='item-ore-nugget'&&ch===1)?.[3]??'')])
     }
     $('#npc-comparison').innerHTML=group.length?'<h2>'+t('Comparison','Vergleich')+'</h2>'+table([t('Stat','Wert'),...group.map(a=>link(a.slug)+` <button data-drop="${a.slug}" aria-label="${t('Remove','Entfernen')} ${e(by[a.slug].title)}">×</button>`)],rows):''
     if(merchants.length>=2){
       const allItems=[...new Set(merchants.flatMap(a=>a.stock.map(r=>r[0])))].filter(s=>s!=='item-ore-nugget')
       const chapter=Math.min(+get('ch')||6,limit||6)
       const q=get('item').toLowerCase().trim()
       const stockRows=allItems.filter(s=>[by[s].title,by[s].de].join(' ').toLowerCase().includes(q)).sort((a,b)=>tr(by[a].title).localeCompare(tr(by[b].title))).map(s=>[link(s),...merchants.map(a=>a.stock.filter(r=>r[0]===s&&r[1]>0&&r[1]<=chapter).reduce((n,r)=>n+r[3],0))]).filter(r=>r.slice(1).some(Boolean))
       $('#npc-comparison').insertAdjacentHTML('beforeend','<details id="npc-traders"><summary>'+t('Compare cumulative Gothic stock through chapter ','Gesamtangebot auf Gothic bis Kapitel ')+chapter+' ('+stockRows.length+')</summary>'+table([t('Item','Gegenstand'),...merchants.map(a=>link(a.slug))],stockRows)+'</details>')
     }
     all('[data-vs]').forEach(x=>x.checked=chosen.has(x.dataset.vs))
   }
   function filter(){
     const count=[...controls.querySelectorAll('.more-filters input,.more-filters select')].filter(el=>el.value).length
     controls.querySelector('summary').textContent=t('Filters','Filter')+(count?' ('+count+')':'')
     const q=get('name').trim().toLowerCase(),item=get('item').trim().toLowerCase(),ch=+get('ch'),matches=[],wares=[]
     for(const a of people){
       const p=by[a.slug],stock=a.stock.filter(([s,c])=>s!=='item-ore-nugget'&&(!ch||c===ch)&&(!limit||c>0&&c<=limit)&&[by[s].title,by[s].de].join(' ').toLowerCase().includes(item))
       const ok=(!q||[p.title,p.npcTitleDe].join(' ').toLowerCase().includes(q))&&(!get('camp')||p.info.Camp===get('camp'))&&(!get('guild')||rank(a)===get('guild'))&&(!get('role')||a.roles.includes(get('role')))&&(!get('skill')||a.lessons.includes(get('skill')))&&(!get('location')||val(a,'places').includes(get('location')))&&(!item||stock.length)&&(!ch||stock.length||a.quests.some(s=>+by[s].info.Chapter===ch&&(!limit||ch<=limit)))
       $('[data-person="'+a.slug+'"]').hidden=!ok
       if(ok){
         matches.push(a.slug)
         if(item)for(const [s,n,easy,regular,hard] of stock)wares.push([link(a.slug),link(s),n||t('Orc enclave battle','Kampf in der Orkenklave'),easy,regular,hard])
       }
     }
     $('#npc-count').textContent=matches.length+' / '+people.length
     $('#npc-map').hidden=!matches.length
     $('#npc-map').href='map.html?'+matches.map(s=>'pin='+s).join('&')+(de?'&lang=de':'')
     $('#merchant-match').innerHTML=wares.length?table([t('Merchant','Händler'),t('Item','Gegenstand'),t('Chapter','Kapitel'),t('Novice','Anfänger'),'Gothic',t('Hard','Schwer')],wares):''
   }
   $('#person-reset').onclick=()=>{controls.querySelectorAll('input,select').forEach(x=>x.value='');filter();compare()}
   controls.oninput=()=>{filter();compare()}
   art.addEventListener('change',ev=>{if(ev.target.dataset.vs){toggle(ev.target.dataset.vs);compare()}})
   art.addEventListener('click',ev=>{if(ev.target.dataset.drop){toggle(ev.target.dataset.drop);compare()}})
   compare();filter()
   if(location.hash==='#npc-comparison')$('#npc-comparison').scrollIntoView()
   return
 }
 const g=p.npc,saved=save?.npcs?.[p.slug],comparison=$('#npc-compare')
 const shortcut=document.querySelector('.player.bar a[href*="map.html?pin="]')
 const camp=$('.npc-camp,.npc-region')
 if(shortcut&&p.finder){
   const caption=shortcut.nextElementSibling
   if(caption?.tagName==='SMALL')caption.remove()
   shortcut.textContent=camp?t('Local map','Ortskarte'):t('Noon map','Karte mittags')
   if(camp)shortcut.href=camp.href
 }
 mountOutfit(art,p)
 function sync(){
   comparison.textContent=chosen.has(p.slug)?t('Remove from comparison','Aus Vergleich entfernen'):t('Add to comparison','Zum Vergleich hinzufügen')
   comparison.setAttribute('aria-pressed',String(chosen.has(p.slug)))
 }
 comparison.onclick=()=>{toggle(p.slug);sync()};sync()
 const index=$('#npc-routine'),hour=$('#npc-hour'),rain=$('#npc-rain')
 const routineInfo=describeRoutines(p)
 const matched=saved&&!saved.dead?(routineInfo.alias.has(saved.routine)?routineInfo.alias.get(saved.routine):p.routines.findIndex(r=>r.id===saved.routine)):-1
 const ctx=window.campContext(save)
 const state=ctx.status(p.slug,matched>=0)
 const reason=ctx.reason(state,de)
 if(state==='saved')index.value=String(matched)
 const [h,m]=ctx.time.split(':').map(Number)
 hour.value=h*60+m
 rain.checked=ctx.wet
 let fallback=false
 if(routineInfo.options.length<=1)index.parentElement.hidden=true
 if(limit&&routineInfo.options.length>1){
   const reveal=document.createElement('button')
   reveal.textContent=t('Reveal story routines','Weitere Tagesabläufe zeigen')
   index.hidden=true
   index.after(reveal)
   reveal.onclick=()=>{index.hidden=false;reveal.remove();update()}
 }
 function update(){
   const sched=p.routines[+index.value]
   $('#npc-weather').hidden=!sched.rainRows
   const time=[Math.floor(hour.value/60),hour.value%60].map(n=>String(n).padStart(2,'0')).join(':')
   $('#npc-time').textContent=time
   if(reason&&!fallback){
     for(const el of all('.npc-controls,.npc-hours,.npc-quick,.npc-timetable'))el.hidden=true
     $('#npc-day').innerHTML=`<p>${e(reason)}. <button type="button" class="npc-next" data-start>${t('Show starting routine','Tagesablauf zu Spielbeginn anzeigen')}</button></p>`
     if(shortcut)shortcut.hidden=true
     return
   }
   $('#npc-day').innerHTML=locationBlock(p,sched,time,rain.checked)
   if(index.hidden)$('#npc-day .npc-trigger')?.remove()
   const active=$('#npc-day .npc-camp,#npc-day .npc-region')
   const useSave=!fallback&&matched===+index.value&&(ctx.active||matched>0)
   const linked=useSave||+index.value===0
   const url=anchor=>ctx.stamp(new URL(anchor.href),time,rain.checked,useSave).href
   const world=$('#npc-day .npc-map-link')
   if(active){
     if(linked)active.href=url(active)
     else if(world){
       active.href=world.href
       active.querySelector('u').textContent=t('Valley map','Talkarte')
       active.setAttribute('aria-label',t('Valley map','Talkarte'))
     }
   }
   if(shortcut&&camp){
     shortcut.hidden=!linked&&!world
     shortcut.textContent=linked?t('Local map','Ortskarte'):t('Valley map','Talkarte')
     shortcut.href=active?.href||(!linked&&world?world.href:url(camp))
   }
   $('#npc-schedule').innerHTML=timetable(p,sched,time,rain.checked)
   all('[data-hour]').forEach(btn=>btn.setAttribute('aria-pressed',String(+hour.value===Number(btn.dataset.hour)*60)))
 }
 $('#npc-day').onclick=ev=>{
   if(ev.target.closest('[data-start]')){
     fallback=true
     for(const el of all('.npc-controls,.npc-hours,.npc-quick,.npc-timetable'))el.hidden=false
     index.value='0'
     update()
     hour.focus()
     return
   }
   const jump=ev.target.closest('button[data-time]')
   if(!jump)return
   const [h,m]=jump.dataset.time.split(':').map(Number)
   hour.value=h*60+m;update()
   $('#npc-day .npc-map-link')?.focus({preventScroll:true})
 }
 index.onchange=rain.onchange=hour.oninput=update
 all('[data-hour]').forEach(btn=>btn.onclick=()=>{hour.value=btn.dataset.hour*60;update()})
 update()
 for(const x of all('[data-q]')){
   if(limit&&+x.dataset.ch>limit){x.remove();continue}
   const q=x.dataset.q
   if(save)x.querySelector('small').textContent=save.completed.includes(q)?t('Completed','Abgeschlossen'):save.failed?.includes(q)?t('Failed','Gescheitert'):save.started?.includes(q)?t('Started','Begonnen'):''
 }
 all('#quests-npc details').forEach(d=>{if(d.children.length===1&&d.firstElementChild.tagName==='SUMMARY'&&!d.textContent.replace(d.firstElementChild.textContent,'').trim())d.remove()})
 if(limit&&!$('#quests-npc .npc-q')&&$('#quests-npc'))$('#quests-npc').insertAdjacentHTML('beforeend',note(t('Chapter filter active','Kapitelfilter aktiv')))
 if(g.stock.length){
   const form=$('#shop-controls'),read=k=>$('#shop-'+k).value
   const period=$('#shop-chapter')
   if(limit)for(const o of [...period.options])if(o.value==='all'||o.value==='event'||+o.value>limit)o.remove()
   if(save?.chapter||limit)period.value=String(Math.min(save?.chapter||6,limit||6))
   const refresh=()=>{
     $('#shop-mode').disabled=['all','event'].includes(period.value)
     $('#shop-results').innerHTML=goods(p,{chapter:period.value,mode:read('mode'),diff:+read('diff'),category:read('category'),q:read('q'),sort:read('sort')},save)
   }
   form.oninput=refresh;refresh()
 }
 if(limit){
   all('#training a').forEach(a=>{const q=W.pages.find(x=>a.getAttribute('href')===base+x.route);if(+q?.info.Chapter>limit)a.replaceWith(t('later quest','spätere Quest'))})
 }
 if(save){
   const box=$('#npc-preview'),ore=held(save,'item-ore-nugget'),lp=save.stats.SkillPoints
   const text=[t('Save preview','Spielstand')+(save.chapter?t(' · Chapter ',' · Kapitel ')+save.chapter:'')]
   if(saved?.dead)text.push(t('Recorded dead','Als verstorben erfasst'))
   else if(ctx.status(p.slug,matched>=0,true)==='away')text.push(ctx.reason('away',de))
   else if(saved?.point)text.push(`<a href="${map(p.slug,null,true)}">${t('Saved position','Gespeicherte Position')}</a>`)
   if(matched>=0&&!limit)text.push(t('Saved routine','Gespeicherter Ablauf')+' · '+e(cleanRoutine(val(p.routines[matched],'name'))))
   if(saved?.relationship)text.push(t('Personal attitude toward hero','Persönliche Haltung zum Helden')+' · '+e(tr(saved.relationship)))
   if(!saved)text.push(t('No matching NPC record','Kein passender Personeneintrag'))
   if(g.lessons.length||g.stock.length)text.push((lp!=null?lp+' LP · ':'')+ore+t(' ore matched',' Erz gefunden'))
   box.innerHTML=text.join(' · ')+' <button>'+t('Clear preview','Vorschau löschen')+'</button>'
   box.querySelector('button').onclick=()=>{window.ItemPage.clear();location.reload()}
   for(const el of all('[data-lesson]')){
     const l=g.lessons[+el.dataset.lesson],messages=[],ch=save.chapter
     if(saved?.dead){el.textContent=t('Recorded dead','Als verstorben erfasst');continue}
     if(l.skill&&save.skills?.includes(l.skill)){el.textContent=t('Learned','Erlernt');continue}
     const attr=save.stats[l.name.replace(' ','')]
     if(l.attr&&attr>=100){el.textContent=t('At limit','Grenze erreicht');continue}
     const req=l.requires.join(' ')
     if(ch&&(ch>3&&(/until chapter 3|^chapters 2 to 3/.test(req)&&!req.startsWith('either'))||ch<2&&req.startsWith('chapters 2 to 3')||ch<+req.match(/^from chapter (\d)/)?.[1]))messages.push(t('Outside training chapters','Außerhalb der Lehrzeit'))
     const need=req.match(/after .*?\]\((quest-[\w-]+).md\) is done/)
     if(need&&!save.completed.includes(need[1]))messages.push(t('Completion unconfirmed','Abschluss unbestätigt'))
     const guild=req.startsWith('either')?null:req.match(/(Guards|Fire Mages|Water Mages|Swamp Camp members|New Camp members) only/)
     if(guild&&save.guilds?.length&&!save.guilds.some(x=>x.includes(guild[1].replace(' members','').replace(' ','').replace(/s$/,''))))messages.push(t('Guild not matched','Gilde nicht gefunden'))
     if(lp!=null&&lp<l.lp)messages.push((l.lp-lp)+t(' LP short',' LP fehlen'))
     if(ore<l.ore)messages.push((l.ore-ore)+t(' ore short',' Erz fehlen'))
     if(req.includes('after learning ')&&save.skills){
       const prior=req.match(/after learning ([^;]+)/)?.[1]
       const id=g.lessons.find(other=>other.name===prior)?.skill||({'One Handed (Master)':'Melee_OneHanded_Master','Fifth Circle of Magic':'Mage_Circle_5'})[prior]
       if(id&&!save.skills.includes(id))messages.push(t('Prerequisite skill not matched','Vorkenntnis nicht gefunden'))
     }
     if(req.includes('](')){
       const q=req.match(/\]\((quest-[\w-]+).md\)/)?.[1]
       if(q&&req.startsWith('while a step')&&!save.started?.includes(q))messages.push(t('Quest step unconfirmed','Questschritt unbestätigt'))
       if(q&&req.includes('until [')&&[...save.completed,...save.started||[],...save.failed||[]].includes(q))messages.push(t('Quest already started','Quest bereits begonnen'))
       if(q&&req.includes('not while')&&save.started?.includes(q))messages.push(t('Quest may block training','Quest kann Unterricht sperren'))
     }
     if(!messages.length&&lp!=null)messages.push(t('Cost covered','Kosten gedeckt'))
     el.textContent=messages.join(' · ')
   }
 }
}
return {profile,directory,compact,mount,rules,skill}
}
// English keys from npc_combat.py. Only matching Clothes definitions in
// NpcVisualLibrary.as and ItemsArmorsVisualsLibrary.as identify the same style.
// The other factions use separate NPC models, not a specific upgrade combination.
npcView.outfitFor=function(name){
 const style={
  'Fire robe':'fire-robe','Heavy fire robe':'high-robe-of-fire',
  'Water robe':'water-robe','Heavy water robe':'high-robe-of-water',
  'Dark robe':'robe-of-the-dark-arts','Guru':'guru-s-robe',
  "Cor Kalom's robe":'high-robe-of-the-gurus',"Gomez's armor":'gomez-armor',
  "Bartholo's outfit":'robe-of-state','Ore baron':'heavy-ore-baron-armor'
 }[name]
 if(style)return {slug:'item-'+style,exact:true}
 const family={
  Mercenary:'mercenary-s-armor',Rogue:'bandit-s-dress',Guard:'warder-s-armor',
  Templar:'templar-s-armor',Novice:'novice-s-armor',Shadow:'shadow-s-dress'
 }[name?.replace(/^(?:Light|Medium|Heavy) (.)/,(_,c)=>c.toUpperCase()).replace("Shadow's dress",'Shadow')]
 if(family)return {slug:'item-'+family,exact:false}
}
npcView.mapLinks=de=>{
 const pages=[['','All characters','Alle Personen'],['old-camp/','Old Camp','Altes Lager'],['new-camp/','New Camp','Neues Lager'],['swamp-camp/','Swamp Camp','Sumpflager'],['orc-enclave/','Orc Enclave','Ork-Enklave'],['old-mine/','Old Mine','Alte Mine'],['free-mine/','Free Mine','Freie Mine'],['outlaw-camp/','Outlaw Camp','Schurkenlager']]
 return `<nav class="npc-map-list"><span>${de?'Ortskarten':'Local maps'}</span>${pages.map(([path,en,ger])=>`<a href="${de?'de/':''}locations/${path}#camp-map">${de?ger:en}</a>`).join('')}</nav>`
}
if(typeof module!=='undefined')module.exports=npcView

