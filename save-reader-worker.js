// Read bounded blocks in an isolated worker. No file contents leave this worker.
'use strict';
const check = ok => {if(!ok) throw Error('Unsupported world data')};

// Accept only explicit NPC maps. Bind each field to the same spawn ID and
// suppress conflicts rather than mixing two instances of one character.
function npcReader(ids){
  const found=new Map(), conflict=new Set();
  function store(globalId,key,value){
    const id=globalId.split('-')[0].toLowerCase();
    if(!Object.hasOwn(ids,id))return;
    const slug=ids[id];
    if(!found.has(slug))found.set(slug,{owner:globalId,fields:{}});
    const {owner,fields}=found.get(slug);
    if(owner!==globalId||key in fields)conflict.add(slug);
    else fields[key]=value;
  }
  function read(key,s,v){
    if(s.length<8||v.getUint32(0,true)!==0||v.getUint32(4,true)>16384)return;
    const count=v.getUint32(4,true);
    if(key==='npcTags'){
      let cursor=8;
      const deaths=[];
      const number=()=>{
        if(cursor+4>s.length)return -1;
        cursor+=4;return v.getUint32(cursor-4,true);
      };
      const name=()=>{
        const n=number();
        if(n<1||n>512||cursor+n>s.length||s[cursor+n-1]!=='\0')return null;
        cursor+=n;return s.slice(cursor-n,cursor-1);
      };
      for(let j=0;j<count;j++){
        const id=name(),size=number();
        if(!id||size<0||size>256)return;
        for(let i=0;i<size;i++){
          const tag=name();
          if(!tag)return;
          if(tag==='State.Dead')deaths.push(id);
        }
      }
      if(cursor===s.length)for(const id of deaths)store(id,'dead',true);
      return;
    }
    const label={npcPoints:'CharacterLocation',npcRoutine:'DailyRoutineClass',npcRelation:'ActivePersonalRelationshipModifiers'}[key];
    const pattern=new RegExp('([A-Za-z0-9_][A-Za-z0-9_-]{1,200})\\x00'+'\\x'+(label.length+1).toString(16)+'\\x00\\x00\\x00'+label+'\\x00','g');
    for(const m of s.matchAll(pattern)){
      const id=m[1],idx=m.index+m[0].length;
      if(m.index<12||v.getUint32(m.index-4,true)!==id.length+1||!Object.hasOwn(ids,id.split('-')[0].toLowerCase()))continue;
      if(key==='npcPoints'){
        const tag='\x0f\0\0\0StructProperty\0\x01\0\0\0\x07\0\0\0Vector\0\x01\0\0\0\x14\0\0\0/Script/CoreUObject\0\0\0\0\0\x18\0\0\0\x08';
        const start=idx+tag.length;
        if(!s.startsWith(tag,idx)||!s.startsWith('\x12\0\0\0CharacterRotation\0',start+24))continue;
        const x=v.getFloat64(start,true),y=v.getFloat64(start+8,true);
        // Same calibrated projection as gamedata/worldmap.py.
        const fx=(227583-x)/138.39/1600,fy=(-45351-y)/131.92/900;
        if(fx>=0&&fx<=1&&fy>=0&&fy<=1)store(id,'point',[fx,fy]);
      }else if(key==='npcRoutine'){
        const tag='\x0f\0\0\0ObjectProperty\0\0\0\0\0';
        const pos=idx+tag.length;
        if(!s.startsWith(tag,idx)||pos+9>s.length)continue;
        const n=v.getUint32(pos+5,true);
        if(n>255||v.getUint32(pos,true)!==n+4||!s.startsWith('\0\x0b\0\0\0AssignedAt\0',pos+8+n))continue;
        const cls=s.slice(pos+9,pos+8+n).match(/^\/Script\/Angelscript\.(DailyRoutine_\w+)$/);
        if(cls)store(id,'routine',cls[1]);
      }else if(key==='npcRelation'){
        const tag='\x0e\0\0\0ArrayProperty\0\x01\0\0\0\x0f\0\0\0ObjectProperty\0\0\0\0\0';
        const pos=idx+tag.length;
        if(!s.startsWith(tag,idx)||pos+9>s.length||v.getUint32(pos+5,true)!==1)continue;
        const n=v.getUint32(pos,true);
        if(n>4096||pos+5+n>s.length)continue;
        const data=s.slice(pos+9,pos+5+n);
        const rel=data.match(/ERelationship::(Angry|Friendly|Hostile|Enemy|Neutral|Friend)\0\x18\0\0\0TargetCharacterGlobalID\0\x0d\0\0\0NameProperty\0\0\0\0\0\x09\0\0\0\0\x05\0\0\0Hero\0/);
        if(rel&&data.includes('/Script/Angelscript.ActivePersonalRelationshipModifier_'))store(id,'relationship',rel[1]);
      }
    }
  }
  return {read,values:()=>Object.fromEntries([...found].filter(([slug])=>!conflict.has(slug)).map(([slug,r])=>[slug,r.fields]))};
}
// The same events can also be present in other characters' memories.
// Only read the array belonging to Hero. Never retain target IDs.
function readMemories(scope,numbers,items,recipes){
  const marker='\x09\0\0\0position\0';
  if(scope.length<4||numbers.getUint32(0,true)>24000)return {};
  const count=numbers.getUint32(0,true);
  const books=new Set(),learned=new Set(),visited=new Set(),kills={};
  const bookClasses=new Set(),targets=new Set();
  const areas={
    AbandonedMine:'abandoned-mine',BanditsCamp:'outlaw-camp',ExchangeZone:'exchange-zone',
    FreeMine:'free-mine',MonasteryRuins:'monastery-ruins',MountainFortress:'mountain-fortress',
    NewCamp:'new-camp',OldCamp:'old-camp',OldMine:'old-mine',OrcEnclave:'orc-enclave',
    OrcTerritory:'orc-territory',SleeperTemple:'sleeper-temple',Stonehenge:'stonehenge',
    SwampCamp:'swamp-camp',TrollCanyon:'troll-canyon',XardasSunkenTower:'xardas-sunken-tower',XardasTower:'xardas-tower'
  };
  const species={
    Biter:'biter',Bloodfly:'bloodfly',Bloodhound:'bloodhound',Goblin:'goblin',Harpy:'harpy',
    'Golem.Fire':'fire-golem','Golem.Ice':'ice-golem','Golem.Stone':'stone-golem',
    Lizard:'lizard','Lizard.Fire':'fire-lizard',Lurker:'lurker',Meatbug:'meatbug',
    Minecrawler:'minecrawler',Molerat:'molerat',Orcdog:'orc-dog',Razor:'razor',
    Scavenger:'scavenger',Shadowbeast:'shadow-beast',Snapper:'snapper',Swampshark:'swampshark',
    Troll:'troll','Undead.Skeleton':'skeleton','Undead.Skeleton.Mage':'skeleton-mage',
    'Undead.Zombie':'zombie',Wolf:'wolf-2'
  };
  const maps=new Set(),forms=new Set(),fists=new Set(),bestiary=new Set();
  const mapNames='Cliff Focus NewCamp OldCamp OldMine OldMineSC Orc SwampCamp Temple World WorldComplete Lighthouse'.split(' ');
  const transformations='Meatbug Scavenger Molerat Bloodfly Wolf Lizard Lizard.Fire Lurker Orcdog Minecrawler Snapper Shadowbeast Biter Razor Bloodhound Harpy Swampshark'.split(' ');
  let cursor=4,slept=false;
  const progress={ACH_Thief_01:0,ACH_Thief_02:0,ACH_Crafter_01:0,ACH_Fight_02:0};
  for(let n=0;n<count;n++){
    if(!scope.startsWith(marker,cursor))return {};
    const start=cursor;
    cursor=scope.indexOf(marker,start+marker.length);
    if(cursor<0)cursor=scope.length;
    const row=scope.slice(start,cursor);
    const begin=row.indexOf('EventTags\0'),end=row.indexOf('Magnitude\0');
    if(begin<0||end<=begin)return {};
    const tags=row.slice(begin,end);
    const has=tag=>tags.includes(tag+'\0');
    const id=row.match(/OptionalClass1\0.{1,90}?\/Script\/Angelscript\0.{4}(\w{1,160})\0/s)?.[1];
    if(has('Memory.Learned.Recipe')&&Object.hasOwn(recipes,id))learned.add(recipes[id]);
    if(has('Memory.Document.Read')&&has('Item.Property.Book')&&id){
      bookClasses.add(id);
      if(Object.hasOwn(items,id))books.add(items[id]);
    }
    if(has('Memory.Area.Entered')){
      const area=tags.match(/\0.{4}Area\.(\w{1,80})[.\0]/s)?.[1];
      if(Object.hasOwn(areas,area))visited.add(areas[area]);
    }
    if(has('Memory.Character.Defeated.Kill')&&/InstigatorGlobalId\0.{4}NameProperty\0.{9}\x05\0\0\0Hero\0/s.test(row)){
      let kind=tags.match(/Species\.Creature\.([\w.]{1,100})\0/)?.[1];
      // The bestiary groups variants under their base species, except skeleton mages.
      if(kind&&!Object.hasOwn(species,kind))kind=kind.match(/^(Minecrawler|Molerat|Golem\.Ice|Undead\.Skeleton)\./)?.[1];
      if(Object.hasOwn(species,kind)){
        const key=species[kind];
        kills[key]=(kills[key]||0)+1;
      }
    }
    // Story/Achievements.as counts distinct headshot targets and book classes.
    const target=row.match(/AffectedCharacterGlobalId\0.{4}NameProperty\0.{13}([\w.-]{1,250})\0/s)?.[1];
    if(target&&target!=='None'){
      if(has('Memory.Headshot'))targets.add(target);
      if(target!=='Hero'&&has('Item.Weapon.Fist')&&tags.includes('Memory.Character.Defeated')&&!has('Memory.Execution'))fists.add(target);
    }
    if(has('Memory.Item.Obtained')){
      if(id==='Ore_Armor_M')progress.ACH_Armor_01=1;
      if(id?.startsWith('ItWr_Map_')&&mapNames.includes(id.slice(9)))maps.add(id);
    }
    if(has('Memory.Transformation'))for(const form of transformations){
      if(has('Species.Creature.'+form))forms.add(form);
    }
    if(has('Memory.Quest.Succeeded')){
      if(id==='Quest_OldCamp_OCCHAPTER4_ESCAPEPLAN')progress.ACH_Story_08=1;
      if(id==='Quest_ValleyOfMines_CHROMANIN')progress.ACH_Story_10=1;
      if(/^Quest_ValleyOfMines_VoMCHAPTER(?:1_BESTIARY_1|2_BESTIARY_2|3_BESTIARY_3|4_BESTIARY_[45])$/.test(id))bestiary.add(id);
    }
    if(has('Memory.Guild.Joined')){
      for(const [i,camp] of ['OldCamp','NewCamp','SwampCamp'].entries()){
        if(new RegExp('Guild\\.Human\\.'+camp+'[.\\0]').test(tags))progress['ACH_Camp_0'+(i+1)]=1;
      }
      if(/Guild\.Human\.(OldCamp\.(Guard|FireMage)|NewCamp\.(Mercenary|WaterMage)|SwampCamp\.Templar)\0/.test(tags))progress.ACH_Rank_01=1;
    }
    if(/Area\.SleeperTemple[.\0]/.test(tags))progress.ACH_Story_06=1;
    if(/Area\.XardasTower\.Bedroom[.\0]/.test(tags))progress.ACH_Secret_02=1;
    if(has('Memory.Sleep'))slept=true;
    if(has('Memory.Crime.Pickpocket'))progress.ACH_Thief_01++;
    if(has('Memory.Crime.Lockpick'))progress.ACH_Thief_02++;
    const mag='Magnitude\0\x0e\0\0\0FloatProperty\0\0\0\0\0\x04\0\0\0\0';
    if(row.startsWith(mag,end)&&end+mag.length+4<=row.length){
      const amount=Math.floor(numbers.getFloat32(start+end+mag.length,true));
      if(has('Memory.Chapter.Completed')&&id==='StoryG1R'&&amount>=2&&amount<=6)progress['ACH_Story_0'+(amount-1)]=1;
      if(has('Memory.Combat.Parry')&&amount>=5)progress.ACH_Fight_02=1;
      if(has('Memory.Item.Crafted')&&Object.hasOwn(items,id)&&!id.split('_').includes('Smith')&&amount>=1&&amount<=100000)progress.ACH_Crafter_01+=amount;
    }
  }
  if(cursor!==scope.length)return {};
  progress.ACH_Fight_01=fists.size;
  progress.ACH_Maps_01=maps.size;
  progress.ACH_Mage_02=forms.size;
  progress.ACH_Story_09=bestiary.size;
  progress.ACH_Ranged_01=targets.size;
  if(progress.ACH_Story_05&&!slept)progress.ACH_Challenge_01=1;
  progress.ACH_Hidden_01=bookClasses.size;
  const booksToCheck=Object.entries(items).filter(([id,key])=>/^It(?:Wr|Ms)_Book_/.test(id)&&!books.has(key)).map(([,key])=>key);
  const recipesToCheck=[...new Set(Object.values(recipes))].filter(key=>!learned.has(key));
  const areasToCheck=Object.values(areas).filter(key=>!visited.has(key));
  return {books:[...books],recipes:[...learned],visited:[...visited],kills,progress,slept,
    booksToCheck,recipesToCheck,areasToCheck};
}

