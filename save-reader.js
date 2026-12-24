// GSAV v2 public metadata and optional isolated world reader.
(() => {
  'use strict';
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
    function dashboard(root,data){
      const x=data.extra;
      if(!x)return;
      const box=add(root,'section','');
      add(box,'h3',t('Your playthrough','Dein Spielstand'));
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
    const saved=window.ItemPage?.get();
    const previous=add(el,'div','');
    if(saved?.extra){
      dashboard(previous,saved);
      const clear=add(previous,'button',t('Clear tab preview','Vorschau löschen'));
      clear.type='button';
      clear.onclick=()=>{window.ItemPage.clear();previous.remove()};
    }
    add(el,'p',t('Choose a Gothic 1 Remake .sav file to preview its chapter. An optional second scan reads your position, stats, skills, inventory, quest and NPC records, and event history. Everything stays on this device.','Wähle einen Spielstand (.sav) aus Gothic 1 Remake. Auf Wunsch liest der Browser auch deine Position, Heldenwerte, Talente, Inventar, Quests, NPC-Daten und frühere Ereignisse. Alles bleibt auf diesem Gerät.'));
    const credits=add(el,'a',t('Decoder licenses','Lizenzen des Decoders'));
    credits.href='save-reader-LICENSE.txt';
    const label=add(el,'label',t('Save file','Spielstand'));
    const field = add(label,'input','');
    field.type='file';
    field.accept='.sav';
    const panel = add(el,'div','');
    panel.setAttribute('aria-live','polite');
    let revision=0, stop=()=>{};
    field.onchange=async()=>{
      const current=++revision, file=field.files[0];
      field.value='';stop();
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
          worker=new Worker(new URL('save-reader-worker.js',document.baseURI));
          timer=setTimeout(fail,45000);
          worker.onerror=fail;
          worker.onmessage=({data})=>{
            if(current!==revision)return;
            if(data.error)return fail();
            stop();
            scanButton.remove();
            results.replaceChildren();
            const names={Level:'Stufe',Experience:'Erfahrung',SkillPoints:'Lernpunkte',Strength:'Stärke',Dexterity:'Geschicklichkeit',MaxMana:'Max. Mana',MaxHealth:'Max. Lebensenergie'};
            if(Object.keys(data.stats).length){
              add(results,'p',t('Hero base values','Grundwerte des Helden'));
              facts=add(results,'dl','');
              for(const [key,value] of Object.entries(data.stats)){
                fact(de?names[key]:key.replace(/([a-z])([A-Z])/g,'$1 $2'),value);
              }

            }
            if(data.npcs){
              add(results,'p',Object.keys(data.npcs).length+t(' saved NPC records. Enable this tab preview to see positions, assigned routines and personal attitudes.',' gespeicherte Personen. Die Vorschau zeigt Positionen, Tagesabläufe und persönliche Einstellungen.'))
            }
            window.ItemPage?.offer(results,data,pages,info.chapter);
            if(data.npcs&&window.ItemPage){
              const paths=add(results,'p','')
              add(paths,'a',t('Quest progress','Questfortschritt')).href=(de?'de/':'')+'quests/'
              paths.append(' · ')
              add(paths,'a',t('Open character directory','Personenverzeichnis öffnen')).href=(de?'de/':'')+'characters/'
            }
            dashboard(results,data);
            if(wiki.pages.some(p=>p.parent==='quests')&&info.chapter){
              const events=new Set([...data.completed,...data.failed,...data.started,...data.ambiguous]);
              const candidates=wiki.pages.filter(p=>p.parent==='quests'&&!events.has(p.slug)&&(!data.questStates?.[p.slug]||data.questStates[p.slug]==='Available')&&Number(p.info.Chapter)<=info.chapter);
              const group=add(results,'details','');
              add(group,'summary',t('Quests to check','Zu prüfende Quests')+' ('+candidates.length+')');
              add(group,'p',t('No matching event found through this chapter. Check prerequisites and faction restrictions before travelling.','Bis zu diesem Kapitel fehlt ein passendes Ereignis. Prüfe vor dem Aufbruch die Voraussetzungen und die Gilde.'));
              for(const p of candidates)add(add(group,'div',''),'a',title(p)).href=path(p);
            }
            if(window.Field&&data.stats.Level!=null){
              const use=add(results,'button',t('Preview stats in planner','Werte im Planer ansehen'));
              use.type='button';
              use.onclick=()=>window.Field.preview(data.stats,data.guilds);
            }
            const readable=s=>s.replace(/^Human_/,'').replaceAll('_',' ').replace(/([a-z])([A-Z])/g,'$1 $2');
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
            const completed=data.completed.filter(s=>pages.has(s));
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
            if(completed.length){
              const merge=add(results,'button',t('Add completed quests','Erledigte Quests hinzufügen')+' ('+completed.length+')');
              merge.type='button';
              merge.onclick=()=>{
                try {
                  for(const s of completed)localStorage.setItem('g1r.done.'+s,'true');
                  location.reload();
                } catch {
                  add(results,'p',t('Some entries could not be saved.','Einige Einträge konnten nicht gespeichert werden.'));
                }
              };
              add(results,'small',t(' Keeps existing checkmarks. No game files are changed.',' Bestehende Häkchen bleiben erhalten. Dein Spielstand bleibt unverändert.'));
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
        try { localStorage.setItem('g1r.chapter',JSON.stringify(info.chapter)); }
        catch { add(panel,'p',t('Browser storage unavailable.','Browserspeicher nicht verfügbar.')); return; }
        location.reload();
      };
    };
  }
  window.SaveReader = {mount,inspect,goals};
})();
