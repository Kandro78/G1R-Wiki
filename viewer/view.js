'use strict'
const get=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'), state=get('state')
const de=new URLSearchParams(location.search).get('lang')==='de'
if(de){
  document.documentElement.lang='de'
  document.title='Namenloser Held | G1R Wiki'
  document.querySelector('#interactive h1').textContent='Namenloser Held'
  for(const [id,text] of Object.entries({mode:'Lokale 3D-Ansicht',choose:'Ausrüstung',state:'Spieldateien werden gelesen…',hint:'Ziehen zum Drehen, Mausrad zum Zoomen. Mit Umschalt und Ziehen verschiebst du die Ansicht nach oben oder unten.',note:'Die Vorschau liest Modell und Texturen aus deiner Installation von Gothic 1 Remake. Licht und Materialien können im Browser anders aussehen.',reset:'Zurücksetzen',front:'Vorne',back:'Hinten',face:'Gesicht',legs:'Beine'}))get(id).textContent=text
  get('torso').parentElement.setAttribute('aria-label','Kameraansichten')
  const outfits={guard:'Garderüstung',shadow:'Schattenkluft',
    bandit:'Mittlere Banditenkleidung',mercenary:'Söldnerrüstung',novice:'Novizenrüstung',
    templar:'Templerrüstung',medium:'Mittlere Garderüstung (Vorgabe)'}
  for(const opt of get('outfit').options)opt.textContent=outfits[opt.value]
  get('custom-outfits').label='Anpassbare Rüstungen'
  get('clothes').label='Kleidung'
  get('robes').label='Roben'
  get('barons').label='Erzbarone'
  get('armor').label='Weitere Rüstungen'
  get('fixed-outfits').label='Vorgaben'
  get('same-royal').textContent='Alkimia Armor verwendet das Modell der Königlichen Garderüstung.'
  get('fixed-stats').querySelector('summary').textContent='Schutz und Boni'
  get('fixed-info').textContent='Diese Ausrüstung lässt sich nicht einzeln anpassen.'
  get('try-upgrades').textContent='Garderüstung anpassen'
  get('pose-label').textContent='Haltung'
  const poses={relaxed:'Entspannt',ready:'Waffe bereit',hips:'Hände in den Hüften',folded:'Arme verschränkt',guard:'Kampfhaltung',reference:'Referenzpose'}
  for(const opt of get('stance').options)opt.textContent=poses[opt.value]
  canvas.setAttribute('aria-label','Namenloser Held, 3D-Modell')
  get('minus').setAttribute('aria-label','Verkleinern')
  get('plus').setAttribute('aria-label','Vergrößern')
}
async function inspectHero(register){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false})
  const bc=gl?.getExtension('WEBGL_compressed_texture_s3tc')
  const canUnpack=typeof unpackHeroBC==='function'
  if(!gl||(!bc&&!canUnpack))throw new Error('WebGL 2 / S3TC')
  const rg=gl.getExtension('EXT_texture_compression_rgtc')
  const aniso=gl.getExtension('EXT_texture_filter_anisotropic')
  const maxFilter=aniso?Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1
  const program=gl.createProgram()
  function shader(type,source){
    const sh=gl.createShader(type)
    gl.shaderSource(sh,source)
    gl.compileShader(sh)
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh))
    gl.attachShader(program,sh)
  }
  const lighting=window.HeroLighting
  shader(gl.VERTEX_SHADER,lighting?.vertex||`#version 300 es
    precision highp float;
    layout(location=0) in vec3 position;
    layout(location=1) in vec4 normal;
    layout(location=2) in vec2 uv;
    layout(location=3) in vec3 tangent;
    uniform vec4 view;
    uniform mat4 placement;
    uniform vec3 shift;
    uniform float drop;
    uniform float aspect;
    out vec3 n;
    out vec4 t;
    out vec2 tc;
    void main(){
      float a=view.x, b=view.y;
      vec3 right=vec3(-cos(a),sin(a),0.);
      vec3 aim=vec3(sin(a),cos(a),0.);
      vec3 up=vec3(0.,0.,1.)*cos(b)-aim*sin(b);
      vec3 look=aim*cos(b)+vec3(0.,0.,1.)*sin(b);
      vec3 p=(placement*vec4(position,1.)).xyz-vec3(0.,6.,view.w)-shift;
      float depth=dot(look,p);
      float w=1.-depth/560.;
      gl_Position=vec4(dot(right,p)*view.z/aspect,dot(up,p)*view.z,-depth/340.,w);
      gl_Position.y-=drop*w;
      mat3 camera=transpose(mat3(right,up,look))*mat3(placement);
      n=camera*normal.xyz;
      t=vec4(camera*tangent,normal.w);
      tc=uv;
    }`)
  shader(gl.FRAGMENT_SHADER,lighting?.fragment||`#version 300 es
    precision highp float;
    in vec3 n;
    in vec4 t;
    in vec2 tc;
    uniform highp sampler2D diffuse,normalMap,surfaceMap,detailMap;
    uniform bool hasNormal,hasSurface,hasDetail;
    uniform int part;
    out vec4 color;
    void main(){
      float alpha=1.;
      bool hair=part==5||part==6;
      vec4 tex=texture(diffuse,tc,hair?-.8:-.35);
      vec3 base=tex.rgb;
      vec3 N=normalize(n);
      if(part==10||part==11){
        if(tex.a<.1)discard;
        alpha=smoothstep(.12,.78,tex.a);
      }
      if(hasNormal){
        vec3 T=normalize(t.xyz-N*dot(N,t.xyz));
        vec3 B=cross(N,T)*sign(t.w);
        vec2 xy=texture(normalMap,tc,-.25).rg*2.-1.;
        if(hasDetail){
          float scale=part==4?12.:13.;
          xy+=(texture(detailMap,tc*scale).rg*2.-1.)*(part==4?.42:.35);
        }
        float z=sqrt(max(.015,1.-dot(xy,xy)));
        N=normalize(T*xy.x+B*xy.y+N*z);
      }
      vec3 surface=hasSurface?texture(surfaceMap,tc,-.25).rgb:vec3(0.,.58,1.);
      float metal=surface.r, rough=clamp(surface.g,.18,1.);
      float ao=mix(1.,surface.b,.72);
      float spec=.075;
      if(part==0){
        vec2 st=(tc-vec2(.5))/.4;
        vec4 mask=texture(detailMap,clamp(st+.5,vec2(.002),vec2(.998)));
        vec3 iris=mix(vec3(.47,.44,.32),vec3(.28,.31,.31),mask.r);
        iris*=(.24+mask.b+.56*mask.g)*(1.-.72*smoothstep(.67,.97,mask.r));
        iris=mix(vec3(.024,.017,.013),iris,mask.a);
        base=mix(iris,base*vec3(.78,.74,.72),smoothstep(.44,.49,length(st)));
        spec=.82;
        rough=.18;
      }
      if(hair){
        if(tex.g<.06)discard;
        alpha=smoothstep(.07,.88,tex.g);
        base=mix(vec3(.075,.049,.034),vec3(.32,.213,.124),tex.r);
        base*=part==5?.80:.78;
        N=faceforward(N,vec3(0.,0.,-1.),N);
        spec=.036;
        rough=part==5?.38:.324;
      }
      if(part==4)base*=vec3(.99,.94,.91);
      if(part==11){
        N=faceforward(N,vec3(0.,0.,-1.),N);
        ao=mix(.72,1.,ao);
      }
      vec3 V=vec3(0.,0.,1.);
      vec3 L=normalize(vec3(-.72,.87,.81));
      vec3 R=normalize(vec3(.94,.38,-.48));
      float key=max(dot(N,L),0.);
      float fill=max(dot(N,normalize(vec3(.74,.04,.68))),0.);
      float rim=max(dot(N,R),0.);
      float edge=pow(1.-min(1.,abs(N.z)),3.)*(hair?.36:1.);
      float gloss=1.-rough;
      float exponent=part==0?420.:7.+290.*pow(gloss,3.);
      float shine=pow(max(0.,dot(N,normalize(L+V))),exponent);
      float side=pow(max(0.,dot(N,normalize(R+V))),exponent*.65);
      vec3 light=vec3(.425,.44,.49)+key*vec3(.81,.75,.66)+fill*vec3(.27,.28,.34);
      light+=vec3(.33,.47,.68)*rim;
      vec3 diffuseLight=base*light*(1.-.25*metal);
      vec3 reflection=vec3(1.,.96,.89)*shine+vec3(.66,.8,1.)*side;
      reflection*=mix(vec3(spec),(.27+.5*base)*(.4+gloss),metal);
      vec3 outline=edge*mix(vec3(.85,.58,.34),vec3(.51,.64,.87),smoothstep(-.8,.8,N.x));
      color=vec4((diffuseLight+reflection+outline*(.16+.2*metal))*ao,alpha);
    }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const models=new Map()
  const uploaded=new Map()
  const decoder=new TextDecoder()
  const flags=['hasNormal','hasSurface','hasDetail','hasScattering'].map(name=>gl.getUniformLocation(program,name))
  const samplers=['diffuse','normalMap','surfaceMap','detailMap']
  if(lighting)samplers.push('scatteringMap')
  samplers.forEach((name,unit)=>gl.uniform1i(gl.getUniformLocation(program,name),unit))
  async function read(path){
    return window.HeroFiles.read(path)
  }
  function geometry(data,at,v,counts){
    const vao=gl.createVertexArray()
    gl.bindVertexArray(vao)
    const buffers=[]
    function buffer(type,size){
      const target=gl.createBuffer()
      buffers.push(target)
      gl.bindBuffer(type,target)
      gl.bufferData(type,new Uint8Array(data,at,size),gl.STATIC_DRAW)
      at+=size
      return target
    }
    function attribute(index,size,count,type,stride=0,offset=0){
      const target=buffer(gl.ARRAY_BUFFER,v*size)
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index,count,type,type===gl.BYTE,stride,offset)
      return target
    }
    const vertices=attribute(0,12,3,gl.FLOAT)
    const directions=attribute(1,8,4,gl.BYTE,8,4)
    gl.enableVertexAttribArray(3)
    gl.vertexAttribPointer(3,3,gl.BYTE,true,8,0)
    attribute(2,8,2,gl.FLOAT)
    buffer(gl.ELEMENT_ARRAY_BUFFER,counts.reduce((s,n)=>s+n,0)*4)
    function dispose(){
      gl.deleteVertexArray(vao)
      for(const buf of buffers)gl.deleteBuffer(buf)
    }
    return {vao,counts,vertices,directions,v,at,dispose}
  }
  const resolution=new WeakMap()
  function uploadTextures(data,at,cache=uploaded,sharpen=false){
    const textures=[]
    gl.activeTexture(gl.TEXTURE0)
    while(at<data.byteLength){
      const [slot,layer]=new Uint32Array(data,at,2)
      const tag=decoder.decode(new Uint8Array(data,at+8,48)).split('\0')[0]
      const [dim,fmt,levels]=new Uint32Array(data,at+56,3)
      at+=68
      if(![4,5,8,16].includes(fmt)||slot>8||layer>=samplers.length||dim>4096||dim!==64*2**levels)throw new Error('Texture header')
      const format=({4:gl.RGBA8,5:rg?.COMPRESSED_RED_GREEN_RGTC2_EXT,
        8:bc?.COMPRESSED_RGB_S3TC_DXT1_EXT,16:bc?.COMPRESSED_RGBA_S3TC_DXT5_EXT})[fmt]
      const current=cache.get(tag)
      const upload=(format||canUnpack)&&(!current||sharpen&&resolution.get(current)<dim)
      if(upload){
        const texture=current||gl.createTexture()
        resolution.set(texture,dim)
        gl.bindTexture(gl.TEXTURE_2D,texture)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,levels-1)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
        if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,maxFilter)
        cache.set(tag,texture)
      }
      for(let level=0;level<levels;level++){
        const side=dim>>level
        const size=side*side*(fmt===4 ? 4 : fmt===8 ? .5 : 1)
        if(upload){
          const bytes=new Uint8Array(data,at,size)
          if(fmt===4)gl.texImage2D(gl.TEXTURE_2D,level,format,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
          else if(format)gl.compressedTexImage2D(gl.TEXTURE_2D,level,format,side,side,0,bytes)
          else gl.texImage2D(gl.TEXTURE_2D,level,gl.RGBA8,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,unpackHeroBC(bytes,side,fmt))
        }
        at+=size
      }
      if(!textures[slot])textures[slot]=[]
      textures[slot][layer]=cache.get(tag)
    }
    if(at!==data.byteLength||gl.getError()!==gl.NO_ERROR)throw new Error('Texture data')
    return textures
  }
  const surfaces=new Map()
  // Keep the first view small. Upgrade the existing GPU textures in place for close-ups.
  const detailed=new WeakSet()
  function sharpen(mesh){
    if(!mesh?.ids||!window.HeroFiles?.detail)return
    for(let i=0;i<mesh.ids.length;i++){
      const id=mesh.ids[i],layers=mesh.textures[i]
      if(detailed.has(layers))continue
      detailed.add(layers)
      const request=window.HeroFiles.detail(id)
      if(!request)continue
      request.then(data=>{
        if(surfaces.get(id)!==layers)return
        uploadTextures(data,0,uploaded,true)
        draw()
      }).catch(()=>{ /* The smaller textures remain available. */ })
    }
  }
  function surface(id){
    if(surfaces.has(id)){
      const current=surfaces.get(id)
      surfaces.delete(id)
      surfaces.set(id,current)
      return current
    }
    const request=read('surface/'+id).then(data=>{
      const layers=uploadTextures(data,0)[0]
      surfaces.set(id,layers)
      return layers
    }).catch(err=>{surfaces.delete(id);throw err})
    surfaces.set(id,request)
    return request
  }
  function trimSurfaces(){
    // Five atlases fit even the most detailed digger outfit. Keep the six
    // most recent clothing sets, plus textures owned by complete hero models.
    const cloth=[...surfaces.keys()].filter(id=>id>=16)
    if(cloth.length<=6)return
    for(const id of cloth.slice(0,-6)){
      const layers=surfaces.get(id)
      if(Array.isArray(layers)&&!model?.textures.includes(layers)&&!reference?.textures.includes(layers))surfaces.delete(id)
    }
    const used=new Set([...surfaces.values()].flat())
    for(const mesh of [...models.values(),model,reference]){
      if(!mesh)continue
      for(const layers of mesh.textures)for(const tex of layers)used.add(tex)
    }
    for(const [tag,tex] of uploaded){
      if(used.has(tex))continue
      gl.deleteTexture(tex)
      uploaded.delete(tag)
    }
  }
  async function loadArmor(key,picks,stance){
    const path=['gear',key,picks.top||'-',picks.mid||'-',picks.bot||'-',stance]
    const data=await read(path.join('/'))
    const [v,n]=new Uint32Array(data,0,2)
    const sections=new Uint32Array(data,8,2*n)
    const ids=[],counts=[]
    for(let i=0;i<n;i++){
      ids.push(sections[2*i])
      counts.push(sections[2*i+1])
    }
    const head=new Float32Array(data.slice(8+8*n,20+8*n))
    if(data.byteLength!==20+8*n+28*v+4*counts.reduce((a,b)=>a+b,0))throw Error('Armor geometry')
    const textures=await Promise.all(ids.map(surface))
    const mesh=geometry(data,20+8*n,v,counts)
    // The face and hair use special shaders in both kinds of model.
    // Part 10 cuts out fabric edges. Part 11 also lights both sides of fur.
    const parts=ids.map(id=>({4:0,7:3,8:4,9:5,12:6,13:7,22:10,24:10,28:11,42:11,
      78:10,80:10,86:10,88:10})[id]??8)
    return {...mesh,parts,key,textures,stance,head,ids,mats:ids.map((_,i)=>i)}
  }
  async function loadModel(key){
    const path=key==='medium'?'guard':key
    const data=await read(path)
    const [v,...counts]=new Uint32Array(data,0,13)
    const reference=data.slice(52,52+20*v)
    const mesh=geometry(data,52,v,counts)
    const textures=uploadTextures(data,mesh.at)
    const mats=[0,-1,-1,1,2,3,4,5,6,7,key==='draw'?8:7,8]
    const shared=[[4,0],[7,1],[8,2],[9,3],[12,4],[13,5]]
    if(key==='draw')shared.push([0,6],[1,7])
    if(key==='medium')shared.push([73,7],[44,8])
    for(const [id,index] of shared){
      surfaces.set(id,textures[index])
    }
    return {...mesh,key,path,textures,mats,poses:new Map([['reference',{reference,head:[0,6,164]}]]),stance:'reference',head:[0,6,164]}
  }
  async function setStance(mesh,pose){
    if(mesh.stance===pose)return
    if(!mesh.poses.has(pose)){
      const packet=await read('stance/'+mesh.path+'/'+pose)
      if(packet.byteLength!==12+20*mesh.v)throw new Error('Stance size')
      mesh.poses.set(pose,{reference:packet.slice(12),head:new Float32Array(packet.slice(0,12))})
    }
    const {reference,head}=mesh.poses.get(pose)
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vertices)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,new Uint8Array(reference,0,12*mesh.v))
    gl.bindBuffer(gl.ARRAY_BUFFER,mesh.directions)
    gl.bufferSubData(gl.ARRAY_BUFFER,0,new Uint8Array(reference,12*mesh.v))
    mesh.head=head
    mesh.stance=pose
  }
  const params=new URLSearchParams(location.search)
  const choice=get('outfit'),stance=get('stance')
  const fixed=JSON.parse(decoder.decode(await read('fixed.json')))
  for(const [key,item] of Object.entries(fixed)){
    const option=new Option(de?item.de:item.en,key)
    option.dataset.slug=item.slug
    get(item.group).append(option)
  }
  choice.value='draw'
  function showFixed(key){
    const stats=fixed[key]?.stats||[]
    const panel=get('fixed-stats')
    panel.hidden=!stats.length
    panel.querySelector('dl').replaceChildren(...stats.map(([en,ger,value])=>{
      const row=document.createElement('div')
      const name=document.createElement('dt'),amount=document.createElement('dd')
      name.textContent=de?ger:en
      amount.textContent=en==='Max Mana'?'+'+value:value
      row.append(name,amount)
      return row
    }))
    get('fixed-info').hidden=!!stats.length
    get('same-royal').hidden=key!=='alkimia'
    get('try-upgrades').hidden=!['draw','medium'].includes(key)
  }
  for(const [name,input] of [['armor',choice],['stance',stance]]){
    const value=params.get(name)
    if(Array.from(input.options).some(opt=>opt.value===value))input.value=value
  }
  const weapons=weaponRenderer(gl,read,geometry,uploadTextures)
  let model,reference,comparison=null,displayedStance,divider=.5
  function disposeExcept(candidates,keep){
    for(const mesh of new Set(candidates))if(mesh?.parts&&!keep.includes(mesh))mesh.dispose()
  }
  async function resolveMesh(key,picks,pose,loaded){
    if(['draw','medium'].includes(key)){
      if(!models.has(key))models.set(key,await loadModel(key))
      return models.get(key)
    }
    // Swapping the two sides can reuse both meshes, even when both sets use
    // the same base armor with different pieces.
    const variant=[key,picks.top,picks.mid,picks.bot,pose].join('/')
    const previous=[model,reference,...loaded].find(mesh=>mesh?.variant===variant)
    if(previous)return previous
    const mesh=await loadArmor(key,picks,pose)
    mesh.variant=variant
    loaded.push(mesh)
    return mesh
  }
  async function refresh(weaponsOnly=false,other=comparison){
    const selected=choice.value
    choice.disabled=stance.disabled=true
    GuardParts.update(selected,false)
    const fields=get('guard-parts')
    const selectors=get('weapons')
    selectors.disabled=true
    get('try-upgrades').disabled=true
    if(fields)fields.disabled=true
    const wait=setTimeout(()=>{
      state.textContent=de?'Ansicht wird geladen…':'Loading preview…'
      state.hidden=false
    },300)
    let prepared
    const loaded=[],restorePoses=[]
    try{
      const picks=GuardParts.selected()
      prepared=await weapons.prepare(Weapons.selected(),stance.value,selected,picks,Weapons.active(),other)
      const samePose=model?.stance===prepared.pose
      const next=await resolveMesh(selected,picks,prepared.pose,loaded)
      const alternate=other?await resolveMesh(other.key,other.picks,prepared.pose,loaded):null
      for(const mesh of new Set([next,alternate])){
        if(!mesh||mesh.parts||mesh.stance===prepared.pose)continue
        restorePoses.push([mesh,mesh.stance])
        await setStance(mesh,prepared.pose)
      }
      lights?.compare(!!alternate)
      disposeExcept([model,reference],[next,alternate])
      prepared.commit()
      const changedGrip=!samePose&&(stance.value==='ready'||displayedStance==='ready')
      if(zoom===1&&(prepared.added||changedGrip))yaw=prepared.angle
      displayedStance=stance.value
      model=next
      reference=alternate
      comparison=other
      trimSurfaces()
      lights?.invalidate()
      prepared=null
      draw()
      state.hidden=true
      const url=new URL(location.href)
      url.searchParams.set('armor',selected)
      url.searchParams.set('stance',stance.value)
      Weapons.update(url,stance.value)
      history.replaceState(null,'',url)
      return true
    }catch(error){
      prepared?.cancel()
      disposeExcept(loaded,[model,reference])
      for(const [mesh,pose] of restorePoses)await setStance(mesh,pose)
      trimSurfaces()
      if(weaponsOnly===true&&model){
        state.hidden=true
        console.warn(error)
        return false
      }
      if(model){
        choice.value=model.key
        stance.value=displayedStance
        GuardParts.update(model.key,true)
      }
      state.textContent=de?'Dieses Modell konnte nicht geladen werden.':'This model could not be loaded.'
      state.hidden=false
      console.error(error)
      return false
    }finally{
      clearTimeout(wait)
      choice.disabled=stance.disabled=false
      if(fields)fields.disabled=false
      selectors.disabled=false
      get('upgrade-tip').hidden=!fields||!fields.hidden
      showFixed(choice.value)
      get('try-upgrades').disabled=false
    }
  }
  const shift=gl.getUniformLocation(program,'shift')
  const drop=gl.getUniformLocation(program,'drop')
  const placement=gl.getUniformLocation(program,'placement')
  const identity=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
  const view=gl.getUniformLocation(program,'view'),aspect=gl.getUniformLocation(program,'aspect'),part=gl.getUniformLocation(program,'part')
  gl.enable(gl.DEPTH_TEST)
  gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
  let yaw=.3,pitch=.04,zoom=1,center=91,scale=1
  const clamp=(a,b,c)=>Math.min(c,Math.max(a,b))
  const lights=lighting?await lighting.init(gl,program,read,draw,de):null
  function draw(){
    if(!model)return
    if(zoom>1.15||document.fullscreenElement){
      sharpen(model)
      sharpen(reference)
    }
    const ratio=canvas.width/canvas.height
    const normalScale=Math.min(.00983,ratio/69)
    const fitted=weapons.fit(yaw,pitch,ratio,normalScale)
    const detail=clamp((zoom-1)/2,0,1)
    scale=zoom*(fitted.scale+(normalScale-fitted.scale)*detail)
    gl.uniform1f(drop,fitted.drop*(1-detail))
    canvas.classList.toggle('detail',zoom!==1||center!==91||Math.abs(pitch)>.15)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform4f(view,yaw,pitch,scale,center)
    const focus=clamp((center-91)/73,0,1)
    gl.uniform1f(aspect,ratio)
    function paint(mesh,side){
      gl.uniform3f(shift,mesh.head[0]*focus,(mesh.head[1]-6)*focus,(mesh.head[2]-164)*focus)
      function scene(){
        render(mesh,identity)
        weapons.draw(render,side)
      }
      lights?.prepare(scene,yaw,pitch,center,side)
      scene()
    }
    if(!reference){paint(model,0);return}
    // A single camera and projection keep the two silhouettes registered.
    const split=Math.round(canvas.width*divider)
    gl.enable(gl.SCISSOR_TEST)
    try{
      if(split>0){
        gl.scissor(0,0,split,canvas.height)
        paint(model,0)
      }
      if(split<canvas.width){
        gl.scissor(split,0,canvas.width-split,canvas.height)
        paint(reference,1)
      }
    }finally{gl.disable(gl.SCISSOR_TEST)}
  }
  function render(mesh,matrix){
    const {vao,counts,textures,mats}=mesh
    gl.bindVertexArray(vao)
    gl.uniformMatrix4fv(placement,false,matrix)
    let offset=0
    for(const [i,count] of counts.entries()){
      if(count&&mats[i]>=0){
        const layers=textures[mats[i]]
        for(let j=0;j<samplers.length;j++){
          gl.activeTexture(gl.TEXTURE0+j)
          gl.bindTexture(gl.TEXTURE_2D,layers[j]||layers[0])
          if(j)gl.uniform1i(flags[j-1],layers[j]?1:0)
        }
        gl.uniform1i(part,mesh.parts?.[i]??i)
        gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,4*offset)
      }
      offset+=count
    }
  }
  function resize(){
    const w=canvas.clientWidth, h=canvas.clientHeight
    if(!w||!h)return
    const px=Math.min(Math.max(2,devicePixelRatio),4096/Math.max(w,h),Math.sqrt(8400000/(w*h)))
    canvas.width=Math.round(w*px)
    canvas.height=Math.round(h*px)
    gl.viewport(0,0,canvas.width,canvas.height)
    draw()
  }
  new ResizeObserver(resize).observe(canvas)
  const full=get('full'),stage=canvas.parentElement
  if(document.fullscreenEnabled){
    full.hidden=false
    const updateFull=()=>{
      const on=document.fullscreenElement===stage
      full.textContent=on?(de?'Vollbild beenden':'Exit full screen'):(de?'Vollbild':'Full screen')
    }
    updateFull()
    document.addEventListener('fullscreenchange',updateFull)
    full.onclick=async()=>{
      try{
        if(document.fullscreenElement===stage)await document.exitFullscreen()
        else await stage.requestFullscreen()
        canvas.focus({preventScroll:true})
      }catch{
        full.hidden=!document.fullscreenElement
      }
    }
  }
  function changeZoom(factor,focus=.36){
    const prev=zoom
    zoom=clamp(zoom*factor,1,7)
    center=zoom===1?91:clamp(center+(1-prev/zoom)*(1-2*focus)/scale,5,176)
    draw()
  }
  function preset(a,b,z,c){yaw=a;pitch=b;zoom=z;center=c;draw()}
  get('front').onclick=()=>preset(0,0,1,91)
  get('back').onclick=()=>preset(Math.PI,0,1,91)
  get('reset').onclick=()=>preset(.3,.04,1,91)
  get('face').onclick=()=>preset(.24,0,4.7,164)
  get('torso').onclick=()=>preset(yaw,0,2.4,119)
  get('legs').onclick=()=>preset(yaw,0,1.86,47)
  get('minus').onclick=()=>changeZoom(1/1.35)
  get('plus').onclick=()=>changeZoom(1.35)
  if(matchMedia('(pointer:coarse)').matches)get('hint').textContent=de?
    'Wische zum Drehen. Zoome mit zwei Fingern oder mit + und −. In der Nahansicht kannst du das Modell nach oben und unten schieben.':
    'Swipe to rotate. Pinch or use + and − to zoom. When zoomed in, swipe up or down to move the model.'
  canvas.onwheel=e=>{
    e.preventDefault()
    changeZoom(Math.exp(clamp(-e.deltaY*.0018,-.4,.4)),e.offsetY/canvas.clientHeight)
  }
  canvas.onkeydown=e=>{
    const action={ArrowLeft:()=>yaw-=.18,ArrowRight:()=>yaw+=.18,ArrowUp:()=>pitch+=.1,ArrowDown:()=>pitch-=.1,Home:get('reset').onclick,'+':get('plus').onclick,'-':get('minus').onclick}[e.key]
    if(action){e.preventDefault();action();pitch=clamp(pitch,-1.3,1.3);draw()}
  }
  const pointers=new Map()
  let drag,frame
  function drawDrag(){
    frame=null
    draw()
  }
  function pinch(a,b){
    return {
      span:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y)),
      y:(a.y+b.y)/2
    }
  }
  function startDrag(){
    const [a,b]=pointers.values()
    if(!a){drag=null;return}
    // A second finger can land or lift before the pending zoom has drawn.
    if(frame){cancelAnimationFrame(frame);drawDrag()}
    drag=b?{...pinch(a,b),zoom,center,scale,top:canvas.getBoundingClientRect().top}
          :{...a,yaw,pitch,center}
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||pointers.size>=2||(!pointers.size&&!e.isPrimary))return
    if(pointers.size&&(e.pointerType!=='touch'||pointers.values().next().value.type!=='touch'))return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType})
    startDrag()
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointers.delete(e.pointerId))startDrag()
  }
  canvas.onpointermove=e=>{
    const point=pointers.get(e.pointerId)
    if(!point||!canvas.hasPointerCapture(e.pointerId))return
    point.x=e.clientX
    point.y=e.clientY
    const height=canvas.clientHeight
    if(pointers.size===2){
      // Keep the armor under the midpoint of the two fingers as they move.
      const {span,y}=pinch(...pointers.values())
      zoom=clamp(drag.zoom*span/drag.span,1,7)
      const origin=1-2*(drag.y-drag.top)/height
      const target=1-2*(y-drag.top)/height
      center=zoom===1?91:clamp(drag.center+(origin-target*drag.zoom/zoom)/drag.scale,4,180)
    }else{
      yaw=drag.yaw+(point.x-drag.x)*.009
      if(e.shiftKey||(e.pointerType==='touch'&&zoom>1))center=clamp(drag.center+2*(point.y-drag.y)/(scale*height),4,180)
      else pitch=clamp(drag.pitch+(point.y-drag.y)*.007,-1.32,1.32)
    }
    if(!frame)frame=requestAnimationFrame(drawDrag)
  }
  resize()
  await GuardParts.init(de,()=>refresh())
  await Weapons.init(de,()=>refresh(true))
  get('weapons').addEventListener('weapons-reverted',()=>GuardParts.update(choice.value,false))
  choice.onchange=stance.onchange=()=>refresh()
  get('try-upgrades').onclick=async()=>{
    choice.value='guard'
    if(await refresh())get('guard-parts').querySelector('select').focus()
  }
  register?.(async ({key,picks},other=null)=>{
    if(choice.disabled||!Array.from(choice.options).some(opt=>opt.value===key))return false
    const restore=GuardParts.apply(key,picks)
    choice.value=key
    if(await refresh(false,other))return true
    restore()
    GuardParts.update(choice.value,false)
    return false
  },value=>{
    divider=clamp(value,0,1)
    if(reference)draw()
  })
  return refresh()
}
