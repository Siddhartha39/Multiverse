const worlds=[
['039','Ember City','About me','#ff4d4d','I’m Siddhartha Singh, a prefinal-year Computer Science student at PSIT Kanpur, graduating in 2028. I build web applications and explore how AI can help people spot online threats.'],
['101','Arc Forge','Projects','#58daff','CyberGuard AI screens suspicious links, QR codes and APKs and explains its risk scores. Nevermore is my interactive 3D mansion portfolio, with hidden clues and a pattern lock.'],
['404','Mirror Rift','Skills','#f59e0b','I use React and TypeScript for interfaces, Python and FastAPI or Node.js for APIs, and SQL and MongoDB for storage. My interests include AI evaluation and phishing detection.'],
['616','Verdant Core','Experience','#4ade80','I evaluate AI coding agents at Handshake AI and build web applications as a freelance developer. At PSIT Kanpur, I lead technical operations for Ignitia 2K27.'],
['777','Solar Crown','Achievements','#93c5fd','My team placed second at BuildForge with real-time collaboration tools. CyberGuard AI took Team Zeyotech to the semifinals of Build with Bharat 2.0 at NIT Delhi.'],
['013','Nevermore','Secret archive','#ff5757','You found the mansion. In my original portfolio, visitors search rooms for clues, restore power and trace a pattern to open the lockers.']
],c=fx.getContext('2d'),keys={},done=new Set(),link=(url,name)=>'<a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/'+url+'">'+name+' ↗</a> '
try{JSON.parse(localStorage.mv039||'[]').forEach(i=>done.add(i))}catch{}
let w,h,u,x=0,y=0,tx=0,ty=0,i=-1,z,score,gx,gy,last=0,ac,on=false,flash=0,msg='',time=0
let timeMode='auto',weatherMode='clear',thrusters=[],webStrands=[],shockRing=null,weatherDrops=[]
function resize(){fx.width=w=innerWidth;fx.height=h=innerHeight;u=Math.min(w,h)}
resize();onresize=resize

function tone(f,dur=.55,type='sine',vol=.08){
 if(!on||!ac)return
 let o=ac.createOscillator(),g=ac.createGain()
 o.type=type;o.connect(g);g.connect(ac.destination)
 o.frequency.value=f;g.gain.setValueAtTime(vol,ac.currentTime)
 g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur)
 o.start();o.stop(ac.currentTime+dur)
}

function foley(kind){
 if(!on||!ac)return
 if(kind==='web'){tone(620,.14,'triangle',.1);setTimeout(()=>tone(240,.25,'sine',.07),40)}
 else if(kind==='jet'){tone(110,.65,'sawtooth',.06);setTimeout(()=>tone(740,.2,'sine',.06),80)}
 else if(kind==='blink'){tone(880,.3,'sine',.09);setTimeout(()=>tone(1320,.35,'sine',.07),60)}
 else if(kind==='smash'){tone(75,.55,'sawtooth',.14);setTimeout(()=>tone(48,.7,'triangle',.12),60)}
 else if(kind==='lightning'){tone(95,.5,'sawtooth',.12);setTimeout(()=>tone(58,.7,'triangle',.1),50)}
 else if(kind==='shadow'){tone(210,.35,'sawtooth',.07)}
}

audio.onclick=()=>{ac??=new AudioContext();on=!on;sound.setAttribute('d',on?'M16 7q5 5 0 10M19 4q8 8 0 16':'m16 9 6 6m0-6-6 6');tone(440)}

function render(){
 count.innerHTML='<b>'+done.size+' / 5</b> cleared <span class=track>'+worlds.slice(0,5).map((_,j)=>'<i class='+(done.has(j)?'lit':'dim')+'></i>').join('')+'</span>'
 cards.innerHTML=worlds.slice(0,done.size===5?6:5).map(([n,t,s,col],j)=>'<button style="--img:url('+j+'.webp);--c:'+col+'" onclick="fly('+j+')"><em>'+n+(done.has(j)?' ✓':'')+'</em><div><small>'+roster[j]+'</small>'+t+'</div></button>').join('')
}
render()

function popup(title,body){box.innerHTML='<div class=row><div class=label>'+title+'</div><button aria-label="Close" onclick="box.close()">✕</button></div>'+body;if(!box.open)box.showModal()}
function portfolio(){reset();popup('Siddhartha Singh',worlds.slice(0,5).map(([n,t,s],j)=>'<button onclick="detail('+j+')">'+s+'<small>'+t+' →</small></button>').join('')+'<br>'+link('','GitHub')+(i>=0?'<button onclick="home()">Exit world</button>':''))}
menu.onclick=portfolio
function detail(j,won=false){let [n,t,s,col,p]=worlds[j],next=worlds.findIndex((_,k)=>!done.has(k))
popup(won?t+' cleared':t,'<h2>'+s+'</h2><p>'+p+'</p>'+(j===1?link('Cyberguard-AI','CyberGuard AI'):'')+([1,5].includes(j)?link('portfolio-nevermore','Nevermore'):'')+(j===0?link('','GitHub'):'')+'<button class=cta onclick="fly('+(won?next:j)+')">'+(won?(next===5?'Enter Nevermore':'Next · '+worlds[next][1]):'Explore '+t)+' →</button><button onclick="portfolio()">Portfolio index</button>')}

