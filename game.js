const worlds=[
['039','Ember City','About & education','#ff4d4d','I’m Siddhartha Singh, a prefinal-year Computer Science student at PSIT Kanpur, graduating in 2028. I build web applications and explore how AI can help people spot online threats.'],
['101','Arc Forge','Projects','#58daff','CyberGuard AI (phishing detector, SOC RAG copilot, Chrome extension & Android app), SafePath (real-time GPS road safety), CampusKart (campus marketplace & live WebSocket feeds), and SwasthFarm (poultry monitoring & AI biosecurity chatbot).'],
['404','Mirror Rift','Skills','#f59e0b','I use React and TypeScript for interfaces, Python and FastAPI or Node.js for APIs, and SQL and MongoDB for storage. My interests include AI evaluation and phishing detection.'],
['616','Verdant Core','Experience','#4ade80','I evaluate AI coding agents at Handshake AI and build web applications as a freelance developer. At PSIT Kanpur, I lead technical operations for Ignitia 2K27.'],
['777','Solar Crown','Achievements','#93c5fd','My team placed second at BuildForge with real-time collaboration tools. CyberGuard AI took Team Zeyotech to the semifinals of Build with Bharat 2.0 at NIT Delhi.'],
['013','Nevermore','Secret archive','#ff5757','You found the mansion. In my original portfolio, visitors search rooms for clues, restore power and trace a pattern to open the lockers.']
],c=fx.getContext('2d'),keys={},done=new Set(),link=(url,name)=>'<a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/'+url+'">'+name+' ↗</a> '
try{JSON.parse(localStorage.mv039||'[]').forEach(i=>done.add(i))}catch{}
let w,h,u,x=0,y=0,tx=0,ty=0,i=-1,z,score,gx,gy,last=0,ac,on=false,flash=0,msg='',time=0
const defaultWeather=['rain','snow','petals','rain','petals','clear']
let timeMode='auto',weatherMode='clear',gfxQuality=compactDevice?'low':'medium',thrusters=[],webStrands=[],shockRing=null,weatherDrops=[]
try{if(['low','medium','high'].includes(localStorage.graphics039))gfxQuality=localStorage.graphics039}catch{}
let shakeTime=0,mjolnirThrow=0,mjolnirMesh=null,nearStation=null

function resize(){fx.width=w=innerWidth;fx.height=h=innerHeight;u=Math.min(w,h)}
resize();onresize=resize

let introActive=true,entrance

function tone(f,dur=.55,type='sine',vol=.08){
 if(!on||!ac)return
 let o=ac.createOscillator(),g=ac.createGain()
 o.type=type;o.connect(g);g.connect(ac.destination)
 o.frequency.value=f;g.gain.setValueAtTime(vol,ac.currentTime)
 g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur)
 o.start();o.stop(ac.currentTime+dur)
}

let stepNoise
function footfall(force){
 if(!on||!ac)return
 if(!stepNoise){
  stepNoise=ac.createBuffer(1,Math.floor(ac.sampleRate*.16),ac.sampleRate)
  const samples=stepNoise.getChannelData(0)
  for(let n=0;n<samples.length;n++)samples[n]=Math.random()*2-1
 }
 const source=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain()
 source.buffer=stepNoise;filter.type='lowpass'
 filter.frequency.value=[840,1700,730,340,1250,570][i]
 const t=ac.currentTime
 gain.gain.setValueAtTime(.13*force,t)
 gain.gain.exponentialRampToValueAtTime(.0001,t+.13)
 source.connect(filter).connect(gain).connect(ac.destination);source.start()
 tone([100,86,120,48,73,90][i],i===3?.21:.1,'sine',.052*force)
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

const introTrack='music/The Avengers Ringtone.mp3'
const worldTracks=[
 'music/Post Malone, Swae Lee - Sunflower (Spider-Man Into the Spider-Verse).mp3',
 'music/Legends Never Die  Avengers Endgame.mp3',
 'music/strange.mp3', // Christine & Stephen
 'music/hulk.mp3', // Come and Get Your Love
 'music/SIENNA SPIRO - The End Of The World (From “Avengers Doomsday”).mp3',
 null  // Vesper (add song path here)
]
let bgm=null,bgmSrc=''
const audioCache=new Map([[introTrack,document.getElementById('openingAudio')]])
function bufferTrack(src,mode='auto'){
 if(!src)return
 let track=audioCache.get(src)
 if(!track){
  track=new Audio()
  track.preload=mode;track.src=encodeURI(src)
  if(mode==='auto')track.load()
  audioCache.set(src,track)
 }else if(mode==='auto'&&track.preload!=='auto'){
  track.preload='auto'
  if(track.readyState<2&&track.paused&&track.networkState!==2)track.load()
 }
 return track
}
// Use the opening animation to buffer the two small, artwork-free tracks.
function warmHeroSongs(){
 if(saveBytes)return
 bufferTrack(worldTracks[2])
 bufferTrack(worldTracks[3])
}
function prepareWorldAudio(){
 if(saveBytes)return
 warmHeroSongs()
 for(const src of worldTracks)bufferTrack(src,'metadata')
 // Warm visible choices before a tap without fetching the whole carousel.
 if(!compactDevice||typeof IntersectionObserver==='undefined')return
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(entry.intersectionRatio<.55)continue
   observer.unobserve(entry.target)
   if(i<0&&on)bufferTrack(worldTracks[Number(entry.target.dataset.world)])
  }
 },{root:cards,rootMargin:'0px 90px',threshold:.55})
 for(const button of cards.children)observer.observe(button)
 setTimeout(()=>observer.disconnect(),30000)
}
if(!compactDevice)prepareWorldAudio()

function playMusic(src,loop=true){
 if(!src){stopMusic();return}
 if(bgmSrc===src&&bgm){bgm.muted=!on;if(on&&bgm.paused)bgm.play().catch(()=>{});return}
 stopMusic()
 bgmSrc=src
 bgm=bufferTrack(src)
 if(bgm.currentTime>0)bgm.currentTime=0
 bgm.loop=loop;bgm.volume=.55;bgm.muted=!on
 if(on){
  const selected=bgm
  return selected.play().catch(error=>{
   if(bgm!==selected||!on||error.name!=='NotAllowedError')return
   // Some mobile browsers require a new gesture for each media element.
   const retry=()=>{
    document.removeEventListener('pointerup',retry,true)
    if(bgm===selected&&on&&selected.paused)selected.play().catch(()=>{})
   }
   document.addEventListener('pointerup',retry,true)
  })
 }
}
function stopMusic(){
 if(bgm){bgm.pause();bgm.currentTime=0;bgm=null}
 bgmSrc=''
}

function setSound(enabled){on=enabled;sound.setAttribute('d',on?'M16 7q5 5 0 10M19 4q8 8 0 16':'m16 9 6 6m0-6-6 6')
 if(bgm){bgm.muted=!on;if(on&&bgm.paused)bgm.play().catch(()=>{})}
}
audio.onclick=()=>{setSound(!on);ac??=new AudioContext();tone(440)}

function openSettings(){
 reset()
 popup('Settings','<h2>Sound & Graphics</h2>'+
  '<button onclick="audio.click();openSettings()">Sound: '+(on?'ON':'OFF')+'</button>'+
  '<button onclick="toggleGyro().then(openSettings)">Gyroscope: '+(gyroOn?'ON':'OFF')+'</button>'+
  '<button onclick="setGfx(\'high\')">Graphics: High '+(gfxQuality==='high'?'✓':'')+'</button>'+
  '<button onclick="setGfx(\'medium\')">Graphics: Medium '+(gfxQuality==='medium'?'✓':'')+'</button>'+
  '<button onclick="setGfx(\'low\')">Graphics: Low '+(gfxQuality==='low'?'✓':'')+'</button>'+
  '<button onclick="portfolio()">Lightweight Portfolio Mode →</button>')
}
function saveGraphics(q){
 gfxQuality=q
 try{localStorage.graphics039=q}catch{}
}
function setGfx(q){
 saveGraphics(q)
 if(i>=0){let cur=i;fly(cur,inStreet)}else openSettings()
}
settings.onclick=openSettings

function render(){
 count.innerHTML='<b>'+done.size+' / 5</b> cleared'
 cards.innerHTML=worlds.slice(0,done.size===5?6:5).map(([n,t,s,col],j)=>'<button data-world="'+j+'" style="--img:url('+j+'.webp);--c:'+col+'" onpointerenter="if(!compactDevice)bufferTrack(worldTracks['+j+'])" onpointerdown="bufferTrack(worldTracks['+j+'])" onfocus="bufferTrack(worldTracks['+j+'])" onclick="chooseWorld('+j+',this)"><canvas class="seat" aria-hidden="true" width="160" height="160"></canvas><div><small>'+roster[j]+' / '+n+'</small>'+t+'</div>'+(done.has(j)?'<span class="cleared" aria-label="Cleared">✓</span>':'')+'</button>').join('')
}
render()

function popup(title,body){box.scrollTop=0;box.innerHTML='<div class=row><div class=label>'+title+'</div><button aria-label="Close" onclick="box.close()">✕</button></div>'+body;if(!box.open)box.showModal()}
function portfolio(){resumeMenu()}
menu.onclick=portfolio
function detail(j){chapterView(j)}

const T=THREE,V=(...a)=>new T.Vector3(...a),pi=Math.PI,rand=Math.random
const powers=['Web Swing','Repulsor Flight','Eldritch Blink','Gamma Smash','Bifrost Bolt','Shadow Rush']
const tips=[
 'Q Start / release swing · E Roof zip · F Web hang / rooftop bio',
 'Q Flight · Space Rise · C Descend · Shift Boost · E Repulsor · F Suit scan',
 'Q Blink · E Draw / change preview · F Meditate',
 'Q Gamma smash · F Gamma roar',
 'Q Throw hammer · E Lightning · F Sit on throne',
 'Explore the misty forest & Nevermore Secret Archive (F)'
]
let intro=0,keyLight,obstacles=[],renderer,S,C,avatar,body,legs,arms,scarf,shadow,cores,ambient,beam,particles,ground,run=0,yaw=0,pitch=.35,vy=0,cool=0,active=0,target,moveX=0,moveZ=0,drag=null,step=0,zoom=0,dir=0,perf=0,frames=0,ratio=1
const velocity=V(),up=V(0,1,0),black=0x131927