// A vacant world-point slot may respawn. It cannot identify who took an item.
function emptySlots(scope,v,items){
  const tag='m_EmptyCoordItem\0\x0c\0\0\0MapProperty\0\x02\0\0\0\x0c\0\0\0IntProperty\0\0\0\0\0\x0d\0\0\0NameProperty\0\0\0\0\0';
  const empty={};
  let at=0;
  while((at=scope.indexOf(tag,at))>=0){
    at+=tag.length;
    if(at+13>scope.length)break;
    const end=at+5+v.getUint32(at,true),count=v.getUint32(at+9,true);
    if(end>scope.length||count>4096||v.getUint32(at+5,true)!==0)continue;
    at+=13;
    const slots=new Map();
    for(let i=0;i<count&&at+8<=end;i++){
      const index=v.getUint32(at,true),len=v.getUint32(at+4,true);
      at+=8;
      if(len<2||len>256||at+len>end||scope[at+len-1]!=='\0')break;
      slots.set(index,scope.slice(at,at+len-1));
      at+=len;
    }
    if(at===end&&slots.size===count)for(const id of slots.values()){
      if(Object.hasOwn(items,id))empty[items[id]]=(empty[items[id]]||0)+1;
    }
    at=Math.max(end,at);
  }
  return empty;
}

