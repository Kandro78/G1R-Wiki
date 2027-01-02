// Read the current playthrough's tab preview. No save data is added to links.
window.campContext=function(save){
 const params=new URLSearchParams(location.search)
 const npcs=save?.npcs
 const available=!!npcs&&typeof npcs==='object'&&!Array.isArray(npcs)&&Object.keys(npcs).length>0
 const seconds=save?.story?.seconds
 const savedMinutes=available&&Number.isFinite(seconds)&&seconds>=0&&seconds<1e9?Math.floor(seconds/60)%1440:null
 const format=m=>[Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':')
 const savedTime=savedMinutes===null?null:format(savedMinutes)
 const savedRain=available&&typeof save?.story?.rain==='boolean'?save.story.rain:null
 const active=available&&params.get('routine')!=='start'
 const time=params.get('time'),rain=params.get('rain')
 const state={
   available,active,savedTime,savedRain,format,
   time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)?time:(active&&savedTime)||'12:00',
   wet:rain==='1'||(rain!=='0'&&active&&savedRain===true),
   status(id,known,using=state.active){
     if(!using)return 'start'
     const npc=npcs[id]
     if(!npc)return 'missing'
     if(npc.dead===true)return 'dead'
     // Story scripts remove these characters before or after giving them empty routines.
     if((id==='caine'&&npc.routine==='DailyRoutine_SC_NOV_Caine_1301_Dead')||
        (id==='cor-kalom'&&npc.routine==='DailyRoutine_SC_GUR_CorKalom_1201_Dead'))return 'away'
     return known?'saved':'unmatched'
   },
   reason(status,de){
     const messages={
       dead:['Recorded dead in this save','Im Spielstand als tot erfasst'],
       away:['No longer in the world in this save','In diesem Spielstand nicht mehr in der Welt'],
       missing:['No record in this save','Kein Eintrag im Spielstand'],
       unmatched:['Saved routine unavailable','Gespeicherter Tagesablauf unbekannt']
     }
     return messages[status]?.[+de]
   },
   stamp(url,clock,wet=state.wet,useSave=state.active){
     const set=(k,v)=>v===null?url.searchParams.delete(k):url.searchParams.set(k,v)
     set('time',clock===((useSave&&savedTime)||'12:00')?null:clock)
     set('rain',wet===(useSave&&savedRain===true)?null:wet?'1':'0')
     set('routine',available&&!useSave?'start':null)
     return url
   }
 }
 // The reader can have replaced or cleared the selected preview in a history entry.
 window.addEventListener('pageshow',ev=>{
   if(ev.persisted&&JSON.stringify(window.ItemPage?.get())!==JSON.stringify(save))location.reload()
 })
 return state
}
