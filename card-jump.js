// A continuous pose curve from the exact seated frame into a two-foot landing.
let cardJump=null
function leapAngles(j,phase,t,turn){
 const s=T.MathUtils.smoothstep
 const crouch=s(t,0,.27),push=s(t,.27,.5),flight=s(t,.5,.91),reach=s(t,1.02,1.52)
 const spring=crouch-push,air=flight-reach
 const tuck=[1.47,.62,.88,1.14,.93,1.32][j]
 const wide=[1.14,.38,1.32,.86,.55,1.04][j]
 seatedAngles(j,phase,(key,x,y,z)=>{
  const right=key[0]==='r',sign=right?1:-1
  let a=0,b=0,c=0
  switch(key.slice(1)){
   case 'Hip':a=.21+(right?tuck:-.22)*air+.26*reach;c=sign*(.12+.28*air);break
   case 'Knee':a=-.32-(right?1.04:1.45)*air-.39*reach;break
   case 'Foot':a=-.54+.85*reach;break
   case 'Arm':a=(right?1.96:.35)*(1-reach)+.14*reach
    if(j===1)a=-.36
    if(j===4&&right)a=2.68*(1-reach)
    c=sign*(.26+wide*air);break
   case 'Elbow':a=.28+.33*air;break
   case 'Hand':a=j===1?.76:-.15;break
  }
  if(key==='chest'){a=-.28-.28*air;b=.19*air;c=-.12*air;x-=.5*spring}
  if(key==='head'){a=.18+.19*air;b=-.18*air;y+=.48*spring}
  if(key.endsWith('Arm'))x-=.94*spring
  if(key.endsWith('Knee'))x-=.57*spring
  if(key.endsWith('Hip'))x+=.36*spring
  turn(key,x+(a-x)*push,y+(b-y)*push,z+(c-z)*push,1)
 })
}

// Blend from the frame currently painted on the card into the powered pose,
// then unwind to a feet-down pose as the camera crosses the rim.
function launchAngles(j,phase,t,turn){
 const s=T.MathUtils.smoothstep
 const prepare=s(t,0,.24),extend=s(t,j===3?.25:.12,j===2?.61:.46)
 const brace=prepare*(1-extend)
 const landing=s(t,1.04,1.51)
 const p=s(t,.19,1.44)
 const feet={}
 if(landing)leapAngles(j,phase,1.52,(key,x,y,z)=>feet[key]=[x,y,z])
 returnAngles(j,phase,extend,p,brace,(key,x,y,z)=>{
  if(j===0&&key==='rArm')x+=(2.88-x)*prepare*(1-s(t,.52,.89))
  if(j===3&&key.endsWith('Arm'))x-=brace*1.2
  if(j===5&&key.endsWith('Arm'))z*=1+extend
  if(landing){
   const goal=feet[key]
   x+=(goal[0]-x)*landing;y+=(goal[1]-y)*landing;z+=(goal[2]-z)*landing
  }
  turn(key,x,y,z,1)
 })
}

