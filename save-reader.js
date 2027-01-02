// GSAV v2 public metadata and optional isolated world reader.
(() => {
  'use strict';
  const workerURL=new URL('save-reader-worker.js',document.baseURI);
  const version=document.currentScript?.src&&new URL(document.currentScript.src).searchParams.get('v');
  if(version&&/^[a-f0-9]{12}$/.test(version))workerURL.searchParams.set('v',version);
  function valid(ok) {
    if (!ok) throw new Error('Unsupported or incomplete GSAV header');
  }

  function reader(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
    let at = 0;
    function take(n) {
      valid(n >= 0 && n <= bytes.length - at);
      const start = at;
      at += n;
      return start;
    }
    const int = () => view.getInt32(take(4), true);
    function string() {
      const n = int();
      if (!n) return '';
      const width = n < 0 ? 2 : 1;
      const size = Math.abs(n) * width;
      valid(size <= 4096);
      const start = take(size);
      const end = start + size - width;
      valid(bytes[end] === 0 && (width === 1 || bytes[end+1] === 0));
      return new TextDecoder(width === 2 ? 'utf-16le' : 'utf-8').decode(bytes.subarray(start, end));
    }
    function type(depth = 0) {
      valid(depth < 8);
      const name = string(), children = int();
      valid(children >= 0 && children <= 8);
      for (let i=0; i<children; i++) type(depth+1);
      return name;
    }
    function child() {
      const size = int();
      const start = take(size);
      return reader(bytes.subarray(start,start+size));
    }
    function tag() {
      const key = string();
      if (key === 'None') return null;
      const kind = type(), size = int();
      take(1); // property flags
      const start = take(size);
      return {key, kind, value: reader(bytes.subarray(start,start+size))};
    }
    return {int, string, child, tag, size:bytes.length, done:()=>at === bytes.length,
      double:()=>view.getFloat64(take(8),true)};
  }

  async function inspect(file) {
    const head = new DataView(await file.slice(0,13).arrayBuffer());
    valid(head.byteLength===13 && head.getUint32(0)===0x47534156 && head.getUint8(4)===2);
    const length = head.getUint32(9,true);
    valid(head.getUint32(5,true)+44 === file.size && length>0 && length<=8388608 && 13+length<file.size);
    const root = reader(new Uint8Array(await file.slice(13,13+length).arrayBuffer()));
    const map = root.tag();
    valid(map?.key==='CustomPayload' && map.kind==='MapProperty');
    const entries = map.value;
    valid(entries.int()===0);
    const count = entries.int();
    valid(count>0 && count<=32);
    const result = {};
    for(let i=0; i<count; i++) {
      const name = entries.string();
      valid(entries.string()===name);
      const payload = entries.child();
      const isPublic = name==='/Script/G1R.SaveGamePublicData';
      if(!isPublic && name!=='/Script/G1R.SaveDataPayload') continue;
      for(let j=0; j<256; j++) {
        const prop = payload.tag();
        if (!prop) break;
        const {key,kind,value} = prop;
        if(key==='m_SlotName' && kind==='StrProperty') result.slot = value.string();
        if(key==='m_PlayerSaveName' && kind==='StrProperty') result.title = value.string();
        if(key==='m_difficultyPreset' && kind==='ObjectProperty') {
          const preset = value.string().match(/^\/Script\/Angelscript\.DifficultyPreset_(\w+)$/);
          if(preset) result.difficulty = preset[1];
        }
        if(isPublic && key==='m_ChapterID' && kind==='IntProperty' && value.size===4) {
          const id = value.int();
          if(id>=1 && id<=6) result.chapter = id;
        }
        if(isPublic && key==='m_TimePlayed' && kind==='DoubleProperty' && value.size===8) {
          const secs = value.double();
          if(Number.isFinite(secs) && secs>=0 && secs<1e10) result.minutes = Math.floor(secs/60);
        }
      }
      valid(payload.done());
    }
    valid(entries.done() && root.tag()===null && root.done() && result.slot);
    return result;
  }

  const goals={ACH_Thief_01:20,ACH_Thief_02:20,ACH_Maps_01:12,ACH_Mage_02:17,ACH_Story_09:5,
    ACH_Weapons_01:4,ACH_Weapons_02:2,ACH_Hidden_01:10,ACH_Ranged_01:10,ACH_Fight_01:10};
  function mount(el, wiki=window.WIKI) {
    const de = document.documentElement.lang.startsWith('de');
    const t = (en,ger) => de?ger:en;
    el.classList.add('save-reader');
    el.replaceChildren();
    function add(parent,tag,text) {
      const node = document.createElement(tag);
      node.textContent = text;
      parent.append(node);
      return node;
    }
    const pages=new Map(wiki.pages.map(p=>[p.slug,p]));
    const title=p=>de?(window.DE?.[p.title]||p.title):p.title;
    const path=p=>(de?'de/':'')+p.route;
    function campLink(parent){
      const params=new URLSearchParams(location.search);
      const page=pages.get(params.get('camp')),who=pages.get(params.get('person'));
      const url=new URL(page?.parent==='locations'?path(page):(de?'de/':'')+'locations/',document.baseURI);
      if(who?.parent==='characters')url.searchParams.set('person',who.slug);
      url.hash='camp-map';
      const link=add(parent,'a',t('Open NPC map with this save','Personenkarte mit diesem Spielstand öffnen'));
      link.className='save-camp-map';
      link.href=url.href;
      return link;
    }
    const attrNames={Level:'Stufe',Experience:'Erfahrung',SkillPoints:'Lernpunkte',Strength:'Stärke',Dexterity:'Geschicklichkeit',MaxMana:'Max. Mana',MaxHealth:'Max. Lebensenergie'};
    const readable=s=>s.replace(/^Human_/,'').replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2');
    const currentLabels={Health:'Lebensenergie',Mana:'Mana',SuperArmor:'Superrüstung',MaxSuperArmor:'Max. Superrüstung',Edge:'Klinge',Blunt:'Stumpf',Point:'Stich',Fire:'Feuer',Ice:'Eis',Wind:'Wind',Energy:'Energie',Falling:'Sturz'};
    const attr=k=>de?attrNames[k]||currentLabels[k]||readable(k):readable(k);
    const quantities=data=>{
      const out=new Map();
      for(const row of data.inventory||[])out.set(row.slug,(out.get(row.slug)||0)+row.count);
      return out;
    };
    const states=data=>Object.entries(data.questStates||{}).filter(([key])=>!key.includes('/')&&pages.has(key));
    function group(root,label,rows,render,note){
      if(!rows.length)return;
      const box=add(root,'details','');
      add(box,'summary',label+' ('+rows.length+')');
      if(note)add(box,'p',note);
      const ul=add(box,'ul','');
      for(const row of rows)render(add(ul,'li',''),row);
    }
    function article(parent,key){
      const p=pages.get(key);
      if(p)add(parent,'a',title(p)).href=path(p);
    }
    function compare(root,first,second){
      const start=root.childElementCount;
      const old=first.questStates||{};
      const changed=states(second).filter(([key,state])=>old[key]&&old[key]!==state);
      for(const [status,label] of [['Succeeded',t('Newly completed','Neu abgeschlossen')],['Failed',t('Newly failed','Neu gescheitert')],['Running',t('Newly active','Neu aktiv')]]){
        group(root,label,changed.filter(([,state])=>state===status), (li,[key])=>article(li,key));
      }
      group(root,t('Opportunities lost','Verpasste Möglichkeiten'),changed.filter(([key,state])=>state==='Failed'&&old[key]==='Available'),(li,[key])=>article(li,key),
        t('The quest changed from available to failed. The save does not explain why.','Der Queststatus wechselte von verfügbar zu gescheitert. Der Grund steht nicht im Spielstand.'));
      const a=quantities(first),b=quantities(second);
      const items=[...new Set([...a.keys(),...b.keys()])].filter(key=>pages.has(key));
      const delta=key=>(b.get(key)||0)-(a.get(key)||0);
      for(const sign of [1,-1]){
        group(root,sign===1?t('Items gained','Mehr im Inventar'):t('Items lost or used','Weniger im Inventar'),
          items.filter(key=>sign*delta(key)>0).sort((a,b)=>sign*(delta(b)-delta(a))),(li,key)=>{
            article(li,key);
            li.append(' · '+(a.get(key)||0)+' → '+(b.get(key)||0));
          });
      }
      const details=[];
      function measure(label,x,y){
        if(x!=null&&y!=null&&x!==y)details.push(label+' · '+x+' → '+y);
      }
      measure(t('Chapter','Kapitel'),first.chapter,second.chapter);
      for(const [key,value] of Object.entries(first.stats||{}))measure(attr(key),value,second.stats?.[key]);
      for(const [key,value] of Object.entries(first.extra?.current||{})){
        if(['Level','SkillPoints','Experience','MaxLevel'].includes(key))continue;
        measure(t('Current ','Aktuell ')+attr(key.replace('Resistance_','')),value,second.extra?.current?.[key]);
      }
      for(const [id,k] of [['Points_OC','old-camp'],['Points_NC','new-camp'],['Kalom_Counter','swamp-camp']]){
        if(pages.has(k))measure(title(pages.get(k)),first.story?.[id],second.story?.[id]);
      }
      if(first.guilds?.length&&second.guilds?.length)measure(t('Faction','Gilde'),first.guilds.map(readable).join(', '),second.guilds.map(readable).join(', '));
      group(root,t('Hero and camp standing','Held und Ansehen'),details,(li,row)=>li.textContent=row);
      const people=Object.keys(second.npcs||{}).filter(k=>pages.has(k));
      group(root,t('New death records','Neue Todesvermerke'),people.filter(k=>second.npcs[k].dead&&!first.npcs?.[k]?.dead),(li,k)=>article(li,k),
        t('The first save may have no entry for the character.','Im ersten Spielstand kann der Eintrag zur Person fehlen.'));
      group(root,t('Attitude changes','Geänderte Einstellungen'),people.filter(k=>{
        const a=first.npcs?.[k]?.relationship,b=second.npcs[k].relationship;
        return a&&b&&a!==b;
      }),(li,k)=>{
        article(li,k);
        li.append(' · '+first.npcs[k].relationship+' → '+second.npcs[k].relationship);
      });
      const additions=(a,b)=>(b||[]).filter(v=>!a?.includes(v));
      const text=(li,s)=>li.textContent=readable(s);
      group(root,t('New skill effects','Neue Talenteffekte'),additions(first.skills,second.skills),text);
      group(root,t('Skill effects no longer listed','Nicht mehr aufgeführte Talenteffekte'),additions(second.skills,first.skills),text);
      group(root,t('Additional unlocked locks','Weitere entriegelte Schlösser'),additions(first.locks,second.locks),text);
      for(const [key,label] of [['books',t('More books read','Weitere gelesene Bücher')],['recipes',t('New recipes','Neue Rezepte')],['visited',t('Additional places visited','Weitere besuchte Orte')]]){
        if(first.extra?.[key]&&second.extra?.[key])group(root,label,additions(first.extra[key],second.extra[key]).filter(k=>pages.has(k)),article);
      }
      if(root.childElementCount===start)add(root,'p',t('No changes found in comparable records.','Keine Änderungen in vergleichbaren Einträgen gefunden.'));
    }
    function comparisonPicker(root,first,firstName){
      const button=add(root,'button',t('Compare with another save','Mit anderem Spielstand vergleichen'));
      button.type='button';
      const box=add(root,'div','');
      let revision=0,worker,timer;
      function stop(){
        clearTimeout(timer);
        worker?.terminate();
        worker=null;
      }
      button.onclick=()=>{
        if(box.childElementCount||box.textContent){
          ++revision;
          stop();
          box.replaceChildren();
          button.textContent=t('Compare with another save','Mit anderem Spielstand vergleichen');
          return;
        }
        button.textContent=t('Close comparison','Vergleich schließen');
        add(box,'p',t('Choose the later save. Only differences in matching records are shown. The second save stays out of your tab preview.','Wähle den späteren Spielstand. Der Vergleich zeigt Änderungen erfasster Werte. Die Vorschau im Tab bleibt beim ersten Spielstand.'));
        const input=add(add(box,'label',t('Second save','Zweiter Spielstand')),'input','');
        input.type='file';
        input.accept='.sav';
        const out=add(box,'div','');
        out.setAttribute('aria-live','polite');
        input.onchange=async()=>{
          const file=input.files[0],id=++revision;
          stop();
          input.value='';
          if(!file)return;
          out.textContent=t('Reading locally…','Wird lokal gelesen…');
          const fail=()=>{
            if(id!==revision)return;
            stop();
            out.textContent=t('Cannot compare this save. Choose a supported GSAV v2 slot.','Vergleich nicht möglich. Wähle einen GSAV-v2-Spielstand.');
          };
          try{
            const info=await inspect(file);
            if(id!==revision||!root.isConnected)return;
            worker=new Worker(workerURL);
            timer=setTimeout(fail,45000);
            worker.onerror=fail;
            worker.onmessage=({data})=>{
              if(id!==revision)return;
              if(data.error)return fail();
              stop();
              out.replaceChildren();
              add(out,'h4',firstName+' → '+(info.title||info.slot));
              compare(out,first,{...data,chapter:info.chapter});
            };
            worker.postMessage(file);
          }catch{fail()}
        };
      };
      return ()=>{++revision;stop()};
    }
    function planning(box,data){
      const x=data.extra,stats=data.stats||{},inventory=data.inventory||[],held=quantities(data);
      const {Level:level,Experience:xp,SkillPoints:lp}=stats;
      // LevelScripts/WorldDefinition.as, ExperienceRequiredForLevel.
      if(Number.isInteger(level)&&level>=0&&level<3000&&Number.isFinite(xp)){
        const target=250*(level+1)*(level+2);
        if(x.current?.MaxLevel>0&&level>=x.current.MaxLevel)add(box,'p',t('Level cap reached','Stufenlimit erreicht'));
        else
        add(box,'p',t('Level ','Stufe ')+level+' · '+Math.max(0,target-xp)+t(' XP to level ',' EP bis Stufe ')+(level+1)+(lp!=null?' · '+lp+' LP':''));
      }
      const current=x.current||{},resistances=Object.keys(current).filter(k=>k.startsWith('Resistance_'));
      const vitals=['Health','Mana','SuperArmor'].filter(k=>current[k]!=null&&current['Max'+k]!=null);
      if(vitals.length)add(box,'p',vitals.map(k=>attr(k)+' '+current[k]+' / '+current['Max'+k]).join(' · '));
      const attributes=['Strength','Dexterity'].filter(k=>current[k]!=null);
      if(attributes.length)add(box,'p',t('Current values','Aktuelle Werte')+' · '+attributes.map(k=>attr(k)+' '+current[k]).join(' · '));
      if(resistances.length)add(box,'p',t('Saved protections','Gespeicherte Schutzwerte')+' · '+resistances.map(k=>attr(k.slice(11))+' '+current[k]).join(' · '));
      const slots={MeleeSlot:t('Melee','Nahkampf'),RangedSlot:t('Ranged','Fernkampf'),ArmorSlot:t('Armor','Rüstung'),RingLeft:t('Left ring','Linker Ring'),RingRight:t('Right ring','Rechter Ring'),Amulet:t('Amulet','Amulett')};
      const worn=inventory.filter(row=>slots[row.slot]&&pages.has(row.slug));
      const values=s=>(s||'').split(', ').flatMap(v=>{
        const m=v.match(/^(.+?) ([+-]?\d+)$/);
        return m?[[m[1],+m[2]]]:[];
      });
      const totals={};
      const upgrades=[];
      for(const row of worn){
        const info=pages.get(row.slug).info||{};
        for(const [key,n] of values(info.Protection))totals[key]=(totals[key]||0)+n;
        if(!['MeleeSlot','RangedSlot','ArmorSlot'].includes(row.slot))continue;
        const field=row.slot==='ArmorSlot'?'Protection':'Damage';
        const base=values(info[field]);
        if(!base.length)continue;
        const options=[];
        for(const key of held.keys()){
          const q=pages.get(key)?.info;
          if(!q||q.Category!==info.Category||key===row.slug)continue;
          const need=q.Requires?.match(/^(Strength|Dexterity) (\d+)$/);
          if(q.Requires&&(!need||!(stats[need[1]]>=+need[2])))continue;
          const entries=values(q[field]),next=Object.fromEntries(entries);
          if(!base.every(([k,n])=>next[k]>=n))continue;
          const gain=entries.reduce((s,[,n])=>s+n,0)-base.reduce((s,[,n])=>s+n,0);
          if(gain>0)options.push({key,gain,field});
        }
        options.sort((a,b)=>b.gain-a.gain);
        if(options.length)upgrades.push(options[0]);
      }
      const translate=s=>de?window.DE?.[s]||s:s;
      group(box,t('Equipment and protection','Ausrüstung und Schutz'),worn,(li,row)=>{
        const info=pages.get(row.slug).info||{};
        li.append(slots[row.slot]+' · ');
        article(li,row.slug);
        for(const field of ['Damage','Protection','Bonus'])if(info[field])li.append(' · '+translate(info[field]));
      },!resistances.length&&Object.keys(totals).length?t('Listed protection from equipment, before modifiers. ','Schutz laut Ausrüstung vor weiteren Effekten. ')+Object.entries(totals).map(([k,n])=>translate(k)+' '+n).join(', '):null);
      group(box,t('Upgrades in your inventory','Bessere Werte im Inventar'),upgrades,(li,{key,field})=>{
        article(li,key);
        li.append(' · '+translate(pages.get(key).info[field]));
      },t('Higher listed damage or protection within the same category, with no decrease in any listed type. Check speed and other bonuses before switching.','Höhere Schadens- oder Schutzwerte derselben Kategorie ohne Verlust bei einer aufgeführten Schadensart. Prüfe vor dem Wechsel Tempo und weitere Boni.'));
      const quests=states(data);
      const open=quests.filter(([k,v])=>v==='Available'&&data.chapter&&+pages.get(k).info?.Chapter<=data.chapter);
      group(box,t('Marked available','Als verfügbar erfasst'),open,(li,[k])=>article(li,k),
        t('The save flag alone does not confirm that you can start a quest. Check the quest giver and faction.','Der Status allein garantiert keinen Start. Prüfe Auftraggeber und Gilde.'));
      const available=quests.filter(([k,v])=>v==='Running'||open.some(([q])=>q===k));
      const risks=available.filter(([k,v])=>(v==='Running'&&pages.get(k).info?.['Can fail']==='yes')||wiki.questRisks?.[k]?.length);
      group(box,t('Check before moving on','Vor dem Weitergehen prüfen'),risks,(li,[k])=>{
        article(li,k);
        for(const risk of wiki.questRisks?.[k]||[]){
          if(!pages.has(risk))continue;
          li.append(t(' · Check before ',' · Prüfen vor '));
          article(li,risk);
        }
      },t('These quests have failure conditions. No deadline is inferred from your chapter.','Diese Quests können scheitern. Aus dem Kapitel lässt sich keine Frist ableiten.'));
      const needs=[];
      for(const [key,state] of quests){
        if(state!=='Running')continue;
        for(const [slug,count] of wiki.questNeeds?.[key]||[]){
          const own=held.get(slug)||0;
          if(pages.has(slug)&&own<count)needs.push({key,slug,count,own});
        }
      }
      group(box,t('Quest items to check','Benötigte Questgegenstände prüfen'),needs,(li,{key,slug,count,own})=>{
        article(li,slug);
        li.append(' · '+own+' / '+count+' · ');
        article(li,key);
      },t('Active quests can include later steps or items already handed in. Check your journal before collecting more.','Ein aktiver Auftrag kann spätere Schritte oder bereits abgegebene Gegenstände enthalten. Prüfe zuerst dein Tagebuch.'));
      group(box,t('Camp admissions to check','Aufnahme ins Lager prüfen'),available.filter(([key])=>key.startsWith('quest-admission-to-the-')),(li,[key])=>article(li,key),
        t('Review the joining conditions before choosing a camp.','Prüfe vor der Lagerwahl die Aufnahmebedingungen.'));
      const teachers=[];
      for(const [key,lessons] of Object.entries(wiki.lessonChecks||{})){
        if(!pages.has(key)||data.npcs?.[key]?.dead||!Number.isFinite(lp))continue;
        const eligible=lessons.filter(l=>{
          if(lp<l.lp||(held.get('item-ore-nugget')||0)<l.ore)return false;
          if(l.attr&&stats[l.name.replaceAll(' ','')]>=100)return false;
          if(l.skill&&data.skills?.includes(l.skill))return false;
          const req=l.requires.join(' ');
          if(data.chapter&&((req.startsWith('from chapter ')&&data.chapter<+req[13])||(/^chapters 2 to 3/.test(req)&&(data.chapter<2||data.chapter>3))||(/^until chapter 3/.test(req)&&data.chapter>3)))return false;
          const guild=req.match(/^(Guards|Fire Mages|Water Mages|Swamp Camp members|New Camp members) only/);
          if(guild&&data.guilds?.length&&!data.guilds.some(g=>g.includes(guild[1].replace(' members','').replace(' ','').replace(/s$/,''))))return false;
          return true;
        });
        if(eligible.length)teachers.push([key,eligible]);
      }
      group(box,t('Lessons within budget','Bezahlbare Lektionen'),teachers,(li,[key,lessons])=>{
        article(li,key);
        li.append(' · '+lessons.map(l=>translate(l.name)+' ('+l.lp+' LP'+(l.ore?', '+l.ore+t(' ore',' Erz'):'')+')').join(', '));
      },t('Check each teacher for prerequisites and access. Attribute prices are per point.','Prüfe beim Lehrer die Voraussetzungen und den Zugang. Attributpreise gelten pro Punkt.'));
      const journal=add(box,'details','');
      add(journal,'summary',t('Still to check (spoilers)','Noch zu prüfen (Spoiler)'));
      add(journal,'p',t('Missing records can include default recipes and earlier visits. Achievement counts are local to this save.','Fehlende Einträge können Grundrezepte und frühere Besuche einschließen. Erfolge beziehen sich hier nur auf diesen Spielstand.'));
      for(const [keys,label] of [[x.booksToCheck,t('Books without a reading record','Bücher ohne Leseeintrag')],[x.recipesToCheck,t('Recipes without a learning record','Rezepte ohne Lerneintrag')],[x.areasToCheck,t('Places without a visit record','Orte ohne Besuchseintrag')]]){
        group(journal,label,(keys||[]).filter(k=>pages.has(k)),article);
      }
      const gaps=Object.entries(wiki.achievements||{}).filter(([id])=>(x.progress?.[id]||0)<(goals[id]||1));
      group(journal,t('Achievements to verify','Erfolge prüfen'),gaps,(li,[id,name])=>{
        li.append(name);
        if(x.progress?.[id]!=null)li.append(' · '+x.progress[id]+' / '+(goals[id]||1));
      },t('Includes achievements the save reader cannot track. Check your platform for actual unlocks.','Enthält auch nicht auslesbare Erfolge. Freischaltungen siehst du auf deiner Plattform.'));
    }
    function dashboard(root,data,firstName){
      const x=data.extra;
      if(!x)return;
      const box=add(root,'section','');
      add(box,'h3',t('Your playthrough','Dein Spielstand'));
      stopComparison=comparisonPicker(box,data,firstName||t('Tab preview','Vorschau'));
      planning(box,data);
      const links=add(box,'p','');
      function link(parent,slug){
        const p=pages.get(slug);
        if(!p)return;
        if(parent.childNodes.length)parent.append(' · ');
        add(parent,'a',title(p)).href=path(p);
      }
      if(x.point&&window.ItemPage){
        const map=add(links,'a',t('Show my position','Meine Position anzeigen'));
        map.href='map.html#hero';
        const hint=add(links,'span',t('Enable the tab preview to see your map position.','Aktiviere die Vorschau für deine Kartenposition.'));
        const refresh=()=>{
          map.hidden=!window.ItemPage.get()?.extra?.point;
          hint.hidden=!map.hidden;
        };
        root.addEventListener('click',refresh);
        refresh();
      }
      for(const key of ['locations','game-books','achievements'])link(links,key);
      const scores=add(box,'p','');
      for(const [key,camp] of [['Points_OC','old-camp'],['Points_NC','new-camp'],['Kalom_Counter','swamp-camp']]){
        if(data.story?.[key]==null||!pages.has(camp))continue;
        if(!scores.childNodes.length)scores.append(t('Admission points','Aufnahmepunkte'));
        link(scores,camp);
        scores.append(' '+data.story[key]);
      }
      if(!scores.childNodes.length)scores.remove();
      function list(label,keys,counts,note){
        const rows=(keys||[]).filter(key=>pages.has(key));
        if(!rows.length)return;
        const section=add(box,'details','');
        add(section,'summary',label+' ('+rows.length+')');
        if(note)add(section,'p',note);
        const ul=add(section,'ul','');
        for(const key of rows){
          const li=add(ul,'li','');
          link(li,key);
          if(counts)li.append(' × '+counts[key]);
        }
      }
      const active=Object.entries(data.questStates||{}).filter(([,state])=>state==='Running').map(([key])=>key.split('/')[0]);
      list(t('Active quests','Laufende Quests'),[...new Set(active)]);
      list(t('Books read','Gelesene Bücher'),x.books);
      list(t('Recipes learned','Erlernte Rezepte'),x.recipes);
      list(t('Places visited','Besuchte Orte'),x.visited);
      list(t('Creature kills by species','Getötete Kreaturen nach Art'),Object.keys(x.kills||{}),x.kills,
        t('Counts include variants grouped under the same creature.','Die Zahlen enthalten auch Varianten derselben Kreatur.'));
      if(x.progress&&wiki.achievements){
        const section=add(box,'details','');
        add(section,'summary',t('Achievement progress in this save (spoilers)','Erfolgsfortschritt im Spielstand (Spoiler)'));
        add(section,'p',t('These counts come from saved events and skills. Records can be incomplete. Steam unlocks and your checklist stay separate.','Die Werte stammen aus gespeicherten Ereignissen und Talenten. Einträge können fehlen. Steam-Erfolge und deine Checkliste bleiben getrennt.'));
        const ul=add(section,'ul','');
        for(const [key,label] of Object.entries(wiki.achievements)){
          const value=x.progress[key],goal=goals[key]||1;
          if(!value)continue;
          const li=add(ul,'li',label+' · '+Math.min(goal,value)+' / '+goal);
          const desc=wiki.goals?.[key];
          if(desc)add(li,'small',' ('+(de?window.DE?.[desc]||desc:desc)+')');
        }
        add(section,'p',x.slept?t('Sleep recorded. This run no longer qualifies for the no-sleep challenge.','Schlaf gespeichert. Der Erfolg ohne Schlaf ist in diesem Durchlauf nicht mehr möglich.'):t('No sleep event found.','Kein Schlafereignis gefunden.'));
      }
      list(t('Items with empty spawn slots','Gegenstände mit leeren Fundstellen'),Object.keys(x.empty||{}),x.empty,
        t('The save lists vacant slots. Items may respawn, and the record does not say who took them.','Der Spielstand enthält leere Fundstellen. Gegenstände können wieder erscheinen. Wer sie mitgenommen hat, bleibt offen.'));
    }
    let stopComparison=()=>{};
    const saved=window.ItemPage?.get();
    const previous=add(el,'div','');
    if(saved?.extra){
      dashboard(previous,saved);
      if(saved.npcs)campLink(add(previous,'p',''));
      const clear=add(previous,'button',t('Clear tab preview','Vorschau löschen'));
      clear.type='button';
      clear.onclick=()=>{stopComparison();window.ItemPage.clear();previous.remove()};
    }
    add(el,'p',t('Choose a .sav file to see which chapter you’re in. The wiki reads it on this device and leaves the file unchanged.','Wähle eine .sav-Datei, um dein Kapitel zu sehen. Das Wiki liest die Datei auf diesem Gerät und ändert sie nicht.'));
    const where=add(el,'div','');
    where.className='save-location';
    where.setAttribute('data-original','');
    add(where,'div',t('Save folder (Windows): ','Speicherordner (Windows): '));
    add(where,'code','%LOCALAPPDATA%\\G1R\\Saved\\SaveGames');
    const copyPath=add(where,'button',t('Copy path','Pfad kopieren'));
    const help=add(where,'p',t('Copy the path, open the file picker below and paste it into the address bar. Press Enter and choose a file such as ','Kopiere den Pfad, öffne unten die Dateiauswahl und füge ihn in die Adresszeile ein. Drücke die Eingabetaste und wähle eine Datei wie '));
    add(help,'code','G1R-001.sav');
    help.append('.');
    copyPath.type='button';
    copyPath.className='copy-path';
    copyPath.onclick=async()=>{
      try{
        await navigator.clipboard.writeText('%LOCALAPPDATA%\\G1R\\Saved\\SaveGames');
        copyPath.textContent=t('Copied','Kopiert');
        setTimeout(()=>{copyPath.textContent=t('Copy path','Pfad kopieren')},2000);
      }catch{}
    };
    const label=add(el,'label',t('Save file','Spielstand'));
    const field = add(label,'input','');
    field.type='file';
    field.accept='.sav';
    const panel = add(el,'div','');
    panel.setAttribute('aria-live','polite');
    const credits=add(el,'a',t('Decoder licenses','Lizenzen des Decoders'));
    credits.href='save-reader-LICENSE.txt';
    let revision=0, stop=()=>{};
    field.onchange=async()=>{
      const current=++revision, file=field.files[0];
      field.value='';stop();stopComparison();
      panel.replaceChildren();
      if(!file) return;
      window.ItemPage?.clear();
      previous.remove();
      let info;
      try { info = await inspect(file); }
      catch {
        if(current===revision) add(panel,'p',t('Cannot read this file. Choose a supported GSAV v2 game slot, such as G1R-001.sav.','Datei nicht lesbar. Wähle einen GSAV-v2-Spielstand wie G1R-001.sav.'));
        return;
      }
      if(current!==revision) return;
      let facts=add(panel,'dl','');
      function fact(key,v) {
        if(v==null || v==='') return;
        add(facts,'dt',key);
        add(facts,'dd',v);
      }
      fact(t('Slot','Speicherplatz'),info.slot);
      fact(t('Save name','Name'),info.title);
      fact(t('Difficulty preset','Schwierigkeitsprofil'),info.difficulty);
      if(info.minutes!=null) fact(t('Play time','Spielzeit'),Math.floor(info.minutes/60)+' h '+info.minutes%60+' min');
      fact(t('Chapter','Kapitel'),info.chapter??t('Unavailable','Nicht verfügbar'));
      add(panel,'p',t('Read the character and quest records to see your progress. You can then choose what to copy into the wiki.','Lies die Heldenwerte und Quests aus, um deinen Fortschritt zu sehen. Danach wählst du aus, was du ins Wiki übernimmst.'));
      const scanButton=add(panel,'button',t('Read hero and quest records','Heldenwerte und Quests lesen'));
      scanButton.type='button';
      const results=add(panel,'div','');
      scanButton.onclick=()=>{
        scanButton.disabled=true;
        results.textContent=t('Reading locally…','Wird lokal gelesen…');
        let worker, timer;
        stop=()=>{clearTimeout(timer);worker?.terminate()};
        function fail(){
          stop();
          results.textContent=t('Cannot read this world. The slot information above is still available.','Diese Spielwelt lässt sich nicht lesen. Die Kopfdaten bleiben verfügbar.');
          scanButton.disabled=false;
        }
        try {
          worker=new Worker(workerURL);
          timer=setTimeout(fail,45000);
          worker.onerror=fail;
          worker.onmessage=({data})=>{
            if(current!==revision)return;
            if(data.error)return fail();
            stop();
            scanButton.remove();
            results.replaceChildren();
            if(Object.keys(data.stats).length){
              add(results,'p',t('Hero base values','Grundwerte des Helden'));
              facts=add(results,'dl','');
              for(const [key,value] of Object.entries(data.stats)){
                fact(attr(key),value);
              }

            }
            if(data.npcs){
              const sec=data.story?.seconds, rain=data.story?.rain;
              const clock=Number.isFinite(sec)?[Math.floor(sec/3600)%24,Math.floor(sec/60)%60].map(v=>String(v).padStart(2,'0')).join(':'):'';
              const sky=rain===true?t('Rain','Regen'):rain===false?t('Dry','Trocken'):t('Weather unknown','Wetter unbekannt');
              add(results,'p',[Object.keys(data.npcs).length+t(' saved NPCs',' gespeicherte Personen'),clock,sky].filter(Boolean).join(' · '));
              add(results,'p',t('Enable the tab preview to use this save’s routines and weather on the camp maps.','Aktiviere die Vorschau, um Tagesabläufe und Wetter aus diesem Spielstand auf den Lagerkarten zu sehen.'));
            }
            window.ItemPage?.offer(results,data,pages,info.chapter);
            if(data.npcs&&window.ItemPage){
              const jump=campLink(add(results,'p',''));
              jump.parentElement.hidden=true;
              results.addEventListener('click',()=>{jump.parentElement.hidden=!window.ItemPage.get()?.npcs});
              const paths=add(results,'p','')
              add(paths,'a',t('Quest progress','Questfortschritt')).href=(de?'de/':'')+'quests/'
              paths.append(' · ')
              add(paths,'a',t('Open character directory','Personenverzeichnis öffnen')).href=(de?'de/':'')+'characters/'
              paths.append(' · ')
              add(paths,'a',t('Achievement guide','Erfolgsübersicht')).href=(de?'de/':'')+'guides/achievements/'
            }
            const completed=data.completed.filter(s=>pages.has(s));
            const unlockedAch=Object.keys(wiki.achievements||{}).filter(id=>(data.extra?.progress?.[id]||0)>=(goals[id]||1));
            const allLessons=[];
            for(const arr of Object.values(wiki.lessonChecks||{}))for(const l of arr)if(l.skill&&l.name)allLessons.push(l);
            const canSyncPlanner=Boolean(Object.keys(data.stats).length&&allLessons.length);
            function writePlanner(){
              const clamp=(v,max=100)=>Math.min(max,Math.max(0,Math.floor(Number(v)||0)));
              const active=new Set(data.skills||[]);
              let circle=0;
              for(let c=1;c<=6;c++)if(active.has('Mage_Circle_'+c))circle=c;
              const gStr=(data.guilds||[]).join(' ');
              const guildIdx=/OldCamp/i.test(gStr)?1:/NewCamp/i.test(gStr)?2:/SwampCamp/i.test(gStr)?3:0;
              (window.RunStore?.local || localStorage).setItem('g1r.base0',JSON.stringify(clamp(data.stats.Strength)));
              (window.RunStore?.local || localStorage).setItem('g1r.base1',JSON.stringify(clamp(data.stats.Dexterity)));
              (window.RunStore?.local || localStorage).setItem('g1r.base2',JSON.stringify(circle));
              (window.RunStore?.local || localStorage).setItem('g1r.base3',JSON.stringify(clamp(data.stats.MaxMana)));
              (window.RunStore?.local || localStorage).setItem('g1r.guild',JSON.stringify(guildIdx));
              (window.RunStore?.local || localStorage).setItem('g1r.stat0',JSON.stringify(clamp(data.stats.Level)));
              for(let i=1;i<=3;i++)(window.RunStore?.local || localStorage).setItem('g1r.stat'+i,'0');
              ['ArmorSlot','RingLeft','RingRight','Amulet'].forEach((slotName,i)=>{
                const hit=data.inventory?.find(x=>x.slot===slotName&&pages.has(x.slug));
                (window.RunStore?.local || localStorage).setItem('g1r.slot'+i,JSON.stringify(hit?hit.slug:''));
              });
              const learnedNames=new Set();
              for(const {name,skill} of allLessons){
                if(active.has(skill)){
                  learnedNames.add(name);
                  if(name.endsWith(' (Master)'))learnedNames.add(name.replace(' (Master)',' (Trained)'));
                  if(skill==='Crafting_Blacksmith_Master')learnedNames.add('One-Hand Smithing');
                }
              }
              const circleNames=['First','Second','Third','Fourth','Fifth','Sixth'];
              for(let c=0;c<circle;c++)learnedNames.add(circleNames[c]+' Circle of Magic');
              for(const name of new Set(allLessons.map(l=>l.name))){
                if(learnedNames.has(name))(window.RunStore?.local || localStorage).setItem('g1r.skill.'+name,'true');
                else (window.RunStore?.local || localStorage).removeItem('g1r.skill.'+name);
              }
            }
            if(completed.length||unlockedAch.length||canSyncPlanner){
              const syncBox=add(results,'section','');
              syncBox.className='sync-box';
              syncBox.setAttribute('data-original','');
              add(syncBox,'p',t('Choose what to add to My playthrough in this browser. Your game save stays unchanged.','Wähle aus, was du in diesem Browser unter „Mein Spielstand“ übernehmen willst. Dein Spielstand im Spiel bleibt unverändert.'));
              const offerAll=(unlockedAch.length||canSyncPlanner)&&(completed.length+unlockedAch.length+Number(canSyncPlanner)>1);
              if(canSyncPlanner){
                const action=offerAll?t('Both “Sync all” and “Load hero & skills” replace','„Alles aus Spielstand übernehmen“ und „Werte und Talente in Planer laden“ ersetzen'):t('Loading your hero replaces','Das Laden deiner Heldenwerte ersetzt');
                add(syncBox,'p',action+t(' the active plan, including gear and planned increases. To keep it, save it under a name in the character planner first.',' den aktuellen Plan samt Ausrüstung und geplanten Steigerungen. Wenn du ihn behalten willst, speichere ihn zuerst unter einem Namen im Charakterplaner.'));
              }
              const row=add(syncBox,'div','');
              row.className='sync-actions';
              const storageErr=()=>add(syncBox,'p',t('Some entries could not be saved.','Einige Einträge konnten nicht gespeichert werden.'));
              if(offerAll){
                const allBtn=add(row,'button',t('Sync all from save','Alles aus Spielstand übernehmen'));
                allBtn.type='button';
                allBtn.onclick=()=>{
                  try{
                    for(const s of completed)(window.RunStore?.local || localStorage).setItem('g1r.done.'+s,'true');
                    for(const [k,st] of Object.entries(data.questStates||{})){
                      if(st==='Succeeded'&&k.includes('/')){
                        const [qs,idx]=k.split('/');
                        if(pages.has(qs))(window.RunStore?.local || localStorage).setItem('g1r.step.'+qs+'.'+idx,'true');
                      }
                    }
                    for(const b of data.extra?.books||[])if(pages.has(b))(window.RunStore?.local || localStorage).setItem('g1r.read.'+b,'true');
                    for(const id of unlockedAch)(window.RunStore?.local || localStorage).setItem('g1r.'+id,'true');
                    if(canSyncPlanner)writePlanner();
                    location.hash='#tools';
                    location.reload();
                  }catch{storageErr()}
                };
              }
              if(completed.length){
                const merge=add(row,'button',t('Add completed quests','Erledigte Quests hinzufügen')+' ('+completed.length+')');
                merge.type='button';
                merge.onclick=()=>{
                  try{
                    for(const s of completed)(window.RunStore?.local || localStorage).setItem('g1r.done.'+s,'true');
                    location.reload();
                  }catch{storageErr()}
                };
              }
              if(unlockedAch.length){
                const achBtn=add(row,'button',t('Add confirmed achievements','Bestätigte Erfolge hinzufügen')+' ('+unlockedAch.length+')');
                achBtn.type='button';
                achBtn.onclick=()=>{
                  try{
                    for(const id of unlockedAch)(window.RunStore?.local || localStorage).setItem('g1r.'+id,'true');
                    location.reload();
                  }catch{storageErr()}
                };
              }
              if(canSyncPlanner){
                const planBtn=add(row,'button',t('Load hero & skills into planner','Werte und Talente in Planer laden'));
                planBtn.type='button';
                planBtn.onclick=()=>{
                  try{
                    writePlanner();
                    location.hash='#build';
                    location.reload();
                  }catch{storageErr()}
                };
              }
              add(syncBox,'small',t('Keeps existing quest and achievement checkmarks; no game files are changed. Permanent stat bonuses stay manual because saves do not record which permanent potions were consumed.','Bestehende Quest- und Erfolgshäkchen bleiben erhalten; dein Spielstand bleibt unverändert. Permanente Boni bleiben manuell, da der Spielstand getrunkene permanente Tränke nicht einzeln vermerkt.'));
            }
            dashboard(results,{...data,chapter:info.chapter},info.title||info.slot);
            if(window.Field&&data.stats.Level!=null){
              const use=add(results,'button',t('Preview stats in planner','Werte im Planer ansehen'));
              use.type='button';
              use.onclick=()=>window.Field.preview(data.stats,data.guilds);
            }
            if(data.guilds.length)fact(t('Faction','Gilde'),data.guilds.map(readable).join(', '));
            for(const [list,title] of [
              [data.skills,t('Active skill effects','Aktive Talenteffekte')],
              [data.locks,t('Unlocked locks','Geöffnete Schlösser')]
            ]){
              if(!list.length)continue;
              const section=add(results,'details','');
              add(section,'summary',title+' ('+list.length+')');
              if(list===data.locks)add(section,'p',t('These are lock IDs. An unlocked chest may still contain items.','Dies sind Schloss-IDs. Eine entriegelte Truhe kann noch Gegenstände enthalten.'));
              const ul=add(section,'ul','');
              for(const entry of list){
                const row=add(ul,'li',list===data.skills?readable(entry):entry);
                if(list===data.locks&&pages.has('chests')&&/CHEST/i.test(entry))add(row,'a',t(' Check contents',' Inhalt prüfen')).href=path(pages.get('chests'))+'?chest='+encodeURIComponent(entry)
              }
            }
            const known=data.inventory.filter(row=>pages.has(row.slug));
            if(known.length){
              const section=add(results,'details','');
              add(section,'summary',t('Inventory slots','Inventarplätze')+' ('+known.length+')');
              add(section,'p',t('Shows slots matched to wiki items, including equipped gear. The save does not identify which map pin supplied each item.','Nur Plätze mit passenden Wiki-Einträgen, einschließlich angelegter Ausrüstung. Die Herkunft der Gegenstände ist nicht eindeutig.'));
              const query=add(section,'input','');
              query.type='search';
              query.placeholder=t('Filter inventory','Inventar filtern');
              query.setAttribute('aria-label',query.placeholder);
              const ul=add(section,'ul','');
              for(const {slug,count,slot} of known){
                const p=pages.get(slug);
                const row=add(ul,'li',count+' × ');
                add(row,'a',title(p)).href=path(p);
                if(slot!=='MainContainer')add(row,'small',' ('+readable(slot)+')');
              }
              query.oninput=()=>{
                for(const row of ul.children)row.hidden=!row.textContent.toLowerCase().includes(query.value.toLowerCase());
              };
            }
            add(results,'p',t('Only recorded successes can be added. Started quests may have ended without a recorded outcome.','Nur erfasste Erfolge lassen sich übernehmen. Begonnene Quests können auch ohne gespeichertes Ergebnis beendet sein.'));
            for(const [key,title] of [
              ['completed',t('Succeeded','Erfolgreich')],
              ['started',t('Started, outcome unknown','Begonnen, Ausgang unbekannt')],
              ['failed',t('Failed','Fehlgeschlagen')],
              ['ambiguous',t('Conflicting outcomes','Widersprüchliche Ergebnisse')]]){
              if(!data[key].length)continue;
              const group=add(results,'details','');
              add(group,'summary',title+' ('+data[key].length+')');
              const list=add(group,'ul','');
              for(const slug of data[key]){
                const p=pages.get(slug);
                if(p)add(add(list,'li',''),'a',p.title).href=path(p);
              }
            }
          };
          worker.postMessage(file);
        } catch {fail()}
      };
      if(!info.chapter) {
        add(panel,'p',t('No chapter from 1 to 6 was recorded. Your filter is unchanged.','Kein Kapitel von 1 bis 6 gespeichert. Dein Filter bleibt unverändert.'));
        return;
      }
      const apply=add(panel,'button',t('Use chapter ','Kapitel ')+info.chapter+t(' for spoiler filter',' für Spoilerfilter übernehmen'));
      apply.type='button';
      apply.onclick=()=>{
        try { (window.RunStore?.local || localStorage).setItem('g1r.chapter',JSON.stringify(info.chapter)); }
        catch { add(panel,'p',t('Browser storage unavailable.','Browserspeicher nicht verfügbar.')); return; }
        location.reload();
      };
    };
  }
  window.SaveReader = {mount,inspect,goals};
})();
