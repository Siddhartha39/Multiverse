// Night exterior built in world space so light, smoke and foreground debris
// retain their depth as the camera tracks the fighters.
function battleStreet(prop){
 trafficCars.length=pedestrians.length=envAnim.length=destructibles.length=stations.length=trafficLights.length=0
 towers.length=hooks.length=0;portalGate=null;rooftop=0;climbing=false
 let seed=7341
 function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 S.background=new T.Color(0x101825);S.fog=new T.FogExp2(0x202734,.038)
 S.children.find(o=>o.isHemisphereLight).intensity=.53
 keyLight.color.setHex(0xa6caff);keyLight.intensity=1.65
 const rim=new T.DirectionalLight(0xffbb85,2.45)
 rim.position.set(-6,7,-8);S.add(rim)
 // City highlights in the metal, including while the hero faces away from a lamp.
 if(!renderer.cpu){
  const env=makeWorldTex(256,1,(q,n)=>{
   q.fillStyle='#394352';q.fillRect(0,0,n,n)
   q.fillStyle='#79563a';q.fillRect(0,117,n,43)
   for(let j=0;j<17;j++){
    q.fillStyle=j%3?'#ecba83':'#e2f1ff'
    q.fillRect((j*91)%256,76+j%6*6,j%4+2,25+j%5*4)
   }
  })
  env.mapping=T.EquirectangularReflectionMapping;S.environment=env
 }
 const brick=mat(0x9d7562,.05),concrete=mat(0x786e61,.08),iron=mat(0x302e2d,.63)
 const glass=mat(0x16212e,.52),edge=mat(0x504a46,.32),amber=lit(0xffba70),white=lit(0xfff4db)
 const box=(m,x,y,z,a,b,c,r=0)=>prop(0,m,x,y,z,a,b,c,r)
 const asphalt=mat(0x514d49,.23);asphalt.roughness=.36
 if(!renderer.cpu){
  const grit=makeWorldTex(512,8,(q,n)=>{
   q.fillStyle='#999797';q.fillRect(0,0,n,n)
   for(let j=0;j<36000;j++){
    q.fillStyle=random()<.55?'#16141450':'#e7d9c655'
    q.fillRect(random()*n,random()*n,1+random()*5,.55+random()*1.2)
   }
   for(let k=0;k<13;k++){
    let x=random()*n,y=random()*n
    q.beginPath();q.moveTo(x,y)
    for(let a=0;a<22;a++){x+=random()*13-5;y+=random()*10;q.lineTo(x,y)}
    q.strokeStyle='#100e0c84';q.lineWidth=.7+random()*1.6;q.stroke()
   }
  })
  asphalt.map=asphalt.bumpMap=asphalt.roughnessMap=grit;asphalt.bumpScale=.021
  brick.map=brick.bumpMap=makeWorldTex(512,3,(q,n)=>{
   q.fillStyle='#413e39';q.fillRect(0,0,n,n)
   for(let y=0;y<32;y++)for(let x=-1;x<14;x++){
    const v=108+Math.floor(random()*84)
    q.fillStyle='rgb('+v+','+(v-12)+','+(v-21)+')';q.fillRect(x*39.4+y%2*19.7,y*16,38,14.5)
   }
  });brick.bumpScale=.015
 }
 ground=mesh(S,new T.PlaneGeometry(92,92),asphalt);ground.rotation.x=-pi/2
 const halo=makeWorldTex(128,1,(q,n)=>{
  const g=q.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fff');g.addColorStop(.25,'#ffffff78');g.addColorStop(1,'#ffffff00')
  q.fillStyle=g;q.fillRect(0,0,n,n)
 })
 function glow(x,y,z,color,w,h,flat=false){
  const opt={color,map:halo,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:flat?.45:.66}
  const o=flat?mesh(S,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial(opt),x,y,z):new T.Sprite(new T.SpriteMaterial(opt))
  if(flat)o.rotation.x=-pi/2
  else{o.position.set(x,y,z);o.scale.set(w,h,1);S.add(o)}
  return o
 }
 const names=['NORTHSIDE','LATE NIGHT DELI','MOTOR WORKS','039  MARKET','PHARMACY','EAST END','CENTRAL','TRANSIT']
 function sign(x,y,z,angle,name,num){
  const map=makeWorldTex(512,1,(q,n)=>{
   q.fillStyle=['#4a2321','#7d2517','#15373f','#725323'][num%4];q.fillRect(0,0,n,n)
   q.strokeStyle='#e6bd78';q.lineWidth=6;q.strokeRect(7,17,498,478)
   q.fillStyle='#fff1c5';q.textAlign='center';q.font='900 68px Arial'
   q.save();q.scale(1,5.2);q.fillText(name,256,72,460);q.restore()
   for(let j=0;j<700;j++){q.fillStyle='#14121254';q.fillRect(random()*512,random()*512,1+random()*5,random()*13)}
  })
  const board=mesh(S,new T.PlaneGeometry(6.4,1.05),new T.MeshBasicMaterial({map,color:0xd9bba3}),x,y,z)
  board.rotation.y=angle
 }
 for(let s of [-1,1]){
  box(concrete,s*12,.11,-6,3,.22,52)
  for(let k=-3;k<=1;k++){
   const z=k*8,h=13+random()*16,x=s*16.5
   box(k%2?brick:concrete,x,h/2,z,7,h,7.94)
   for(let floor=4.4;floor<h;floor+=3.1){
    box(edge,s*12.94,floor,z,.34,.24,8)
    for(let col=-1;col<=1;col++){
     const az=z+col*2.32
     box(iron,s*12.9,floor+1.47,az,.27,2.31,1.71)
     box(random()<.21?amber:glass,s*12.73,floor+1.47,az,.08,1.97,1.4)
     box(iron,s*12.66,floor+1.47,az,.08,2,.076)
     box(iron,s*12.66,floor+1.7,az,.08,.085,1.45)
     box(concrete,s*12.62,floor+.4,az,.46,.13,1.86)
    }
   }
   box(glass,s*12.84,1.64,z,.35,2.95,7.24)
   for(let j=-3;j<=3;j++)box(iron,s*12.55,1.68,z+j*1.15,.18,2.89,.11)
   box(edge,s*12.45,3.63,z,.89,1.24,7.5)
   box(white,s*12.15,2.94,z,.13,.052,6.16)
   const id=k+3+(s>0?3:0)
   sign(s*11.99,3.62,z,-s*pi/2,names[id],id)
   if(k%2===0){
    for(let y=7.3;y<h-1;y+=6.2){
     box(iron,s*12.18,y,z,1.6,.16,4.2)
     for(let n=-5;n<=5;n++)box(edge,s*11.43,y+.51,z+n*.4,.06,1,.057)
     box(iron,s*11.43,y+1.04,z,.065,.077,4.2)
    }
   }
  }
  for(let z of [-19,-8,6]){
   const x=s*10.3
   prop(2,iron,x,3.8,z,.18,7.6,.18)
   box(iron,x-s*.92,7.55,z,2,.11,.13)
   box(white,x-s*1.83,7.46,z,.82,.12,.41)
   glow(x-s*1.83,7.4,z,0xd9eaff,3,3)
   glow(x-s*1.83,.018,z,0x9fbfde,2,6,true)
  }
  for(let z=-24;z<16;z+=4)box(concrete,s*.12,.007,z,.084,.012,2.2)
 }
 for(let k=-3;k<=3;k++){
  const x=k*6,z=-23-random()*4,h=10+random()*19
  box(k%2?brick:edge,x,h/2,z,6,h,6)
  box(iron,x,2.8,z+3.33,6.2,.34,.88)
  box(glass,x,1.33,z+3.17,5.54,2.46,.42)
  for(let j=-2;j<=2;j++)box(iron,x+j*1.07,1.32,z+3.42,.06,2.5,.08)
  for(let y=3;y<h;y+=3){
   box(concrete,x,y,z+3.11,6.12,.15,.44)
   for(let s of [-1,1])box(edge,x+s*2.89,y+1.5,z+3.07,.33,3,.5)
  }
  if(k%2===0)sign(x,2.93,z+3.83,0,names[k+4],k+4)
  for(let y=4;y<h;y+=3)for(let j=-1;j<=1;j++){
   box(random()<.28?amber:glass,x+j*1.8,y,z+3.05,1.19,1.68,.12)
   box(iron,x+j*1.8,y,z+3.14,.07,1.8,.05)
  }
 }
 for(let n=0;n<510;n++){
  const x=(random()-.5)*22,z=(random()-.73)*24,r=random()**3
  if(Math.abs(x)<8&&Math.abs(z)<4.3)continue
  prop(3,n%3?concrete:iron,x,.085*r,z,.08+r*.48,.035+r*.24,.13+r*.33,n,n*.38)
 }
 for(const [x,z,a,tilt] of [[-5.4,-6,.98,1.55],[5.35,-7,-1.15,.08],[-8.1,-13,.24,0],[2,-15,2,.04],[9,1,.3,.04],[-9,3,-.3,0]]){
  const car=buildRealCar(x,z,1,0x302a27,true).mesh
  car.rotation.set(0,a,tilt,'YXZ');car.position.y=tilt>1?.99:-.015
  const soot=mesh(S,new T.PlaneGeometry(7,5),shadow.material.clone(),x,.023,z)
  soot.rotation.x=-pi/2
 }
 const fires=[[-5.7,1.26,-6.4,3.35],[5.12,.84,-6.95,3.1],[1.7,.75,-15,2.6],[-8,.1,-3,1.38],[7.6,.1,-4.3,1.21]]
 for(const [x,y,z,height] of fires){
  const large=height>3
  const light=large?new T.PointLight(0xff8033,88,15):null
  if(light){light.position.set(x,y+1.5,z+1);S.add(light)}
  const shine=glow(x,y+height*.36,z+.25,0xff6516,height*1.85,height*1.62)
  glow(x,.026,z+2,0xff6121,height*.84,height*2.7,true)
  const flame=mesh(S,new T.PlaneGeometry(height*1.28,height*1.2),fireMaterial(random()*19),x,y+height*.5,z)
  envAnim.push({type:'burn',o:flame,shine,light,phase:x})
 }
 const smoke=makeWorldTex(128,1,(q,n)=>{
  for(let k=0;k<95;k++){
   const a=random()*pi*2,r=random()*39,x=64+Math.sin(a)*r,y=64+Math.cos(a)*r
   const g=q.createRadialGradient(x,y,0,x,y,23)
   g.addColorStop(0,'#ffffff44');g.addColorStop(1,'#ffffff00')
   q.fillStyle=g;q.fillRect(x-23,y-23,46,46)
  }
 })
 const puffCount=gfxQuality==='low'?4:8
 for(const [x,y,z,height] of fires.slice(0,3))for(let n=0;n<puffCount;n++){
  const puff=new T.Sprite(new T.SpriteMaterial({map:smoke,color:0x797776,transparent:true,depthWrite:false}))
  S.add(puff);envAnim.push({type:'smoke',o:puff,x,y:y+height*.52,z,phase:n/puffCount})
 }
 const lamp=new T.PointLight(0xffd393,68,17);lamp.position.set(0,6,2);S.add(lamp)
 // Overhead work lamps and haze silhouette the wreckage at the end of the block.
 for(const x of [-3.4,4.6]){
  const z=-10.3
  prop(2,iron,x,3.25,z,.092,6.5,.092)
  box(white,x,6.5,z,.54,.09,.34)
  glow(x,6.45,z,0xfff3de,2.7,2.7)
  glow(x,4.64,z,0xbccddd,3.38,6.3).material.opacity=.32
 }
 const embers=[]
 for(let n=0;n<130;n++){
  const [x,y,z]=fires[n%fires.length]
  embers.push(x+random()*2-1,y+random()*5,z+random()*2-1)
 }
 const sparks=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(embers,3)),new T.PointsMaterial({size:.039,color:0xffad48,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 S.add(sparks);envAnim.push({type:'embers',o:sparks})
}
function fireMaterial(seed){
 return new T.ShaderMaterial({
  uniforms:{clock:{value:seed}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;uniform float clock;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
   }
   void main(){
    vec2 p=vec2(st.x-.5,st.y);
    vec2 uv=p*vec2(6.,4.)-vec2(.13,2.8)*clock;
    uv.x+=.85*noise(uv*.83);
    float n=.44*noise(uv)+.3*noise(uv*2.13)+.17*noise(uv*4.31)+.09*noise(uv*8.2);
    float f=.82-abs(p.x+.15*(n-.5))*1.93-p.y+1.24*(n-.49);
    float alpha=smoothstep(.01,.19,f)*smoothstep(0.,.11,p.y)*(1.-smoothstep(.8,1.,p.y));
    vec3 c=mix(vec3(1.,.21,.012),vec3(1.,.77,.19),smoothstep(.04,.38,f));
    c=mix(c,vec3(1.,.99,.83),smoothstep(.36,.61,f));
    gl_FragColor=vec4(c,alpha);
   }`
 })
}
function streetAnimation(a,d){
 const o=a.o
 if(a.type==='burn'){
  o.material.uniforms.clock.value=time+a.phase
  o.rotation.y=Math.atan2(C.position.x-o.position.x,C.position.z-o.position.z)
  const flicker=.93+.09*Math.sin(time*11+a.phase)+.07*Math.sin(time*19-a.phase)
  if(a.light)a.light.intensity=104*flicker
  a.shine.material.opacity=flicker*.72
 }else if(a.type==='smoke'){
  const t=(time*.169+a.phase)%1
  o.position.set(a.x+1.75*t*t+.4*Math.sin(time+8*t),a.y+t*9,a.z-.4*t)
  o.scale.setScalar(2.3+5*t);o.material.rotation=t*1.6
  o.material.opacity=.59*Math.sin(pi*t)
  o.material.color.setRGB(.33-.19*t,.17+.03*t,.084+.139*t)
 }else if(a.type==='embers'){
  const p=o.geometry.attributes.position
  for(let k=0;k<p.count;k++)p.setY(k,.6+(p.getY(k)-.6+d*(1.1+k%7*.29))%5)
  p.needsUpdate=true
 }
}