const T=THREE,V=(...a)=>new T.Vector3(...a),pi=Math.PI,rand=Math.random
const powers=['Web Swing','Repulsor Flight','Eldritch Blink','Gamma Smash','Bifrost Bolt','Shadow Rush']
const tips=[
 'Swing or run into a wall to climb',
 'Fly and fire at the nearest core',
 'Blink toward the nearest core',
 'Leap toward a core and smash down',
 'Call lightning down on a core',
 'Dash through the mist in shadow form'
]
const gait=[1.08,.91,.97,.8,.89,1.04],lean=[.29,.16,.19,.34,.21,.3]
let landing=0,airborne=false,intro=0,keyLight,obstacles=[],renderer,S,C,avatar,body,legs,arms,shadow,cores,ambient,beam,particles,ground,run=0,yaw=0,pitch=.35,vy=0,cool=0,active=0,target,moveX=0,moveZ=0,drag=null,step=0,zoom=0,dir=0,perf=0,frames=0,ratio=1
const velocity=V(),up=V(0,1,0),black=0x131927

function group(parent,a=0,b=0,d=0){let m=new T.Group();parent.add(m);m.position.set(a,b,d);return m}
function mat(color,metalness=.28){return new T.MeshStandardMaterial({color,metalness,roughness:.43})}
function lit(color){return new T.MeshBasicMaterial({color})}
function mesh(parent,g,m,a=0,b=0,d=0){let o=new T.Mesh(g,m);parent.add(o);o.position.set(a,b,d);return o}
function block(p,m,x,y,z,a,b,d){return mesh(p,new T.BoxGeometry(a,b,d),m,x,y,z)}
function ball(p,m,x,y,z,a,b,d){let o=mesh(p,new T.SphereGeometry(1,renderer.cpu?7:16,renderer.cpu?5:12),m,x,y,z);o.scale.set(a,b,d);return o}
function taper(p,m,y,top,bot,height,depth=1){let o=mesh(p,new T.CylinderGeometry(top,bot,height,renderer.cpu?6:10),m,0,y);o.scale.z=depth;return o}

// Only use fine surface relief where UV coordinates are present.
function surfaceGrain(){
 if(renderer.cpu)return
 const grain=makeTex(128,(ctx,n)=>{
  ctx.fillStyle='#888';ctx.fillRect(0,0,n,n)
  for(let j=0;j<6500;j++){
   ctx.fillStyle=j%2?'#ffffff57':'#0000004c'
   ctx.fillRect(rand()*n,rand()*n,i===1?8:1,1)
  }
 })
 grain.repeat.set(3,3);grain.anisotropy=4
 avatar.traverse(part=>{
  const m=part.material
  if(!m?.isMeshStandardMaterial||!part.geometry.attributes.uv||m.bumpMap)return
  m.bumpMap=grain
  m.bumpScale=m.metalness>.5?.00065:.0018
 })
}
function hero(glow){
 avatar=group(S);body=group(avatar,0,1);legs=[];arms=[]
 outfit(glow)
 surfaceGrain()
 let map=document.createElement('canvas');map.width=map.height=128;let q=map.getContext('2d'),g=q.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#000d');g.addColorStop(1,'#0000');q.fillStyle=g;q.fillRect(0,0,128,128)
 shadow=mesh(S,new T.PlaneGeometry(2,1.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false}));shadow.rotation.x=-pi/2
}

function build(){
 let color=worlds[i][3],glow=lit(color),stone=mat([0x3b4252,0x44566a,0x403454,0x324d46,0xb3976d,0x292431][i]),dark=mat(black)
 S=new T.Scene();S.fog=new T.FogExp2(color,.011);C=new T.PerspectiveCamera(61,w/h,.08,180)
 S.add(new T.HemisphereLight(0xf1f6ff,0x6e7385,1.22))
 let sun=new T.DirectionalLight(0xffebd8,1.65);keyLight=sun
 sun.position.set(10,18,7);S.add(sun,sun.target)
 if(renderer.shadowMap){
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  if(T.ACESFilmicToneMapping)renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:48})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.018
 }
 ambient=new T.PointLight(color,9,5);S.add(ambient)
 hero(glow)
 avatar.traverse(o=>{
  if(!o.isMesh)return
  o.castShadow=true
  if(o.material.isMeshStandardMaterial){
   o.material.envMapIntensity=o.material.metalness>.45?1.2:.32
   o.receiveShadow=true
  }
 })
 obstacles=[]
 let batches=new Map()
 function prop(shape,m,x,y,z,a,b,d,rot=0,tilt=0){
  let key=shape+m.uuid;if(!batches.has(key))batches.set(key,[shape,m,[]])
  let o=new T.Object3D();o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.set(0,rot,tilt);o.updateMatrix();batches.get(key)[2].push(o.matrix)
 }
 landscape(prop,stone,dark,glow)
 ground.receiveShadow=true
 if(weatherMode==='rain')ground.material.roughness=.19
 for(let [type,m,arr] of batches.values()){
  let geo=[()=>new T.BoxGeometry(),()=>new T.OctahedronGeometry(),()=>new T.CylinderGeometry(.46,.57,1,8),()=>new T.IcosahedronGeometry(1,1),()=>new T.ConeGeometry(.58,1,8)][type]()
  let o=new T.InstancedMesh(geo,m,arr.length);arr.forEach((v,k)=>o.setMatrixAt(k,v));o.castShadow=m.isMeshStandardMaterial&&type!==1;S.add(o)
 }
 cores=[]
 for(let k=0;k<3;k++){
  let a=k*2*pi/3,root=group(S,Math.sin(a)*21,0,-Math.cos(a)*21),crystal=group(root,0,1.35)
  mesh(crystal,new T.OctahedronGeometry(.64),renderer.cpu?glow:new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.48,metalness:.56,roughness:.15,flatShading:true})).scale.y=1.55
  mesh(crystal,new T.TorusGeometry(1.17,.036,5,24),glow)
  mesh(crystal,new T.TorusGeometry(1,.022,5,24),lit(0xffffff)).rotation.y=pi/2
  taper(root,dark,.08,1.32,1.56,.15);taper(root,glow,.17,1.23,1.25,.04)
  mesh(root,new T.CylinderGeometry(.06,.11,18,8),new T.MeshBasicMaterial({color,transparent:true,opacity:.42}),0,9)
  softLight(crystal,color,4.3,0)
  cores.push(root)
 }
 beam=mesh(S,new T.CylinderGeometry(.04,.06,1,6),glow);beam.visible=false
 webStrands=[
  mesh(S,new T.CylinderGeometry(.016,.016,1,6),lit(0xffffff)),
  mesh(S,new T.CylinderGeometry(.01,.01,1,6),lit(0xbae6fd))
 ]
 webStrands.forEach(s=>s.visible=false)
 shockRing=mesh(S,new T.RingGeometry(.8,1.15,32),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.85}))
 shockRing.rotation.x=-pi/2;shockRing.visible=false

 let vec=[];for(let k=0;k<(renderer.cpu?160:850);k++)vec.push(rand()*80-40,rand()*22-1,rand()*80-40)
 particles=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vec,3)),new T.PointsMaterial({color,size:.075}));S.add(particles)

 weatherDrops=[]
 for(let k=0;k<(renderer.cpu?60:340);k++)weatherDrops.push({x:rand()*64-32,y:rand()*24,z:rand()*64-32,vx:(rand()-.5)*.8,vy:-(4+rand()*6)})
}

