'use strict'
window.HeroLighting=(()=>{
  const vertex=`#version 300 es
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
    uniform bool depthOnly;
    uniform vec3 lightDir;
    uniform highp int mode;
    out vec4 sunP;
    out vec3 stagePosition;
    out vec3 cameraP;
    out vec4 t;
    out vec2 tc;
    uniform bool floorPass;
    void lightSpace(vec3 axis){
      vec3 sun=lightDir;
      vec3 hor=normalize(cross(vec3(0.,1.,0.),sun));
      vec3 vert=cross(sun,hor);
      stagePosition=axis;
      if(mode==2){
        // Perspective shadows from the torch, with near/far planes at 42 and 420 cm.
        vec3 offset=axis-(sun*165.+vec3(0.,36.,0.));
        float distanceToLight=-dot(offset,sun);
        sunP=vec4(dot(offset,hor)*.85,dot(offset,vert)*.85,
                  (11.*distanceToLight-840.)/9.,distanceToLight);
      }else{
        sunP=vec4(dot(axis,hor)/151.,dot(axis,vert)/151.,-dot(axis,sun)/206.,1.);
      }
      if(depthOnly)gl_Position=sunP;
    }
    void main(){
      float a=view.x, b=view.y;
      if(floorPass){
        // A transparent receiver just below the soles, with no visible plane edge.
        vec2 ground=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*128.;
        vec3 upAxis=vec3(0.,cos(b),sin(b));
        vec3 floorOffset=vec3(ground.x,-sin(b)*ground.y,cos(b)*ground.y);
        lightSpace(floorOffset-91.45*upAxis);
        vec3 pos=floorOffset-(view.w+.45)*upAxis;
        float w=1.-pos.z/560.;
        gl_Position=vec4(pos.x*view.z/aspect,pos.y*view.z-drop*w,0.,w);
        tc=ground;
        return;
      }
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
      cameraP=vec3(dot(right,p),dot(up,p),depth);
      vec3 obj=(placement*vec4(position,1.)).xyz-vec3(0.,6.,91.);
      vec3 axis=vec3(dot(right,obj),dot(up,obj),dot(aim,obj)*cos(b)+obj.z*sin(b));
      lightSpace(axis);
      n=camera*normal.xyz;
      t=vec4(camera*tangent,normal.w);
      tc=uv;
    }`
  const fragment=`#version 300 es
    precision highp float;
    in vec3 n;
    in vec4 t;
    in vec2 tc;
    uniform highp sampler2D diffuse,normalMap,surfaceMap,detailMap,scatteringMap;
    uniform bool hasNormal,hasSurface,hasDetail,hasScattering;
    uniform int part;
    uniform bool depthOnly;
    uniform highp samplerCube radiance,irradiance;
    uniform highp int mode;
    uniform vec3 lightDir,ambientTint,reflectionTint,mainLight,edgeLight,groundTint;
    uniform float exposure,sourceSize,maxMip,penumbra;
    uniform vec2 angle;
    in vec3 stagePosition;
    vec3 toRig(vec3 d){
      return vec3(angle.x*d.x-angle.y*d.z,d.y,angle.y*d.x+angle.x*d.z);
    }
    vec3 fromRig(vec3 d){
      return vec3(angle.x*d.x+angle.y*d.z,d.y,-angle.y*d.x+angle.x*d.z);
    }
    uniform highp sampler2D sunDepth;
    in vec4 sunP;
    in vec3 cameraP;
    float selfShadow(float facing) {
      if(sunP.w<=0.||any(greaterThan(abs(sunP.xyz),vec3(.99*sunP.w))))return 1.;
      vec3 uv=sunP.xyz/sunP.w*.5+.5;
      float shade=0.;
      float bias=.00056+.0024*(1.-max(0.,facing));
      if(mode==2)bias*=min(3.,22300./(sunP.w*sunP.w));
      for(int i=0;i<16;i++){
        float f=float(i)+.5;
        vec2 disk=vec2(cos(2.4*f),sin(2.4*f))*sqrt(f/16.);
        float d=texture(sunDepth,uv.xy+disk*penumbra).r;
        shade+=smoothstep(-.00065,.00065,d-uv.z+bias);
      }
      return shade/16.;
    }
    vec3 studio(vec3 r,float rough){
      float smear=rough*rough;
      float top=smoothstep(-.12-smear,.22+smear,r.y);
      vec3 env=mix(vec3(.105,.103,.105),vec3(.46,.51,.56),top);
      float soft=.025+.48*smear;
      float window=(1.-smoothstep(.0,soft,abs(r.x+.55)-.23))*
        smoothstep(-.34-soft,.0,r.y)*(1.-smoothstep(.53,.69+soft,r.y));
      float side=(1.-smoothstep(0.,soft,abs(r.x-.88)-.05))*smoothstep(-.7,.45,r.y);
      env+=vec3(1.,.945,.84)*window*2.35/(1.+8.*smear);
      env+=vec3(.72,.80,.92)*side*1.72/(1.+8.*smear);
      return env;
    }
    vec3 specular(vec3 N,vec3 V,vec3 L,vec3 f0,float rough){
      vec3 H=normalize(V+L);
      float nv=max(.01,dot(N,V)),nl=max(0.,dot(N,L)),nh=max(0.,dot(N,H));
      float k=(rough+1.)*(rough+1.)*.125;
      float a2=rough*rough*rough*rough;
      float den=nh*nh*(a2-1.)+1.;
      vec3 f=f0+(1.-f0)*pow(1.-clamp(dot(V,H),0.,1.),5.);
      return f*.25*a2*nl/(den*den*mix(nv,1.,k)*mix(nl,1.,k));
    }
    uniform bool floorPass;
    out vec4 color;
    void main(){
      if(floorPass){
        float dist=length(tc);
        if(dist>=115.||sunP.w<=0.)discard;
        vec3 uv=sunP.xyz/sunP.w*.5+.5;
        float fade=1.-smoothstep(.41,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
        float size=.003+.00017*min(dist,86.);
        float shade=0.;
        for(int i=0;i<32;i++){
          float id=float(i)+.5;
          vec2 offset=vec2(cos(2.4*id),sin(2.4*id))*sqrt(id/32.);
          float depth=texture(sunDepth,uv.xy+size*offset).r;
          shade+=smoothstep(.0,.004,uv.z-depth);
        }
        float opacity=mode==1?.36:.58;
        float amount=shade/32.*fade*(1.-smoothstep(27.,115.,dist));
        color=vec4(.023,.018,.016,amount*opacity);
        return;
      }
      float alpha=1.;
      bool hair=part==5||part==6;
      vec4 tex=texture(diffuse,tc,hair?-.8:-.35);
      vec3 base=tex.rgb;
      vec3 N=normalize(n);
      if(part==10||part==11){
        if(tex.a<.1)discard;
        alpha=smoothstep(.12,.78,tex.a);
      }
      if(depthOnly){
        if(hair && tex.g<.44)discard;
        color=vec4(1.);
        return;
      }
      if(hasNormal){
        vec3 T=normalize(t.xyz-N*dot(N,t.xyz));
        vec3 B=cross(N,T)*sign(t.w);
        vec2 xy=texture(normalMap,tc,-.25).rg*2.-1.;
        if(hasDetail){
          float scale=part==4?12.:13.;
          xy+=(texture(detailMap,tc*scale).rg*2.-1.)*(part==4?.16:.20);
        }
        float z=sqrt(max(.015,1.-dot(xy,xy)));
        N=normalize(T*xy.x+B*xy.y+N*z);
      }
      vec3 surface=hasSurface?texture(surfaceMap,tc,-.25).rgb:vec3(0.,.58,1.);
      float metal=surface.r, rough=clamp(surface.g,.18,1.);
      float ao=mix(1.,surface.b,.72);
      if(part==0){
        vec2 st=(tc-vec2(.5))/.4;
        vec4 mask=texture(detailMap,clamp(st+.5,vec2(.002),vec2(.998)));
        vec3 iris=mix(vec3(.47,.44,.32),vec3(.28,.31,.31),mask.r);
        iris*=(.24+mask.b+.56*mask.g)*(1.-.72*smoothstep(.67,.97,mask.r));
        iris=mix(vec3(.024,.017,.013),iris,mask.a);
        base=mix(iris,base*vec3(.78,.74,.72),smoothstep(.44,.49,length(st)));
        float x=tc.x-.5;
        float upper=smoothstep(.0,.082,tc.y-.410-1.26*x*x);
        float lower=smoothstep(.0,.045,.617-.794*x*x-tc.y);
        ao*=mix(.60,1.,upper)*mix(.82,1.,lower);
        base*=mix(vec3(1.0,.83,.80),vec3(1.),1.-smoothstep(.19,.32,abs(x)));
        rough=.18;
      }
      if(hair){
        metal=0.;
        if(tex.g<.06)discard;
        alpha=smoothstep(.07,.88,tex.g);
        base=mix(vec3(.075,.049,.034),vec3(.32,.213,.124),tex.r);
        base*=part==5?.80:.78;
        N=faceforward(N,vec3(0.,0.,-1.),N);
        rough=part==5?.38:.316;
      }
      if(part==4)base*=vec3(.99,.94,.91);
      if(part==11){
        N=faceforward(N,vec3(0.,0.,-1.),N);
        ao=mix(.72,1.,ao);
      }
      // Lighting is evaluated in camera space. The environment is Z-up.
      vec3 V=normalize(vec3(0.,0.,560.)-cameraP);
      vec3 torch=lightDir*165.+vec3(0.,36.,0.)-stagePosition;
      vec3 L=mode==2?normalize(torch):lightDir;
      vec3 R=normalize(fromRig(vec3(.83,.57,-.62)));
      float nl=dot(N,L);
      float nv=clamp(dot(N,V),0.,1.);
      float occ=selfShadow(dot(normalize(n),L));
      bool skin=part==4 || (hasDetail&&part!=0);
      if(skin){
         metal=0.;
         rough=part==4?clamp(.17+.78*rough,.47,.74):max(.51,rough);
      }
      vec3 pigment=pow(max(base,vec3(.001)),vec3(2.2));
      vec3 diffuseEnv=texture(irradiance,toRig(N).xzy).rgb*ambientTint;
      vec3 ambient=diffuseEnv+groundTint*(.65-.35*N.y);
      float key=max(0.,nl);
      float back=max(0.,dot(N,R));
      vec3 lamp=mainLight;
      // The torch loses intensity toward the feet and the far side of the body.
      if(mode==2)lamp*=clamp(27225./dot(torch,torch),.26,2.);
      vec3 light=ambient*ao+edgeLight*back;
      if(skin){
        float scatter=hasScattering?texture(scatteringMap,tc).r:.55;
        float soft=max(0.,(dot(mix(N,normalize(n),.38),L)+.40)/1.4);
        soft=mix(key,soft,.22+.78*scatter);
        vec3 wrap=mix(vec3(key),vec3(soft),vec3(.78,.45,.32));
        light+=lamp*wrap*mix(vec3(.19,.084,.045),vec3(1.),occ);
        light+=vec3(.05,.046,.043)*(.28+.72*nv);
      }else light+=lamp*key*occ;

      float dielectric=hair?.001+.0035*surface.r:(skin?.017:.023);
      vec3 f=mix(vec3(dielectric),pigment,metal);
      float r=clamp(rough,.33,.94);
      vec3 refl=toRig(reflect(-V,N));
      vec3 env=textureLod(radiance,refl.xzy,r*maxMip).rgb*reflectionTint;
      if(mode==3)env=mix(env,studio(refl,r),.72);
      vec3 direct=specular(N,V,L,f,max(r,sourceSize))*lamp*occ*(1.-.31*metal);
      vec3 rimLight=specular(N,V,R,f,max(r,.51))*edgeLight;
      vec3 col=pigment*light*(1.-.83*metal);
      col+=ao*(direct+rimLight);
      vec3 fresnel=f+(max(vec3(1.-r),f)-f)*pow(1.-nv,5.);
      col+=env*fresnel*mix(.17,1.15,metal)*ao*(.58+.42*occ);

      if(part==0){
        // The wet corneal reflection follows the light and the eye surface.
        // The iris texture remains attached to the eyeball when the view changes.
        vec3 catchDir=normalize(vec3(L.x*.68,L.y*.39,L.z+.53));
        vec3 halfDir=normalize(catchDir+V);
        float glint=clamp(dot(N,halfDir),0.,1.);
        float softness=mode==1?240.:mode==2?525.:435.;
        float specSpot=pow(glint,softness)+.09*pow(glint,105.);
        vec3 cornea=textureLod(radiance,refl.xzy,.085*maxMip).rgb*reflectionTint;
        col=pigment*(light*.74+vec3(.155,.158,.17))*ao;
        col+=ao*(cornea*.020+lamp*specSpot*(.60+.56*occ)*smoothstep(-.2,.3,L.z));
      }
      col*=mix(.67,1.,ao)*exposure;
      col=col*(1.+col*.28)/(1.+col*.92);
      color=vec4(pow(max(col,vec3(0.)),vec3(1./2.2)),alpha);
    }`

  const setups={
    daylight:{
      title:['Daylight','Tageslicht'], map:'outdoor', key:[-.67,.87,.79],
      lamp:[1.86,1.63,1.39], edge:[.31,.37,.45], sky:[1.73,1.89,2.1], ground:[.146,.116,.085],
      reflections:[3.48,3.54,3.6], size:.36, blur:.0021
    },
    overcast:{
      title:['Overcast','Bewölkt'], map:'cloud', key:[-.26,.91,.57],
      lamp:[.66,.68,.71], edge:[.25,.285,.32], sky:[4.65,3.85,3.74], ground:[.23,.212,.193],
      reflections:[5.,4.05,3.86], size:.64, blur:.006
    },
    torchlight:{
      title:['Torchlight','Fackellicht'], map:'interior', key:[-.82,.13,.8],
      lamp:[2.24,1.07,.42], edge:[.29,.43,.69], sky:[3.7,3.66,3.92], ground:[.096,.055,.036],
      reflections:[7.4,7.3,7.1], size:.4, blur:.003
    },
    studio:{
      title:['Studio','Studio'], map:'camp', key:[-.69,.88,.72],
      lamp:[1.48,1.34,1.17], edge:[.44,.49,.59], sky:[.66,.82,1.06], ground:[.03,.026,.025],
      reflections:[1.4,1.63,1.92], size:.37, blur:.003
    }
  }

  function upload(gl,data){
    const [side,count]=new Uint32Array(data,0,2)
    if(![16,32,128].includes(side)||side!==(1<<(count-1)))throw Error('Lighting map size')
    const bytes=8+6*8*((4*side*side-1)/3+64)
    if(data.byteLength!==bytes)throw Error('Lighting map length')
    let cursor=8
    function cube(size,levels,unit){
      const texture=gl.createTexture(),target=gl.TEXTURE_CUBE_MAP
      gl.activeTexture(gl.TEXTURE0+unit)
      gl.bindTexture(target,texture)
      gl.texStorage2D(target,levels,gl.RGBA16F,size,size)
      for(let m=0;m<levels;m++,size>>=1){
        for(let face=0;face<6;face++){
          const pixels=new Uint16Array(data,cursor,4*size*size)
          gl.texSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+face,m,0,0,size,size,gl.RGBA,gl.HALF_FLOAT,pixels)
          cursor+=pixels.byteLength
        }
      }
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,levels===1?gl.LINEAR:gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(target,axis,gl.CLAMP_TO_EDGE)
      return texture
    }
    const radiance=cube(side,count,6),irradiance=cube(8,1,7)
    gl.activeTexture(gl.TEXTURE0)
    if(gl.getError()!==gl.NO_ERROR){
      gl.deleteTexture(radiance)
      gl.deleteTexture(irradiance)
      throw Error('HDR cubemap upload')
    }
    return {radiance,irradiance,maxMip:count-1}
  }

  async function init(gl,program,read,draw,de){
    const u=name=>gl.getUniformLocation(program,name)
    const uniforms={}
    for(const key of ['depthOnly','maxMip','mode','sourceSize','penumbra','lightDir','mainLight','edgeLight','ambientTint','groundTint','reflectionTint','angle','exposure']){
      uniforms[key]=u(key)
    }
    const floorPass=u('floorPass')
    const mapSize=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE))
    // Each outfit casts its own shadow. Moving the comparison line only
    // changes the visible pixels and can reuse both light-space depth maps.
    function shadowBuffer(){
      const sunDepth=gl.createTexture(),lightFbo=gl.createFramebuffer()
      gl.activeTexture(gl.TEXTURE5)
      gl.bindTexture(gl.TEXTURE_2D,sunDepth)
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,mapSize,mapSize)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER,lightFbo)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sunDepth,0)
      gl.drawBuffers([gl.NONE])
      gl.readBuffer(gl.NONE)
      const complete=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE
      gl.bindFramebuffer(gl.FRAMEBUFFER,null)
      gl.activeTexture(gl.TEXTURE0)
      if(!complete){
        gl.deleteFramebuffer(lightFbo)
        gl.deleteTexture(sunDepth)
        throw Error('Shadow buffer')
      }
      return {sunDepth,lightFbo}
    }
    const shadows=[shadowBuffer()]
    for(const [name,unit] of [['sunDepth',5],['radiance',6],['irradiance',7]])gl.uniform1i(u(name),unit)

    const stage=document.querySelector('.stage')
    const bar=document.createElement('div')
    const t=(en,ger)=>de?ger:en
    bar.id='lighting'
    bar.setAttribute('role','group')
    bar.setAttribute('aria-label',t('Lighting','Beleuchtung'))
    const selector=document.createElement('select')
    selector.id='light'
    selector.setAttribute('aria-label',bar.getAttribute('aria-label'))
    for(const [name,preset] of Object.entries(setups))selector.add(new Option(preset.title[+de],name))
    bar.append(selector)
    const url=new URL(location.href)
    const query=url.searchParams
    const saved=()=>{
      try{return JSON.parse(localStorage.getItem('g1r-preview-light')||'{}')||{}}
      catch{return {}}
    }
    const preferences=query.has('light')?{}:saved()
    const requested=query.get('light')||preferences.light
    selector.value=Object.hasOwn(setups,requested)?requested:'daylight'
    function slider(id,name,limit,step){
      const label=document.createElement('label')
      const input=document.createElement('input')
      input.id=id
      input.type='range'
      input.min=-limit
      input.max=limit
      input.step=step
      input.value=Number(query.get(id)??preferences[id])||0
      label.append(name,input)
      bar.append(label)
      return input
    }
    const turn=slider('angle',t('Light angle','Lichtwinkel'),180,1)
    const exposure=slider('ev',t('Exposure','Belichtung'),1.5,.1)
    const defaults=document.createElement('button')
    defaults.type='button'
    defaults.id='reset-light'
    defaults.textContent='↺'
    defaults.title=t('Reset light angle and exposure','Lichtwinkel und Belichtung zurücksetzen')
    defaults.setAttribute('aria-label',defaults.title)
    bar.append(defaults)
    const message=document.createElement('div')
    message.id='lighting-status'
    message.setAttribute('role','status')
    stage.append(bar,message)
    const cache=new Map()
    let active,env,version=0,frame=0
    function save(){
      const link=new URL(location.href)
      const data={light:active,angle:turn.value,ev:exposure.value}
      for(const [key,value] of Object.entries(data)){
        if(value==='0')link.searchParams.delete(key)
        else link.searchParams.set(key,value)
      }
      if(location.href!==link.href)history.replaceState(history.state,'',link)
      try{localStorage.setItem('g1r-preview-light',JSON.stringify(data))}catch{}
    }
    function update(){
      turn.title=turn.value+'°'
      exposure.title=(+exposure.value>0?'+':'')+exposure.value+' EV'
      turn.setAttribute('aria-valuetext',turn.title)
      exposure.setAttribute('aria-valuetext',exposure.title)
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})
    }
    function load(name){
      if(!cache.has(name)){
        cache.set(name,read('environment/'+name).then(data=>upload(gl,data)).catch(error=>{
          cache.delete(name)
          throw error
        }))
      }
      return cache.get(name)
    }
    function invalidate(){
      for(const shadow of shadows)shadow.yaw=undefined
    }
    function compare(enabled){
      if(enabled&&shadows.length===1)shadows.push(shadowBuffer())
      if(!enabled&&shadows.length>1){
        const {lightFbo,sunDepth}=shadows.pop()
        gl.deleteFramebuffer(lightFbo)
        gl.deleteTexture(sunDepth)
      }
    }
    async function apply(){
      const id=++version,desired=selector.value
      message.textContent=''
      const pending=setTimeout(()=>{if(id===version)message.textContent=t('Preparing light…','Licht wird vorbereitet…')},220)
      try{
        const result=await load(setups[desired].map)
        if(id!==version)return
        env=result
        active=desired
        stage.dataset.light=active
        message.textContent=''
        invalidate()
        update()
        save()
      }catch(error){
        if(id!==version)return
        if(!active)throw error
        selector.value=active
        message.textContent=t('Could not load this light.','Beleuchtung nicht verfügbar.')
        console.warn(error)
      }finally{clearTimeout(pending)}
    }
    selector.disabled=turn.disabled=exposure.disabled=defaults.disabled=true
    await apply()
    selector.onchange=()=>apply()
    for(const input of [turn,exposure]){
      input.oninput=update
      input.onchange=save
    }
    defaults.onclick=()=>{turn.value=exposure.value=0;update();save()}
    selector.disabled=turn.disabled=exposure.disabled=defaults.disabled=false

    function prepare(scene,yaw,pitch,center,side=0){
      const shadow=shadows[side]
      const {lightFbo,sunDepth}=shadow
      const p=setups[active]
      const az=+turn.value*Math.PI/180
      const c=Math.cos(az),s=Math.sin(az)
      const [x,y,z]=p.key,mag=Math.hypot(x,y,z)
      gl.uniform2f(uniforms.angle,c,s)
      gl.uniform3f(uniforms.lightDir,(c*x+s*z)/mag,y/mag,(c*z-s*x)/mag)
      if(az!==shadow.angle||shadow.yaw===undefined){
        stage.style.setProperty('--light-x',(50+46*(c*x+s*z)/mag).toFixed(1)+'%')
      }
      gl.uniform1i(uniforms.mode,Object.keys(setups).indexOf(active))
      gl.uniform1f(uniforms.exposure,2**Number(exposure.value))
      gl.uniform1f(uniforms.sourceSize,p.size)
      gl.uniform1f(uniforms.penumbra,p.blur)
      gl.uniform1f(uniforms.maxMip,env.maxMip)
      gl.uniform3fv(uniforms.mainLight,p.lamp)
      gl.uniform3fv(uniforms.edgeLight,p.edge)
      gl.uniform3fv(uniforms.ambientTint,p.sky)
      gl.uniform3fv(uniforms.reflectionTint,p.reflections)
      gl.uniform3fv(uniforms.groundTint,p.ground)
      gl.activeTexture(gl.TEXTURE6)
      gl.bindTexture(gl.TEXTURE_CUBE_MAP,env.radiance)
      gl.activeTexture(gl.TEXTURE7)
      gl.bindTexture(gl.TEXTURE_CUBE_MAP,env.irradiance)
      // Zoom, framing, and exposure leave the light-space depth unchanged.
      if(yaw!==shadow.yaw||pitch!==shadow.pitch||az!==shadow.angle){
        if(shadows.length>1)gl.disable(gl.SCISSOR_TEST)
        gl.uniform1i(uniforms.depthOnly,1)
        gl.activeTexture(gl.TEXTURE5)
        gl.bindTexture(gl.TEXTURE_2D,null)
        gl.bindFramebuffer(gl.FRAMEBUFFER,lightFbo)
        gl.viewport(0,0,mapSize,mapSize)
        gl.clear(gl.DEPTH_BUFFER_BIT)
        scene()
        gl.bindFramebuffer(gl.FRAMEBUFFER,null)
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight)
        gl.uniform1i(uniforms.depthOnly,0)
        if(shadows.length>1)gl.enable(gl.SCISSOR_TEST)
        shadow.angle=az
        shadow.yaw=yaw
        shadow.pitch=pitch
      }
      gl.activeTexture(gl.TEXTURE5)
      gl.bindTexture(gl.TEXTURE_2D,sunDepth)
      if(center<109&&pitch>-.13){
        gl.bindVertexArray(null)
        gl.uniform1i(floorPass,1)
        gl.depthMask(false)
        gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
        gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        gl.depthMask(true)
        gl.uniform1i(floorPass,0)
      }
    }
    return {prepare,invalidate,compare}
  }
  return {vertex,fragment,init}
})()