function group(parent,a=0,b=0,d=0){let m=new T.Group();parent.add(m);m.position.set(a,b,d);return m}
function mat(color,metalness=.28){return new T.MeshStandardMaterial({color,metalness,roughness:.43})}
function lit(color){return new T.MeshBasicMaterial({color})}
function mesh(parent,g,m,a=0,b=0,d=0){let o=new T.Mesh(g,m);parent.add(o);o.position.set(a,b,d);return o}
function block(p,m,x,y,z,a,b,d){return mesh(p,new T.BoxGeometry(a,b,d),m,x,y,z)}
function ball(p,m,x,y,z,a,b,d){let o=mesh(p,new T.SphereGeometry(1,renderer.cpu?7:16,renderer.cpu?5:12),m,x,y,z);o.scale.set(a,b,d);return o}
function taper(p,m,y,top,bot,height,depth=1){let o=mesh(p,new T.CylinderGeometry(top,bot,height,renderer.cpu?6:10),m,0,y);o.scale.z=depth;return o}

function hero(glow,preview){
 avatar=group(S);body=group(avatar,0,1);legs=[];arms=[];scarf=[]
 // Portal previews need scenery only. Never construct a disposable hero
 // beneath a loading GLB, including during the jump off a card.
 drapery=glbRig=mjolnir=null;thrusters=[];mandalas=[]
 if(!preview){
  if(renderer.cpu||!modelFiles[i])outfit(glow)
  else mountModel(i,avatar)
 }
 let map=document.createElement('canvas');map.width=map.height=128;let q=map.getContext('2d'),g=q.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#000d');g.addColorStop(1,'#0000');q.fillStyle=g;q.fillRect(0,0,128,128)
 shadow=mesh(S,new T.PlaneGeometry(2,1.3),new T.MeshBasicMaterial({map:new T.CanvasTexture(map),transparent:true,depthWrite:false}));shadow.rotation.x=-pi/2
}

function build(preview=false){
 let color=worlds[i][3],glow=lit(color),stone=mat([0x3b4252,0x44566a,0x403454,0x324d46,0xb3976d,0x292431][i]),dark=mat(black)
 S=new T.Scene();S.fog=new T.FogExp2(color,.011);C=new T.PerspectiveCamera(61,w/h,.08,180)
 S.add(new T.HemisphereLight(0xf1f6ff,0x6e7385,1.22))
 let sun=new T.DirectionalLight(0xffebd8,1.65);keyLight=sun
 sun.position.set(10,18,7);S.add(sun,sun.target)
 if(renderer.shadowMap){
  const useShadows=gfxQuality!=='low'
  renderer.shadowMap.enabled=useShadows
  renderer.shadowMap.autoUpdate=gfxQuality==='high'
  renderer.shadowMap.needsUpdate=useShadows
  renderer.shadowMap.type=T.PCFSoftShadowMap
  if(T.ACESFilmicToneMapping)renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.12
  if(gfxQuality!=='high')sun.position.set(30,54,21)
  sun.castShadow=useShadows
  const smRes=gfxQuality==='high'?1536:1024
  sun.shadow.mapSize.set(smRes,smRes)
  Object.assign(sun.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:.5,far:48})
  if(gfxQuality==='medium')Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,far:110})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=gfxQuality==='high'?.022:.055
  sun.shadow.bias=-.00018
 }
 ambient=new T.PointLight(color,9,5);S.add(ambient)
 hero(glow,preview)
 avatar.traverse(o=>{if(o.isMesh)o.castShadow=gfxQuality==='high'})
 obstacles=[]
 let batches=new Map()
 function prop(shape,m,x,y,z,a,b,d,rot=0,tilt=0){
  let key=shape+m.uuid;if(!batches.has(key))batches.set(key,[shape,m,[]])
  let o=new T.Object3D();o.position.set(x,y,z);o.scale.set(a,b,d);o.rotation.set(0,rot,tilt);o.updateMatrix();batches.get(key)[2].push(o.matrix)
 }
 if(inStreet)battleStreet(prop)
 else landscape(prop,stone,dark,glow)
 ground.receiveShadow=true
 for(let [type,m,arr] of batches.values()){
  let geo=[()=>new T.BoxGeometry(),()=>new T.OctahedronGeometry(),()=>new T.CylinderGeometry(.46,.57,1,8),()=>new T.IcosahedronGeometry(1,gfxQuality==='high'?1:0),()=>new T.ConeGeometry(.58,1,8)][type]()
  let o=new T.InstancedMesh(geo,m,arr.length);arr.forEach((v,k)=>o.setMatrixAt(k,v));o.receiveShadow=!!m.isMeshStandardMaterial;o.castShadow=!!m.isMeshStandardMaterial&&type!==1;S.add(o)
 }
 cores=[]
 beam=mesh(S,new T.CylinderGeometry(.04,.06,1,6),glow);beam.visible=false
 webStrands=i===0?[webCable()]:[]
 shockRing=mesh(S,new T.RingGeometry(.8,1.15,32),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.85}))
 shockRing.rotation.x=-pi/2;shockRing.visible=false

 // Flying Mjolnir mesh for Thor's Q throw
 mjolnirMesh=group(S,0,-50,0)
 taper(mjolnirMesh,mat(0x5c3a21,.15),0,.022,.022,.4)
 block(mjolnirMesh,mat(0xcbd5e1,.85),0,-.2,0,.18,.18,.32)
 mjolnirMesh.visible=false

 const pCount=renderer.cpu?160:gfxQuality==='low'?250:gfxQuality==='medium'?500:850
 let vec=[];for(let k=0;k<pCount;k++)vec.push(rand()*80-40,rand()*22-1,rand()*80-40)
 particles=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vec,3)),new T.PointsMaterial({color,size:.075}));S.add(particles)

 buildAbilities()
 fxRig=renderer.cpu?null:powerEffects(color)
 weatherDrops=[]
 for(let k=0;k<(renderer.cpu?60:320);k++)weatherDrops.push({x:rand()*64-32,y:rand()*24,z:rand()*64-32,vx:(rand()-.5)*.8,vy:-(4+rand()*6)})
}

let view=document.createElement('canvas');view.id='view';fx.before(view)
function fit(){inspectDirty=true;resize();if(!C)return;ratio=Math.min(ratio,Math.sqrt(pixelBudget()/(w*h)));C.aspect=w/h;C.updateProjectionMatrix();if(!renderer.cpu)renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)}
onresize=()=>{reset();fit()}
function reset(){releaseStick();drag=null;lookX=lookY=0;gyroLast=null;if(typeof suit!=='undefined'&&suit)suit.up=suit.down=false;for(let k in keys)keys[k]=false}
let heroReturn=null
function returnToCards(after){
 if(heroReturn||i<0)return
 const index=i
 // Keep the active skeleton alive when the rest of the world is released.
 if(glbRig){
  if(i===0){glbRig.root.rotation.set(0,0,0);glbRig.root.position.set(0,0,0)}
  glbRig.root.removeFromParent()
  stagedModels.set(index,glbRig)
 }
 home()
 const card=cards.children[index]
 if(!card||renderer.cpu||matchMedia('(prefers-reduced-motion: reduce)').matches){
  after?.()
  return
 }
 const menu=document.querySelectorAll('main,header,footer')
 menu.forEach(node=>node.inert=true)
 document.body.classList.add('assembling')
 introOverlay.classList.add('opening')
 introOverlay.hidden=false
 introOverlay.prepend(view)
 const skip=document.getElementById('skipIntro')
 const label=skip.textContent
 skip.textContent='Skip return ↗'
 const arrival=createArrivals(performance.now(),index)
 function finish(){
  if(!heroReturn)return
  heroReturn=null
  arrival.dispose()
  fx.before(view)
  introOverlay.hidden=true
  document.body.classList.remove('assembling')
  document.body.style.removeProperty('--arrival-dim')
  menu.forEach(node=>node.inert=false)
  seatLoop.sync(index,last)
  seatLoop.draw(last)
  skip.onclick=null;skip.textContent=label
  card.focus({preventScroll:true})
  after?.()
 }
 skip.onclick=finish
 heroReturn={finish,draw(t){
  seatLoop.paint(t,index)
  if(arrival.draw(t))finish()
 }}
 heroReturn.draw(last)
}

function home(preserveCards=false,keepMusic=false){
 if(!keepMusic)stopMusic()
 c.clearRect(0,0,w,h)
 inStreet=false;sequence=null;cinema.hidden=true
 releaseWindows()
 drawnGate=crossing=nearStation=null
 box.close();i=-1;reset();scene.style.backgroundImage='';document.body.className='';hud.hidden=true;ironhud.hidden=true;interact.hidden=true;if(preserveCards!==true)render()
 modelRequest?.abort();modelStatus.hidden=true;glbRig=null
 if(S){keyLight.shadow.dispose();disposeObject(S);S=C=null;renderer.renderLists.dispose()}
}