let view=document.createElement('canvas');view.id='view';fx.before(view)
function fit(){previewDirty=true;resize();if(!C)return;C.aspect=w/h;C.updateProjectionMatrix();if(!renderer.cpu)renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)}
onresize=fit
function reset(){moveX=moveZ=0;drag=null;knob.style.transform='';for(let k in keys)keys[k]=false}
function home(){
 examining=false;box.close();i=-1;reset();scene.style.backgroundImage='';document.body.className='';hud.hidden=true;render()
 if(S){S.environment?.dispose();keyLight.shadow.dispose();let used=new Set();S.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)used.add(o.geometry);if(o.material){used.add(o.material);for(let t of [o.material.map,o.material.bumpMap,o.material.roughnessMap])if(t)used.add(t)}});for(let obj of used)obj.dispose();S=C=null;renderer.renderLists.dispose()}
}

let previewDirty=true,examining=false,inspectYaw=0,inspectPitch=0,inspectDist=1.43
function inspectModel(enable){
 previewDirty=true;examining=enable
 inspectHero.textContent=enable?'Resume':'Inspect'
 document.body.className=i<0?'':enable?'play inspecting':'play'
 if(!enable)return
 reset();intro=0
 inspectYaw=pi-dir-.2;inspectPitch=.045;inspectDist=1.43
}
inspectHero.onclick=()=>inspectModel(!examining)
view.onwheel=e=>{
 if(!examining)return
 e.preventDefault()
 previewDirty=true
 inspectDist=T.MathUtils.clamp(inspectDist+e.deltaY*.002,.79,2.95)
}
function fly(j){
 home()
 if(!renderer){if(view.getContext('webgl2',{alpha:true,antialias:true})||view.getContext('webgl',{alpha:true,antialias:true}))renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true,powerPreference:'high-performance'});else renderer=new CPU(view)}
 intro=matchMedia("(prefers-reduced-motion: reduce)").matches?0:1;i=j;airborne=false;landing=0;score=run=vy=active=cool=dir=perf=frames=0;velocity.set(0,0,0);yaw=0;pitch=.17;dir=-yaw;target=null
 inspectModel(false);document.body.style.setProperty('--world',worlds[i][3]);scene.style.backgroundImage='url('+i+'.webp)';hud.hidden=false
 build();ratio=Math.min(1.5,devicePixelRatio,Math.sqrt(2200000/(w*h)));fit();C.position.set(-1.35,1.55,-2.32);C.lookAt(0,1.24,0)
 hint.innerHTML='<kbd>WASD</kbd> Move <kbd>Drag</kbd> Look <kbd>Space</kbd> Jump <kbd>Q / E</kbd> Power <kbd>Shift</kbd> Sprint'
 cast.textContent=powers[i];hud.innerHTML='<small>'+worlds[i][1]+'</small><strong>'+roster[i]+'</strong><span id=progress>0 / 3</span><div>'+tips[i]+'</div>';tone(240)
}
start.onclick=()=>fly(0)

