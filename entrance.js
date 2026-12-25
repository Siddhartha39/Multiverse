// Both halves of the drape and the actors share an orthographic stage.
// The same edge function drives the cloth vertices and the actors' grips.
function createEntrance(){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const scene3=new T.Scene(),camera=new T.OrthographicCamera(-3,3,2.1,-2.1,.1,25)
 const controller=new AbortController(),actors=[],panels=[]
 let started=null,enteredAt=null,closed=false,ready=false,lastDraw=-1,width=0,height=0,half=3,scale=1
 let targetPct=25,shownPct=24
 function report(n,label){
  if(typeof openingProgressAt==='function')openingProgressAt(n,label)
  else loadPct.textContent=label+' · '+Math.round(n)+'%'
 }
 let loadingLabel='Loading Multiverse'
 async function stageCast(){
  // Decode sequentially to keep the peak memory cost down on phones.
  for(let index=0;index<5;index++){
   if(closed)return
   if(stagedModels.has(index))continue
   loadingLabel='Loading '+roster[index]+' ('+(index+1)+'/5)'
   targetPct=40+index*11
   report(shownPct,loadingLabel)
   try{
    const rig=await loadGLB(index,controller.signal,f=>{
     targetPct=Math.max(targetPct,40+index*11+10*f)
    })
    if(closed){disposeObject(rig.root);return}
    stagedModels.set(index,rig)
   }catch(error){
    if(closed)return
    console.warn('Opening model unavailable',index,error)
    loadingLabel=roster[index]+' could not load'
    report(shownPct,loadingLabel)
    enterBtn.firstChild.textContent='Retry loading '
    enterBtn.disabled=false
    enterBtn.onclick=()=>{
     enterBtn.disabled=true
     enterBtn.firstChild.textContent='Loading… '
     enterBtn.onclick=open
     stageCast()
    }
    return
   }
  }
  if(closed)return
  shownPct=targetPct=100
  ready=true;enteredAt=performance.now()
  enterBtn.firstChild.textContent='Click to start '
  enterBtn.disabled=false
  report(100,'Ready')
 }
 let walkClock=0,pullClock=0,previousClock=null
 const approachTime=2.05
 const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
 const skip=document.getElementById('skipIntro')
 const graphics=document.getElementById('introGraphics')
 graphics.value=gfxQuality
 graphics.disabled=false
 graphics.onchange=()=>{
  if(closed||started!==null||graphics.value===gfxQuality)return
  // Retire this load before reusing the canvas. Late results see closed=true.
  closed=true
  controller.abort()
  releaseCurtain()
  for(const rig of stagedModels.values())disposeObject(rig.root)
  stagedModels.clear()
  saveGraphics(graphics.value)
  enterBtn.disabled=true
  enterBtn.firstChild.textContent='Loading… '
  document.getElementById('openingProgress').value=24
  introOverlay.classList.remove('flat')
  entrance=createEntrance()
 }
 const clicks=[enterBtn,document.getElementById('stageTitle')]
 let arrivals=null,curtainReleased=false
 function releaseCurtain(){
  if(curtainReleased)return
  curtainReleased=true
  for(const actor of actors){
   actor.rig.root.removeFromParent()
   if(actor.index<=4)stagedModels.set(actor.index,actor.rig)
   else disposeObject(actor.rig.root)
  }
  disposeObject(scene3)
  scene3.clear()
  panels.length=actors.length=0
  renderer?.renderLists?.dispose()
 }
 function end(){
  if(closed)return
  closed=true;controller.abort()
  introActive=false;introOverlay.hidden=true
  if(compactDevice)prepareWorldAudio()
  if(view.parentNode===introOverlay)fx.before(view)
  releaseCurtain()
  arrivals?.dispose()
  arrivals=null
  cards.scrollLeft=0
  document.body.classList.remove('assembling')
  document.body.style.removeProperty('--arrival-dim')
  document.querySelector('main').inert=false
  document.querySelector('header').inert=false
  document.querySelector('footer').inert=false
  start.focus({preventScroll:true})
 }
 function open(){
  if(closed||!ready||started!==null)return
  setSound(true)
  playMusic(introTrack,true)
  if(compactDevice)warmHeroSongs()
  try{ac??=new AudioContext();ac.resume?.().catch(()=>{})}catch{}
  if(reduced||!panels.length)return end()
  started=performance.now();introOverlay.classList.add('opening')
  enterBtn.disabled=true
 }
 skip.onclick=()=>{if(started===null)setSound(true);end()}
 for(const button of clicks)button.onclick=open
 for(const tag of ['header','main','footer'])document.querySelector(tag).inert=true
 function fallback(){
  ready=true;enterBtn.disabled=false;report(100,'Ready');introOverlay.classList.add('flat')
 }
 const floor=-1.42
 let duration=3
 // The near hand takes the upper grip. The lower one braces the hem.
 function gripHeight(side,near){
  return floor+scale*((near?1.43:1.15)-side*.055)
 }
 function pin(y,t,side=0){
  const low=gripHeight(side,false),high=gripHeight(side,true)
  const lag=Math.min(.44,Math.max(0,low-y,y-high)*.19)
  const u=T.MathUtils.clamp((t-.32-lag)/duration,0,1)
  // Ease into a steady walking pace and ease out beyond the frame.
  const ramp=.18
  const progress=u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)**2/(2*ramp):u-ramp/2
  return (half+.18)*progress/(1-ramp)
 }
 function curtain(side){
  const geo=new T.PlaneGeometry(1,4.4,104,52)
  const material=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:`
   varying vec2 cloth;
   varying float ridges;
   void main(){
    cloth=uv;
    ridges=position.z;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
   fragmentShader:`
   varying vec2 cloth;
   varying float ridges;
   void main(){
    float x=cloth.x,y=cloth.y;
    float fiber=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.545);
    float gathered=smoothstep(.1,.45,ridges);
    float shading=mix(ridges,.055*cos(x*145.+y*54.),gathered);
    float velvet=0.52+0.44*smoothstep(-.09,.08,shading)+.05*fiber;
    float fresnel=pow(1.-abs(cos(shading*18.)),2.2)*.26;
    float spot=1.-.62*pow(abs(y-.62)*1.2,2.)-.32*x*x;
    vec3 red=mix(vec3(.2,.004,.022),vec3(.92,.09,.12),clamp((velvet+fresnel)*spot,0.,1.));
    red+=vec3(.22,.05,.04)*exp(-abs(shading-.074)*85.)*spot;
    red*=.55+.45*smoothstep(0.,.03,x);
    // Gold-embroidered center seam trim
    red+=vec3(.82,.56,.22)*(1.-smoothstep(.0004,.003,abs(x-.005)))*(.7+.3*sin(y*90.));
    gl_FragColor=vec4(red,1.);
   }`
  })
  const panel=mesh(scene3,geo,material)
  panel.frustumCulled=false;panels.push({geo,side})
 }
 function drape({geo,side},t){
  const {position,uv}=geo.attributes
  for(let row=0;row<=52;row++){
   const y=position.getY(row*105),edge=pin(y,t,side),span=half+.22-edge
   const dy=(y-gripHeight(side,true))/scale,lower=(y-gripHeight(side,false))/scale
   const pinch=Math.exp(-dy*dy*57),brace=Math.exp(-lower*lower*68)
   const depth=.74+(.19*pinch-.2*brace)*scale
   for(let col=0;col<=104;col++){
    const j=row*105+col,u=uv.getX(j)
    const wave=half*22*u+side*.25+y*.46+Math.sin(y*2+u*6)*.51+edge*1.65
    const fold=.065*Math.cos(wave)+.022*Math.cos(2.1*wave+.8)+.012*Math.sin(.45*wave)
    const x=span*u,dist=x/scale
    const gather=Math.exp(-dist*dist*19-Math.max(0,Math.max(dy,-lower))**2*6)
    const tension=Math.sin(32*Math.hypot(dist*.63,Math.min(Math.abs(dy),Math.abs(lower))))*.035
    position.setX(j,side*(edge+x-.004+.015*scale*gather*(pinch+brace)*ease(t/.4)))
    position.setZ(j,fold*(1-gather)+gather*(depth+tension))
   }
  }
  position.needsUpdate=true
 }
 function animateActor({actor,rig,side,shadow},t,clock){
  const stepLength=side<0?.345:.39
  const walkDist=4*stepLength*scale
  const walkProg=reduced?1:T.MathUtils.clamp((walkClock-(side>0?.09:0))/(approachTime-.11),0,1)
  const approach=(1-ease(walkProg))*walkDist
  const force=ease(t/.38),edge=pin(gripHeight(side,true),t,side)
  const posEdge=edge+approach
  // Use the same stage coordinates for foot plants on the approach and retreat.
  const phase=posEdge/(scale*stepLength)
  const stride=Math.sin(phase*pi),breath=Math.sin(clock*.00187+side)
  const sway=Math.sin((phase+.12)*pi)*Math.min(1,Math.abs(phase)*3)
  const stance=.465-(side>0?.033:.012)*force
  actor.scale.setScalar(scale)
  actor.position.set(side*(posEdge+scale*stance),floor+scale*(-.063-.046*force+.028*stride*stride+.005*breath),.74+.027*scale*sway)
  actor.rotation.y=pi-side*(1.23+.14*force-.083*sway)
  shadow.position.set(actor.position.x,floor,.38)
  shadow.scale.set(1.45*scale,.17*scale,1)
  rig.stagePose(side,stride,force,breath)
  actor.updateMatrixWorld(true)
  const b=rig.bones
  for(const letter of ['l','r']){
   const near=(letter==='l')===(side>0),sign=near?1:-1
   // One foot is stationary in stage space while the other passes it.
   const cycle=phase+(near?0:1),local=((cycle%2)+2)%2
   const step=2*Math.floor(cycle/2)-(near?0:1)+2*ease(local)-.5
   const lift=local<1?Math.sin(pi*local)**2:0
   const foot=b[letter+'Foot'],flat=foot.getWorldQuaternion(new T.Quaternion())
   const footX=side*scale*(.48+step*stepLength)
   const ankle=V(footX,floor+scale*((side>0?.114:.12)+.075*lift),.74+sign*.15*scale)
   reachJoint(b[letter+'Hip'],b[letter+'Knee'],foot,ankle,V(-side,0,.28*sign))
   foot.quaternion.copy(foot.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(flat))
   const wrist=b[letter+'Hand'],y=gripHeight(side,near),z=.74+sign*.195*scale
   const gripBlend=T.MathUtils.smoothstep(walkProg,near?.57:.64,.99)
   const swingX=(1-gripBlend)*stride*.23*scale*sign
   const swingY=floor+scale*.92
   const reachY=swingY+(y-swingY)*gripBlend
   const reachX=side*(posEdge+scale*((side>0?.097:.133)+(1-gripBlend)*.305)+swingX)
   const reachZ=z+(.042*gripBlend-.06*(1-gripBlend))*scale
   reachJoint(b[letter+'Arm'],b[letter+'Elbow'],wrist,V(reachX,reachY,reachZ),V(side*.24,-1,sign*.48))
   // Align the knuckles with the cloth as the hand grips the curtain.
   const knuckle=b[letter+'Knuckles']||wrist.children.find(o=>o.name.includes('Middle1'))
   if(knuckle&&gripBlend>0){
    const neutral=wrist.quaternion.clone()
    rotateToward(wrist,knuckle,V(side*(posEdge+.023*scale),reachY+.016*scale,reachZ-.012*scale))
    wrist.quaternion.slerp(neutral,1-gripBlend)
   }
  }
 }
 function draw(clock){
  if(closed)return
  if(started===null&&targetPct>shownPct){
   shownPct=Math.min(targetPct,shownPct+Math.max(.5,(targetPct-shownPct)*.18))
   report(shownPct,loadingLabel)
  }
  if(arrivals){
   if(arrivals.draw(clock))end()
   return
  }
  if(!panels.length)return
  const elapsed=previousClock===null?0:T.MathUtils.clamp((clock-previousClock)/1000,0,.05)
  previousClock=clock
  if(started!==null&&enteredAt===null&&clock-started<1500)return
  if(enteredAt===null&&started!==null&&actors.length)enteredAt=clock
  if(enteredAt!==null&&walkClock<approachTime)walkClock=Math.min(approachTime,walkClock+elapsed)
  else if(started!==null)pullClock+=elapsed
  const resized=w!==width||h!==height
  const walkingIn=enteredAt!==null&&walkClock<approachTime
  if(!resized&&started===null&&!walkingIn&&lastDraw>=0&&(reduced||clock-lastDraw<60))return
  lastDraw=clock
  if(resized){
   width=w;height=h;half=2.1*w/h;scale=Math.min(1.09,half/1.19)
   duration=Math.max(2.1,Math.min(4.8,(half+.18)/(1.17*scale)))
   camera.left=-half;camera.right=half;camera.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt((pixelBudget())/(w*h))))
   renderer.setSize(w,h,false)
  }
  const t=pullClock
  if(t>duration+.83){
   releaseCurtain()
   document.body.classList.add('assembling')
   arrivals=createArrivals(clock)
   arrivals.draw(clock)
   return
  }
  if(resized||started!==null)for(const panel of panels)drape(panel,t)
  if(started!==null)introOverlay.style.setProperty('--split',pin(1.28,t)/half*50+'vw')
  for(const actor of actors){
   actor.actor.visible=actor.shadow.visible=enteredAt!==null
   if(actor.actor.visible)animateActor(actor,t,clock)
  }
  renderer.render(scene3,camera)
 }
 async function prepare(){
  try{
   if(!view.getContext('webgl2',{alpha:true,antialias:false}))return fallback()
   renderer??=new T.WebGLRenderer({canvas:view,alpha:true,antialias:false,powerPreference:'high-performance'})
   renderer.outputColorSpace=T.SRGBColorSpace
   if(T.ACESFilmicToneMapping){renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12}
   renderer.setClearColor(0,0)
   introOverlay.prepend(view)
   if(reduced){
    introOverlay.classList.add('flat')
    await stageCast()
    return
   }
   camera.position.z=8
   scene3.add(new T.HemisphereLight(0xfff4ef,0x451218,1.75))
   for(const [x,y,z,col,power] of [[-2.8,4.2,4,0xffe4bd,3.4],[3.6,2.8,3.2,0xdceaff,2.8],[0,3.5,-3.2,0xffb88c,4.2],[0,1.2,2.8,0xff6b4a,1.2]]){
    const light=new T.DirectionalLight(col,power)
    light.position.set(x,y,z);scene3.add(light)
   }
   curtain(-1);curtain(1)
   const actorsLoaded=[0,0]
   const track=(index,fraction)=>{
    actorsLoaded[index-6]=fraction
    targetPct=28+6*(actorsLoaded[0]+actorsLoaded[1])
   }
   track(6,0)
   // Keep Skip available, but never start the curtain before its actors settle.
   const modelsReady=Promise.allSettled([6,7].map(async index=>{
    const rig=await loadGLB(index,controller.signal,f=>track(index,.91*f))
    if(closed||curtainReleased||pullClock>0||walkClock>0){disposeObject(rig.root);return}
    const actor=group(scene3)
    actor.add(rig.root)
    const shadow=mesh(scene3,new T.PlaneGeometry(1,1),new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     vertexShader:`varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 p; void main(){gl_FragColor=vec4(.04,0.,.008,.87*(1.-smoothstep(.0,.5,length(p))));}`
    }))
    actors.push({actor,rig,shadow,index,side:index===7?1:-1})
    track(index,1)
    lastDraw=-1
   }))
   const results=await modelsReady
   if(closed||curtainReleased||pullClock>.01)return
   if(results.some(r=>r.status==='rejected'))console.warn('One opening model could not be loaded')
   // Pre-compile curtain & actor shaders so opening has zero frame-1 stutter
   for(const {actor} of actors)actor.visible=true
   if(renderer.compile)renderer.compile(scene3,camera)
   await stageCast()
  }catch(error){if(!closed){console.warn('Static opening',error);fallback()}}
 }
 prepare()
 return {draw}
}