let inspectDirty=true,examining=false,inspectYaw=0,inspectPitch=0,inspectDist=1.65
function inspectModel(enable){
 if(crossing)return
 inspectDirty=true;examining=enable;meterTime=last;meterFrames=0
 inspectHero.textContent=enable?'Resume':'Hero view'
 document.body.className=enable?'play inspecting':'play'
 if(!enable)return
 reset();intro=0
 inspectYaw=pi-dir-.17;inspectPitch=.055;inspectDist=1.65
}
inspectHero.onclick=()=>inspectModel(!examining)
view.onwheel=e=>{
 if(!examining)return
 e.preventDefault()
 inspectDirty=true;inspectDist=T.MathUtils.clamp(inspectDist+e.deltaY*.002,.86,3.2)
}
function showModel(){
 inspectDirty=false
 const scale=(glbRig?.height||1.9)/1.9
 const distance=inspectDist*scale*Math.max(1,.7/C.aspect)
 const focus=avatar.position.clone().add(V(0,scale*(1.45-.35*(inspectDist-1.65)),0))
 C.position.copy(focus).addScaledVector(V(-Math.sin(inspectYaw)*Math.cos(inspectPitch),Math.sin(inspectPitch),Math.cos(inspectYaw)*Math.cos(inspectPitch)),distance)
 C.fov=39;C.updateProjectionMatrix();C.lookAt(focus);renderWindows(0);renderer.render(S,C)
}
function pixelBudget(){return compactDevice&&gfxQuality==='low'?310000:gfxQuality==='low'?420000:gfxQuality==='medium'?950000:1650000}
function fly(j,street=false,fromCard=false){
 // Start playback in the tap handler before disposing the previous scene.
 playMusic(worldTracks[j])
 // Keep manual weather when rebuilding the same world for lighting or graphics.
 if(i!==j)setWeather(defaultWeather[j])
 if(typeof seatLoop!=="undefined")seatLoop.stop()
 home(fromCard,true);stableWindows=0;inStreet=street;meterTime=last;meterFrames=0
 if(!renderer){if(view.getContext('webgl2',{alpha:true,antialias:false})||view.getContext('webgl',{alpha:true,antialias:false}))renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:false,powerPreference:'high-performance'});else renderer=new CPU(view)}
 acro=null;resetSwing();roofZip.hidden=j!==0;windup=impact=turnLean=castAge=0;smashing=false;fxRig=null
 intro=matchMedia("(prefers-reduced-motion: reduce)").matches?0:1;i=j;score=run=vy=active=cool=dir=perf=frames=shakeTime=mjolnirThrow=0;velocity.set(0,0,0);yaw=0;pitch=.17;dir=-yaw;target=null
 inspectModel(false);document.body.style.setProperty('--world',worlds[i][3]);scene.style.backgroundImage='url('+i+'.webp)';hud.hidden=false;ironhud.hidden=i!==1
 build()
 const maxPix=pixelBudget()
 ratio=Math.min(compactDevice&&gfxQuality!=='high'?1.12:1.5,devicePixelRatio,Math.sqrt(maxPix/(w*h)));fit();C.position.set(-1.35,1.55,-2.32);C.lookAt(0,1.24,0)
 if(inStreet){
  document.body.className='play cinematic'
  hud.hidden=ironhud.hidden=true;cinema.hidden=false
  sequence=soloSequence();return
 }
 showWorldControls(j)
}
function showWorldControls(j){
 showAbilityControls()
 daynight.textContent=S.userData.night?'☀ Day':'☾ Night'
 hint.textContent=j===0?'WASD Move · Q Auto swing · E Roof · Space Jump · Shift + Space Running flip · F Inspect · Drag to turn':'WASD Move · C Walk · Shift Sprint · Space Jump · Q/E Powers · F Inspect · R View'
 if(j===1)hint.textContent='WASD Fly · Shift Boost · Drag to steer · F Inspect'
 cast.textContent=powers[i];hud.innerHTML=roster[i]+" • "+worlds[i][1]+'<button id="progress" onclick="showMap()"></button><small>'+tips[i]+' · X '+skillNames[i]+'</small>'
 refreshProgress();tone(240)
}
// Give the media pipeline a turn before synchronous world generation.
let choosingWorld=false
function exploreChapter(index){
 if(i>=0)return fly(index)
 box.close()
 chooseWorld(index)
}
function chooseWorld(index,card){
 if(choosingWorld||heroReturn||cardJump||i>=0)return
 const launch=()=>card?jumpFromCard(index,card):fly(index)
 if(!compactDevice||!on||!worldTracks[index])return launch()
 choosingWorld=true
 const ready=playMusic(worldTracks[index])
 const enter=()=>{
  choosingWorld=false
  if(i<0&&!box.open&&!heroReturn)launch()
  else if(i<0)stopMusic()
 }
 // Never hold up the controls waiting for a slow stream.
 Promise.race([ready,new Promise(resolve=>setTimeout(resolve,180))]).then(enter)
}
start.onpointerdown=()=>bufferTrack(worldTracks[0])
start.onclick=()=>{
 if(choosingWorld||heroReturn||cardJump||i>=0)return
 // The swing starts at the seated hero, even after scrolling the mobile carousel.
 cards.scrollLeft=0
 chooseWorld(0,cards.querySelector('[data-world="0"]'))
}
fightBtn.onclick=sceneBack.onclick=switchFight
scenePlay.onclick=()=>sequence?.replay()
sceneSlow.onclick=()=>{
 if(!sequence)return
 sequence.slow=!sequence.slow
 sceneSlow.textContent=sequence.slow?'Normal speed':'Slow motion'
}

function toggleDayNight(){
 if(i<0)return
 timeMode=(timeMode==='night'||(timeMode==='auto'&&[0,1,2,5].includes(i)))?'day':'night'
 let savedPos=avatar.position.clone(),savedScore=score,savedCores=cores.map(c=>c.visible)
 let cur=i;fly(cur)
 avatar.position.copy(savedPos);score=savedScore
 cores.forEach((c,idx)=>{if(!savedCores[idx])c.visible=false})
 refreshProgress()
}
function setWeather(mode){
 weatherMode=mode
 weatherbtn.textContent=mode[0].toUpperCase()+mode.slice(1)
}
function cycleWeather(){
 const modes=['clear','rain','snow','petals']
 setWeather(modes[(modes.indexOf(weatherMode)+1)%modes.length])
}
daynight.onclick=toggleDayNight
weatherbtn.onclick=cycleWeather

