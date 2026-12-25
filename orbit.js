// Home scene. A separate context lets the curtain and seated character
// renderer change resolution without disturbing the depth buffer here.
const orbit=(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a),tau=Math.PI*2
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let render,space,cam,giant,earth,moon,rings,star,sun,rocks
 let width=0,height=0,elapsed=0,compact=false,aspect=1,ready=false
 const focus=new T.Vector2(),pointer=new T.Vector2()
 const fleet=[],comets=[],clock={value:0},light=V(-.75,.64,-.21).normalize()
 let seed=39039
 function rand(){seed=Math.imul(1664525,seed)+1013904223>>>0;return seed/4294967296}
 function center(){pointer.set(0,0)}
 window.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||i>=0)return
  pointer.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
 },{passive:true})
 document.documentElement.addEventListener('pointerleave',center)
 window.addEventListener('blur',center)
 function mesh(parent,g,m,x=0,y=0,z=0){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o
 }
 function group(parent){const o=new T.Group();parent.add(o);return o}
 const noise=`
 float hash(vec3 p){
  p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
 }
 float n(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec3 a=vec3(1.,0.,0.),b=a.yxz,d=a.yzx;
  return mix(mix(mix(hash(i),hash(i+a),f.x),mix(hash(i+b),hash(i+a+b),f.x),f.y),
   mix(mix(hash(i+d),hash(i+a+d),f.x),mix(hash(i+b+d),hash(i+a+b+d),f.x),f.y),f.z);
 }
 float fb(vec3 p){
  float val=0.,k=.5;
  for(int j=0;j<6;j++){val+=n(p)*k;p=p.zxy*2.04+7.37;k*=.5;}
  return val;
 }
 float belt(float r){
  float q=.48+.22*sin(159.*r)+.12*sin(524.*r)+.14*sin(70.*r)+.08*sin(980.*r);
  return (smoothstep(1.17,1.3,r)*.45+smoothstep(1.38,1.41,r)*.5)
   *(1.-smoothstep(2.16,2.2,r))*(1.-.94*smoothstep(1.765,1.78,r)*(1.-smoothstep(1.83,1.845,r)))
   *(1.-.82*smoothstep(2.038,2.048,r)*(1.-smoothstep(2.06,2.068,r)))*(.48+q*.56);
 }
 `
 const vertex=`varying vec3 localPos,worldPos,norm;
 void main(){
  localPos=position;worldPos=(modelMatrix*vec4(position,1.)).xyz;
  norm=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(worldPos,1.);
 }`
 const axis=V(),centerPlanet=V()
 function material(fragment,options={}){
  return new T.ShaderMaterial({vertexShader:vertex,uniforms:{t:clock,sunDir:{value:light},axis:{value:axis},origin:{value:centerPlanet}},
   fragmentShader:`varying vec3 localPos,worldPos,norm; uniform float t;uniform vec3 sunDir,axis,origin;
   ${noise}
   void main(){${fragment}}`,...options})
 }

 // Realistic planetary shaders: atmospheric Rayleigh/Mie scattering, ocean specular glint,
 // cratered lunar regolith, and ring-shadow projection.
 function planet(kind){
  return mesh(space,new T.SphereGeometry(1,112,72),material(`
   vec3 p=normalize(localPos),N=normalize(norm),eye=normalize(cameraPosition-worldPos);
   float mu=max(0.,dot(N,eye)),day=dot(N,sunDir);
   float rim=pow(1.-mu,4.2);
   vec3 color;
   ${kind==='gas'?`
    vec3 q=p;
    vec2 storm=(q.xy-vec2(.24,-.255))*vec2(1.,2.25);
    float vortex=exp(-dot(storm,storm)*29.)*smoothstep(.2,.75,p.z);
    float a=vortex*4.6;
    q.xy=vec2(.24,-.255)+mat2(cos(a),sin(a),-sin(a),cos(a))*storm/vec2(1.,2.25);
    float curl=fb(q*6.2+vec3(0.,0.,t*.02));
    float l=q.y+.042*(curl-.5)+.011*sin(q.x*26.+curl*10.)*(.22+vortex);
    float grain=fb(vec3(q.x*11.,l*110.,q.z*11.)+curl*1.8);
    float band=.5+.22*sin(28.*l+1.4*curl)+.12*sin(64.*l+grain)+.34*(grain-.48);
    vec3 base=mix(vec3(.18,.24,.34),vec3(.84,.67,.48),smoothstep(.25,.66,band));
    base=mix(base,vec3(.95,.9,.81),smoothstep(.58,.82,band));
    base=mix(base,vec3(.76,.34,.14),vortex*.56);
    base*=.78+.34*grain+.06*sin(l*320.+grain*6.);
    float plane=-dot(N,axis)/dot(axis,sunDir);
    float shade=plane>0.?belt(length(N+sunDir*plane)):0.;
    float diffuse=pow(max(.0,day+.08),.6)*(1.-.84*shade);
    float ringBounce=max(0.,-day)*.08*(1.-abs(dot(N,axis)));
    color=base*(vec3(.05,.075,.14)+vec3(1.06,.92,.78)*diffuse+vec3(.32,.26,.22)*ringBounce);
    float mie=pow(max(0.,dot(-eye,sunDir)),5.)*rim;
    color+=vec3(.28,.56,.96)*rim*.38+vec3(1.,.78,.46)*(rim*max(0.,day)*.95+mie*.6);
   `:kind==='earth'?`
    float terrain=fb(p*17.);
    float land=smoothstep(.475,.51,terrain);
    vec3 sea=mix(vec3(.012,.065,.15),vec3(.14,.21,.19)*terrain,land);
    float mist=fb(p*52.+fb(p*9.)*2.+vec3(.007*t,0.,0.));
    float clouds=smoothstep(.45,.69,mist);
    float city=smoothstep(.58,.81,n(p*950.))*smoothstep(.46,.54,terrain)*(1.-clouds);
    vec3 H=normalize(sunDir+eye);
    float oceanSpec=pow(max(0.,dot(N,H)),64.)*(1.-land)*(1.-clouds)*.65;
    color=mix(sea,vec3(.82,.88,.96),clouds)*(.09+.68*max(0.,day))+vec3(1.,.9,.75)*oceanSpec;
    color+=vec3(1.,.52,.15)*city*(.55+.45*sin(terrain*77.));
    color+=vec3(.22,.54,1.)*rim*1.15+vec3(.7,.82,.96)*pow(1.-mu,10.);
   `:`
    float maria=fb(p*4.5);
    float craters=abs(n(p*28.)-.5)*2.;
    float micro=fb(p*65.);
    float albedo=mix(.48,.92,smoothstep(.35,.68,maria))*(.72+.28*craters)*(.82+.18*micro);
    color=vec3(.86,.83,.78)*albedo*(.04+1.95*max(0.,dot(N,sunDir)));
    color+=vec3(.35,.48,.72)*rim*.22;
   `}
   gl_FragColor=vec4(color,1.);
  `))
 }

 function halo(parent,r,color,intensity){
  const obj=mesh(parent,new T.PlaneGeometry(2*r,2*r),material(`
   float r=length(localPos.xy)/${Number(r).toFixed(5)};
   float a=pow(max(0.,1.-r),3.2)*.42+exp(-r*16.)*.9;
   gl_FragColor=vec4(vec3(${color})*${intensity.toFixed(3)},a);
  `,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  return obj
 }

 function sky(){
  mesh(space,new T.SphereGeometry(135,48,28),material(`
   vec3 p=normalize(localPos);
   float band=exp(-abs(p.y-.32*p.x-.16)*7.5);
   float dust=fb(p*7.5);
   float rift=smoothstep(.42,.66,fb(p*19.+dust*2.5));
   float v=fb(p*28.+dust*4.);
   vec3 coolCloud=vec3(.07,.19,.45),warmCore=vec3(.62,.31,.15),violet=vec3(.24,.12,.38);
   vec3 gas=mix(coolCloud,warmCore,smoothstep(.32,.72,dust));
   gas=mix(gas,violet,smoothstep(.5,.85,v)*.45);
   vec3 col=vec3(.004,.01,.028)+gas*(.08+band*.85)*pow(max(v-.2,0.),1.6)*1.5*(1.-rift*.42);
   gl_FragColor=vec4(col,1.);
  `,{side:T.BackSide,depthWrite:false}))

  const xyz=[],colors=[]
  const temps=[[1,.95,.88],[.78,.88,1],[1,.82,.6],[.95,.97,1],[1,.72,.48]]
  for(let k=0;k<14000;k++){
   const z=24+rand()*76
   xyz.push((rand()-.5)*z*2.9,(rand()-.5)*z*1.47,-z)
   const mag=rand()**3.2*.9+.2
   const tCol=temps[Math.floor(rand()*temps.length)]
   colors.push(mag*tCol[0],mag*tCol[1],mag*tCol[2])
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  space.add(new T.Points(geo,new T.ShaderMaterial({uniforms:{t:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
   vertexShader:`uniform float t;varying vec3 tint;
   void main(){tint=color*(.84+.16*sin(position.y*788.+t*1.5));gl_PointSize=1.2+color.g*color.g*2.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 tint;void main(){vec2 uv=gl_PointCoord-.5;float d=length(uv);float core=1.-smoothstep(.08,.5,d);float cross=exp(-abs(uv.x)*18.)*exp(-abs(uv.y)*4.)+exp(-abs(uv.y)*18.)*exp(-abs(uv.x)*4.);gl_FragColor=vec4(tint,core+cross*.25*(tint.g));}` })))

  sun=group(space)
  halo(sun,3.15,'1.,.38,.095',1.35)
  halo(sun,.62,'1.,.86,.55',2.1)
  star=halo(sun,2.9,'1.,.68,.32',1.5);star.scale.y=.016
  mesh(sun,new T.SphereGeometry(.088,24,14),new T.MeshBasicMaterial({color:0xfff6e3}))
 }

 // Procedural PBR metallic hull plating texture for sleek sci-fi spacecraft
 function makeHullTex(){
  const c=document.createElement('canvas');c.width=c.height=256
  const q=c.getContext('2d')
  q.fillStyle='#cdd4df';q.fillRect(0,0,256,256)
  q.strokeStyle='#475569';q.lineWidth=2
  for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=64){
   q.strokeRect(x,y,64,32)
   q.fillStyle=rand()<.5?'#ffffff16':'#00000018'
   q.fillRect(x+2,y+2,60,28)
  }
  for(let k=0;k<1800;k++){q.fillStyle=rand()<.5?'#00000012':'#ffffff12';q.fillRect(rand()*256,rand()*256,2,2)}
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2)
  return t
 }

 // Smooth 18-sided sculpted sci-fi starfighters with metallic hull plating, glass cockpit & ion thrusters
 function buildCraft(){
  const xyz=[],rgb=[],uvs=[]
  function tri(a,b,c,tone,uA=[0,0],uB=[1,0],uC=[0,1]){
   const col=new T.Color(tone)
   xyz.push(...a,...b,...c);uvs.push(...uA,...uB,...uC)
   for(let i=0;i<3;i++)rgb.push(col.r,col.g,col.b)
  }
  function hull(sections,paint,z=0,y=0){
   let prev
   const N=18
   for(let sIdx=0;sIdx<sections.length;sIdx++){
    const [x,depth,height,rise=0]=sections[sIdx]
    const points=[]
    for(let k=0;k<N;k++){
     const a=tau*(k+.5)/N
     points.push([x,y+rise+height*Math.cos(a),z+depth*Math.sin(a)])
    }
    if(prev)for(let k=0;k<N;k++){
     const next=(k+1)%N,col=paint[k%paint.length]
     const u0=k/N,u1=(k+1)/N,v0=(sIdx-1)/(sections.length-1),v1=sIdx/(sections.length-1)
     tri(prev[k],points[k],prev[next],col,[u0,v0],[u0,v1],[u1,v0])
     tri(points[k],points[next],prev[next],col,[u0,v1],[u1,v1],[u1,v0])
    }
    prev=points
   }
  }
  const white=0xd9dee8,metal=0x526075,dark=0x161f2e,orange=0xe76a22
  hull([[-.88,0,0],[-.84,.18,.13],[-.52,.24,.185],[.34,.165,.128],[1.14,.024,.028,.012],[1.18,0,0,.012]],[white,white,metal,dark,metal,metal,dark,white,white])
  for(const s of [-1,1]){
   const wing=(x,z,dx,dz,color)=>{
    const a=[x,.02,s*z],b=[x+dx,.026,s*z],c=[x-.66+dz,.095,s*.82],d=[x-.5+dz,.092,s*.82]
    tri(a,b,c,color,[0,0],[1,0],[0,1]);tri(c,b,d,color,[0,1],[1,0],[1,1])
    tri(a,c,[x,-.05,s*z],metal,[0,0],[1,0],[.5,1])
   }
   wing(-.28,.12,.6,0,white);wing(-.21,.122,.075,.024,orange)
   hull([[-1.02,0,0],[-1,.115,.108],[-.7,.142,.138],[-.4,.145,.14],[.04,.087,.085],[.42,0,0]],[white,metal,metal,dark],.31*s)
   hull([[-.64,.15,.144],[-.56,.151,.15]],[orange],.31*s)
   hull([[-1.08,.092,.09],[-.95,.12,.114]],[metal,dark],.31*s)
   tri([-.84,.065,.34*s],[-.42,.07,.33*s],[-.94,.345,.47*s],metal,[0,0],[1,0],[.5,1])
   tri([-.94,.345,.47*s],[-.8,.264,.423*s],[-.85,.115,.37*s],orange,[0,0],[1,0],[.5,1])
   for(let k=0;k<6;k++){
    const x=-.51+k*.075
    tri([x,.145,s*.08],[x+.042,.154,s*.08],[x-.038,.076,s*.274],k%2?metal:dark)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals()
  const hullTex=makeHullTex()
  const hullMat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,map:hullTex,bumpMap:hullTex,bumpScale:.004,roughness:.3,metalness:.65})
  const model=new T.Mesh(g,hullMat)

  // Separate reflective tinted glass cockpit canopy
  const canopyGeo=new T.SphereGeometry(1,20,14,0,tau,0,Math.PI*.55)
  const canopyMat=new T.MeshStandardMaterial({color:0x10283d,metalness:.92,roughness:.08})
  const canopy=mesh(model,canopyGeo,canopyMat,.08,.115,0)
  canopy.scale.set(.34,.11,.105)

  const engines=group(model)
  for(const side of [-1,1]){
   const z=side*.31
   const nozzle=mesh(model,new T.SphereGeometry(.084,16,12),new T.MeshBasicMaterial({color:0xcffafe}),-1.08,0,z)
   nozzle.scale.x=.38
   const flare=halo(engines,.44,'0.14,.65,1.',2.7)
   flare.position.set(-1.14,0,z);flare.rotation.y=-.61
   const jet=mesh(engines,new T.ConeGeometry(.082,.9,14,1,true),material(`
    float f=smoothstep(0.,.9,localPos.y);
    gl_FragColor=vec4(.16,.66,1.,.52*(1.-f)*(1.-f));`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}),-1.085,0,z)
   jet.rotation.z=Math.PI/2;jet.geometry.translate(0,.45,0)
   mesh(model,new T.SphereGeometry(.016,8,6),new T.MeshBasicMaterial({color:side>0?0xff582a:0x6ffff5}),-.845,.1,.81*side)
  }
  return model
 }

 function init(){
  ready=true
  const canvas=document.createElement('canvas')
  if(!canvas.getContext('webgl2',{alpha:false,antialias:true}))return
  render=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  if(T.ACESFilmicToneMapping){render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.08}
  scene.appendChild(canvas);canvas.setAttribute('aria-hidden','true')
  space=new T.Scene();cam=new T.PerspectiveCamera(45,1,.05,180)
  sky()
  giant=planet('gas');earth=planet('earth');moon=planet('moon')
  giant.rotation.order='ZXY';giant.rotation.z=.34;giant.rotation.x=.23
  rings=mesh(space,new T.RingGeometry(1.16,2.2,320),material(`
   vec3 dir=normalize(worldPos-origin);
   float r=length(localPos.xy);
   float shade=mix(1.,smoothstep(.96,1.04,length(cross(dir,sunDir))*r),step(dot(dir,sunDir),0.));
   float grain=n(normalize(localPos)*830.+r*14.);
   vec3 ice=mix(vec3(.52,.33,.21),vec3(1.,.86,.66),.38+.3*sin(r*64.)+.32*grain);
   gl_FragColor=vec4(ice*(.15+.92*shade),belt(r));
  `,{transparent:true,side:T.DoubleSide,depthWrite:false}))
  space.add(new T.HemisphereLight(0xe5f3ff,0x647496,1.42))
  const key=new T.DirectionalLight(0xffd9a7,3.4);key.position.set(-5,7,1);space.add(key)
  const edge=new T.DirectionalLight(0x99caff,2.3);edge.position.set(2,3,-4);space.add(edge)
  const model=buildCraft()
  for(let k=0;k<5;k++){const ship=k?model.clone():model;space.add(ship);fleet.push(ship)}
  rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x746659,flatShading:true}),560)
  const rock=new T.Object3D()
  for(let k=0;k<rocks.count;k++){
   const a=rand()*tau,r=2.21+rand()*.26,size=.003+.017*rand()**4
   rock.position.set(Math.sin(a)*r,Math.cos(a)*r,(rand()-.5)*.065)
   rock.rotation.set(a,r,rand()*tau);rock.scale.set(size,size*.7,size*.54);rock.updateMatrix()
   rocks.setMatrixAt(k,rock.matrix)
  }
  rings.add(rocks)
  for(let j=0;j<3;j++){
   const body=group(space)
   mesh(body,new T.SphereGeometry(.019,10,8),new T.MeshBasicMaterial({color:0xeaffff}))
   halo(body,.23,'.45,.76,1.',1.6)
   mesh(body,new T.PlaneGeometry(2.25,.21),material(`
    float d=localPos.x/2.25+.5;
    float trail=exp(-abs(localPos.y)*53./(.23+d))+exp(-abs(localPos.y-d*d*.045)*24./(.33+d))*.42;
    gl_FragColor=vec4(.54,.8,1.,trail*(1.-d)*(1.-d));`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}),1.125)
   comets.push(body)
  }
 }
 function layout(){
  width=w;height=h;aspect=w/h;compact=aspect<.8
  render.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt((gfxQuality==='low'?290000:1360000)/(w*h))))
  render.setSize(w,h,false)
  cam.aspect=aspect;cam.updateProjectionMatrix()
  const r=compact?Math.min(2.03,aspect*3.39):Math.min(2.57,aspect*2.16)
  giant.rotation.x=compact?.36:.255
  rings.rotation.set(giant.rotation.x-Math.PI/2,0,.34,'ZXY')
  axis.set(0,0,1).applyQuaternion(rings.quaternion)
  centerPlanet.set((compact?.155:.205)*10*aspect,compact?2.52:1.22,0)
  giant.position.copy(centerPlanet);rings.position.copy(centerPlanet)
  giant.scale.setScalar(r);rings.scale.setScalar(r)
  sun.position.copy(centerPlanet).addScaledVector(light,r*1.08)
  earth.scale.setScalar(13.5);earth.position.set(-1.45,-16.15,-1.9)
  earth.rotation.z=-.12;earth.rotation.order='ZXY'
  moon.scale.setScalar(compact?.21:.39)
 }
 let pendingTime=0
 function draw(d){
  // The background shares GPU time with the live card and portal animations.
  if(compactDevice&&ready&&width===w&&height===h){
   pendingTime+=d
   if(pendingTime<.032)return
   d=pendingTime;pendingTime=0
  }
  if(!ready)init()
  if(!render)return
  const resized=w!==width||h!==height
  if(resized)layout()
  if(motion.matches&&!resized&&elapsed===0&&render.info.render.frame>0)return
  if(!motion.matches)elapsed+=d
  else{elapsed=0;center();focus.set(0,0)}
  const t=clock.value=elapsed
  if(window.gyroParallax)pointer.set(window.gyroParallax.x,window.gyroParallax.y)
  focus.lerp(pointer,1-Math.exp(-4.1*d))
  cam.position.set(focus.x*1.12+.12*Math.sin(t*.16),focus.y*.74+.075*Math.sin(t*.21),12.071+.075*Math.cos(t*.13))
  cam.lookAt(focus.x*.31,focus.y*.21,0)
  giant.rotation.y=t*.066;earth.rotation.y=-t*.031;moon.rotation.y=t*.13
  rocks.rotation.z=t*.04
  moon.position.set((compact?-.41:-.057)*15*aspect+.23*Math.sin(t*.07),compact?4.6:5.48+.32*Math.sin(t*.08),-6.2)
  sun.children.forEach(o=>o.quaternion.copy(cam.quaternion))
  const span=10*aspect
  for(let j=0;j<comets.length;j++){
   const f=(t/(10+5*j)+[.29,.69,.92][j])%1
   const comet=comets[j]
   comet.position.set(span*(.85-f*1.8),5.65-f*4.6+j*.51,-2-j*2)
   comet.rotation.z=-Math.atan2(4.6,span*1.8)
   comet.scale.setScalar([1.15,1.38,.7][j])
  }
  flyFleet(t,span)
  render.render(space,cam)
 }
 // Two formations follow separate elliptical paths. Orient each hull along
 // the velocity vector, including the receding half of its orbit.
 function flyFleet(t,span){
  for(let k=0;k<fleet.length;k++){
   const ship=fleet[k],far=k>2
   const a=t*.158+(far?Math.PI:-.54)-[0,.24,.43,0,.17][k]
   const rx=span*(compact?.235:.196),rz=far?1.27:1.04
   const dx=rx*Math.cos(a),dz=-rz*Math.sin(a)
   const dy=.66*Math.cos(a)+.32*Math.cos(2*a)
   const y=(compact?1.53:-.69)+.66*Math.sin(a)+.16*Math.sin(2*a)
   const size=(compact?.33:Math.min(.87,span*.059))*[1,.44,.35,.69,.39][k]
   ship.position.set((compact?0:.067)*span+rx*Math.sin(a),
    y+[0,.39,-.22,.57,.95][k]*(compact?.59:1),3.36+rz*Math.cos(a)-.18*k)
   ship.rotation.set(.49+.31*Math.sin(a+.62),Math.atan2(-dz,dx),Math.atan2(dy,Math.hypot(dx,dz)),'YZX')
   ship.scale.setScalar(size)
   for(const ch of ship.children)if(ch.children)for(const jet of ch.children)if(jet.geometry?.type==='ConeGeometry')jet.scale.y=.89+.13*Math.sin(8*t+k)
  }
 }
 return {draw}
})()