// Read the current enum only. The forecast and weather weights also list rain
// in dry saves. An absent, unfamiliar or truncated field leaves rain unknown.
function savedRain(scope,v,remaining){
  const record='\x1b\0\0\0WeatherSubsystem_GameState\0\x1c\0\0\0/Script/G1R.WeatherSaveGame\0';
  const at=scope.indexOf(record);
  if(at<0)return;
  const property='\x0f\0\0\0CurrentWeather\0\x0d\0\0\0EnumProperty\0\x02\0\0\0'+
    '\x09\0\0\0EWeather\0\x01\0\0\0\x0c\0\0\0/Script/G1R\0\0\0\0\0\x0d\0\0\0ByteProperty\0\0\0\0\0';
  const start=at+record.length+4;
  if(!scope.startsWith(property,start))return;
  const size=start+property.length;
  if(size+9>scope.length||scope[size+4]!=='\0')return;
  const limit=start+v.getUint32(start-4,true);
  const length=v.getUint32(size+5,true),end=size+9+length;
  if(end>scope.length||end>limit||limit>remaining||v.getUint32(size,true)!==4+length)return;
  const value=scope.slice(size+9,end);
  if(/^EWeather::Rain_Level[123]\0$/.test(value))return true;
  if(value==='EWeather::Sunny\0'||value==='EWeather::Cloudy\0')return false;
}

