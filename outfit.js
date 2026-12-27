window.Outfit=(()=>{
  function mount(p,art,chapter,de){
    const search=art.querySelector('#finditem')
    if(!search||!WIKI.wardrobe||art.querySelector('#wardrobe'))return
    const t=(a,b)=>de?b:a, tr=v=>de&&window.DE?.[v]||v
    const by=new Map(WIKI.pages.map(a=>[a.slug,a])), gear=WIKI.wardrobe
    const save=window.ItemPage?.get(), storage=window.RunStore?.local||{
      getItem:key=>localStorage.getItem(key),
      setItem:(key,value)=>localStorage.setItem(key,value)
    }
    const inventory=Array.isArray(save?.inventory)?save.inventory:[]
    const params=new URLSearchParams(location.search)
    const prefix=de?'de/':''
    const slotNames=[
      ['ArmorSlot',t('Armor','Rüstung')],['MeleeSlot',t('Melee','Nahkampf')],
      ['RangedSlot',t('Ranged','Fernkampf')],['Amulet',t('Amulet','Amulett')],
      ['RingLeft',t('Left ring','Linker Ring')],['RingRight',t('Right ring','Rechter Ring')]
    ]
    const read=(k,fallback)=>{try{return JSON.parse(storage.getItem('g1r.'+k))??fallback}catch{return fallback}}
    const title=a=>a?(de?a.npcTitleDe||a.de||tr(a.title):a.title)+(a.variant?' · '+t('Variant ','Variante ')+a.variant:''):''
    const statNames={Edge:'Klinge',Point:'Stich',Blunt:'Wucht',Energy:'Energie',Fire:'Feuer',Ice:'Eis',Wind:'Wind',Strength:'Stärke',Dexterity:'Geschick','Max Health':'Max. Leben','Max Mana':'Max. Mana','Super armor':'Superrüstung'}
    const statName=k=>de?statNames[k]||tr(k):k
    const values=s=>Object.fromEntries((s||'').split(', ').flatMap(v=>{
      const m=v.match(/^(.+?) ([+-]?\d+)$/)
      return m?[[m[1],+m[2]]]:[]
    }))
    function slot(a){
      if(a.slot==='Item_Armor'||a.info.Category==='Armor')return 0
      if(a.slot==='Item_Amulet')return 3
      if(a.slot==='Item_Ring')return 4
      return a.info.Category==='Bows and crossbows'?2:1
    }
    const owned=new Set(inventory.filter(a=>a?.count>0).map(a=>a.slug))
    const equipped=slotNames.map(([key])=>inventory.find(i=>i?.slot===key)?.slug||'')
    const stockAt=(k,ch,d)=>gear[k].stock.filter(r=>r[1]>0&&r[1]<=ch&&r[2+d]>0)
    const known=k=>owned.has(k)||equipped.includes(k)
    const allowed=k=>!chapter||known(k)||gear[k].stock.some(r=>r[1]>0&&r[1]<=chapter&&r.slice(2).some(Boolean))
    const all=Object.keys(gear).filter(allowed).map(k=>by.get(k)).filter(Boolean)
    const collator=new Intl.Collator(de?'de':'en',{numeric:true})
    all.sort((a,b)=>collator.compare(title(a),title(b)))
    const items=i=>all.filter(a=>slot(a)===Math.min(i,4))
    const make=(tag,txt,cls)=>{
      const el=document.createElement(tag)
      if(txt)el.textContent=txt
      if(cls)el.className=cls
      return el
    }
    const link=a=>{
      const n=make('a',title(a))
      n.href=prefix+a.route
      return n
    }
    const label=(txt,field,root)=>{
      const l=make('label',txt);l.append(field);root.append(l);return field
    }
    const button=(txt,act)=>{
      const n=make('button',txt);n.type='button';n.onclick=act;return n
    }
    const select=(options,id)=>{
      const n=make('select')
      if(id)n.id=id
      for(const [k,text] of options)n.add(new Option(text,k))
      return n
    }
    const input=value=>{
      const n=make('input');n.type='number';n.min='0';n.max='999';n.value=String(value);return n
    }
    const number=(field)=>Math.max(0,Math.min(+field.value||0,999))
    const icon=(a,cls)=>{
      const n=make('img',null,cls);n.src=a.icon;n.alt=title(a);return n
    }
    const host=make('div',null,'equipment-tools')
    host.dataset.original=''
    search.closest('section').before(host)
    function section(id,txt){
      const d=make('details',null,'equipment-view')
      d.id=id
      d.append(make('summary',txt))
      host.append(d)
      return d
    }
    const upgrades=section('upgrades',t('Find upgrades','Bessere Ausrüstung finden'))
    const wardrobe=section('wardrobe',t('Equipment planner','Ausrüstungsplaner'))
    const publicModels=WIKI.publicModels
    const weaponSlots={melee:1,ranged:2}
    const modelLink=make('a',t('Open armor viewer','Rüstungen ansehen'),'inspect-model')
    modelLink.target='_blank'
    modelLink.rel='noopener noreferrer'
    modelLink.hidden=true
    const contents=document.getElementById('navsec')
    if(contents){
      for(const d of [wardrobe,upgrades]){
        const li=make('li'), a=make('a',d.firstChild.textContent)
        a.href=location.pathname+'#'+d.id
        a.dataset.go=d.id
        li.append(a)
        contents.prepend(li)
      }
    }
    const jump=target=>{
      target.open=true
      requestAnimationFrame(()=>target.scrollIntoView({block:'start'}))
    }
    const available=(a,i)=>items(i).some(x=>x.slug===a)?a:''
    const initial=Array.from({length:6},(_,i)=>available(equipped[i],i))
    const base=initial.slice()
    if(!save && (gear['item-inmate-clothes']?.portrait||publicModels))base[0]=available('item-inmate-clothes',0)
    const from=params.get('from'), tryItem=params.get('try')
    const picked=all.find(a=>a.slug===(from||tryItem))
    if((from||tryItem)&&!picked)host.prepend(make('p',t('This piece is outside the current selection. Check your chapter limit.','Dieses Stück ist nicht in der Auswahl. Prüfe deine Kapitelgrenze.'),'tool-hint'))
    if(chapter)host.prepend(make('p',t('The chapter limit shows only owned gear and listed stock through chapter ','Die Kapitelgrenze zeigt nur eigenen Besitz und Händlerbestände bis Kapitel ')+chapter+'.','tool-hint'))
    const opts=i=>[['',t('None','Keine')],...items(i).map(a=>[a.slug,title(a)])]
    const attributes=make('div',null,'equipment-fields')
    const strength=label(t('Strength','Stärke'),input(save?.stats?.Strength??read('base0',10)),attributes)
    const dex=label(t('Dexterity','Geschick'),input(save?.stats?.Dexterity??read('base1',10)),attributes)
    const era=label(t('Through chapter','Bis Kapitel'),select(Array.from({length:chapter||6},(_,i)=>[i+1,String(i+1)]),'gear-era'),attributes)
    era.value=String(Math.min(chapter||6,Math.max(1,+save?.chapter||chapter||1)))
    const diff=label(t('Difficulty','Schwierigkeit'),select([[0,t('Novice','Anfänger')],[1,'Gothic'],[2,t('Hard','Schwer')]],'gear-level'),attributes)
    diff.value='1'
    const pickers=make('div',null,'equipment-fields')
    const group=label(t('Slot','Platz'),select(slotNames.map(([,text],i)=>[i,text]),'gear-slot'),pickers)
    const current=label(t('Compare with','Vergleichen mit'),make('select'),pickers)
    current.id='gear-current'
    const criterion=label(t('Improve','Verbessern'),make('select'),pickers)
    criterion.id='gear-stat'
    const result=make('div',null,'upgrade-results')
    const metric='damage'
    const protection=['Edge','Blunt','Point','Fire','Ice','Wind','Energy','Super armor']
    const changeGroup=(key)=>{
      const i=+group.value
      current.replaceChildren(...opts(i).map(([v,n])=>new Option(n,v)))
      current.value=available(key||initial[i],i)
      const choices=i===1||i===2?[metric]:i===0?protection:['Strength','Dexterity','Max Health','Max Mana',...protection.slice(0,-1)]
      criterion.replaceChildren(...choices.map(k=>new Option(k===metric?t('Listed damage','Angezeigter Schaden'):statName(k),k)))
      criterion.parentElement.hidden=choices.length===1
    }
    group.value=String(from&&picked?slot(picked):1)
    changeGroup(from&&picked?picked.slug:null)
    const info=make('p',save?t('Uses your save’s base stats and equipped gear. You can edit the numbers here.','Werte und Ausrüstung stammen aus deinem Spielstand. Du kannst die Werte hier ändern.'):t('Enter your stats and choose your current gear, or use a save preview.','Trag deine Werte ein und wähle deine Ausrüstung oder nutze eine Spielstandvorschau.'),'tool-hint')
    const help=make('a',t('Read a save','Spielstand einlesen'))
    help.href=(prefix||'./')+'#save'
    info.append(' ',help)
    const more=make('button')
    more.type='button'
    let rowsShown=6
    function score(a,k){
      if(!a)return 0
      const info=a.info
      if(k===metric)return Object.values(values(info.Damage)).reduce((n,x)=>n+x,0)
      return k==='Super armor'?Number(info[k]||0):values(info.Protection)[k]||values(info.Bonus)[k]||0
    }
    const formatStats=(obj,plus=false)=>Object.entries(obj).map(([k,v])=>statName(k)+' '+(plus&&v>0?'+':'')+v).join(' · ')
    const formatProtection=(obj,plus=false)=>{
      const sorted={}
      for(const key of protection)if(key in obj)sorted[key]=obj[key]
      return formatStats({...sorted,...obj},plus)
    }
    function requirements(a){
      const req=values(a.info.Requires)
      return !a.info.Requires||Object.keys(req).length>0&&Object.entries(req).every(([attr,n])=>attr==='Strength'?n<=number(strength):attr==='Dexterity'&&n<=number(dex))
    }
    function renderUpgrades(){
      result.replaceChildren()
      const i=+group.value, key=criterion.value
      const previous=by.get(current.value), start=score(previous,key)
      const options=[]
      for(const a of items(i)){
        if(a.slug===previous?.slug||!requirements(a)||!a.info.Requires&&i===1&&!known(a.slug))continue
        const scoreNow=score(a,key)
        if(scoreNow<=start)continue
        const sellers=stockAt(a.slug,+era.value,+diff.value)
        const held=known(a.slug)
        if(!held&&!sellers.length)continue
        options.push({a,scoreNow,sellers,held})
      }
      options.sort((a,b)=>b.scoreNow-a.scoreNow||Number(b.held)-Number(a.held)||collator.compare(title(a.a),title(b.a)))
      const count=make('p',options.length+t(' matches',' Treffer')+' · '+criterion.selectedOptions[0].text+' > '+start,'upgrade-count')
      count.setAttribute('role','status')
      result.append(count)
      if(!options.length)result.append(make('p',t('No improvements found in inventory or merchant stock. Try a different stat or check the item catalog below for crafting and quest rewards.','Keine Verbesserung im Inventar oder bei Händlern. Wähle einen anderen Wert oder schau im Katalog nach Rezepten und Questbelohnungen.')))
      for(const {a,scoreNow,sellers,held} of options.slice(0,rowsShown)){
        const row=make('div',null,'upgrade-row')
        if(a.icon)row.append(icon(a,'gear-icon'))
        else row.append(make('span'))
        const desc=make('div'), gain=make('strong','+'+(scoreNow-start))
        desc.append(link(a),' ',gain)
        desc.append(make('small',[formatStats(values(a.info.Damage||a.info.Protection)),formatStats(values(a.info.Bonus),true),formatStats(values(a.info.Requires))].filter(Boolean).join(' · ')))
        const source=make('div',null,'gear-origin')
        if(held)source.append(make('span',t('In inventory','Im Inventar')))
        else{
          const [k,ch]=[...sellers].sort((a,b)=>a[1]-b[1])[0]
          if(by.has(k))source.append(link(by.get(k)))
          source.append(make('small',t('Ch. ','Kap. ')+ch+(a.info.Value?' · '+t('Value ','Wert ')+tr(a.info.Value):'')))
        }
        row.append(desc,source,button(t('Select','Auswählen'),()=>wear(a,i)))
        result.append(row)
      }
      more.hidden=options.length<=rowsShown
      more.textContent=t('Show more','Mehr anzeigen')
    }
    group.onchange=()=>{changeGroup();rowsShown=6;renderUpgrades()}
    for(const n of [strength,dex,era,diff,current,criterion])n.oninput=()=>{rowsShown=6;renderUpgrades()}
    more.onclick=()=>{rowsShown+=10;renderUpgrades()}
    upgrades.append(info,pickers,attributes,result,more,make('p',t('Checks base requirements and recorded merchant deliveries. Stock may be sold out. Damage adds the listed types before enemy protection. Quest rewards and crafting are in the catalog below.','Vergleicht Grundwerte und dokumentierte Lieferungen. Ware kann ausverkauft sein. Schaden ist die Summe vor gegnerischem Schutz. Questbelohnungen und Rezepte stehen im Katalog darunter.'),'tool-hint'))
    renderUpgrades()

    const grid=make('div',null,'wardrobe-grid'), side=make('div')
    const picks=make('div',null,'wardrobe-picks'), totals=make('div',null,'wardrobe-stats')
    const controls=make('div',null,'wardrobe-actions'),msg=make('output')
    const fields=slotNames.map(([,text],i)=>{
      const field=select(opts(i),'wear-'+i)
      if(i===0){
        const custom=make('optgroup'),fixed=make('optgroup')
        custom.label=t('Armor with upgrades','Anpassbare Rüstungen')
        fixed.label=t('Other outfits','Weitere Ausrüstung')
        for(const option of Array.from(field.options)){
          if(!option.value)continue
          const group=gear[option.value].upgrades?custom:fixed
          group.append(option)
        }
        for(const group of [custom,fixed])if(group.childElementCount)field.append(group)
      }
      const place=make('div',null,'gear-position')
      place.append(make('div',null,'gear-art'))
      label(text,field,place)
      picks.append(place)
      field.onchange=()=>{msg.textContent='';draw()}
      return field
    })
    picks.firstChild.append(modelLink)
    const parts=make('fieldset',null,'armor-parts')
    const example=items(0).find(a=>a.slug==='item-warder-s-armor'&&gear[a.slug].upgrades)
    const tryUpgrades=button(t("Customize Warder's Armor",'Garderüstung anpassen'),()=>{
      fields[0].value=example.slug
      msg.textContent=''
      draw()
      partFields.get('top')?.focus()
    })
    tryUpgrades.className='try-armor-upgrades'
    if(example)picks.firstChild.append(tryUpgrades)
    const partNames={top:t('Torso','Oberkörper'),mid:t('Waist','Hüfte'),bot:t('Legs','Beine')}
    const gains=make('small',null,'armor-gains')
    gains.setAttribute('role','status')
    picks.firstChild.after(parts)
    const partFields=new Map()
    function showParts(restore){
      const key=fields[0].value
      if(parts.dataset.armor===key&&!restore)return
      parts.dataset.armor=key
      const opts=gear[key]?.upgrades
      tryUpgrades.hidden=!!opts
      partFields.clear()
      parts.replaceChildren()
      parts.hidden=!opts
      if(!opts)return
      parts.append(make('legend',t('Armor upgrades','Rüstungsanpassungen')))
      for(const [slot,choices] of Object.entries(opts)){
        const field=select([['',t('None','Keine')]],'armor-'+slot)
        for(const [id,[en,ger,stats]] of Object.entries(choices)){
          // Keep the variant visible even when a phone clips the long part name.
          const text=(de&&ger?ger:en).replace(/^(.+) (II?)$/,'$2 · $1')
          const option=new Option(text,id)
          option.title=formatStats(values(stats),true)
          field.add(option)
        }
        if(typeof restore?.[slot]==='string'&&Object.hasOwn(choices,restore[slot]))field.value=restore[slot]
        field.onchange=()=>{msg.textContent='';draw()}
        partFields.set(slot,label(partNames[slot],field,parts))
      }
      parts.append(gains)
    }
    function selectedParts(){
      const selected={}
      for(const [slot,field] of partFields)if(field.value)selected[slot]=field.value
      return selected
    }
    function outfit(){return fields.map(field=>field.value)}
    function equip(saved){
      fields.forEach((f,i)=>f.value=available(saved?.[i],i))
      draw(saved?.[6]||{})
    }
    function wear(a,i,restore){
      fields[i].value=a.slug
      msg.textContent=''
      draw(restore)
      jump(wardrobe)
    }
    const portrait=make('figure',null,'armor-preview')
    const previewNote=make('small')
    portrait.dataset.gallery=''
    portrait.hidden=true
    // Keep an angle rather than a frame index when switching between sets.
    let yaw=0
    function showArmor(selected){
      const armor=by.get(fields[0].value)
      const {portrait:src,views}=gear[armor?.slug]||{}
      previewNote.textContent=Object.keys(selected).length?
        t('Base armor render. The stats include your upgrades.','Ansicht der Grundrüstung. Die Werte enthalten deine Verbesserungen.'):
        t('Base armor render. Weapons and jewelry are listed separately.','Ansicht der Grundrüstung. Waffen und Schmuck stehen separat in der Liste.')
      modelLink.hidden=!publicModels?.[armor?.slug]
      if(!modelLink.hidden){
        const model=publicModels[armor.slug]
        const query=new URLSearchParams({armor:model,...selected})
        for(const [name,i] of Object.entries(weaponSlots)){
          if(fields[i].value)query.set(name,fields[i].value)
        }
        if(de)query.set('lang','de')
        modelLink.href='viewer/?'+query
      }
      if(portrait.dataset.armor===fields[0].value)return
      portrait.replaceChildren()
      portrait.dataset.armor=fields[0].value
      portrait.dataset.shot=src||''
      portrait.hidden=true
      if(!src)return
      const spin=Array.isArray(views)&&views.length>1&&views[0]===src&&views.every(url=>typeof url==='string'&&url)
      portrait.classList.toggle('has-views',!!spin)
      const photo=make('img'),caption=make('figcaption')
      photo.alt=t('Nameless Hero wearing ','Namenloser Held in ')+title(armor)
      photo.tabIndex=0
      photo.loading='lazy'
      photo.dataset.cap=photo.alt
      photo.onerror=()=>{if(portrait.contains(photo))portrait.hidden=true}
      if(spin)orbit(photo,caption,views)
      else{
        photo.src=src
        portrait.append(photo)
      }
      caption.append(link(armor))
      caption.append(previewNote)
      portrait.append(caption)
      portrait.hidden=false
    }
    function orbit(photo,caption,views){
      const lens=make('div',null,'armor-lens'),bar=make('div',null,'armor-orbit')
      const helpText=t('Drag or use the arrow keys to turn.','Zum Drehen ziehen oder Pfeiltasten nutzen.')
      const hint=make('small',helpText)
      hint.id='armor-turn-help'
      lens.append(photo)
      portrait.append(lens)
      caption.append(bar,hint)
      photo.draggable=false
      photo.setAttribute('aria-describedby',hint.id)
      photo.setAttribute('aria-keyshortcuts','ArrowLeft ArrowRight Home Enter')
      const control=(text,name,act)=>{
        const el=button(text,act)
        el.title=name
        el.setAttribute('aria-label',name)
        bar.append(el)
        return el
      }
      const n=views.length,wrap=i=>(i%n+n)%n
      let target=wrap(Math.round(yaw*n/360)),current=-1
      const previous=control('←',t('Previous angle','Vorherige Ansicht'),()=>turn(target-1))
      const home=control('0°',t('Front view (Home)','Vorderansicht (Pos1)'),()=>turn(0))
      const next=control('→',t('Next angle','Nächste Ansicht'),()=>turn(target+1))
      previous.dataset.turn='prev'
      home.dataset.turn='home'
      next.dataset.turn='next'
      const zoom=control('2×',t('Zoom in on armor','Rüstung vergrößern'),()=>{
        const on=lens.classList.toggle('magnified')
        zoom.setAttribute('aria-pressed',String(on))
        zoom.textContent=on?'1×':'2×'
      })
      zoom.dataset.zoom=''
      zoom.setAttribute('aria-pressed','false')
      // Decode requested angles offscreen. Ignore late responses after another
      // turn or a change of armor. Only the displayed shot enters the gallery.
      const pending=new Set(),baseAlt=photo.alt
      function display(i){
        current=i
        const angle=Math.round(i*360/n)+'°'
        home.textContent=angle
        hint.textContent=helpText
        photo.alt=photo.dataset.cap=baseAlt+' · '+angle
        if(photo.getAttribute('src')!==views[i])photo.src=views[i]
        lens.classList.remove('loading')
      }
      function failed(i){
        if(!portrait.contains(photo)||target!==i)return
        target=current
        yaw=360*current/n
        hint.textContent=t('That angle could not load. Try again.','Diese Ansicht konnte nicht geladen werden. Versuche es erneut.')
      }
      function turn(step){
        target=wrap(step)
        yaw=360*target/n
        if(target===current||current<0||pending.has(target))return
        const i=target,img=new Image()
        pending.add(i)
        img.src=views[i]
        img.decode().then(()=>{
          if(portrait.contains(photo)&&i===target)display(i)
        },()=>failed(i)).finally(()=>pending.delete(i))
      }
      const first=target
      lens.classList.add('loading')
      delete photo.dataset.cap
      photo.onload=()=>{
        if(current>=0)return
        display(photo.getAttribute('src')===views[0]?0:first)
        if(target!==current)turn(target)
      }
      photo.onerror=()=>{
        if(!portrait.contains(photo))return
        if(photo.getAttribute('src')===views[0]){
          portrait.hidden=true
          return
        }
        if(photo.getAttribute('src')===views[target])target=0
        current=-1
        lens.classList.add('loading')
        delete photo.dataset.cap
        photo.src=views[0]
      }
      photo.src=views[first]
      photo.onkeydown=bar.onkeydown=e=>{
        if(e.altKey||e.ctrlKey||e.metaKey)return
        if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return
        e.preventDefault()
        turn(e.key==='Home'?0:target+(e.key==='ArrowRight'?1:-1))
      }
      let drag=null,moved=false
      photo.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return
        moved=false
        drag={id:e.pointerId,x:e.clientX,from:target,step:Math.max(16,1.25*lens.clientWidth/n)}
        photo.setPointerCapture(e.pointerId)
      }
      photo.onpointermove=e=>{
        if(e.pointerId!==drag?.id)return
        const distance=drag.x-e.clientX
        if(Math.abs(distance)>7)moved=true
        const i=wrap(drag.from+Math.round(distance/drag.step))
        if(moved&&target!==i)turn(i)
      }
      photo.onlostpointercapture=()=>{drag=null}
      photo.onclick=e=>{
        if(moved&&e.detail){
          e.preventDefault()
          e.stopPropagation()
          moved=false
        }
      }
    }
    function draw(restore){
      showParts(restore)
      const selected=selectedParts()
      showArmor(selected)
      totals.replaceChildren()
      for(const img of picks.querySelectorAll('.gear-art'))img.replaceChildren()
      const def={},bonus={}
      let poise=0
      outfit().forEach((k,i)=>{
        const a=by.get(k)
        if(!a)return
        if(a.icon){
          const n=link(a)
          n.textContent=''
          n.title=title(a)
          n.append(icon(a))
          fields[i].closest('.gear-position').firstChild.append(n)
        }
        for(const [obj,vals] of [[def,values(a.info.Protection)],[bonus,values(a.info.Bonus)]]){
          for(const [key,n] of Object.entries(vals))obj[key]=(obj[key]||0)+n
        }
        poise+=+a.info['Super armor']||0
        if(i===1||i===2){
          const text=make('div')
          text.append(link(a),' · '+formatStats(values(a.info.Damage)))
          if(a.info.Requires)text.append(make('small',t('Requires ','Benötigt ')+formatStats(values(a.info.Requires))))
          totals.append(text)
        }
        if(!a.icon)totals.append(make('small',t('No artwork for ','Kein Bild für ')+title(a)))
      })
      if(poise)def['Super armor']=poise
      const extra={}
      for(const [slot,id] of Object.entries(selected)){
        const [en,ger,stats]=gear[fields[0].value].upgrades[slot][id]
        const delta=values(stats)
        partFields.get(slot).title=(de&&ger?ger:en)+' · '+formatStats(delta,true)
        for(const [name,n] of Object.entries(delta)){
          extra[name]=(extra[name]||0)+n
          def[name]=(def[name]||0)+n
        }
      }
      for(const field of partFields.values())if(!field.value)field.removeAttribute('title')
      gains.hidden=!Object.keys(extra).length
      gains.textContent=formatProtection(extra,true)
      if(Object.keys(def).length)totals.append(make('div',t('Protection','Schutz')+' · '+formatProtection(def)))
      if(Object.keys(bonus).length)totals.append(make('div',t('Bonuses','Boni')+' · '+formatStats(bonus,true)))
      if(!totals.childElementCount)totals.append(make('div',outfit().some(Boolean)?t('No stat bonuses for this equipment.','Diese Ausrüstung gibt keine Boni.'):t('Pick equipment to see its stats.','Wähle Ausrüstung für die Werteanzeige.')))
      if(fields[4].value&&fields[4].value===fields[5].value)totals.append(make('small',t('This combination needs two copies of the ring.','Du brauchst zwei Exemplare dieses Rings.')))
    }
    controls.append(button(t('Save equipment','Auswahl speichern'),()=>{
      const saved=outfit(),selected=selectedParts()
      if(Object.keys(selected).length)saved.push(selected)
      try{storage.setItem('g1r.outfit',JSON.stringify(saved));msg.textContent=t('Saved in this browser.','In diesem Browser gespeichert.')}catch{msg.textContent=t('Storage unavailable','Speicher nicht verfügbar')}
    }),button(t('Restore','Wiederherstellen'),()=>{equip(read('outfit',base));msg.textContent=''}))
    if(initial.some(Boolean))controls.append(button(t('Use equipped gear','Angelegte Ausrüstung'),()=>{equip(initial);msg.textContent=''}))
    controls.append(button(t('Clear','Ablegen'),()=>{equip([]);msg.textContent=''}))
    side.append(make('h3',t('Combined stats','Gesamtwerte')),totals,controls,msg)
    grid.append(portrait,picks,side)
    wardrobe.append(grid,make('p',t('Select an icon to open its item page. You can plan with gear you don’t own yet.','Über das Symbol öffnest du die Gegenstandsseite. Du kannst auch mit Gegenständen planen, die du noch nicht besitzt.'),'tool-hint'))
    const saved=read('outfit',base)
    const plan=Array.isArray(saved)?saved.slice():base.slice()
    if(publicModels){
      for(const [name,i] of Object.entries(weaponSlots)){
        const slug=params.get(name)
        // A missing parameter leaves saved gear alone. An empty one unequips the weapon.
        if(slug===''||slug&&available(slug,i))plan[i]=slug
      }
    }
    equip(plan)
    if(tryItem&&picked){
      const hasParts=slot(picked)===0&&Object.keys(partNames).some(k=>params.has(k))
      wear(picked,slot(picked),hasParts?Object.fromEntries(params):undefined)
    }
    const destination=[upgrades,wardrobe].find(d=>location.hash==='#'+d.id)
    if(destination)jump(destination)
  }
  return {mount}
})()

;(()=>{
  function showPlanner(){
    const art=document.getElementById('art')
    if(art)window.Outfit.mount({slug:'items'},art,document.getElementById('chapter')?.selectedIndex||0,
      document.documentElement.lang==='de')
  }
  showPlanner()
  document.getElementById('tab-art')?.addEventListener('click',showPlanner)
})()