function jumpFromCard(index,button){
 if(cardJump||heroReturn||i>=0)return
 if(!renderer||renderer.cpu||matchMedia('(prefers-reduced-motion: reduce)').matches)return fly(index)
 const seat=button.querySelector('.seat'),phase=2*pi*(seat.last||0)/(compactDevice?20:40)+1.22*index
 fly(index,false,true)
 document.body.className='launching'
 scene.style.backgroundImage=''
 button.blur()
 const menu=document.querySelectorAll('header,main,footer')
 menu.forEach(node=>node.inert=true)
 intro=0
 const overlay=new T.Scene(),frame=group(overlay)
 const gate=makePortal(0,0,0,index,1,false,frame)
 gate.pool.visible=false;gate.glow.visible=false
 const targetBuffer=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 gate.buffer=targetBuffer
 gate.disc.material.uniforms.remote.value=targetBuffer.texture
 overlay.add(new T.HemisphereLight(0xfff8f3,0xa6b7cf,2.1))
 for(const [x,y,z,power,color] of [[-3,4,4,3.2,0xffebdb],[3,1,4,1.7,0xddeaff],[2,3,-3,4,worlds[i][3]]]){
  const light=new T.DirectionalLight(color,power)
  light.position.set(x,y,z);overlay.add(light)
 }
 overlay.add(avatar)
 const effects=portalEffects(index,C)
 const scale=avatar.scale.clone()
 const bones={head:portrait,chest:body}
 for(const [n,side] of ['l','r'].entries()){
  ;[bones[side+'Hip'],bones[side+'Knee'],bones[side+'Foot']]=legs[n]
  ;[bones[side+'Arm'],bones[side+'Elbow']]=arms[n]
 }
 const smallPose=(key,x,y,z)=>bones[key]?.rotation.set(x,y,z,'YXZ')
 const s=T.MathUtils.smoothstep,mix=T.MathUtils.lerp
 let age=0,inside=false,landed=false,wait=0
 function through(){
  if(inside)return
  inside=true;S.add(avatar)
  avatar.scale.copy(glbRig?V(1,1,1):scale)
  avatar.rotation.set(0,0,0)
 }
 function finish(){
  through()
  avatar.position.set(0,0,0)
  shadow.visible=true
  vy=impact=intro=0;cardJump=null
  menu.forEach(node=>node.inert=false)
  effects.dispose()
  gate.dispose()
  document.body.className='play'
  document.body.style.removeProperty('--menu-light')
  button.classList.remove('departed')
  meterTime=last;meterFrames=0
  tick(1/60)
 }
 function draw(d){
  if(cardJump.skip||age>=2.36)return finish()
  // A returning visitor may have a cached seat and a still-decoding model.
  // Keep the card painted until the articulated character takes its place.
  if(modelFiles[i]&&!glbRig&&seat.last!==undefined&&wait<.55){
   wait+=d
   renderer.clear()
   return
  }
  if(!age)button.classList.add('departed')
  const t=age
  // Give the swing and levitation more hang time than the explosive leap.
  const rate=[.78,.83,.69,.93,.85,.87][index]
  age+=Math.min(d,.05)*mix(rate,1,s(t,.92,1.34))
  intro=0
  const rect=seat.getBoundingClientRect()
  const x=rect.left+rect.width/2,y=rect.top+rect.height*.64
  const push=s(t,.265,.51),follow=s(t,1.12,2.34)
  const travel=s(t,.26,1.14),wave=Math.sin(pi*travel)
  let move=travel,rise=.62*wave,bank=0,lean=0
  const side=x<w/2?-1:1
  switch(index){
   case 0: // Accelerate through the bottom of the web arc, then release.
    move=travel-.09*Math.sin(2*pi*travel)
    rise=-.82*wave+.86*Math.sin(pi*s(t,.65,1.14))
    bank=side*.58*Math.sin(2*pi*travel);lean=-.28*wave
    break
   case 1:
    move=s(t,.53,1.14)
    rise=1.28*Math.sin(pi*s(t,.2,1.14))
    bank=-side*.39*wave;lean=-.83*Math.sin(pi*move)
    break
   case 2:
    move=s(t,.45,1.14)
    rise=.81*Math.sin(pi*s(t,.11,1.14))+.09*Math.sin(4*pi*travel)
    bank=.1*wave
    break
   case 3:
    rise=1.52*Math.sin(pi*s(t,.28,1.14))
    lean=-.32*wave;bank=-side*.19*wave
    break
   case 4:
    move=s(t,.47,1.14)
    rise=1.43*Math.sin(pi*s(t,.24,1.14))
    lean=-.57*wave;bank=-side*.27*wave
    break
   case 5:
    bank=2*pi*travel
    break
  }
  const heavy=i===3,apex=heavy?1.05:1.23
  const distance=exitDepth(i),far=T.MathUtils.clamp(4.3/C.aspect,8.3,9.25)
  const focusY=heavy?1.43:1.19
  const focus=V(.36*follow,mix(1.66,focusY,follow),0)
  C.position.set(focus.x,focus.y+distance*Math.sin(pitch)*follow,mix(far,distance*Math.cos(pitch),follow))
  C.fov=54;C.updateProjectionMatrix();C.lookAt(focus);C.updateMatrixWorld()
  const units=2*Math.tan(C.fov*pi/360)/h
  const lens=far*units
  const arc=Math.max(0,1-((t-.91)/.655)**2)
  const lift=apex*arc
  if(t>=1.14)through()
  if(t<1.51){
   if(glbRig)glbRig.cardPose(phase,t,true)
   else launchAngles(i,phase,t,smallPose)
  }
  if(!inside){
   const size=rect.height*lens/1.88*(heavy?2.04:1.91)/(glbRig?.height||1.9)
   const growth=s(t,.34,.89)
   const k=mix(size,1,growth)+.38*Math.sin(pi*s(t,.34,1.14))
   avatar.scale.setScalar(k)
   avatar.rotation.set(lean+.152*(1-push),(pi*side+seatFacing[i])*(1-s(t,.18,1.04)),bank,'YXZ')
   avatar.position.set(0,0,0)
   const hip=(glbRig?.bones.lHip||bones.lHip).getWorldPosition(V()).y
   const origin=(h/2-y)*lens+1.66+rect.height*lens*(heavy?.155:.119)/1.88
   const tuck=(heavy?.22:i===2?0:.11)*(s(t,0,.25)-push)*k
   avatar.position.set((x-w/2)*lens*(1-move),mix(origin-hip,0,move)+lift-tuck+rise,0)
  }else{
   avatar.position.set(0,lift,0)
   if(t>=1.51){
    impact=(heavy?1:.74)*(s(t,1.51,1.65)-s(t,1.65,2.26))
    vy=t<1.565?-4:0
    const air=1-s(t,1.51,1.59)
    performancePose.update(0,air)
    if(glbRig)glbRig.update(d,0,air,false,0)
    else animateLightweightHero(0,air,false,0)
   }
  }
  // Project the animated hand and boot joints with the same moving camera.
  if(t<1.51){
   const joints=glbRig?.bones||bones
   const center=joints.lHip.getWorldPosition(V()).project(C)
   const span=(glbRig?.height||1.9)*avatar.scale.y/(units*C.position.distanceTo(avatar.position))
   effects.draw(joints,s(t,.05,1.42),heavy?rect.height:span,t-.31,
    center.x*w/2,center.y*h/2,x-w/2,h/2-y+rect.height*.08)
  }
  if(t>=1.565&&!landed){
   landed=true
   fxRig?.burst(avatar.position,heavy?2.4:1.15)
  }
  if(inside)fxRig?.update(d,avatar.position,false)
  shadow.visible=inside
  shadow.position.set(0,.026,0)
  shadow.material.opacity=1-.54*lift
  ambient.position.set(0,1.7,1);ambient.intensity=.42
  mandalas.forEach(o=>o.visible=false)
  animateLandscape(d,{trafficLights,trafficCars,pedestrians,destructibles,envAnim})
  particles.rotation.y=time*.018
  portalGate.update(d);portalGate.disc.visible=false
  portalGate.root.scale.multiplyScalar(Math.max(.0001,s(t,1.68,2.32)))
  document.body.style.setProperty('--menu-light',1-.83*s(t,.04,.94))
  const open=s(t,.1,.86),zoom=s(t,1.13,2.14)
  const radius=mix(Math.min(h*.31,w*.41)*open,Math.hypot(w,h)*.63,zoom)
  frame.position.copy(C.position);frame.quaternion.copy(C.quaternion)
  gate.update(d)
  const depth=far+4
  gate.root.position.set(0,h*.071*(1-zoom)*units*depth,-depth)
  gate.root.scale.setScalar(Math.max(.0001,radius*units*depth))
  gate.root.visible=radius>1
  if(zoom<1){
   targetBuffer.setSize(view.width,view.height)
   renderer.setRenderTarget(targetBuffer)
   try{renderer.render(S,C)}finally{renderer.setRenderTarget(null)}
   renderer.render(overlay,C)
  }else renderer.render(S,C)
 }
 cardJump={draw,skip:false}
}