function toggleDayNight(){
 if(i<0)return
 const night=timeMode==='night'||(timeMode==='auto'&&[0,1,2,5].includes(i))
 timeMode=night?'day':'night'
 const current=[yaw,pitch,dir,rooftop,vy],cam=C.position.clone(),momentum=velocity.clone()
 let savedPos=avatar.position.clone(),savedScore=score,savedCores=cores.map(c=>c.visible)
 let cur=i;fly(cur)
 avatar.position.copy(savedPos);score=savedScore
 ;[yaw,pitch,dir,rooftop,vy]=current
 intro=0;C.position.copy(cam);velocity.copy(momentum)
 cores.forEach((c,idx)=>{if(!savedCores[idx])c.visible=false})
 document.getElementById('progress').textContent=score+' / 3'
}
function cycleWeather(){
 const modes=['clear','rain','snow','petals']
 weatherMode=modes[(modes.indexOf(weatherMode)+1)%modes.length]
 if(ground)ground.material.roughness=weatherMode==='rain'?.19:[.68,.32,.16,.95,.48,.42][i]
 weatherbtn.textContent=weatherMode[0].toUpperCase()+weatherMode.slice(1)
}
daynight.onclick=toggleDayNight
weatherbtn.onclick=cycleWeather

function leap(){
 if(i===0){
  if(climbing){velocity.copy(wallNormal).multiplyScalar(8);climbing=false}
  else if(!active&&avatar.position.y>rooftop+.05)return
  active=0;vy=9.2;tone(320);return
 }
 if(i>=0&&avatar.position.y<=rooftop+.08&&vy<=0){
  vy=i===3?13.5:9.2
  tone(i===3?140:320)
 }
}
function nearest(){
 let a=avatar.position,avail=cores.filter(c=>c.visible)
 if(!avail.length)return cores[0]
 return avail.reduce((b,o)=>a.distanceTo(o.position)<a.distanceTo(b.position)?o:b)
}
function power(){
 if(i<0||cool>0||box.open)return
 if(i===0){foley('web');return attachLine()}
 target=nearest();cool=[2,4.5,2.8,3.2,3.8,2][i];active=[.75,3.4,.55,1.2,.55,.75][i]
 foley(['web','jet','blink','smash','lightning','shadow'][i])
 if(shockRing){
  shockRing.position.set(avatar.position.x,rooftop+.12,avatar.position.z)
  shockRing.scale.setScalar(.4);shockRing.visible=true
 }
 if(i===2){
  // Doctor Strange: Eldritch portal blink toward nearest core
  avatar.position.lerp(target.position,.82);avatar.position.y=Math.max(rooftop,.7);velocity.set(0,0,0)
 }
 if(i===3){
  // Hulk: Massive Gamma Super-Leap & Ground Smash
  vy=15.5
  let dirVec=target.position.clone().sub(avatar.position);dirVec.y=0
  if(dirVec.length()>.1)velocity.copy(dirVec.normalize().multiplyScalar(14))
 }
}
cast.onclick=power;jump.onclick=leap
onkeydown=e=>{
 let k=e.key.toLowerCase();if(box.open||i<0)return
 if(k==='r'&&!e.repeat){inspectModel(!examining);return}
 if(examining){if(k==='escape')inspectModel(false);return}
 keys[k]=true
 if(k===' '){e.preventDefault();if(!e.repeat)leap()}
 if((k==='e'||k==='q')&&!e.repeat)power()
 if(k==='n'&&!e.repeat)toggleDayNight()
 if(k==='v'&&!e.repeat)cycleWeather()
 if(k==='escape')home()
}
onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=reset
view.onpointerdown=e=>{drag=[e.clientX,e.clientY,e.pointerId];view.setPointerCapture(e.pointerId)}
view.onpointermove=e=>{if(!drag||drag[2]!==e.pointerId)return
 if(examining){
  previewDirty=true
  inspectYaw+=(e.clientX-drag[0])*.009
  inspectPitch=T.MathUtils.clamp(inspectPitch+(e.clientY-drag[1])*.007,-.45,.65)
  drag=[e.clientX,e.clientY,e.pointerId];return
 }
 yaw+=(e.clientX-drag[0])*.006;pitch=T.MathUtils.clamp(pitch+(e.clientY-drag[1])*.005,.05,1.15);drag=[e.clientX,e.clientY,e.pointerId]}
view.onlostpointercapture=()=>drag=null
function joystick(e){let r=stick.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2,l=Math.max(36,Math.hypot(a,b));moveX=a/l;moveZ=-b/l;knob.style.transform='translate('+36*moveX+'px,'+36*b/l+'px)'}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joystick(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))joystick(e)}
stick.onlostpointercapture=()=>{moveX=moveZ=0;knob.style.transform=''}

