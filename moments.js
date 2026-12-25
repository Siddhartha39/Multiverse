// Each scene owns its marker and effects, including when it is a portal preview.
function buildMoment(prop,dark,silver){
 if(i===4)return
 const z=[-9,-10,-10,-8,0,-7][i]
 const color=[0xff5055,0x80edff,0xffb457,0x9bff66,0,0xc0a4ff][i]
 const title=['Hang from a web','Run suit diagnostics','Meditate in the rift','Unleash a gamma roar','','Summon the ravens'][i]
 const mark=group(S,0,.042,z),ink=lit(color)
 const rim=mesh(mark,new T.RingGeometry(1.38,1.416,72),ink)
 rim.rotation.x=-pi/2
 const inner=mesh(mark,new T.RingGeometry(1.19,1.215,[8,3,6,12,0,5][i]),ink)
 inner.rotation.x=-pi/2
 for(let k=0;k<32;k++){
  const a=k*pi/16
  prop(0,ink,1.54*Math.sin(a),.044,z+1.54*Math.cos(a),.044,.01,k%4?.06:.22,a)
 }
 const fx=group(S,0,0,z)
 fx.visible=false
 const station={x:0,y:0,z,title,moment:true,fx}
 stations.push(station)
 if(i===0){
  // Cantilevered traffic gantry with a web anchor over the median.
  prop(2,dark,-6.1,3.24,z,.19,6.48,.19)
  for(const y of [6.15,6.54])prop(0,silver,-2.81,y,z,6.8,.075,.075)
  for(let k=0;k<16;k++)prop(0,dark,-5.89+k*.412,6.345,z,.044,.56,.05,0,k%2?.815:-.815)
  prop(0,dark,0,6.18,z,.53,.27,.4)
  prop(0,ink,0,6.03,z,.43,.04,.22)
  const thread=lit(0xf4fbff)
  station.web=mesh(fx,new T.CylinderGeometry(.006,.011,1,6),thread)
  station.bridle=[-1,1].map(()=>mesh(fx,new T.CylinderGeometry(.006,.009,1,5),thread))
 }else if(i===1||i===2){
  const disk=group(fx)
  station.disk=disk
  for(let j=0;j<4;j++){
   const arc=mesh(disk,new T.RingGeometry(1+j*.112,1.018+j*.112,j===2?6:72,1,0,j===3?1.65*pi:2*pi),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
   arc.rotation.z=j*.38
  }
  for(let k=0;k<36;k++){
   const a=k*pi/18
   prop(0,k%3?silver:ink,1.71*Math.sin(a),.037,z+1.71*Math.cos(a),.26,.065,.13,a)
  }
  if(i===2){
   for(let j=0;j<3;j++){
    const glyph=mesh(disk,new T.RingGeometry(.88,.902,4),ink)
    glyph.rotation.z=j*pi/6
   }
  }
 }else if(i===3){
  const wave=mesh(fx,new T.RingGeometry(.94,1,64),new T.MeshBasicMaterial({color,transparent:true,depthWrite:false}))
  wave.rotation.x=-pi/2;wave.position.y=.075
  station.wave=wave
  station.chips=new T.InstancedMesh(new T.DodecahedronGeometry(.11),mat(0x605445),36)
  station.chips.frustumCulled=false;fx.add(station.chips)
 }else{
  const wing=mat(0x201937)
  station.birds=Array.from({length:9},()=>{
   const bird=group(fx)
   for(const s of [-1,1]){
    const joint=group(bird)
    const feather=mesh(joint,new T.OctahedronGeometry(1),wing,s*.17,0,0)
    feather.scale.set(.22,.027,.105)
   }
   ball(bird,wing,0,0,0,.055,.066,.18)
   return bird
  })
 }
}
function momentReady(){
 return !active&&!windup&&!acro&&!smashing&&!climbing&&!suit.jumping&&!tracing()&&
  skill.age>.65&&Math.abs(vy)<.1&&avatar.position.y<.09
}
function momentAction(){
 const r=suit.moment
 if(r){
  if(!r.leaving&&r.t>=1){
   r.leaving=true;interact.hidden=true
  }
  return
 }
 if(!momentReady())return
 const start=avatar.position.clone(),st=nearStation
 const dist=start.distanceTo(V(0,0,st.z))
 reset();velocity.setScalar(0);impact=turnLean=intro=0
 S.userData.remoteUntil=0
 suit.moment={st,start,dir,approach:.48+dist*.39,dist,t:0,age:0,
  heading:Math.atan2(start.x,start.z-st.z),eye:C.position.clone(),rotation:C.quaternion.clone(),fov:C.fov}
 document.body.classList.add('royal');interact.hidden=true
}
function momentPose(r,u){
 const s=T.MathUtils.smoothstep,b=Math.sin(time*1.8)
 if(i===0){
  const curl=s(u,.22,.53)*(1-s(u,.71,.99)),cast=1-s(u,.28,.72)
  return jumpPose(-.18-.56*curl,-.1,.04,[.26+.67*curl,.35,.84,1.14+curl,.08,-1.62],[.36+2.45*cast,.16,.38,1.35+.61*curl,.08,-1.9])
 }
 if(i===1)return jumpPose(.025+.013*b,.025,.012*b,[-.26,.49,.16,.17,.12,-.34],[-.21,.49,.16,-.05,.1,-.23])
 if(i===2){
  const fold=s(u,.21,.91)
  return jumpPose(-.055+.024*b,0,0,[.46,.61+.06*b,1.17,.28+1.17*fold,.12+.68*fold,-.47-1.54*fold])
 }
 if(i===3){
  const slam=r.leaving?0:s(u,.22,.38)*(1-s(u,.44,.77))
  const raise=r.leaving?0:s(u,0,.22)*(1-s(u,.22,.39))
  const roar=r.leaving?1:s(u,.52,.86)
  const frame=jumpPose(-.12-.93*slam+.29*roar+.05*b,.05*b,0,[.27+2.27*raise+.56*slam-.73*roar,.49+.52*roar,.32+.54*roar,.34+.86*slam,.3,-.57-1.34*slam])
  frame[3]=.22*roar+.58*slam+.05*b
  return frame
 }
 return jumpPose(-.09,.24,.06,[.4,.58,.65,.29,.14,-.4],[1.29,.41,.32,.09,.09,-.22])
}
// Rotate the folded leg out from the hip, then bring the ankle toward
// the opposite shin. Solve from the live joints to preserve limb length.
function lotusPose(fold){
 const aim=(bone,child,direction)=>{
  const origin=bone.getWorldPosition(V())
  const axis=child.getWorldPosition(V()).sub(origin).normalize()
  const rot=new T.Quaternion().setFromUnitVectors(axis,direction.normalize())
  const parent=bone.parent.getWorldQuaternion(new T.Quaternion())
  rot.premultiply(parent.clone().invert()).multiply(parent)
  bone.quaternion.slerp(bone.quaternion.clone().premultiply(rot),fold)
 }
 for(const [n,key] of ['l','r'].entries()){
  const [hip,knee,foot]=glbRig?['Hip','Knee','Foot'].map(name=>glbRig.bones[key+name]):legs[n]
  const side=Math.sign(hip.getWorldPosition(V()).x)||1
  aim(hip,knee,V(side*.68,-.15,.76))
  aim(knee,foot,V(-side,-.31,.14+n*.38))
 }
}
function momentEffects(r,u,weight){
 const {st}=r,s=T.MathUtils.smoothstep
 st.fx.visible=weight>0
 if(i===0){
  const wrist=jointPosition('rHand',()=>arms[1][1].localToWorld(V(0,-.32,0)))
  const left=jointPosition('lFoot',()=>legs[0][2].getWorldPosition(V()))
  const right=jointPosition('rFoot',()=>legs[1][2].getWorldPosition(V()))
  const knot=left.clone().lerp(right,.5).add(V(0,.39,0))
  const transfer=s(u,.42,.68)
  const end=wrist.lerp(knot,transfer)
  const anchor=V(0,6.04,st.z)
  const strand=(o,a,b)=>{
   const delta=b.clone().sub(a)
   o.position.lerpVectors(a,b,.5);o.position.z-=st.z
   o.scale.y=delta.length();o.quaternion.setFromUnitVectors(up,delta.normalize())
  }
  strand(st.web,end,end.clone().lerp(anchor,s(u,.1,.22)))
  for(const [n,ankle] of [left,right].entries()){
   st.bridle[n].visible=transfer>0
   strand(st.bridle[n],end,end.clone().lerp(ankle,transfer))
  }
 }else if(i===1||i===2){
  const disk=st.disk
  disk.scale.setScalar(weight*(i===2?1.35:.83))
  disk.rotation.set(i===1?-pi/2:0,0,suit.reduced?0:time*.51)
  disk.position.set(0,i===1?avatar.position.y+1+.95*Math.sin(time*2):avatar.position.y+1.31,i===1?0:-.63)
  if(i===2)mandalas.forEach((o,n)=>{
   o.visible=weight>.01;o.scale.setScalar(.54*weight)
   if(glbRig)o.position.copy(jointPosition(n?'rHand':'lHand'))
   o.rotation.z=(n?1:-1)*time
  })
 }else if(i===3){
  const a=s(u,.37,.91)
  st.wave.visible=st.chips.visible=a>0&&a<1&&!r.leaving
  if(st.wave.visible){
   st.wave.scale.setScalar(.58+4.9*a);st.wave.material.opacity=.83*(1-a)
   const tmp=new T.Object3D()
   for(let j=0;j<36;j++){
    const angle=j*2.4,dist=.64+a*(1+j%6*.52)
    tmp.position.set(Math.sin(angle)*dist,Math.sin(pi*a)*(.49+j%7*.23),Math.cos(angle)*dist)
    tmp.rotation.set(angle,a*8,j);tmp.scale.setScalar(Math.sin(pi*a))
    tmp.updateMatrix();st.chips.setMatrixAt(j,tmp.matrix)
   }
   st.chips.instanceMatrix.needsUpdate=true
  }
 }else st.birds.forEach((bird,n)=>{
  const a=time*1.33+n*2.4
  bird.position.set(1.85*Math.sin(a),1.49+.16*n+.39*Math.cos(a*2),1.85*Math.cos(a))
  bird.rotation.y=a+pi/2;bird.scale.setScalar(weight)
  bird.children[0].rotation.z=-(bird.children[1].rotation.z=Math.sin(time*12+n)*.63)
 })
}
// Walk into position, turn, perform, hold. Exit unwinds the pose in place.
function momentFrame(d){
 const r=suit.moment,p=avatar.position,s=T.MathUtils.smoothstep,lerp=T.MathUtils.lerp
 const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
 r.age+=d
 const walk=s(r.age,0,r.approach),turn=s(r.age,r.approach*.62,r.approach+.5)
 const duration=i===3?2.38:2.02
 const u=r.t=r.leaving?Math.max(0,r.t-d/1.79):s(r.age,r.approach+.26,r.approach+.26+duration)
 const weight=s(u,0,.28),lift=s(u,.18,.84)
 const idle=suit.reduced?0:Math.sin(time*1.86)
 const step=Math.min(1,r.age/r.approach),speed=r.dist/r.approach*6*step*(1-step)
 const heading=r.dir+delta(r.dir,r.heading)*s(r.age,0,.34)
 dir=heading+delta(heading,pi)*turn
 p.lerpVectors(r.start,V(0,0,r.st.z),walk)
 avatar.rotation.set(0,dir,0,'YXZ')
 const air=i===3||i===5?0:lift
 if(i===1){suit.power=weight*.92;suit.shot=suit.pace=0}
 if(i===0){
  const flip=s(u,.29,.88)*pi
  p.y=(1.42+.064*idle)*s(u,.17,.61)+.94*(1-Math.cos(flip))
  p.z+=.94*Math.sin(flip)*Math.cos(dir)
  avatar.rotation.x=flip
  avatar.rotation.y=dir-flip
 }else if(i===1||i===2)p.y=lift*((i===1?1.04:.79)+.079*idle)
 run+=d*walkingRate(speed)
 performancePose.update(speed,air)
 performancePose.overlay(momentPose(r,u),weight)
 const amp=Math.min(1,speed/3.4)
 if(glbRig)glbRig.update(d,amp,air,false,speed)
 else animateLightweightHero(amp,air,false,speed)
 if(i===2&&u>.31)lotusPose(s(u,.31,.92))
 avatar.updateMatrixWorld(true)
 momentEffects(r,u,weight)
 shadow.position.set(p.x,.033,r.st.z+(p.z-r.st.z)*(1-air))
 shadow.material.opacity=.72-.52*air
 // Return to the normal follow distance without resetting camera orientation.
 const mix=r.leaving?s(u,0,1):s(r.age,0,r.approach+duration+.22)
 const height=[2.35,2,1.94,1.29,0,1.31][i]
 const focus=V(.36*(1-mix),lerp(i===3?1.43:1.19,height,mix),r.st.z)
 const radius=(i===3?4.9:3.15)+(w<h?1.15:0)
 const angle=(suit.reduced?0:.19*Math.sin(time*.42)+.35*(1-mix))+(i===2||i===0?.38:0)
 const distance=(i===3?6.6:i===2?5.75:5.05)+Math.max(0,1-C.aspect)*3
 const eye=V(Math.sin(angle)*distance,height-(i===3?.51:.18),r.st.z+Math.cos(angle)*distance)
 const from=r.leaving?V(.36,focus.y+Math.sin(.17)*radius,r.st.z+Math.cos(.17)*radius):r.eye
 C.position.lerpVectors(from,eye,mix)
 if(!suit.reduced)C.position.x+=(from.x<0?-1:1)*1.25*Math.sin(pi*mix)
 C.lookAt(focus)
 if(!r.leaving)C.quaternion.slerpQuaternions(r.rotation,C.quaternion.clone(),s(r.age,0,.88))
 C.fov=lerp(r.leaving?54:r.fov,i===3?39:36,mix);C.updateProjectionMatrix()
 cool=Math.max(0,cool-d);skill.cool=Math.max(0,skill.cool-d);skill.age+=d
 ambient.position.set(p.x,height,r.st.z+1)
 animateLandscape(d,{trafficLights,trafficCars,pedestrians,destructibles,envAnim})
 portalGate.update(d);drawnGate?.update(d);fxRig?.update(d,p,false)
 renderWindows(d);renderer.render(S,C)
 if(u===1&&!r.leaving&&interact.hidden){
  interact.hidden=false;interact.textContent=compactDevice?'Return':'F · Return'
 }
 if(r.leaving&&u===0){
  if(i===0)swing.look=null
  if(i===1)suit.look=null
  suit.moment=null;document.body.classList.remove('royal');suit.chase=null
  avatar.rotation.set(0,dir,0,'XYZ')
  nearStation=null;yaw=0;pitch=.17;reset()
 }
}
