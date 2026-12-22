// Read bounded blocks in an isolated worker. No file contents leave this worker.
'use strict';
const check = ok => {if(!ok) throw Error('Unsupported world data')};
async function scan(file, decoder, quests, items) {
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
  const events = new Map(), stats={};
  const hero = '\x05\0\0\0Hero\0\x15\0\0\0AttributeSetsByClass\0';
  const baseTag = '\x0a\0\0\0BaseValue\0\x0e\0\0\0FloatProperty\0\0\0\0\0\x04\0\0\0\0';
  const overlap=16384;
  const windowBytes = new Uint8Array(chunk+overlap);
  const floats = new DataView(windowBytes.buffer);
  // Copy only the exact Hero effect array, player's inventory and explicit lock set.
  // Records may straddle blocks. The trailing overlap lets us find a split property tag.
  const sections=[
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
        for(const name of ['Level','Experience','SkillPoints','Strength','Dexterity','MaxMana','MaxHealth']){
          const token=String.fromCharCode(name.length+1)+'\0\0\0'+name+'\0'+baseTag;
          const i=scope.indexOf(token);
          if(i<0 || i+token.length+4>scope.length)continue;
          const value=floats.getFloat32(begin+i+token.length,true);
          if(Number.isFinite(value)&&value>=0&&value<=1e9) stats[name]=value;
        }
      }
    }
    const pattern=/Memory\.Quest\.(Started|Succeeded|Failed)\0\x0a\0\0\0Magnitude\0.{1,1400}?OptionalClass1\0.{1,56}?\/Script\/Angelscript\0.{4}(Quest_\w+)\0/sg;
    for(const match of str.matchAll(pattern)){
      if(match[0].indexOf('Memory.Quest.',1)!==-1) continue;
      const slug=quests[match[2]];
      if(!slug) continue;
      if(!events.has(slug))events.set(slug,new Set());
      events.get(slug).add(match[1]);
    }
    tail=Math.min(overlap,length);
    windowBytes.copyWithin(0,length-tail,length);
  }
  check(next===file.size-44);
  const result={stats,completed:[],started:[],failed:[],ambiguous:[]};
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
    if(key==='effects'){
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
  return result;
}
self.onmessage=async({data:file})=>{
  try {
    const [module,quests,items] = await Promise.all([
      fetch('save-reader.wasm').then(r=>r.arrayBuffer()).then(buf=>WebAssembly.instantiate(buf)),
      fetch('save-reader-quests.json').then(r=>r.json()),
      fetch('save-reader-items.json').then(r=>r.json())
    ]);
    self.postMessage(await scan(file,module.instance.exports,quests,items));
  } catch {
    self.postMessage({error:true});
  }
};