let webSide=1,windup=0,impact=0,turnLean=0,smashing=false,castAge=0,blinkStart,blinkEnd,fxRig
// Maximum acceleration, braking and yaw rate in metres/s² and radians/s.
// The controller owns ordinary ground travel only. Powers keep their physics.
const gaitProfiles=[
 {drive:31,brake:42,yaw:13.5}, // Spider-Man
 {drive:24,brake:34,yaw:10.1}, // Iron Man
 {drive:26,brake:35,yaw:11.4}, // Strange
 {drive:19,brake:28,yaw:8.3},  // Hulk
 {drive:23,brake:32,yaw:9.7},  // Thor
 {drive:30,brake:39,yaw:12.7}  // Vesper
]
function signedTurn(from,to){
 const angle=to-from
 return Math.atan2(Math.sin(angle),Math.cos(angle))
}
function groundDrive(input,dt,limit){
 const profile=gaitProfiles[i],speed=velocity.length()
 const pressure=Math.min(1,input.length())
 const heading=speed>.01?Math.atan2(-velocity.x,-velocity.z):dir
 const target=pressure>.01?Math.atan2(-input.x,-input.z):heading
 const gap=signedTurn(heading,target)
 const reverse=Math.abs(gap)>2.08&&speed>.45
 // Brake on the old line for reversals. On corners, shorten the stride
 // and bend the travel path while the head turns toward the next step.
 const bend=T.MathUtils.smoothstep(Math.abs(gap),.28,2.08)
 const nextHeading=reverse?heading:speed<=.45?target:
  heading+T.MathUtils.clamp(gap,-profile.yaw*dt,profile.yaw*dt)
 const alignment=T.MathUtils.smoothstep(Math.abs(signedTurn(dir,target)),.65,2.9)
 const desired=reverse?0:pressure*limit*(1-.29*bend)*(1-.83*alignment)
 const rate=desired>speed?profile.drive:profile.brake
 const change=desired-speed
 const amount=Math.min(rate*dt,Math.abs(change)*(1-Math.exp(-20*dt)))
 const next=Math.abs(change)<.024?desired:speed+Math.sign(change)*amount
 velocity.set(-Math.sin(nextHeading)*next,0,-Math.cos(nextHeading)*next)
}
function steerStride(input,speed,d){
 const gait=suit.gait??={spin:0,brake:0,speed:0,pivot:0,plant:0}
 const profile=gaitProfiles[i]
 const moving=input.lengthSq()>.0001
 const desired=moving?Math.atan2(-input.x,-input.z):dir
 let gap=signedTurn(dir,desired)
 if(Math.abs(gap)>pi-.025)gap=Math.sign(gait.spin||1)*Math.abs(gap)
 const rate=profile.yaw*(1-.22*T.MathUtils.smoothstep(speed,3,9))
 const goal=T.MathUtils.clamp(gap*13,-rate,rate)
 gait.spin+=(goal-gait.spin)*(1-Math.exp(-26*d))
 const angle=Math.sign(gap)===Math.sign(gait.spin)?Math.sign(gap)*Math.min(Math.abs(gap),Math.abs(gait.spin)*d):0
 dir+=angle
 const turning=angle/Math.max(.001,d*rate)
 const slowing=T.MathUtils.clamp((gait.speed-speed)/Math.max(.001,d*profile.brake),0,1)
 // Keep the same leading boot throughout the last braking step.
 if(slowing>.1&&gait.brake<.08)gait.plant=Math.sin(run)>=0?1:-1
 gait.speed=speed
 gait.brake+=(slowing-gait.brake)*(1-Math.exp(-(slowing>gait.brake?18:8)*d))
 gait.pivot+=(Math.abs(turning)*(1-T.MathUtils.smoothstep(speed,1.7,5))-gait.pivot)*(1-Math.exp(-16*d))
 turnLean+=(turning*(.38+.62*Math.min(1,speed/5))-turnLean)*(1-Math.exp(-13*d))
 return gait
}
function strideSpeed(){
 return keys.shift?9.2:keys.c?1.78:5.55+3.65*stickBoost
}
// Keep turns local to the skeleton so the chase camera and collider stay upright.
let acro=null
function beginAcro(kind,duration){
 if(!suit.reduced&&glbRig)acro={kind,duration,t:0,queued:false}
}
function leap(){
 if(tracing()||crossing||i<0||windup||smashing||((i===1||i===4)&&active))return
 if(acro?.kind==='roll'){acro.queued=true;return}
 if(i===0&&(climbing||active))return takeoff()
 if(avatar.position.y<=rooftop+.04&&vy<=0){
  windup=jumpStyles[i].load
  suit.landed=Infinity
 }
}
function takeoff(){
 if(i===0){
  if(climbing){velocity.copy(wallNormal).multiplyScalar(8);climbing=false}
  else if(!active&&avatar.position.y>rooftop+.05)return
  beginAcro((keys.shift||stickBoost>.6)&&velocity.length()>5?'flip':'leap',.82)
  releaseWeb();vy=Math.max(vy,8.5);tone(320);return
 }
 if(i>=0&&avatar.position.y<=rooftop+.08&&vy<=0){
  vy=jumpStyles[i].lift
  suit.jumping=true
  if(i===3&&!suit.reduced)fxRig?.burst(avatar.position,1.7)
  tone(i===3?140:320)
 }
}
function nearest(){
 let a=avatar.position,avail=cores.filter(c=>c.visible)
 if(!avail.length){
  if(stations.length){
   const st=stations[S.userData.route]||stations[0]
   return {position:V(st.x,st.y,st.z),station:st}
  }
  return {position:V(0,0,-29)}
 }
 // Break near-ties in favour of the direction the player is looking.
 const forward=V(Math.sin(yaw),0,-Math.cos(yaw))
 function cost(o){
  const delta=o.position.clone().sub(a)
  return delta.length()-.19*delta.dot(forward)
 }
 return avail.reduce((b,o)=>cost(o)<cost(b)?o:b)
}
function power(isQ=false){
 if(tracing()||crossing||i<0||cool>0||box.open||examining)return
 windup=0;castAge=0
 if(!(i===4&&isQ)){suit.jumping=false;suit.landed=Infinity}
 if(i===0){
  attachLine()
  return
 }
 if(i===1)return toggleFlight()
 if(i===4&&isQ&&mjolnirThrow<=0){
  // Thor: Throw & Retrieve Mjolnir
  target=nearest();mjolnirThrow=1.1;cool=1.4;foley('lightning')
  return
 }
 target=nearest();cool=[2,4.5,2.8,3.2,3.8,2][i];active=[.75,3.4,.55,1.2,.55,.75][i]
 foley(['web','jet','blink','smash','lightning','shadow'][i])
 if(shockRing&&i===5){
  shockRing.position.set(avatar.position.x,rooftop+.12,avatar.position.z)
  shockRing.scale.setScalar(.4);shockRing.visible=true
 }
 if(i===2){
  blinkStart=avatar.position.clone();blinkEnd=blinkStart.clone().lerp(target.position,.82);velocity.set(0,0,0);vy=0
 }
 if(i===3){
  smashing=true;active=1.75;vy=15.5
  let dirVec=target.position.clone().sub(avatar.position);dirVec.y=0
  if(dirVec.length()>.1)velocity.copy(dirVec.multiplyScalar(1/1.53).clampLength(0,14))
 }
}
function smashLanding(){
 smashing=false;active=.16;velocity.multiplyScalar(.2)
 shakeTime=.28;foley('smash')
 shockRing.position.copy(avatar.position);shockRing.position.y+=.09
 shockRing.scale.setScalar(.4);shockRing.visible=true
   // Shatter nearby destructible gorge rocks
  for(let rock of destructibles){
   if(rock.userData.alive&&rock.position.distanceTo(avatar.position)<12){
    rock.userData.alive=false
    rock.userData.vy=8+rand()*5
    rock.userData.vx=(rock.position.x-avatar.position.x)*2
    rock.userData.vz=(rock.position.z-avatar.position.z)*2
   }
  }
}
function doInteract(){
 if(suit.moment||nearStation?.moment)return momentAction()
 if(i===4&&(suit.throne||nearStation?.throne))return royalAction()
 if(!nearStation)return
 if(nearStation.isPortal)return enterGate(nearStation.gate)
 visitStop(nearStation)
}
interact.onclick=doInteract
roofZip.onclick=zipRoof
extra.onclick=castSkill
secondary.onclick=()=>{if(i===1)repulsor();else if(i===2)drawPortal();else if(i===4)power(true)}
for(const [button,key] of [[jump,'up'],[liftDown,'down']]){
 button.onpointerdown=e=>{
  if(i===1&&active){button.setPointerCapture(e.pointerId);suit[key]=true}
 }
 button.onlostpointercapture=()=>{if(suit)suit[key]=false}
}
cast.onpointerdown=e=>{
 if(i===0){cast.setPointerCapture(e.pointerId);power()}
}
cast.onclick=e=>{if(i!==0||!e.detail)power(false)};jump.onclick=leap
onkeydown=e=>{
 if(heroReturn){
  if(e.key==='Escape')heroReturn.finish()
  return
 }
 if(typeof cardJump!=="undefined"&&cardJump){if(e.key==="Escape")cardJump.skip=true;return}
 let k=e.key.toLowerCase();if(box.open||i<0)return
 if(crossing)return
 if(avatar.userData.loading){if(k==='escape'){cardJump&&(cardJump.skip=true);if(!cardJump)home()}return}
 if(suit.moment){
  if(!e.repeat&&(k==='f'||k==='escape'))momentAction()
  return
 }
 if(suit.throne){
  if(!e.repeat&&(k==='f'||k==='escape'))royalAction()
  return
 }
 if(k==='b'&&!e.repeat)return switchFight()
 if(inStreet){
  if(k==='escape')return switchFight()
  if(k===' '){e.preventDefault();if(!e.repeat)sceneSlow.onclick()}
  if(!e.repeat&&['q','e','x','r'].includes(k))sequence.replay()
  return
 }
 if(k==='r'&&!e.repeat){inspectModel(!examining);return}
 if(examining){if(k==='escape')inspectModel(false);return}
 keys[k]=true
 if(k===' '){e.preventDefault();if(!e.repeat)leap()}
 if(k==='x'&&!e.repeat)return castSkill()
 if(i===2&&k==='e'&&!e.repeat)return drawPortal()
 if(i===1&&k==='e'&&!e.repeat)return repulsor()
 if(i===0&&k==='e'&&!e.repeat)return zipRoof()
 if((k==='e'||k==='q')&&!e.repeat)power(k==='q')
 if(k==='m'&&!e.repeat)showMap()
 if(k==='tab'&&!e.repeat&&document.activeElement===document.body){e.preventDefault();portfolio()}
 if(k==='f'&&!e.repeat)doInteract()
 if(k==='n'&&!e.repeat)toggleDayNight()
 if(k==='v'&&!e.repeat)cycleWeather()
 if(k==='g'&&!e.repeat)toggleGyro()
 if(k==='escape')returnToCards()
}
onkeyup=e=>keys[e.key.toLowerCase()]=false;onblur=reset
let gyroOn=false,gyroLast=null
function onGyro(e){
 if(e.alpha===null&&e.beta===null&&e.gamma===null)return
 const a=e.alpha||0,b=e.beta||0,g=e.gamma||0
 if(i<0){
  window.gyroParallax={x:T.MathUtils.clamp(g/35,-1,1),y:T.MathUtils.clamp((b-45)/35,-1,1)}
  return
 }
 if(drag||suit?.moment||suit?.throne||box.open){gyroLast=null;return}
 if(!gyroLast){gyroLast={a,b};return}
 let da=a-gyroLast.a
 if(da>180)da-=360;if(da<-180)da+=360
 const db=b-gyroLast.b
 gyroLast={a,b}
 if(examining){
  inspectDirty=true;inspectYaw-=da*.012;inspectPitch=T.MathUtils.clamp(inspectPitch-db*.008,-.4,.65)
 }else{
  if(Math.abs(da)<35&&Math.abs(db)<35){lookX-=da*.014;lookY-=db*.01}
 }
}
async function toggleGyro(){
 if(gyroOn){
  gyroOn=false;gyroLast=null;window.gyroParallax=null
  window.removeEventListener('deviceorientation',onGyro)
  gyrobtn.textContent='Gyro: Off'
  return
 }
 if(typeof DeviceOrientationEvent==='undefined'){gyrobtn.textContent='No Gyro';return}
 try{
  if(typeof DeviceOrientationEvent.requestPermission==='function'){
   const res=await DeviceOrientationEvent.requestPermission()
   if(res!=='granted'){gyrobtn.textContent='Gyro: Denied';return}
  }
 }catch{gyrobtn.textContent='Gyro: Blocked';return}
 gyroOn=true;gyroLast=null
 window.addEventListener('deviceorientation',onGyro,{passive:true})
 gyrobtn.textContent='Gyro: On'
}
gyrobtn.onclick=toggleGyro

// Keep the look finger independent of movement and power buttons.
let lookX=0,lookY=0,stickPointer=null,stickRect,stickX=0,stickZ=0,stickBoost=0,targetBoost=0
view.onpointerdown=e=>{
 if(drag||inStreet||cardJump||suit?.throne||suit?.moment)return
 drag=[e.clientX,e.clientY,e.pointerId]
 view.setPointerCapture(e.pointerId)
}
view.onpointermove=e=>{
 if(!drag||drag[2]!==e.pointerId)return
 const dx=e.clientX-drag[0],dy=e.clientY-drag[1]
 drag[0]=e.clientX;drag[1]=e.clientY
 if(examining){
  inspectDirty=true;inspectYaw+=dx*.009
  inspectPitch=T.MathUtils.clamp(inspectPitch+dy*.007,-.45,.65)
 }else if(e.pointerType==='touch'){
  const gain=T.MathUtils.clamp(2.55/u,.004,.0075)
  lookX=T.MathUtils.clamp(lookX+dx*gain,-.86,.86)
  lookY=T.MathUtils.clamp(lookY+dy*gain*.68,-.46,.46)
 }else{
  yaw+=dx*.006;pitch=T.MathUtils.clamp(pitch+dy*.005,.05,1.15)
 }
}
view.onpointerup=view.onpointercancel=view.onlostpointercapture=e=>{
 if(drag?.[2]!==e.pointerId)return
 drag=null
 if(e.type==='pointercancel')lookX=lookY=0
}
function joystick(e){
 const r=stickRect,a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2
 const distance=Math.hypot(a,b),radius=r.width*.39
 const strength=T.MathUtils.clamp((distance/radius-.10)/.90,0,1)
 const pressure=strength*(.65+.35*strength)/Math.max(1,distance)
 stickX=a*pressure;stickZ=-b*pressure
 // Drag past the rim to sprint without sacrificing a second finger.
 targetBoost=T.MathUtils.smoothstep(distance/radius,1.07,1.58)
 knob.style.transform='translate3d('+radius*stickX+'px,'+(-radius*stickZ)+'px,0)'
}
function releaseStick(){
 stickPointer=stickRect=null
 moveX=moveZ=stickX=stickZ=stickBoost=targetBoost=0
 knob.style.transform=''
}
stick.onpointerdown=e=>{
 if(stickPointer!==null)return
 stickPointer=e.pointerId;stickRect=stick.getBoundingClientRect()
 stick.setPointerCapture(e.pointerId);joystick(e)
}
stick.onpointermove=e=>{if(stickPointer===e.pointerId)joystick(e)}
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(stickPointer===e.pointerId)releaseStick()
}
function updateTouch(d){
 if(stickPointer!==null){
  const gain=1-Math.exp(-32*d)
  moveX+=(stickX-moveX)*gain;moveZ+=(stickZ-moveZ)*gain
  stickBoost+=(targetBoost-stickBoost)*(1-Math.exp(-14*d))
 }
 if(lookX||lookY){
  const gain=1-Math.exp(-(drag?33:42)*d)
  const dx=T.MathUtils.clamp(lookX*gain,-10*d,10*d)
  yaw+=dx;lookX-=dx
  pitch=T.MathUtils.clamp(pitch+lookY*gain,.05,1.15)
  lookY*=1-gain
  if(Math.abs(lookX)<.0001)lookX=0
  if(Math.abs(lookY)<.0001)lookY=0
 }
}

