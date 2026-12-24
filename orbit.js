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
  for(int j=0;j<5;j++){val+=n(p)*k;p=p.zxy*2.067+7.37;k*=.51;}
  return val;
 }
 float belt(float r){
  float q=.45+.24*sin(159.*r)+.1*sin(524.*r)+.14*sin(70.*r);
  return (smoothstep(1.17,1.32,r)*.45+smoothstep(1.39,1.41,r)*.47)
   *(1.-smoothstep(2.17,2.19,r))*(1.-.93*smoothstep(1.77,1.78,r)*(1.-smoothstep(1.83,1.84,r)))
   *(1.-.8*smoothstep(2.04,2.049,r)*(1.-smoothstep(2.06,2.065,r)))*(.5+q*.56);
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
 // Surface detail is anchored to object coordinates, independent of the sun.
 function planet(kind){
  return mesh(space,new T.SphereGeometry(1,96,64),material(`
   vec3 p=normalize(localPos),N=normalize(norm),eye=normalize(cameraPosition-worldPos);
   float mu=max(0.,dot(N,eye)),day=dot(N,sunDir);
   float rim=pow(1.-mu,3.5);
   vec3 color;
   ${kind==='gas'?`
    vec3 q=p;
    // Differential rotation and a large anticyclone on the southern belt.
    vec2 storm=(q.xy-vec2(.24,-.255))*vec2(1.,2.25);
    float vortex=exp(-dot(storm,storm)*29.)*smoothstep(.2,.75,p.z);
    float a=vortex*4.6;
    q.xy=vec2(.24,-.255)+mat2(cos(a),sin(a),-sin(a),cos(a))*storm/vec2(1.,2.25);
    float curl=fb(q*6.5+vec3(0.,0.,t*.025));
    float l=q.y+.048*(curl-.5)+.012*sin(q.x*24.+curl*10.)*(.22+vortex);
    float grain=fb(vec3(q.x*10.,l*116.,q.z*10.)+curl*2.);
    float band=.49+.23*sin(29.*l+1.4*curl)+.13*sin(67.*l+grain)+.44*(grain-.47);
    vec3 base=mix(vec3(.19,.28,.39),vec3(.88,.69,.49),smoothstep(.24,.67,band));
    base=mix(base,vec3(.94,.89,.79),smoothstep(.6,.81,band));
    base=mix(base,vec3(.8,.35,.12),vortex*.58);
    base*=.72+.42*grain+.09*sin(l*374.+grain*7.);
    float plane=-dot(N,axis)/dot(axis,sunDir);
    float shade=plane>0.?belt(length(N+sunDir*plane)):0.;
    float diffuse=pow(max(.0,day+.09),.56)*(1.-.8*shade);
    color=base*(vec3(.089,.128,.218)+vec3(1.04,.9,.76)*diffuse);
    color+=vec3(.25,.56,1.)*rim*.34+vec3(1.,.76,.44)*rim*max(0.,day)*.92;
   `:kind==='earth'?`
    float terrain=fb(p*17.);
    float land=smoothstep(.47,.51,terrain);
    vec3 sea=mix(vec3(.016,.087,.185),vec3(.16,.235,.24)*terrain,land);
    float mist=fb(p*56.+fb(p*10.)*2.1+vec3(.008*t,0.,0.));
    float clouds=smoothstep(.45,.69,mist);
    float city=smoothstep(.58,.81,n(p*950.))*smoothstep(.46,.54,terrain)*(1.-clouds);
    color=mix(sea,vec3(.65,.78,.93),clouds)*(.13+.56*max(0.,day));
    color+=vec3(1.,.49,.13)*city*(.55+.45*sin(terrain*77.));
    color+=vec3(.19,.5,1.)*rim+vec3(.68,.78,.92)*pow(1.-mu,11.);
   `:`
    float rock=fb(17.*p)*.75+.25*fb(55.*p);
    color=vec3(.87,.82,.75)*rock*(.14+2.3*max(0.,dot(N,normalize(vec3(-.96,.47,-.22)))));
    color+=vec3(.4,.56,.82)*rim*.34;
   `}
   gl_FragColor=vec4(color,1.);
  `))
 }
 function halo(parent,r,color,intensity){
  const obj=mesh(parent,new T.PlaneGeometry(2*r,2*r),material(`
   float r=length(localPos.xy)/${Number(r).toFixed(5)};
   float a=pow(max(0.,1.-r),3.)*.44+exp(-r*18.)*.88;
   gl_FragColor=vec4(vec3(${color})*${intensity.toFixed(3)},a);
  `,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  return obj
 }
 function sky(){
  mesh(space,new T.SphereGeometry(135,40,24),material(`
   vec3 p=normalize(localPos);
   float band=exp(-abs(p.y-.32*p.x-.18)*8.);
   float dust=fb(p*9.);
   float v=fb(p*31.+dust*4.);
   vec3 gas=mix(vec3(.08,.21,.47),vec3(.65,.29,.13),smoothstep(.35,.72,dust));
   vec3 col=vec3(.006,.018,.046)+gas*(.12+band)*pow(max(v-.21,0.),1.65)*1.65;
   gl_FragColor=vec4(col,1.);
  `,{side:T.BackSide,depthWrite:false}))
  const xyz=[],colors=[]
  for(let k=0;k<12300;k++){
   const z=24+rand()*73
   xyz.push((rand()-.5)*z*2.9,(rand()-.5)*z*1.47,-z)
   const v=rand()**3*.87+.25
   colors.push(v*(.7+rand()*.4),v,v*(.84+rand()*.34))
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  space.add(new T.Points(geo,new T.ShaderMaterial({uniforms:{t:clock},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,
   vertexShader:`uniform float t;varying vec3 tint;
   void main(){tint=color*(.82+.18*sin(position.y*788.+t*1.65));gl_PointSize=1.35+color.g*color.g*2.45;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 tint;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,1.-smoothstep(.12,.5,d));}` })))
  sun=group(space)
  halo(sun,2.15,'1.,.41,.088',1.3)
  halo(sun,.59,'1.,.84,.5',2)
  star=halo(sun,2.6,'1.,.65,.27',1.6);star.scale.y=.018
  mesh(sun,new T.SphereGeometry(.087,24,14),new T.MeshBasicMaterial({color:0xfff4dc}))
 }
 // Faceted fuselage, armour panels, cockpit, swept wings and engine nacelles.
 // Bake the rigid parts into one vertex-coloured mesh shared by the fleet.
 function buildCraft(){
  const xyz=[],rgb=[]
  function tri(a,b,c,tone){
   const col=new T.Color(tone)
   xyz.push(...a,...b,...c)
   for(let i=0;i<3;i++)rgb.push(col.r,col.g,col.b)
  }
  function hull(sections,paint,z=0,y=0){
   let prev
   for(const [x,depth,height,rise=0] of sections){
    const points=[]
    for(let k=0;k<8;k++){
     const a=tau*(k+.5)/8
     points.push([x,y+rise+height*Math.cos(a),z+depth*Math.sin(a)])
    }
    if(prev)for(let k=0;k<8;k++){
     const next=(k+1)%8,col=paint[k%paint.length]
     tri(prev[k],points[k],prev[next],col);tri(points[k],points[next],prev[next],col)
    }
    prev=points
   }
  }
  const white=0xd8d3bf,metal=0x465264,dark=0x141c28,orange=0xe76a22
  hull([[-.86,0,0],[-.83,.18,.13],[-.5,.24,.185],[.32,.165,.13],[1.11,.026,.031,.012],[1.14,0,0,.012]],[white,metal,dark,metal,metal,dark,white,white])
  hull([[-.22,0,0],[-.06,.113,.088],[.18,.098,.073],[.44,.02,0,-.035]],[0x243f54,0x537996,metal],0,.122)
  for(const s of [-1,1]){
   const wing=(x,z,dx,dz,color)=>{
    const a=[x,.02,s*z],b=[x+dx,.026,s*z],c=[x-.64+dz,.095,s*.77],d=[x-.5+dz,.092,s*.77]
    tri(a,b,c,color);tri(c,b,d,color)
    tri(a,c,[x,-.05,s*z],metal)
   }
   wing(-.28,.12,.58,0,white);wing(-.21,.122,.072,.024,orange)
   hull([[-.99,0,0],[-.98,.115,.108],[-.69,.14,.136],[-.4,.145,.14],[.03,.087,.085],[.4,0,0]],[white,metal,metal,dark],.31*s)
   hull([[-.64,.15,.144],[-.56,.151,.15]],[orange],.31*s)
   hull([[-1.05,.092,.09],[-.94,.12,.114]],[metal,dark],.31*s)
   tri([-.84,.065,.34*s],[-.42,.07,.33*s],[-.94,.335,.46*s],metal)
   tri([-.94,.335,.46*s],[-.8,.264,.423*s],[-.85,.115,.37*s],orange)
   for(let k=0;k<6;k++){
    const x=-.51+k*.075
    tri([x,.145,s*.08],[x+.042,.154,s*.08],[x-.038,.076,s*.274],k%2?metal:dark)
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals()
  const model=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.45,metalness:.32}))
  const engines=group(model)
  for(const side of [-1,1]){
   const z=side*.31
   const nozzle=mesh(model,new T.SphereGeometry(.083,12,10),new T.MeshBasicMaterial({color:0xb9f8ff}),-1.052,0,z)
   nozzle.scale.x=.36
   const flare=halo(engines,.41,'0.12,.61,1.',2.6)
   flare.position.set(-1.12,0,z);flare.rotation.y=-.61
   const jet=mesh(engines,new T.ConeGeometry(.08,.84,12,1,true),material(`
    float f=smoothstep(0.,.84,localPos.y);
    gl_FragColor=vec4(.12,.62,1.,.49*(1.-f)*(1.-f));`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}),-1.057,0,z)
   jet.rotation.z=Math.PI/2;jet.geometry.translate(0,.42,0)
   mesh(model,new T.SphereGeometry(.016,6,5),new T.MeshBasicMaterial({color:side>0?0xff582a:0x6ffff5}),-.845,.1,.765*side)
  }
  return model
 }
 function init(){
  ready=true
  const canvas=document.createElement('canvas')
  if(!canvas.getContext('webgl2',{alpha:false,antialias:true}))return
  render=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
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
   vec3 ice=mix(vec3(.54,.32,.19),vec3(1.,.84,.6),.36+.32*sin(r*62.)+.31*grain);
   gl_FragColor=vec4(ice*(.18+.91*shade),belt(r));
  `,{transparent:true,side:T.DoubleSide,depthWrite:false}))
  space.add(new T.HemisphereLight(0xe5f3ff,0x647496,1.42))
  const key=new T.DirectionalLight(0xffd9a7,3.3);key.position.set(-5,7,1);space.add(key)
  const edge=new T.DirectionalLight(0x99caff,2.2);edge.position.set(2,3,-4);space.add(edge)
  const model=buildCraft()
  for(let k=0;k<5;k++){const ship=k?model.clone():model;space.add(ship);fleet.push(ship)}
  rocks=new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:0x746659,flatShading:true}),520)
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
  render.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt((gfxQuality==='low'?510000:1360000)/(w*h))))
  render.setSize(w,h,false)
  cam.aspect=aspect;cam.updateProjectionMatrix()
  const r=compact?Math.min(2.03,aspect*3.39):Math.min(2.57,aspect*2.16)
  giant.rotation.x=compact?.39:.23
  rings.rotation.set(giant.rotation.x-Math.PI/2,0,.34,'ZXY')
  axis.set(0,0,1).applyQuaternion(rings.quaternion)
  centerPlanet.set((compact?.118:.19)*10*aspect,compact?2.56:1.07,0)
  giant.position.copy(centerPlanet);rings.position.copy(centerPlanet)
  giant.scale.setScalar(r);rings.scale.setScalar(r)
  sun.position.copy(centerPlanet).addScaledVector(light,r*1.08)
  earth.scale.setScalar(13.5);earth.position.set(-1.45,-16.15,-1.9)
  earth.rotation.z=-.12;earth.rotation.order='ZXY'
  moon.scale.setScalar(compact?.21:.39)
 }
 function draw(d){
  if(!ready)init()
  if(!render)return
  const resized=w!==width||h!==height
  if(resized)layout()
  if(motion.matches&&!resized&&elapsed===0&&render.info.render.frame>0)return
  if(!motion.matches)elapsed+=d
  else{elapsed=0;center();focus.set(0,0)}
  const t=clock.value=elapsed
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
   for(const jet of ship.children[0].children)if(jet.geometry.type==='ConeGeometry')jet.scale.y=.89+.13*Math.sin(8*t+k)
  }
 }
 return {draw}
})()