async function scan(file, decoder, quests, items, ids={}, recipes={}) {
  const npc=npcReader(ids);
  check(file.size <= 64*1024*1024);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const int = offset => view.getUint32(offset,true);
  function size(offset) {
    check(int(offset+4)===0);
    return int(offset);
  }
  const headerEnd = int(9)+13;
  const start = headerEnd+18;
  const ascii = new TextDecoder('windows-1252');
  check(ascii.decode(bytes.subarray(start-6,start))==='Oodle\0');
  check(int(start)===0x9e2a83c1 && int(start+4)===0x22222222 && bytes[start+16]===2);
  const chunk = size(start+8), total = size(start+25);
  check(chunk===131072 && total>0 && total<=384*1024*1024 && size(headerEnd)===total);
  const count = Math.ceil(total/chunk);
  let next = start+33+count*16;
  check(next+size(start+17)===file.size-44);
  const events = new Map(), stats={}, questStates={}, story={};
  const hero = '\x05\0\0\0Hero\0\x15\0\0\0AttributeSetsByClass\0';
  const baseTag = '\x0a\0\0\0BaseValue\0\x0e\0\0\0FloatProperty\0\0\0\0\0\x04\0\0\0\0';
  const currentTag='\x0d\0\0\0CurrentValue\0'+baseTag.slice(14);
  const baseNames=['Level','Experience','SkillPoints','Strength','Dexterity','MaxMana','MaxHealth'];
  const attributes=[...baseNames,'Health','Mana','MaxLevel','SuperArmor','MaxSuperArmor',
    ...['Edge','Blunt','Point','Ice','Fire','Wind','Energy','Falling'].map(k=>'Resistance_'+k)];
  const overlap=16384;
  const windowBytes = new Uint8Array(chunk+overlap);
  const floats = new DataView(windowBytes.buffer);
  // Copy only bounded sections needed by the preview.
  // Records may straddle blocks. The trailing overlap lets us find a split property tag.
  const extra={};
  const sections=[
    {key:'memories',needle:'\x05\0\0\0Hero\0\x10\0\0\0MemorizedEvents\0',sizeAt:117,limit:25165824},
    {key:'world',needle:'m_WorldPoint\0',sizeAt:128,limit:16777216},
    {key:'npcTags',needle:'LooseTagsByGlobalId\0',sizeAt:142,limit:2097152},
    {key:'npcPoints',needle:'PositionByGlobalId\0',sizeAt:147,limit:4194304},
    {key:'npcRoutine',needle:'DailyRoutineByGlobalId\0',sizeAt:155,limit:4194304},
    {key:'npcRelation',needle:'RelationshipByGlobalId\0',sizeAt:155,limit:2097152},
    {key:'effects',needle:'\x05\0\0\0Hero\0\x0e\0\0\0ActiveEffects\0',sizeAt:148,limit:2097152},
    {key:'inventory',needle:'PlayersSavedData\0',limit:8388608},
    {key:'locks',needle:'/Script/G1R.GothicLockSaveGameData\0',sizeAt:100,limit:1048576}
  ];
  let tail=0;
  for(let n=0;n<count;n++){
    const pos = start+33+16*n, packed=size(pos), unpacked=size(pos+8);
    check(packed>0 && packed<=2*chunk && next+packed<=file.size-44 && unpacked===Math.min(chunk,total-n*chunk));
    new Uint8Array(decoder.memory.buffer,decoder.input(),packed).set(bytes.subarray(next,next+packed));
    check(decoder.decode(packed,unpacked)===unpacked);
    next+=packed;
    windowBytes.set(new Uint8Array(decoder.memory.buffer,decoder.output(),unpacked),tail);
    const length=tail+unpacked;
    // Windows-1252 gives one code unit per byte, so all binary offsets stay intact.
    const str=ascii.decode(windowBytes.subarray(0,length));
    check(str.length===length);
    for(const section of sections){
      if(!section.data){
        const index=str.indexOf(section.needle);
        if(index<0)continue;
        let sizeAt=index+section.sizeAt;
        if(section.key==='inventory'){
          const inv=str.indexOf('m_Inventory\0',index);
          if(inv<0||inv-index>4096||!str.slice(index,inv).includes('/Script/G1R.PlayersSaveData\0'))continue;
          sizeAt=inv+86;
          const location='m_Location\0\x0f\0\0\0StructProperty\0\x01\0\0\0\x07\0\0\0Vector\0\x01\0\0\0\x14\0\0\0/Script/CoreUObject\0\0\0\0\0\x18\0\0\0\x08';
          const p=str.indexOf(location,index),first=p+location.length;
          if(p>=0&&first+24<=inv&&str.startsWith('\x0b\0\0\0m_Rotation\0',first+24)){
            const fx=(227583-floats.getFloat64(first,true))/138.39/1600;
            const fy=(-45351-floats.getFloat64(first+8,true))/131.92/900;
            if(fx>=0&&fx<=1&&fy>=0&&fy<=1){
              extra.point=[fx,fy];
              // Keep map fractions as a pair. Elevation is in world centimetres.
              const z=floats.getFloat64(first+16,true);
              if(Number.isFinite(z))extra.pointZ=z;
            }
          }
        }
        if(sizeAt+5>length)continue;
        const size=floats.getUint32(sizeAt,true);
        if(size>section.limit)continue;
        section.start=n*chunk-tail+sizeAt+5;
        section.data=new Uint8Array(size);
      }
      const offset=section.start-(n*chunk-tail);
      const from=Math.max(0,offset), to=Math.min(length,offset+section.data.length);
      if(to>from)section.data.set(windowBytes.subarray(from,to),from-offset);
    }
    const begin=str.indexOf(hero);
    if(begin>=0 && begin+172<length) {
      const attribBytes=floats.getUint32(begin+168,true);
      const end=begin+173+attribBytes;
      if(end<=length && attribBytes>=1024 && attribBytes<overlap) {
        const scope=str.slice(begin,end);
        for(const name of attributes){
          const token=String.fromCharCode(name.length+1)+'\0\0\0'+name+'\0'+baseTag;
          const i=scope.indexOf(token);
          if(i<0 || i+token.length+4>scope.length)continue;
          const value=floats.getFloat32(begin+i+token.length,true);
          if(baseNames.includes(name)&&Number.isFinite(value)&&value>=0&&value<=1e9)stats[name]=value;
          const pos=i+token.length+4;
          if(!scope.startsWith(currentTag,pos)||pos+currentTag.length+4>scope.length)continue;
          const now=floats.getFloat32(begin+pos+currentTag.length,true);
          if(Number.isFinite(now)&&now>=-1e6&&now<=1e9)(extra.current??={})[name]=now;
        }
      }
    }
    // CurrentState is distinct from historical Memory.Quest events.
    for(const m of str.matchAll(/\/Script\/Angelscript\.(Quest_\w{1,220})\0.{4}CurrentState\0.{4}EnumProperty\0.{8}EQuestState\0.{1,90}?EQuestState::(Available|Running|Succeeded|Failed)\0/gs)){
      const key=quests[m[1]];
      if(typeof key==='string')questStates[key]=m[2];
    }
    for(const m of str.matchAll(/(MCPlatesDelivered|Points_OC|Points_NC|Kalom_Counter|NC_JointsDistributed|Wolf_Crafting_Armor|Bow_Artisan|Snaf_SyraRecipe|Darrion_MakeKey|Scavenger_Preparation|Stone_StartMaceCraft|Stone_OreArmor)\0/gs)){
      const at=m.index+m[0].length;
      if(m.index<4||at+4>length||floats.getUint32(m.index-4,true)!==m[0].length)continue;
      const v=floats.getInt32(at,true);
      if(v>=-100&&v<=1e9)story[m[1]]=v;
    }
    if(story.rain===undefined){
      const rain=savedRain(str,floats,total-n*chunk+tail);
      if(rain!==undefined)story.rain=rain;
    }
    const clock=/CurrentTime\0.{4}StructProperty\0.{8}InGameTime\0.{33}TotalSeconds\0.{4}DoubleProperty\0/s.exec(str);
    if(clock){
      const offset=clock.index+clock[0].length+9;
      if(offset+8<=length){
        const seconds=floats.getFloat64(offset,true);
        if(Number.isFinite(seconds)&&seconds>=0&&seconds<1e9)story.seconds=seconds;
      }
    }
    const pattern=/Memory\.Quest\.(Started|Succeeded|Failed)\0\x0a\0\0\0Magnitude\0.{1,1400}?OptionalClass1\0.{1,56}?\/Script\/Angelscript\0.{4}(Quest_\w+)\0/sg;
    for(const match of str.matchAll(pattern)){
      if(match[0].indexOf('Memory.Quest.',1)!==-1) continue;
      const slug=quests[match[2]];
      if(!slug||slug.includes('/')) continue;
      if(!events.has(slug))events.set(slug,new Set());
      events.get(slug).add(match[1]);
    }
    tail=Math.min(overlap,length);
    windowBytes.copyWithin(0,length-tail,length);
  }
  check(next===file.size-44);
  const result={extra,stats,story,questStates,completed:[],started:[],failed:[],ambiguous:[]};
  for(const [slug,flags] of events) {
    if(flags.has('Succeeded')&&flags.has('Failed'))result.ambiguous.push(slug);
    else if(flags.has('Succeeded'))result.completed.push(slug);
    else if(flags.has('Failed'))result.failed.push(slug);
    else result.started.push(slug);
  }
  result.skills=[];
  result.guilds=[];
  result.inventory=[];
  result.locks=[];
  for(const {data,start,key} of sections){
    if(!data || start+data.length>total)continue;
    const scope=ascii.decode(data);
    const numbers=new DataView(data.buffer);
    if(key.startsWith('npc'))npc.read(key,scope,numbers);
    else if(key==='memories')Object.assign(extra,readMemories(scope,numbers,items,recipes));
    else if(key==='world')extra.empty=emptySlots(scope,numbers,items);
    else if(key==='effects'){
      for(const [,type,id] of scope.matchAll(/Def\0\x0f\0\0\0ObjectProperty\0.{13}\/Script\/Angelscript\.Default__GE_(Guild|Skill)_(\w{1,100})\0/sg)){
        if(type==='Guild')result.guilds.push(id);
        else if(!id.endsWith('_Untrained'))result.skills.push(id);
      }
    }else if(key==='inventory'){
      const records=/EInventoryTypes::(\w+)\0\x0b\0\0\0m_SlotData\0.{1,115}?m_ItemDefinition\0.{32}\/Script\/Angelscript\.(\w+)\0\x0c\0\0\0m_ItemCount\0.{25}/sg;
      const allowed=new Set(['MeleeSlot','RangedSlot','QuickItems','ArmorSlot','RingLeft','RingRight','MainContainer','TorchSlot','Pouch','Amulet']);
      for(const match of scope.matchAll(records)){
        const [,slot,id]=match;
        const index=match.index+match[0].length;
        if(!allowed.has(slot)||!Object.hasOwn(items,id)||index+4>data.length)continue;
        const count=numbers.getInt32(index,true);
        if(count>0)result.inventory.push({slot,slug:items[id],count});
      }
    }else if(key==='locks'&&data.length>=8&&numbers.getInt32(0,true)===0){
      const size=numbers.getInt32(4,true);
      let cursor=8;
      if(size<0||size>4096)continue;
      for(let i=0;i<size&&cursor+4<=data.length;i++){
        const len=numbers.getInt32(cursor,true);cursor+=4;
        if(len<=1||len>256||cursor+len>data.length)break;
        const name=scope.slice(cursor,cursor+len-1);cursor+=len;
        if(/^[\w.-]+$/.test(name))result.locks.push(name);
      }
    }
  }
  if(extra.progress&&result.skills.length){
    const trained=skills=>skills.filter(s=>result.skills.includes(s)).length;
    extra.progress.ACH_Weapons_01=trained(['Melee_Fists_Master','Melee_OneHanded_Master','Melee_TwoHanded_Master','Melee_Orc_Master']);
    extra.progress.ACH_Weapons_02=trained(['Ranged_Bow_Master','Ranged_Crossbow_Master']);
    if(result.skills.includes('Orcish_Master'))extra.progress.ACH_Story_07=1;
    if(result.skills.includes('Mage_Circle_6'))extra.progress.ACH_Mage_01=1;
  }
  result.npcs=npc.values();
  return result;
}
self.onmessage=async({data:file})=>{
  try {
    const [module,quests,items,recipes,ids] = await Promise.all([
      fetch('save-reader.wasm').then(r=>r.arrayBuffer()).then(buf=>WebAssembly.instantiate(buf)),
      fetch('save-reader-quests.json').then(r=>r.json()),
      fetch('save-reader-items.json').then(r=>r.json()),
      fetch('save-reader-recipes.json').then(r=>r.json()).catch(()=>({})),
      fetch('save-reader-npcs.json').then(r=>r.json()).catch(()=>({}))
    ]);
    self.postMessage(await scan(file,module.instance.exports,quests,items,ids,recipes));
  } catch {
    self.postMessage({error:true});
  }
};