// Keep the aiming point and boom independent. A change of heading should
// sweep around the character without pulling the camera through their back.
function followTravel(p,speed,air,d){
 const damp=rate=>1-Math.exp(-rate*d)
 const ease=T.MathUtils.smoothstep
 const chase=suit.chase??={lead:V(),height:p.y,yaw,pitch,run:0,sprint:0,jump:0,turn:0}
 const special=(i===0&&active)||(i===1&&suit.power>.08)
 const reduced=suit.reduced
 const motion=special||intro>0?0:1
 const fast=motion*ease(speed,5.6,9.15)
 chase.run+=(motion*ease(speed,.15,5.55)-chase.run)*damp(7)
 chase.sprint+=(fast-chase.sprint)*damp(fast>chase.sprint?5.7:4.6)
 chase.jump+=(air*motion-chase.jump)*damp(7)
 chase.turn+=((drag||special||reduced?0:turnLean*.098*chase.run)-chase.turn)*damp(8)
 chase.yaw+=signedTurn(chase.yaw,yaw)*damp(drag?25:15)
 chase.pitch+=(pitch-chase.pitch)*damp(19)
 // Never integrate an aim offset into movement input. Predict only a
 // fraction of a step and damp the impulse at takeoff and landing.
 const lead=velocity.clone().multiplyScalar(motion*(reduced?.032:.073)).clampLength(0,.71)
 lead.y=0
 chase.lead.lerp(lead,damp(8.5))
 chase.height+=(p.y-chase.height)*damp(reduced||special?25:air?10:13)
 chase.height=T.MathUtils.clamp(chase.height,p.y-.64,p.y+.46)
 if(intro>0){chase.height=p.y;chase.yaw=yaw;chase.pitch=pitch}
 const shoulder=.36*(1-intro)
 const focus=V(p.x+Math.cos(chase.yaw)*shoulder,chase.height+(i===3?1.43:1.19),
  p.z+Math.sin(chase.yaw)*shoulder).add(chase.lead)
 const base=[3.53,3.15,3.25,4.9,4.5,3.15][i]+(w<h?1.15:0)
 const zoom=reduced?0:.27*chase.run+.46*chase.sprint+.24*chase.jump
 return {focus,radius:base+zoom,angle:chase.yaw-chase.turn,pitch:chase.pitch,
  fov:reduced?0:2.2*chase.sprint+.7*chase.jump}
}