function showModel(){
 if(!previewDirty)return
 previewDirty=false
 const scale=avatar.scale.y
 const distance=inspectDist*scale*Math.max(1,.69/C.aspect)
 const focus=avatar.position.clone().add(V(0,scale*(1.49-.37*(inspectDist-1.43)),0))
 C.position.copy(focus).addScaledVector(V(-Math.sin(inspectYaw)*Math.cos(inspectPitch),Math.sin(inspectPitch),Math.cos(inspectYaw)*Math.cos(inspectPitch)),distance)
 C.fov=39;C.updateProjectionMatrix();C.lookAt(focus)
 renderer.render(S,C)
}
function tick(d){
 let p=avatar.position,k=keys,A=moveX+!!(k.d||k.arrowright)-!!(k.a||k.arrowleft),B=moveZ+!!(k.w||k.arrowup)-!!(k.s||k.arrowdown),sin=Math.sin(yaw),cos=Math.cos(yaw),v=V(A*cos+B*sin,0,A*sin-B*cos).clampLength(0,1)
 cool=Math.max(0,cool-d);active=Math.max(0,active-d);let flying=i===1&&active>0
 let label=i===0&&active?"Release":i===0&&climbing?"Climbing":cool>0?powers[i]+' '+cool.toFixed(1):powers[i];if(cast.textContent!==label)cast.textContent=label
 if(i===0)cityMotion(p,v,d)
 else{
  const startY=p.y
  if(active&&i===5){v.copy(target.position).sub(p);v.y=0;v.normalize()}
  if(i===3&&active&&(vy>0||startY>rooftop))velocity.addScaledVector(v,3*d)
  else velocity.lerp(v.multiplyScalar(active&&i===5?37:flying?18:k.shift?11.5:7.8),1-Math.exp(-12*d))
  if(!active&&velocity.length()>18)velocity.multiplyScalar(Math.exp(-7*d))
  p.addScaledVector(velocity,d)
  vy-=20*d
  if(flying)vy=(10-p.y)*3.5
  p.y=Math.max(0,p.y+vy*d);if(p.y===0)vy=0
  resolveBuildings(p,v,d,startY,false)
 }
 if(!active)for(let [x,z,r,h] of obstacles){
  let dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)
  if(p.y<h&&l<r){p.x=x+(l?dx/l:1)*r;p.z=z+(l?dz/l:0)*r}
 }
 let dist=Math.hypot(p.x,p.z)
 if(dist>33){p.x*=33/dist;p.z*=33/dist}

 // Animate real cars & spinning wheels
 for(let car of trafficCars){
  car.mesh.position.z+=car.dir*car.speed*d
  car.wheels.forEach(wh=>wh.rotation.x+=car.dir*car.speed*d*2.5)
  if(car.mesh.position.z>36)car.mesh.position.z=-36
  if(car.mesh.position.z<-36)car.mesh.position.z=36
 }
 // Animate articulated pedestrians (walking legs & swinging arms)
 for(let ped of pedestrians){
  ped.mesh.position.z+=ped.dir*ped.speed*d
  let walk=Math.sin(time*8+ped.phase)
  ped.mesh.position.y=.082+.023*Math.abs(walk)
  ped.limbs[0].rotation.x=walk*.47
  ped.limbs[2].rotation.x=-walk*.47
  ped.limbs[1].rotation.x=-walk*.4
  ped.limbs[3].rotation.x=walk*.4
  if(ped.mesh.position.z>34)ped.mesh.position.z=-34
  if(ped.mesh.position.z<-34)ped.mesh.position.z=34
 }
 for(let anim of envAnim){
  if(anim.type==='drone')anim.o.position.y=anim.baseY+Math.sin(time*2+anim.phase)*.55
  else if(anim.type==='ring')anim.o.rotation.z+=anim.speed*d
  else if(anim.type==='flame')anim.o.scale.y=.8+.35*Math.sin(time*12+anim.phase)
 }

 // Iron Man thruster flames
 thrusters.forEach(fl=>{
  fl.visible=flying
  if(flying)fl.scale.set(1,.8+.45*rand(),1)
 })
 // Doctor Strange Eldritch mandalas
 mandalas.forEach((m,idx)=>{
  m.visible=i===2&&active>0
  if(m.visible)m.rotation.z+=d*(idx?8:-8)
 })

 let altitude=Math.max(0,p.y-rooftop),speed=velocity.length(),air=Math.min(1,altitude*3)
 if(!(i===0&&climbing)&&speed>.2){let diff=Math.atan2(-velocity.x,-velocity.z)-dir;dir+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-14*d))}
 avatar.rotation.y=dir;run+=d*(climbing?5.2:Math.min(17,(4+speed*1.16)*gait[i]));let amp=Math.min(1,speed/6)*(1-air)
 if(airborne&&altitude<.015)landing=1
 airborne=altitude>.015
 landing*=Math.exp(-9*d)
 const breath=Math.sin(time*2.15),stride=Math.cos(run)*amp
 body.position.y=1+breath*.006-amp*.035*Math.cos(2*run)-landing*.066
 const rest=(1-amp)*(1-air)*(active?0:1)
 body.position.x=.022*stride+rest*.018
 body.rotation.z=-(i===3?.082:.046)*stride
 portrait.rotation.set(.12*amp+.033*breath,-stride*.13+.08*(1-amp)*Math.sin(time*.85),.021*stride)
 body.rotation.x=-amp*lean[i]-(flying?.78:air*.19);body.rotation.y=stride*.16+rest*(.13+.025*breath)
 for(let n=0;n<2;n++){
  let phase=run+n*pi,swing=Math.sin(phase)*amp,[hip,knee,foot]=legs[n],[arm,elbow]=arms[n]
  let side=n?1:-1
  hip.rotation.z=side*rest*(i===3?.132:.079)
  hip.rotation.x=side*rest*.102+.36*landing+.85*swing+.26*amp+air*(flying?-.55:n?.83:-.2)
  knee.rotation.x=-.65*landing-.09-amp*.98*Math.max(0,Math.cos(phase))-.66*air
  foot.rotation.x=-(hip.rotation.x+knee.rotation.x)*.65
  arm.rotation.x=rest*(side*.16-.15)-swing*.78-.17-amp*.33+air*(flying?2.7:.35)
  elbow.rotation.x=.22+amp*.92+rest*(.34+.06*breath)
  if(i===0&&air>.4&&!active&&!climbing){
   arm.rotation.z=(n?1:-1)*.72;arm.rotation.x=-.9;elbow.rotation.x=.55
   hip.rotation.x=n?-.55:.75;knee.rotation.x=n?-.45:-1.1
  }else if(i===4&&active&&n===1){
   // Thor raises Mjolnir high to summon lightning
   arm.rotation.x=2.75;elbow.rotation.x=.2;arm.rotation.z=-.25
  }else if(i===2&&active){
   // Doctor Strange holds out Eldritch mandalas
   arm.rotation.x=1.45;elbow.rotation.x=.35;arm.rotation.z=(n?1:-1)*.32
  }else if(i===1&&flying&&n===1){
   // Iron Man aims palm repulsor toward target
   arm.rotation.x=1.45;elbow.rotation.x=.15;arm.rotation.z=-.12
  }else{
   arm.rotation.z=side*((i===3?.21:.125)+rest*(.052+.022*breath))
  }
  if(i===3&&air>.15){
   arm.rotation.x=1.35+Math.tanh(vy*.2)*1.18
   arm.rotation.z=side*.42;elbow.rotation.x=.46
   hip.rotation.x=.74+n*.41;knee.rotation.x=-1.19
  }
  if(i===1&&flying){
   hip.rotation.x=-.44+n*.17;knee.rotation.x=-.27
   foot.rotation.x=-.52
   if(n===0){arm.rotation.x=-.78;arm.rotation.z=-.27;elbow.rotation.x=.16}
  }
  if(i===0&&active){
   arm.rotation.x=n?2.86:-.93;elbow.rotation.x=n?.22:.59
   body.rotation.x=.29;hip.rotation.x=n?-.45:1.04;knee.rotation.x=n?-.29:-1.39
  }
  if(i===0&&climbing){
   arm.rotation.x=2.27+.64*Math.sin(phase*1.8);elbow.rotation.x=.51
   hip.rotation.x=.76-.58*Math.sin(phase*1.8);knee.rotation.x=-hip.rotation.x*1.55
  }
 }
 ripple(speed,d)
 shadow.position.set(p.x,p.y-altitude+.026,p.z);shadow.material.opacity=Math.max(0,1-altitude*.17)
 ambient.position.copy(p).add(V(0,1.7,1));ambient.intensity=active?5.5:.95
 particles.rotation.y=time*.018;particles.position.y=Math.sin(time)*.5

 webStrands.forEach((s,idx)=>{
  s.visible=i===0&&active>0&&!!target
  if(s.visible){
   let a=arms[1][1].localToWorld(V(idx*.025,-.24,0)),b=target.position.clone()
   s.position.lerpVectors(a,b,.5);s.scale.set(1,a.distanceTo(b),1)
   s.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
  }
 })

 if(shockRing&&shockRing.visible){
  shockRing.scale.addScalar(11*d)
  shockRing.material.opacity=Math.max(0,1-shockRing.scale.x/7)
  if(shockRing.scale.x>=7)shockRing.visible=false
 }

 // Iron Man palm repulsor beam & Thor Bifrost sky lightning
 beam.visible=!!active&&[1,4].includes(i)
 if(beam.visible){
  let a=arms[1][1].localToWorld(V(0,-.32,0)),b=target.position.clone().add(V(0,1.35,0))
  if(i===4)a=b.clone().add(V((rand()-.5)*1.8,24,(rand()-.5)*1.8))
  beam.position.lerpVectors(a,b,.5);beam.scale.set(i===4?4.2:1.1,a.distanceTo(b),i===4?4.2:1.1);beam.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
 }

 for(let o of cores){
  if(!o.visible)continue
  o.children[0].rotation.y=time*1.8;o.children[0].position.y=1.55+.21*Math.sin(time*3)
  let hitDist=i===3&&active>0?4.5:2.1
  if(Math.hypot(p.x-o.position.x,p.z-o.position.z)<hitDist||active&&[1,4].includes(i)&&o===target&&active<.22){
   o.visible=false;score++;document.getElementById('progress').textContent=score+' / 3';tone(560+score*120)
   if(!flying&&o===target){active=0;velocity.multiplyScalar(.22)}
   if(score===3){let j=i;if(i<5)done.add(i);try{localStorage.mv039=JSON.stringify([...done])}catch{}home();detail(j,true);return}
   break
  }
 }

 let focus=p.clone().add(V(0,i===3?1.34:1.17,0)),radius=(i===3?3.52:3.05)+(w<h?.38:0)+.48*amp+(i===0&&active?1.55:0)
 const shoulder=(w<h?.23:.41)*(1-intro)
 focus.x+=cos*shoulder;focus.z+=sin*shoulder
 keyLight.position.copy(p).add(V(10,18,7));keyLight.target.position.copy(p)
 intro=Math.max(0,intro-d*(drag||speed>.2||air||active?4:.46))
 let orbit=yaw+2.68*intro*intro*(3-2*intro)
 let offset=V(-Math.sin(orbit)*Math.cos(pitch),Math.sin(pitch),Math.cos(orbit)*Math.cos(pitch))
 C.position.lerp(focus.clone().add(offset.multiplyScalar(radius-.52*intro)),1-Math.exp(-11*d))
 if(intro>0)C.position.copy(focus).add(offset)
 C.lookAt(focus);C.fov+=((active?69:54)-C.fov)*(1-Math.exp(-6*d));C.updateProjectionMatrix();renderer.render(S,C)

 if(weatherMode!=='clear'){
  c.save()
  for(let drop of weatherDrops){
   drop.y+=drop.vy*d*(weatherMode==='rain'?3.2:weatherMode==='snow'?.45:.35)
   drop.x+=(drop.vx+(weatherMode==='petals'?Math.sin(time*2+drop.z)*1.5:0))*d
   if(drop.y<0){drop.y=22;drop.x=rand()*64-32;drop.z=rand()*64-32}
   let pr=V(p.x+drop.x,drop.y,p.z+drop.z).project(C)
   if(pr.z>1||pr.z<-1)continue
   let sx=(pr.x+1)*w/2,sy=(1-pr.y)*h/2
   if(weatherMode==='rain'){c.strokeStyle='#93c5fd88';c.lineWidth=1.4;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-2,sy+14);c.stroke()}
   else if(weatherMode==='snow'){c.fillStyle='#ffffffcc';c.beginPath();c.arc(sx,sy,2.2,0,pi*2);c.fill()}
   else if(weatherMode==='petals'){c.fillStyle='#f9a8d4cc';c.beginPath();c.ellipse(sx,sy,3.5,2,time+drop.x,0,pi*2);c.fill()}
  }
  c.restore()
 }

 if(active&&i!==0||cool>0&&[2,5].includes(i)&&cool>1.74){
  let strength=active?Math.min(1,active*6):.35
  c.save();c.globalCompositeOperation='lighter'
  let centre=V(0,1,0).applyMatrix4(avatar.matrixWorld).project(C)
  let cx=(centre.x+1)*w/2,cy=(1-centre.y)*h/2
  let glow=c.createRadialGradient(cx,cy,0,cx,cy,u*.26)
  glow.addColorStop(0,worlds[i][3]+'58');glow.addColorStop(1,worlds[i][3]+'00');c.globalAlpha=strength;c.fillStyle=glow;c.fillRect(0,0,w,h)
  if(i===1){for(let [, ,foot] of legs){let f=foot.getWorldPosition(V()).project(C),x=(1+f.x)*w/2,y=(1-f.y)*h/2;c.shadowBlur=14;c.shadowColor='#62cfff';c.strokeStyle='#bffcff';c.lineWidth=u*.012;c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-cx)*.5,y+u*(.09+.05*rand()));c.stroke()}}
  if([0,2,5].includes(i)){c.strokeStyle=worlds[i][3];c.lineWidth=1.6;for(let n=0;n<42;n++){let a=n*2.4,r=u*(.22+((time*1.3+n*.239)%1)*.65);c.beginPath();c.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.lineTo(cx+Math.cos(a)*r*1.32,cy+Math.sin(a)*r*1.32);c.stroke()}}
  c.restore()
 }

 let goal=nearest().position.clone(),meters=Math.round(goal.distanceTo(p)),angle=Math.atan2(goal.x-p.x,p.z-goal.z)-yaw
 c.save();c.translate(w/2,h*(w<650?.255:.18));c.fillStyle='white';c.shadowColor='black';c.shadowBlur=5;c.textAlign='center';c.font='bold 14px monospace';c.fillText(meters+' m',0,33);c.rotate(angle);c.beginPath();c.moveTo(0,-14);c.lineTo(10,10);c.lineTo(0,5);c.lineTo(-10,10);c.closePath();c.fillStyle=worlds[i][3];c.fill();c.restore()

 let mr=Math.min(54,u*.085),mx=w-w*.05-mr,my=h*.27+mr
 c.save()
 c.beginPath();c.arc(mx,my,mr,0,pi*2);c.fillStyle='#070c19d0';c.fill()
 c.lineWidth=2;c.strokeStyle=worlds[i][3];c.stroke()
 c.strokeStyle='#ffffff22';c.lineWidth=1
 c.beginPath();c.moveTo(mx-mr,my);c.lineTo(mx+mr,my);c.moveTo(mx,my-mr);c.lineTo(mx,my+mr);c.stroke()
 for(let o of cores){
  if(!o.visible)continue
  let dx=o.position.x-p.x,dz=o.position.z-p.z,rx=(dx*cos+dz*sin)*mr/36,rz=(-dx*sin+dz*cos)*mr/36
  let d2=Math.hypot(rx,rz);if(d2>mr-6){rx*=((mr-6)/d2);rz*=((mr-6)/d2)}
  c.fillStyle=worlds[i][3];c.beginPath();c.arc(mx+rx,my+rz,4.5,0,pi*2);c.fill()
 }
 c.translate(mx,my);c.rotate(-dir-yaw)
 c.fillStyle='#ffffff';c.beginPath();c.moveTo(0,-7);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fill()
 c.restore()

 perf+=d;frames++;if(perf>1.5){if(frames/perf<42&&ratio>.65){ratio=Math.max(.65,ratio*.81);fit()}perf=frames=0}
}

