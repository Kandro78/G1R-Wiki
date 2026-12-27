'use strict'
// A weapon is rigid. Only its socket transform changes with the hero's pose.
function weaponRenderer(gl,read,geometry,uploadTextures){
  const sockets=new Map()
  let equipped=[]
  async function load(slug){
    const data=await read('weapon/'+slug)
    const [count,n,socket]=new Uint32Array(data,0,3)
    const sections=new Uint32Array(data,12,n*2)
    const mats=[],counts=[]
    for(let i=0;i<n;i++){
      mats.push(sections[2*i])
      counts.push(sections[2*i+1])
    }
    const offset=12+n*8
    const mesh=geometry(data,offset,count,counts)
    const images=new Map()
    const dispose=()=>{
      mesh.dispose()
      for(const image of images.values())gl.deleteTexture(image)
    }
    try{
      const textures=uploadTextures(data,mesh.at,images)
      if(!mats.every(i=>textures[i]?.[0]))throw Error('Missing weapon texture')
      const points=new Float32Array(data.slice(offset,offset+12*count))
      return {...mesh,slug,socket,mats,parts:counts.map(()=>8),dispose,textures,points}
    }catch(error){
      dispose()
      throw error
    }
  }

  async function mounts(key){
    if(!sockets.has(key)){
      const data=await read('mounts/'+key)
      if(data.byteLength!==7*64)throw Error('Weapon attachment data')
      sockets.set(key,new Float32Array(data))
    }
    return sockets.get(key)
  }

  async function prepare(picks,stance,armor,parts,hand,other=null){
    const pending=[],loaded=[],items=[]
    let pose=stance
    try{
      for(const slug of new Set([picks.melee,picks.ranged])){
        if(!slug)continue
        let item=equipped.find(w=>w.item.slug===slug)?.item
        if(!item){
          item=await load(slug)
          pending.push(item)
        }
        loaded.push(item)
      }
      if(stance==='ready'){
        const held=loaded.find(item=>item.slug===picks[hand])
        pose=held?['hold1h','hold2h','holdbow','holdcrossbow','holdstaff'][held.socket]:'relaxed'
      }
      if(loaded.length){
        const key=(armor,p)=>[pose,armor,p.top||'-',p.mid||'-',p.bot||'-'].join('/')
        const first=key(armor,parts)
        const second=other&&key(other.key,other.picks)
        const [a,b]=await Promise.all([mounts(first),second&&second!==first?mounts(second):null])
        for(const item of loaded){
          const stacked=stance!=='ready'&&(item.socket===2||item.socket===3)&&items.some(w=>w.item.socket!==0)
          const start=16*(stacked?item.socket+3:item.socket)
          const matrix=a.subarray(start,start+16)
          // A held weapon often has the same placement in both outfits.
          const matrices=[matrix]
          if(b&&matrix.some((value,i)=>value!==b[start+i]))matrices.push(b.subarray(start,start+16))
          items.push({item,matrices})
        }
      }
    }catch(error){
      for(const item of pending)item.dispose()
      throw error
    }
    return {
      commit(){
        for(const old of equipped)if(!items.some(w=>w.item===old.item))old.item.dispose()
        equipped=items
      },
      cancel(){for(const item of pending)item.dispose()},
      pose,
      added:pending.length>0,
      angle:stance==='ready'||!items.length
        ? (pose==='holdcrossbow'?-.54:.12)
        : (items.some(w=>w.item.socket!==0)?2.58:1.04)
    }
  }

  // Fit even the longest polearms at normal zoom. Use the same perspective
  // as the vertex shader and leave the face/zoom controls independent.
  function fit(yaw,pitch,ratio,normalScale){
    const ca=Math.cos(yaw),sa=Math.sin(yaw),cb=Math.cos(pitch),sb=Math.sin(pitch)
    let top=0,bottom=0,width=0
    for(const {item:{points},matrices} of equipped)for(const m of matrices){
      for(let i=0;i<points.length;i+=3){
        const x=points[i],y=points[i+1],z=points[i+2]
        const u=m[0]*x+m[4]*y+m[8]*z+m[12]
        const v=m[1]*x+m[5]*y+m[9]*z+m[13]-6
        const h=m[2]*x+m[6]*y+m[10]*z+m[14]-91
        const d=sa*u+ca*v
        const w=1-(cb*d+sb*h)/560
        const vertical=(cb*h-sb*d)/w
        top=Math.max(top,vertical)
        bottom=Math.max(bottom,-vertical)
        width=Math.max(width,Math.abs(-ca*u+sa*v)/w)
      }
    }
    // Keep his boots on the ground when the tip extends above his head.
    const ground=Math.min(.89,91*normalScale)
    const scale=Math.min(normalScale,.94/Math.max(1,width/ratio,bottom),
      (.94+ground)/(top+91),1.88/Math.max(1,top+bottom))
    const drop=Math.max(0,Math.min(ground-91*scale,.94-bottom*scale))
    return {scale,drop}
  }

  function draw(render,side=0){
    for(const {item,matrices} of equipped)render(item,matrices[side]||matrices[0])
  }
  return {prepare,draw,fit}
}