function tick(d){
 if(suit.moment)return momentFrame(d)
 if(suit.throne)return royalFrame(d)
 updateTouch(d)
 const prevX=avatar.position.x,prevZ=avatar.position.z
 let p=avatar.position,k=keys,A=moveX+!!(k.d||k.arrowright)-!!(k.a||k.arrowleft),B=moveZ+!!(k.w||k.arrowup)-!!(k.s||k.arrowdown),sin=Math.sin(yaw),cos=Math.cos(yaw),v=V(A*cos+B*sin,0,A*sin-B*cos).clampLength(0,1)
 cool=Math.max(0,cool-d);active=Math.max(0,active-d);shakeTime=Math.max(0,shakeTime-d)
 castAge+=d;impact*=Math.exp(-9*d)
 if(windup>0){windup=Math.max(0,windup-d);if(!windup)takeoff()}
 if(acro){
  acro.t+=d/acro.duration
  if(active||climbing||acro.t>=1){
   const again=acro.queued&&!active&&!climbing
   acro=null
   if(again)leap()
  }
 }
 suit.landed+=d
 const falling=vy
 let flying=i===1&&active>0
 updateSkill(d,p)
 if(i===4&&target?.station){
  if(mjolnirThrow>0&&castAge>=.48&&castAge-d<.48||active&&castAge>=.15&&castAge-d<.15)revealTarget(target)
 }
 if(i===1){
  suit.power+=((flying?1:0)-suit.power)*(1-Math.exp(-5*d))
  suit.shot=Math.max(0,(suit.shot||0)-d)
  if(suit.aim&&suit.shot<=.16&&suit.shot+d>.16)revealTarget(suit.aim)
 }
 if(i===2&&active&&castAge>=.18&&blinkStart){
  p.copy(blinkEnd);p.y=.16;blinkStart=null;fxRig?.burst(p,3)
 }
 let label=flying?(suit.landing?"Hover":"Land"):i===0&&active?"Release":i===0&&climbing?"Climbing":cool>0?powers[i]+' '+cool.toFixed(1):powers[i];if(cast.textContent!==label)cast.textContent=label
 if(tracing())v.set(0,0,0)
 if(i===0)cityMotion(p,v,d)
 else if(flying)flightMotion(d,p,v)
 else{
  const startY=p.y
  if(active&&i===5){v.copy(target.position).sub(p);v.y=0;v.normalize()}
  if(smashing)velocity.addScaledVector(v,3*d)
  else{
   const response=p.y>rooftop+.05?3.2:i===3?7:11
   const brake=active?1:T.MathUtils.lerp([1,.58,.92,.34,.56,.8][i],1,T.MathUtils.smoothstep(suit.landed,0,jumpStyles[i].recover*.64))
   if(!active&&!windup&&p.y<=rooftop+.02&&!suit.jumping)groundDrive(v,d,strideSpeed()*brake)
   else velocity.lerp(v.clone().multiplyScalar(active&&i===5?37:strideSpeed()*brake),1-Math.exp(-response*d))
  }
  if(!active&&velocity.length()>18)velocity.multiplyScalar(Math.exp(-7*d))
  p.addScaledVector(velocity,d)
  const style=jumpStyles[i]
  const gravity=suit.jumping?style.gravity:20
  vy-=gravity*d
  if(suit.jumping){
   // Brake with the suit before touchdown. The cloak slows the entire descent.
   if(i===1&&vy<0&&p.y-rooftop<1.6)vy+=Math.max(0,-4.2-vy)*(1-Math.exp(-12*d))
   if(i===2)vy=Math.max(-3.25,vy)
  }
  if(i===1&&suit.power>.02)vy=Math.max(vy,-7)
  // Integrate the mean vertical velocity so low frame rates keep the same apex.
  const vertical=suit.jumping?(falling+vy)*.5:vy
  p.y=Math.max(0,p.y+vertical*d);if(p.y===0)vy=0
  resolveBuildings(p,v,d,startY,false)
 }
 if(acro&&(climbing||active||acro.kind==='roll'&&p.y>rooftop+.08))acro=null
 if(i>0&&vy===0&&p.y<=rooftop+.001&&(suit.jumping||falling<-3&&!active)){
  suit.jumping=false
  suit.landed=0
  if(!suit.reduced&&(i===3||i===4||i===5)){
   shockRing.position.copy(p);shockRing.position.y+=.09
   shockRing.scale.setScalar(.4);shockRing.visible=true
  }
 }
 if(falling<-1&&vy===0&&!climbing){
  if(i===0&&!active){
   acro=null
   if(falling<-5&&velocity.length()>3.2)beginAcro('roll',.68)
  }
  impact=Math.min(1,-falling/10);footfall(impact*1.5)
  if(smashing){revealTarget(target);smashLanding()}
  if(falling<-5)fxRig?.burst(p,i===3?5:i===4?2.7:1.4)
 }
 if(!active)for(let [x,z,r,h] of obstacles){
  let dx=p.x-x,dz=p.z-z,l=Math.hypot(dx,dz)
  if(p.y<h&&l<r){p.x=x+(l?dx/l:1)*r;p.z=z+(l?dz/l:0)*r}
 }
 let dist=Math.hypot(p.x,p.z)
 if(i===0){
  if(Math.abs(p.z)>=62&&velocity.z*p.z>0)velocity.z=0
  if(Math.abs(p.x)>=31&&velocity.x*p.x>0)velocity.x=0
  p.x=T.MathUtils.clamp(p.x,-31,31);p.z=T.MathUtils.clamp(p.z,-62,62)
 }else if(dist>33){p.x*=33/dist;p.z*=33/dist}

 animateLandscape(d,{trafficLights,trafficCars,pedestrians,destructibles,envAnim})
 // Thor's Throwable & Retrievable Mjolnir
 if(mjolnir){mjolnir.visible=mjolnirThrow<=0||castAge<.24}
 if(mjolnirThrow>0&&mjolnirMesh){
  mjolnirThrow=Math.max(0,mjolnirThrow-d)
  let t=Math.max(0,1-mjolnirThrow/.86),arc=Math.sin(t*pi)
  let handPos=jointPosition('rHand',()=>arms[1][1].localToWorld(V(0,-.34,0)))
  let tgtPos=target.position.clone().add(V(0,1.4,0))
  mjolnirMesh.visible=castAge>=.24
  mjolnirMesh.position.lerpVectors(handPos,tgtPos,arc)
  mjolnirMesh.position.y+=1.6*Math.sin(t*2*pi)**2; mjolnirMesh.rotation.x+=18*d
  if(mjolnirThrow<=0)mjolnirMesh.visible=false
 }

 thrusters.forEach(fl=>{fl.visible=i===1&&flying;if(fl.visible)fl.scale.set(1,.8+.45*rand(),1)})
 const magic=i===2&&(active||suit.jumping||suit.landed<.3)
 mandalas.forEach((m,idx)=>{
  m.visible=!!magic
  if(m.visible){
   m.rotation.z+=d*(idx?1:-1)*(active?8:3)
   m.scale.setScalar(active?1:.68*(1-T.MathUtils.smoothstep(suit.landed===Infinity?0:suit.landed,0,.3)))
  }
 })

 let altitude=p.y-rooftop,speed=velocity.length(),air=Math.min(1,altitude*3)
 const aiming=target&&((active&&[2,4].includes(i))||mjolnirThrow>0)
 const firing=i===1&&(suit.shot>.08||skill.age<.74)
 const facing=firing?(suit.shot>.08?suit.aim:skill.focus).position.clone().sub(p):aiming?target.position.clone().sub(p):flying&&velocity.length()<.8?V(sin,0,-cos):velocity
 const onFoot=!air&&!climbing&&!active&&!acro&&!windup&&!suit.jumping&&!aiming&&!firing
 let gait=null
 if(onFoot){
  if(d>0)speed=Math.min(speed,Math.hypot(p.x-prevX,p.z-prevZ)/d)
  gait=steerStride(v,speed,d)
 }else{
  suit.gait=null
  // At the apex of an avenue turn velocity can briefly point backwards.
  // Follow the continuous web arc instead of snapping across the shoulder.
  const steer=i===0&&swing.turn?signedTurn(dir,-yaw):
   !climbing&&facing.lengthSq()>.04?signedTurn(dir,Math.atan2(-facing.x,-facing.z)):0
  dir+=steer*(1-Math.exp(-(aiming?19:i===3?9:14)*d))
  turnLean+=(T.MathUtils.clamp(steer,-1,1)*Math.min(speed/5,1)-turnLean)*(1-Math.exp(-9*d))
 }
 avatar.rotation.y=dir
 const previousStep=Math.floor((run+pi*.5)/pi)
 const pace=T.MathUtils.smoothstep(speed,1.9,5.7)
 run+=d*(climbing?8:Math.max(walkingRate(speed),8*(gait?.pivot||0)))
 performancePose.update(speed,air,gait)
 let amp=Math.min(1,speed/3.4)*(1-air)
 if(!acro&&suit.landed>.13&&air===0&&speed>.6&&!climbing&&Math.floor((run+pi*.5)/pi)!==previousStep){
  footfall(.42+.5*pace)
 }
 animateLightweightHero(amp,air,flying,speed)
 const portalPrompt=updatePortals(p,d)
 if(glbRig){
  glbRig.update(d,amp,air,flying,speed)
  if(tracing())traceHand(glbRig,drawnGate)
  if(magic)mandalas.forEach((circle,j)=>{
   circle.position.copy(glbRig.bones[j?'rHand':'lHand'].getWorldPosition(V()))
   circle.rotation.y=dir
  })
 }else ripple(speed,d)
 // Keep contact shadows above raised paving and the palace causeway.
 const paving=i===0&&Math.abs(p.x)>6.1?.085:i===4&&Math.abs(p.x)<2.5?.039:0
 shadow.position.set(p.x,p.y-altitude+.031+(rooftop?0:paving),p.z)
 const softness=1+Math.min(1,altitude*.17)
 shadow.scale.setScalar(softness*(i===3?1.38:1))
 shadow.material.opacity=(gfxQuality==='high'?.62:.92)*Math.max(0,1-altitude*.19)

 ambient.position.copy(p).add(V(0,1.7,1));ambient.intensity+=((active?2.3:.42)-ambient.intensity)*(1-Math.exp(-12*d))
 particles.rotation.y=time*.018;particles.position.y=Math.sin(time)*.5

 if(i===0)updateWeb()
 if(shockRing&&shockRing.visible){
  shockRing.scale.addScalar(11*d)
  shockRing.material.opacity=Math.max(0,1-shockRing.scale.x/7)
  if(shockRing.scale.x>=7)shockRing.visible=false
 }

 fxRig?.update(d,p,flying)
 beam.visible=!fxRig&&!!active&&i===4
 if(beam.visible){
  let a=jointPosition('rHand',()=>arms[1][1].localToWorld(V(0,-.32,0))),b=target.position.clone().add(V(0,1.35,0))
  if(i===4)a=b.clone().add(V((rand()-.5)*1.8,24,(rand()-.5)*1.8))
  beam.position.lerpVectors(a,b,.5);beam.scale.set(i===4?4.2:1.1,a.distanceTo(b),i===4?4.2:1.1);beam.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
 }

 // Check nearby interactive portfolio station or Dimensional Portal
 nearStation=null
 let closest=3.2
 for(const st of stations){
  const dist=Math.hypot(p.x-st.x,p.z-st.z)
  if(dist<closest&&Math.abs(p.y-st.y)<2.5){nearStation=st;closest=dist}
 }
 if(nearStation?.moment&&!momentReady())nearStation=null
 if(S.userData.remoteUntil>time&&!nearStation?.throne&&!nearStation?.moment)nearStation=S.userData.remoteStop
 if(nearStation?.throne&&(active||mjolnirThrow||p.y>.1||windup||p.z<-13.4))nearStation=null
 if(portalPrompt)nearStation=portalPrompt
 if(i===2){
  const name=tracing()?'Drawing…':drawnGate?'Next portal':'Draw portal'
  if(secondary.textContent!==name)secondary.textContent=name
 }
 if(nearStation){
  if(interact.hidden)interact.hidden=false
  const label=(compactDevice?nearStation.throne||nearStation.moment?'':'Open · ':'F · ')+nearStation.title
  if(interact.textContent!==label)interact.textContent=label
 }else if(!interact.hidden)interact.hidden=true

 // Update Iron Man Helmet HUD
 if(i===1&&Math.floor(time*10)!==Math.floor((time-d)*10)){
  ihAlt.textContent='ALT '+p.y.toFixed(1)+'m'
  ihSpd.textContent='SPD '+speed.toFixed(1)+'m/s'
  ihArc.textContent=skill.cool>0?Math.round(100-100*skill.cool/1.7)+'%':'100%'
  ihLock.textContent=flying?'THRUSTERS ENGAGED':'TARGET LOCKED'
 }

 const cameraMotion=followTravel(p,speed,air,d)
 const {focus,radius}=cameraMotion
 if(shakeTime>0&&!matchMedia("(prefers-reduced-motion: reduce)").matches)focus.add(V((rand()-.5)*.28,(rand()-.5)*.28,(rand()-.5)*.28))
 if(gfxQuality==='high'){
  // Snap the moving shadow volume to its texel grid to reduce shimmer.
  const unit=24/keyLight.shadow.mapSize.x
  keyLight.target.position.copy(p).divideScalar(unit).round().multiplyScalar(unit)
  keyLight.position.copy(keyLight.target.position).add(V(10,18,7))
 }else if(gfxQuality==='medium'&&i===0){
  const band=Math.round(p.z/32)*32
  if(keyLight.target.position.z!==band){
   keyLight.target.position.z=band;renderer.shadowMap.needsUpdate=true
  }
  keyLight.position.set(30,54,21+band)
 }
 intro=Math.max(0,intro-d*(drag||speed>.2||air||active?4:.46))
 let orbit=cameraMotion.angle+2.61*intro*intro*(3-2*intro)
 const elevation=cameraMotion.pitch
 const offset=V(-Math.sin(orbit)*Math.cos(elevation),Math.sin(elevation),Math.cos(orbit)*Math.cos(elevation))
 offset.multiplyScalar(radius-.52*intro)
 if(i===2&&drawnGate)portalFraming(focus,offset,p,d)
 if(i===0)cityCamera(focus,offset,p,d)
 else if(i===1)flightCamera(focus,offset,d)
 else{
  C.position.copy(focus).add(offset)
  if(towers.length)clipFollowCamera(focus,p,d)
 }
 C.lookAt(focus)
 if(i===0)C.rotateZ(swing.roll)
 if(i===1&&!suit.reduced)C.rotateZ(suit.bank*.105*suit.power)
 const fov=54+cameraMotion.fov+(i===1?suit.power*(5+12*suit.pace):i===0?13*swing.follow:active?15:0)
 C.fov+=(fov-C.fov)*(1-Math.exp(-6*d));C.updateProjectionMatrix();renderWindows(d);renderer.render(S,C)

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

 if(active&&i!==0&&i!==1||cool>0&&[2,5].includes(i)&&cool>1.74){
  let strength=active?Math.min(.33,active*6):.12
  c.save();c.globalCompositeOperation='lighter'
  let centre=V(0,1,0).applyMatrix4(avatar.matrixWorld).project(C)
  let cx=(centre.x+1)*w/2,cy=(1-centre.y)*h/2
  let glow=c.createRadialGradient(cx,cy,0,cx,cy,u*.26)
  glow.addColorStop(0,worlds[i][3]+'58');glow.addColorStop(1,worlds[i][3]+'00');c.globalAlpha=strength;c.fillStyle=glow;c.fillRect(0,0,w,h)
  if(i===1&&!glbRig){for(let [, ,foot] of legs){let f=foot.getWorldPosition(V()).project(C),x=(1+f.x)*w/2,y=(1-f.y)*h/2;c.shadowBlur=14;c.shadowColor='#62cfff';c.strokeStyle='#bffcff';c.lineWidth=u*.012;c.beginPath();c.moveTo(x,y);c.lineTo(x+(x-cx)*.5,y+u*(.09+.05*rand()));c.stroke()}}
  if([0,2,5].includes(i)){c.strokeStyle=worlds[i][3];c.lineWidth=1.6;for(let n=0;n<42;n++){let a=n*2.4,r=u*(.22+((time*1.3+n*.239)%1)*.65);c.beginPath();c.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.lineTo(cx+Math.cos(a)*r*1.32,cy+Math.sin(a)*r*1.32);c.stroke()}}
  c.restore()
 }

 if(!nearStation?.isPortal&&!tracing()){
 const portraitScreen=w<=760&&h>w
 const shortScreen=h<=600&&w>h
 const mr=Math.min(52,u*.085),mx=portraitScreen?w*.05+mr:shortScreen?w*.45:w*.95-mr
 const my=portraitScreen?h*.94-147-mr:shortScreen?h*.94-mr:h*.29+mr
 const stop=stations[S.userData.route]
 if(!nearStation&&stop&&(!shortScreen||w>=560)){
  const meters=Math.round(Math.hypot(stop.x-p.x,stop.y-p.y,stop.z-p.z))
  const angle=Math.atan2(stop.x-p.x,p.z-stop.z)-yaw
  const width=shortScreen?Math.min(200,mx-mr-w*.04-116):Math.min(217,w*.51)
  c.save()
  if(shortScreen)c.translate(mx-mr-width-8,my-14)
  else c.translate(portraitScreen?w*.05:w*.95-width,my+mr+7)
  c.fillStyle='#050c17e8';c.fillRect(0,0,width,29)
  c.fillStyle='white';c.textAlign='left';c.font='bold 12px monospace'
  c.fillText(stop.title+' · '+meters+' m',27,19,width-34)
  c.translate(14,14);c.rotate(angle);c.beginPath();c.moveTo(0,-9);c.lineTo(7,7);c.lineTo(0,3);c.lineTo(-7,7);c.closePath();c.fillStyle=worlds[i][3];c.fill();c.restore()
 }
 c.save()
 c.beginPath();c.arc(mx,my,mr,0,pi*2);c.fillStyle='#070c19d0';c.fill()
 c.lineWidth=2;c.strokeStyle=worlds[i][3];c.stroke()
 c.strokeStyle='#ffffff22';c.lineWidth=1
 c.beginPath();c.moveTo(mx-mr,my);c.lineTo(mx+mr,my);c.moveTo(mx,my-mr);c.lineTo(mx,my+mr);c.stroke()
 for(let st of stations){
  const scale=mr/(i===0?22:17)
  let dx=st.x-p.x,dz=st.z-p.z,rx=(dx*cos+dz*sin)*scale,rz=(-dx*sin+dz*cos)*scale
  let d2=Math.hypot(rx,rz);if(d2>mr-6){rx*=((mr-6)/d2);rz*=((mr-6)/d2)}
  if(st.moment||st.throne){
   c.save();c.translate(mx+rx,my+rz);c.rotate(pi/4)
   c.fillStyle='#ffe1a1';c.fillRect(-4,-4,8,8);c.fillStyle='#271c10';c.fillRect(-2,-2,4,4);c.restore()
   continue
  }
  c.fillStyle=st===stations[S.userData.route]?'white':readStop(i,st.index)?'#51de98':worlds[i][3];c.beginPath();c.arc(mx+rx,my+rz,portraitScreen?3:4.5,0,pi*2);c.fill()
 }
 c.translate(mx,my);c.rotate(-dir-yaw)
 c.fillStyle='#ffffff';c.beginPath();c.moveTo(0,-7);c.lineTo(5,6);c.lineTo(0,3);c.lineTo(-5,6);c.closePath();c.fill()
 c.restore()

 }
 // Short windows respond to slow devices without reallocating the canvas every frame.
 if(!renderer.cpu&&d>0){
  perf+=frameSeconds||d;frames++
  if(perf>.95){
   const fps=frames/perf
   const floor=Math.min(compactDevice?.62:.67,Math.sqrt(pixelBudget()/(w*h)))
   const cap=Math.min(compactDevice&&gfxQuality!=='high'?1.12:1.5,devicePixelRatio,Math.sqrt(pixelBudget()/(w*h)))
   let next=ratio
   if(fps<44&&ratio>floor)next=Math.max(floor,ratio*(fps<30?.78:.89))
   if(compactDevice&&fps>56&&ratio<cap){
    if(++stableWindows>=4){next=Math.min(cap,ratio+.06);stableWindows=0}
   }else stableWindows=0
   if(next!==ratio){ratio=next;renderer.setPixelRatio(ratio)}
   perf=frames=0
  }
 }
}