let sparks=Array.from({length:175},()=>[rand(),rand(),rand()])
function frame(t){requestAnimationFrame(frame);let d=Math.min(.05,(t-last)/1000);last=t;if(box.open)return;if(!examining||i<0)time+=d;c.clearRect(0,0,w,h)
if(i>=0)return examining?showModel():tick(d)
if(matchMedia("(prefers-reduced-motion: reduce)").matches)return
for(let [a,b,k] of sparks){c.fillStyle='rgba(255,155,68,'+k+')';c.fillRect(a*w+Math.sin(time+k*90)*12,((b-time*.045*k)%1+1)%1*h,k*3,k*2)}}
requestAnimationFrame(frame)

function CPU(canvas){
 const ctx=canvas.getContext('2d'),local=new T.Matrix4(),model=new T.Matrix4(),m=new T.Matrix4(),light=V(.5,.88,.45).normalize(),tmp=V(),inv=new T.Matrix4()
 let res=1
 this.cpu=true;this.renderLists={dispose(){}}
 this.setPixelRatio=v=>res=Math.min(v,1)
 this.setSize=(a,b)=>{canvas.width=a*res;canvas.height=b*res}
 this.render=(scene,camera)=>{
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  let width=canvas.width,height=canvas.height,F=height*.5/Math.tan(camera.fov*pi/360),list=[],background=[],fg=[],floor=[]
  ctx.clearRect(0,0,width,height)
  function drawMesh(o,world,batch){
   m.multiplyMatrices(camera.matrixWorldInverse,world)
   let e=m.elements,g=o.geometry,mat=o.material,col=mat.color.getStyle(),depth=-e[14]
   if(batch&&(depth<-8||Math.abs(e[12])>depth*width/F*.5+12))return
   let a=g.attributes.position.array,idx=g.index?.array,verts=[]
   for(let j=0;j<a.length;j+=3){
    let X=a[j],Y=a[j+1],Z=a[j+2],z=depth-e[2]*X-e[6]*Y-e[10]*Z
    verts.push([width/2+F*(e[0]*X+e[4]*Y+e[8]*Z+e[12])/z,height/2-F*(e[1]*X+e[5]*Y+e[9]*Z+e[13])/z,z])
   }
   if(o.isPoints){ctx.fillStyle=col;for(let [x,y,z] of verts)if(z>1)ctx.fillRect(x,y,2,2);return}
   if(o.isLineSegments){
    for(let v=0;v<verts.length;v+=2){let a=verts[v],b=verts[v+1];if(a[2]<.1&&b[2]>.1||b[2]<.1&&a[2]>.1){let [l,r]=a[2]<.1?[a,b]:[b,a],t=(.12-l[2])/(r[2]-l[2]);for(let j=0;j<2;j++){let m=j?height/2:width/2;l[j]=m+((l[j]-m)*l[2]*(1-t)+(r[j]-m)*r[2]*t)/.12}l[2]=.12}}
    ctx.strokeStyle='#d3e0f32a';ctx.beginPath()
    for(let j=0;j<verts.length;j+=2){let [a,b,z]=verts[j],[x,y,d]=verts[j+1];if(z>.1&&d>.1){ctx.moveTo(a,b);ctx.lineTo(x,y)}}ctx.stroke();return
   }
   let output=batch?background:o===shadow||g.type==='RingGeometry'?floor:fg
   if(o===shadow){
    let ax=width/2+F*e[12]/depth,ay=height/2-F*e[13]/depth,r=F*.85/depth
    if(r>0){ctx.save();ctx.translate(ax,ay);ctx.scale(1,.4);let spot=ctx.createRadialGradient(0,0,0,0,0,r);spot.addColorStop(0,'#000b');spot.addColorStop(1,'#0000');ctx.globalAlpha=o.material.opacity;ctx.fillStyle=spot;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore()}
    return
   }
   let colors=mat.userData.shades
   if(!colors){colors=mat.userData.shades=[];for(let k=0;k<=16;k++)colors.push(mat.color.clone().multiplyScalar(.36+k*.072).getStyle())}
   for(let j=0;j<(idx?idx.length:verts.length);j+=3){
    let A=verts[idx?idx[j]:j],B=verts[idx?idx[j+1]:j+1],D=verts[idx?idx[j+2]:j+2]
    if(A[2]<.08||B[2]<.08||D[2]<.08||(B[0]-A[0])*(D[1]-A[1])>(D[0]-A[0])*(B[1]-A[1]))continue
    let shade=col
    if(mat.isMeshStandardMaterial){
     let n=g.attributes.normal;tmp.fromBufferAttribute(n,idx?idx[j]:j).transformDirection(world)
     shade=colors[Math.round(8+8*tmp.dot(light))]
    }
    output.push([A[2]+B[2]+D[2],A,B,D,shade])
   }
  }
  function paint(arr){arr.sort((a,b)=>b[0]-a[0]);for(let [,a,b,d,color] of arr){ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(d[0],d[1]);ctx.closePath();ctx.fill()}}
  scene.traverseVisible(o=>{
   if(o.isInstancedMesh){for(let j=0;j<o.count;j++){o.getMatrixAt(j,local);drawMesh(o,model.multiplyMatrices(o.matrixWorld,local),true)}}
   else if(o.isMesh&&o!==ground&&o!==shadow)drawMesh(o,o.matrixWorld,false)
   else if(o.isLineSegments||o.isPoints)list.push(o)
  })
  let horizon=height/2-F*Math.tan(pitch),base=Math.min(height,horizon+F*camera.position.y/35)
  let gradient=ctx.createLinearGradient(0,base,0,height+1);gradient.addColorStop(0,ground.material.color.getStyle());gradient.addColorStop(1,'#111621');ctx.fillStyle=gradient;ctx.fillRect(0,base,width,height-base)
  paint(background)
  for(let o of list)drawMesh(o,o.matrixWorld,false)
  paint(floor);drawMesh(shadow,shadow.matrixWorld,false);paint(fg)
 }
}