// Opt-in counter for measuring actual frame intervals, independent of the physics cap.
const frameMeter=typeof location!=='undefined'&&location.search.includes('stats')?document.createElement('output'):null
if(frameMeter){
 frameMeter.setAttribute('aria-live','off')
 frameMeter.style.cssText='position:fixed;bottom:12px;right:12px;background:#000b;color:white;font:12px monospace;padding:5px;pointer-events:none;z-index:99'
 document.body.append(frameMeter)
}
let meterTime=0,meterFrames=0

let frameSeconds=0,stableWindows=0
function frame(t){requestAnimationFrame(frame);frameSeconds=Math.min(.1,(t-last)/1000);let d=Math.min(.05,frameSeconds);last=t;if(box.open||document.hidden||(i>=0&&examining&&!inspectDirty))return;time+=d
if(choosingWorld)return
if(introActive){
 if(introOverlay.classList.contains('opening'))orbit.draw(d)
 entrance?.draw(t);return
}
if(i>=0)c.clearRect(0,0,w,h)
if(i>=0&&avatar.userData.loading)return
if(cardJump){cardJump.draw(d);return}
if(heroReturn){orbit.draw(d);heroReturn.draw(t);return}
if(i>=0){
 if(inStreet)return sequence.tick(d)
 if(crossing)return portalFrame(d)
 if(frameMeter)meterFrames++
 if(frameMeter&&t-meterTime>=1000){
  const stats=renderer.info?.render
  frameMeter.textContent=Math.round(1000*meterFrames/(t-meterTime))+' FPS · '+stats?.calls+' calls · '+Math.round((stats?.triangles||0)/1000)+'k triangles'
  meterTime=t;meterFrames=0
 }
 return examining?showModel():tick(d)
}
seatLoop.draw(t)
orbit.draw(d)
}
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
   let e=m.elements,g=o.geometry,mat=o.material,col=mat.color?.getStyle()||"#ffad39",depth=-e[14]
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
   if(!colors){colors=mat.userData.shades=[];for(let k=0;k<=16;k++)colors.push((mat.color||new T.Color(0xffad39)).clone().multiplyScalar(.36+k*.072).getStyle())}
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

// Recycle a fixed amount of geometry even during long flights and repeated casts.
function powerEffects(color){
 const add={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}
 const halo=makeWorldTex(64,1,q=>{
  const g=q.createRadialGradient(32,32,0,32,32,32)
  g.addColorStop(0,'#fff');g.addColorStop(.16,'#ffffffbd');g.addColorStop(.42,'#ffffff40');g.addColorStop(1,'#ffffff00')
  q.fillStyle=g;q.fillRect(0,0,64,64)
 })
 const flares=Array.from({length:5},()=>{
  const s=new T.Sprite(new T.SpriteMaterial({...add,map:halo,color}))
  s.visible=false;S.add(s);return s
 })
 const jets=i===1?createJets():null
 const segments=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),new T.MeshBasicMaterial({...add,color:0xd8f5ff}),320)
 segments.frustumCulled=false;segments.count=0;S.add(segments)
 const aura=new T.InstancedMesh(segments.geometry,new T.MeshBasicMaterial({...add,color:i===4?0x369eff:color,opacity:i===4?.14:.21}),320)
 aura.frustumCulled=false;aura.count=0;S.add(aura)
 const tmp=new T.Object3D()
 function ray(a,b,r){
  const delta=b.clone().sub(a),length=delta.length()
  if(length<.001||segments.count>=(suit.throne?220:100))return
  tmp.position.lerpVectors(a,b,.5);tmp.quaternion.setFromUnitVectors(up,delta.normalize())
  tmp.scale.set(r,length,r);tmp.updateMatrix();segments.setMatrixAt(segments.count++,tmp.matrix)
  tmp.scale.set(r*4,length,r*4);tmp.updateMatrix();aura.setMatrixAt(aura.count++,tmp.matrix)
 }
 const count=120,xyz=new T.BufferAttribute(new Float32Array(count*3),3)
 const sparks=new T.Points(new T.BufferGeometry().setAttribute('position',xyz),new T.PointsMaterial({...add,color,map:halo,size:.22}))
 sparks.frustumCulled=false;sparks.visible=false;S.add(sparks)
 const origin=V(),vel=Array.from({length:count},()=>V())
 let age=1
 function burst(at,strength){
  age=0;origin.copy(at)
  vel.forEach((v,j)=>{
   const a=j*2.4,r=strength*(.6+rand()*1.85)
   v.set(Math.cos(a)*r,rand()*strength*1.6,Math.sin(a)*r)
  })
 }
 function arc(a,b,steps,width){
  let start=a
  for(let j=1;j<=steps;j++){
   const end=a.clone().lerp(b,j/steps)
   if(j<steps)end.add(V(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(width))
   ray(start,end,.023)
   if(j%4===0)ray(start,start.clone().add(V(rand()*3-1.5,-1.7,rand()*3-1.5)),.012)
   start=end
  }
 }
 function update(d,p,flying){
  segments.count=aura.count=0
  flares.forEach(s=>s.visible=false)
  function flash(n,at,size){
   const s=flares[n];s.visible=true;s.position.copy(at);s.scale.setScalar(size)
  }
  const hand=()=>jointPosition('rHand',()=>arms[1][1].localToWorld(V(0,-.32,0)))
  if(i===1){
   jets(p,flash)
   if(suit.shot>.08&&suit.shot<.36){
    const a=hand(),b=suit.aim.position.clone().add(V(0,1.5,0))
    ray(a,b,.034);flash(4,b,1.14)
    if(suit.shot<=.16&&suit.shot+d>.16)burst(b,3)
   }
  }else if(i===4&&active&&castAge>.13){
   const a=hand(),b=target.position.clone().add(V(0,1.35,0))
   arc(a.clone().add(V(1,21,-2)),a,23,1.6);arc(a,b,26,1.18)
   flash(0,a,1.05);flash(1,b,1.85)
   if(castAge-d<=.13)burst(b,4)
  }else if(i===4&&mjolnirThrow&&mjolnirMesh.visible){
   const head=mjolnirMesh.position
   flash(0,head,1.2);arc(head,head.clone().add(V(0,.5,1)),6,.37)
  }else if(i===2&&active){
   mandalas.forEach((m,j)=>flash(j,m.position,1.15))
   const center=blinkStart?blinkEnd:p.clone().add(V(-Math.sin(yaw)*.42,0,Math.cos(yaw)*.42))
   const r=1.22*Math.sin(pi*Math.min(1,castAge/.55))
   const point=a=>center.clone().add(V(Math.cos(a)*r*Math.cos(yaw),1.1+Math.sin(a)*r,Math.cos(a)*r*Math.sin(yaw)))
   for(let k=0;k<48;k++)ray(point(k*pi/24),point((k+1)*pi/24),.021)
  }else if(i===0&&active){
   if(castAge<.18)flash(0,jointPosition(webSide?'rHand':'lHand',()=>arms[webSide][1].localToWorld(V(0,-.24,0))),.29*Math.sin(pi*castAge/.18))
   const contact=castAge-swing.hit
   if(contact>=0&&contact<.15)flash(1,target.position,.68*(1-contact/.15))
  }else if(i===5&&active){
   const at=p.clone().add(V(0,1,0))
   flash(0,at,1.05)
   for(let j=0;j<7;j++){
    const a=at.clone().add(V(Math.sin(j)*.35,Math.cos(j)*.6,0))
    ray(a,a.clone().addScaledVector(velocity,-.07),.01)
   }
  }
  if(tracing()&&drawnGate.weight>.01){
   const tip=drawnGate.root.localToWorld(V(Math.cos(drawnGate.angle),Math.sin(drawnGate.angle),.04))
   flash(2,tip,.54);flash(3,hand(),.38)
   ray(hand(),tip,.009*drawnGate.weight)
  }
  energyEffects(p,ray,flash,arc,hand)
  if(inStreet)sequence.drawPower(ray,flash,arc,hand)
  if(segments.count){segments.instanceMatrix.needsUpdate=true;aura.instanceMatrix.needsUpdate=true}
  age+=d;sparks.visible=age<.68
  if(sparks.visible){
   sparks.material.opacity=1-age/.68
   vel.forEach((v,j)=>xyz.setXYZ(j,origin.x+v.x*age,origin.y+.06+Math.max(0,v.y*age-5*age*age),origin.z+v.z*age))
   xyz.needsUpdate=true
  }
 }
 return {update,burst}
}

if(typeof createEntrance==="function")entrance=createEntrance()

function animateLandscape(d,{trafficLights,trafficCars,pedestrians,destructibles,envAnim}){
 // Animate Traffic Lights, Cars, Pedestrians, Destructibles & Environment
 for(let tl of trafficLights){
  let green=Math.sin(time*1.2+tl.phase)>0
  tl.r.visible=!green;tl.g.visible=green
 }
 for(let car of trafficCars){
  car.mesh.position.z+=car.dir*car.speed*d
  car.wheels.forEach(wh=>wh.rotation.x+=car.dir*car.speed*d/.32)
  if(car.mesh.position.z>36)car.mesh.position.z=-36
  if(car.mesh.position.z<-36)car.mesh.position.z=36
 }
 for(let ped of pedestrians){
  ped.mesh.position.z+=ped.dir*ped.speed*d
  let walk=Math.sin(time*8+ped.phase)
  ped.limbs[0].rotation.x=walk*.55;ped.limbs[2].rotation.x=-walk*.55
  ped.limbs[1].rotation.x=-walk*.4;ped.limbs[3].rotation.x=walk*.4
  if(ped.mesh.position.z>34)ped.mesh.position.z=-34
  if(ped.mesh.position.z<-34)ped.mesh.position.z=34
 }
 for(let rock of destructibles){
  if(!rock.userData.alive&&rock.visible){
   rock.userData.vy-=20*d
   rock.position.x+=rock.userData.vx*d;rock.position.y+=rock.userData.vy*d;rock.position.z+=rock.userData.vz*d
   rock.rotation.x+=6*d;rock.rotation.z+=5*d;rock.scale.multiplyScalar(Math.max(0,1-1.5*d))
   if(rock.position.y<-1||rock.scale.x<.05)rock.visible=false
  }
 }
 for(let anim of envAnim){
  if(anim.type==='clouds')anim.o.rotation.y+=d*(anim.speed??.004)
  if(anim.type==='drone'){
   anim.o.position.y=anim.baseY+Math.sin(time*2+anim.phase)*.55
   anim.o.position.x=5.9*Math.sin(time*.46+anim.phase)
   anim.o.rotation.z=-.19*Math.cos(time*.46+anim.phase)
  }
  else if(anim.type==='ring')anim.o.rotation.z+=anim.speed*d
  else if(anim.type==='flame')anim.o.scale.y=.8+.35*Math.sin(time*12+anim.phase)
  else if(anim.type==='holo'){anim.o.position.y=anim.baseY+Math.sin(time*2.5+anim.phase)*.18;anim.o.rotation.y+=1.5*d}
  else if(anim.type==='orbit')anim.o.rotation.y=time*.075
  else if(anim.type==='spray')anim.o.position.y=anim.baseY+.59*Math.sin(time*1.45+anim.phase)
  else if(anim.type==='waterfall'&&anim.o.material.map)anim.o.material.map.offset.y=time*.67
 }

}

function animateLightweightHero(amp,air,flying,speed){
 if(!glbRig){
  body.position.y=1+Math.sin(time*2)*.01+amp*.047*-Math.cos(2*run)
  body.position.y-=.13*impact+.08*windup/jumpStyles[i].load;body.rotation.z=turnLean*.16
  body.rotation.x=-amp*.23-(flying?.82:air*.19);body.rotation.y=Math.cos(run)*amp*.16
  for(let n=0;n<2;n++){
   let phase=run+n*pi,swing=Math.sin(phase)*amp,[hip,knee,foot]=legs[n],[arm,elbow]=arms[n]
   hip.rotation.x=.85*swing+.26*amp+air*(flying?-.55:n?.83:-.2)
   knee.rotation.x=-.09-amp*.98*Math.max(0,Math.cos(phase))-.66*air
   const compress=impact+(windup?1-windup/jumpStyles[i].load:0)
   hip.rotation.x+=.52*compress;knee.rotation.x-=1.04*compress
   if(i===5&&active){hip.rotation.x=n?-.76:.85;knee.rotation.x=n?-.36:-1.45;body.rotation.x=-.87}
   foot.rotation.x=-(hip.rotation.x+knee.rotation.x)*.65
   arm.rotation.x=i===5&&active?-1.23:-swing*.78-.17-amp*.33+air*(flying?2.7:.35+Math.tanh(vy*.25))
   elbow.rotation.x=.22+amp*.92
   if(i===0&&air>.4&&!active&&!climbing){
    arm.rotation.z=(n?1:-1)*.72;arm.rotation.x=-.9;elbow.rotation.x=.55
    hip.rotation.x=n?-.55:.75;knee.rotation.x=n?-.45:-1.1
   }else if(i===4&&active&&n===1){
    arm.rotation.x=2.75;elbow.rotation.x=.2;arm.rotation.z=-.25
   }else if(i===2&&active){
    arm.rotation.x=1.45;elbow.rotation.x=.35;arm.rotation.z=(n?1:-1)*.32
   }else if(i===1&&flying&&n===1){
    arm.rotation.x=1.45;elbow.rotation.x=.15;arm.rotation.z=-.12
   }else{
    arm.rotation.z=(n?1:-1)*(i===3?.16:.12)
   }
   if(i===0&&active){
    arm.rotation.x=n===webSide?2.86:swing.next?2.3:-.93;elbow.rotation.x=n===webSide?.22:.59
    body.rotation.x=.29;hip.rotation.x=n?-.45:1.04;knee.rotation.x=n?-.29:-1.39
   }
   if(i===0&&climbing){
    arm.rotation.x=2.27+.64*Math.sin(phase*1.8);elbow.rotation.x=.51
    hip.rotation.x=.76-.58*Math.sin(phase*1.8);knee.rotation.x=-hip.rotation.x*1.55
   }
  }
  scarf.forEach((s,n)=>{s.rotation.x=n===0?1.26-.84*Math.min(1,speed/6):.043*Math.sin(time*8-n);s.rotation.y=.11*Math.sin(time*5-n*.6)})
  const mix=performancePose.mix
  body.rotation.set(mix(0,body.rotation.x),mix(1,body.rotation.y),mix(2,0)+(suit.gait ? .16 : -.15)*turnLean,'YXZ')
  for(let n=0;n<2;n++){
   const j=5+n*7,[hip,knee,foot]=legs[n],[arm,elbow]=arms[n]
   arm.rotation.x=mix(j,arm.rotation.x)
   arm.rotation.z=mix(j+1,arm.rotation.z)
   elbow.rotation.x=mix(j+2,elbow.rotation.x)
   hip.rotation.x=mix(j+3,hip.rotation.x)
   hip.rotation.z=mix(j+4,0)
   knee.rotation.x=mix(j+5,knee.rotation.x)
   foot.rotation.x=mix(j+6,foot.rotation.x+.32)-.32
  }
 }
 if(i===5){
  // Vesper's boots are separate objects, with 45 cm and 42 cm leg segments.
  let sole=Infinity
  for(const [hip,knee,foot] of legs){
   const a=hip.rotation.x,b=a+knee.rotation.x,c=b+foot.rotation.x
   sole=Math.min(sole,.956-.45*Math.cos(a)-.42*Math.cos(b)-.08*Math.cos(c)-.12*Math.abs(Math.sin(c)))
  }
  const shift=T.MathUtils.clamp(-sole,suit.landed<.31||windup?-.42:-.23,.1)*(1-air)
  for(const [hip] of legs)hip.position.y=.956+shift
  body.position.y=1+shift
 }
}
