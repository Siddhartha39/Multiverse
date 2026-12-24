// Both the permanent gates and Strange's spell use the same polar coordinates.
// The leading point on the rim drives the hand gesture and the spark stream.
let drawnGate=null,crossing=null
function makePortal(x,z,yawAngle,nextIdx,radius,drawn,parent=S){
 const root=group(parent,x,radius+.035,z)
 root.rotation.y=-yawAngle
 const gate={root,x,z,nextIdx,radius,age:0,progress:drawn?0:1,ready:!drawn,
  name:worlds[nextIdx][1],hero:roster[nextIdx],angle:pi/2,weight:0}
 // Project the remote camera in screen space so the rim behaves like a window.
 const windowMat=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{remote:{value:null}},
  vertexShader:`varying vec4 clip;
   void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
  fragmentShader:`uniform sampler2D remote;varying vec4 clip;
   void main(){
    gl_FragColor=vec4(texture2D(remote,clip.xy/clip.w*.5+.5).rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const disc=gate.disc=mesh(root,new T.CircleGeometry(.996,100),windowMat)
 const glow=gate.glow=new T.PointLight(0xff821e,0,6)
 root.add(glow);glow.position.z=.53
 const uniforms={clock:{value:0},sweep:{value:1}}
 const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}
 const ribbon=mesh(root,new T.PlaneGeometry(2.9,2.9),new T.ShaderMaterial({
  ...additive,uniforms,premultipliedAlpha:true,
  vertexShader:`varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p; uniform float clock,sweep;
   void main(){
    float r=length(p),a=atan(p.x,p.y);
    float phase=fract(a/6.2831853+1.);
    if(phase>sweep)discard;
    float w=a+clock*2.6;
    float offset=.011*sin(5.*w)+.009*cos(11.*a-clock*4.)+.005*sin(21.*w);
    float d=r-1.-offset;
    float f=0.;
    for(int i=0;i<7;i++){
     float k=float(i)+1.;
     float line=d+.039*sin((k+1.)*a+clock*(k*.71+1.)+2.1*k)+.012*sin(16.*a+k*7.+clock);
     f+=exp(-abs(line)*245.)*(.55+.45*sin(a*(13.+k)+k*clock*2.));
    }
    float hot=exp(-abs(d)*76.);
    float strands=.5+.5*sin(r*270.+a*11.+clock*24.+4.*sin(w*6.));
    vec3 color=vec3(1.,.19,.016)*(.49*exp(-abs(d)*11.)+strands*exp(-abs(d)*21.));
    color+=vec3(1.,.65,.11)*(hot+f*1.32);
    color+=vec3(1.,.98,.72)*pow(hot,2.);
    float tip=length(p-vec2(sin(sweep*6.2831853),cos(sweep*6.2831853)));
    if(sweep<.999)color+=vec3(1.,.8,.45)*exp(-tip*11.)*3.;
    gl_FragColor=vec4(color,clamp(color.r,0.,1.));
   }`
 }),0,0,.012)
 // Each pair of vertices is a short exposure of a ballistic ember.
 const total=gfxQuality==='low'?1050:gfxQuality==='high'?4100:2350
 const geo=new T.BufferGeometry(),seeds=[],coords=[]
 let seed=313
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let j=0;j<total;j++){
  const seed4=[random(),random(),random(),random()]
  seeds.push(...seed4,...seed4);coords.push(0,0,0,1,0,0)
 }
 geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 const trails=new T.LineSegments(geo,new T.ShaderMaterial({
  ...additive,uniforms,premultipliedAlpha:true,
  vertexShader:`attribute vec4 seed;uniform float sweep,clock;varying vec3 tint;
   void main(){
    float cycle=clock*(.82+seed.z*2.5)+seed.y;
    float age=fract(cycle);
    float t=max(0.,age-position.x*(.019+.05*seed.x));
    float phase=fract(seed.x+floor(cycle)*.618);
    float a=6.2831853*phase;
    vec2 normal=vec2(sin(a),cos(a)),tangent=vec2(normal.y,-normal.x);
    float life=.11+.78*seed.w*seed.w;
    vec2 xy=normal*(.978+seed.z*.063+t*life*(seed.y-.12));
    xy+=tangent*t*life*(.65+seed.x*.94);
    xy.y-=life*t*t*(.2+1.35*seed.w);
    float visible=step(phase,sweep)*(1.-age)*(1.-.86*position.x);
    tint=mix(vec3(1.,.29,.015),vec3(1.,.86,.31),seed.z)*visible*1.4;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(xy,.024+t*(seed.w-.38)*.31,1.);
   }`,
  fragmentShader:`varying vec3 tint;void main(){gl_FragColor=vec4(tint,clamp(tint.r,0.,1.));}`
 }))
 trails.frustumCulled=false;root.add(trails)
 const spill=makeWorldTex(128,1,(q,n)=>{
  const g=q.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#ffd064db');g.addColorStop(.38,'#f7641844');g.addColorStop(1,'#ff510000')
  q.fillStyle=g;q.fillRect(0,0,n,n)
 })
 const pool=gate.pool=mesh(parent,new T.PlaneGeometry(radius*2.85,radius*1.6),new T.MeshBasicMaterial({...additive,map:spill}),x,.04,z)
 pool.rotation.set(-pi/2,0,-yawAngle)
 gate.dispose=()=>{releaseWindow(gate);root.removeFromParent();pool.removeFromParent();disposeObject(root);disposeObject(pool)}
 gate.update=d=>{
  gate.age+=d
  const t=gate.age,s=T.MathUtils.smoothstep
  const progress=drawn?s(t,.15,1.62):1,open=drawn?s(t,1.5,2.08):1
  gate.progress=uniforms.sweep.value=progress
  gate.ready=open>=1
  gate.angle=pi/2-2*pi*progress
  gate.weight=drawn?s(t,0,.24)*(1-s(t,1.62,2.05)):0
  uniforms.clock.value=t*(suit?.reduced?.23:1)
  const size=drawn?.46+(radius-.46)*open:radius
  root.scale.setScalar(size)
  if(drawn){
   const distance=.49+2.09*open
   root.position.copy(gate.origin).addScaledVector(gate.forward,distance).addScaledVector(gate.right,.31*(1-open))
   root.position.y=1.39+(radius+.035-1.39)*open
   gate.x=pool.position.x=root.position.x
   gate.z=pool.position.z=root.position.z
  }
  disc.visible=open>0;disc.scale.setScalar(Math.max(.001,open))
  glow.intensity=progress*(13+1.3*Math.sin(time*16))
  pool.material.opacity=open*.86
  ribbon.visible=trails.visible=progress>0
 }
 gate.origin=V(x,0,z);gate.forward=V(Math.sin(yawAngle),0,-Math.cos(yawAngle))
 gate.right=V(Math.cos(yawAngle),0,Math.sin(yawAngle))
 gate.update(0)
 return gate
}
function tracing(){
 return i===2&&drawnGate&&!drawnGate.ready
}
function drawPortal(){
 if(i!==2||inStreet||examining||box.open||active||crossing||tracing())return
 const p=avatar.position
 if(p.y>rooftop+.15||windup)return
 // Recasting cycles destinations without leaving a chain of old portals.
 let next=drawnGate?(drawnGate.nextIdx+1)%6:3
 if(next===i)next=(next+1)%6
 const blend=drawnGate?.view||0
 drawnGate?.dispose()
 drawnGate=makePortal(p.x,p.z,yaw,next,1.58,true)
 drawnGate.view=blend
 dir=-yaw;intro=0;velocity.set(0,0,0);vy=0
}
function updatePortals(p,d){
 let prompt=null
 for(const gate of [drawnGate,portalGate]){
  if(!gate)continue
  gate.update(d)
  if(!gate.ready)continue
  const local=gate.root.worldToLocal(p.clone().add(V(0,1,0)))
  const inside=Math.hypot(local.x,local.y)<.89
  const passed=gate.lastZ!==undefined&&gate.lastZ*local.z<=0
  gate.lastZ=local.z
  if(inside&&(passed||Math.abs(local.z)<.115))enterGate(gate)
  if(!prompt&&Math.hypot(p.x-gate.x,p.z-gate.z)<3.25&&Math.abs(local.y)<1.15){
   prompt={isPortal:true,gate,title:'Enter '+gate.name+' · '+gate.hero}
  }
 }
 return prompt
}
// Solve the drawing arm after animation blending, in the same world frame as the rim.
function traceHand(rig,gate){
 const {rArm:arm,rElbow:elbow,rHand:hand}=rig.bones
 const weight=gate.weight
 if(!weight)return
 const tip=gate.root.localToWorld(V(Math.cos(gate.angle),Math.sin(gate.angle),.04))
 const base=arm.getWorldPosition(V()),mid=elbow.getWorldPosition(V()),end=hand.getWorldPosition(V())
 const upper=base.distanceTo(mid),lower=mid.distanceTo(end)
 const axis=tip.clone().sub(base),length=T.MathUtils.clamp(axis.length()-.095,.14,upper+lower-.003)
 axis.normalize()
 const bend=V(.66,-1,.26).applyQuaternion(avatar.quaternion)
 bend.addScaledVector(axis,-axis.dot(bend)).normalize()
 const along=(upper*upper-lower*lower+length*length)/(2*length)
 const hinge=base.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along)))
 function point(bone,child,at){
  const start=bone.getWorldPosition(V())
  const before=child.getWorldPosition(V()).sub(start).normalize(),after=at.clone().sub(start).normalize()
  const delta=new T.Quaternion().setFromUnitVectors(before,after)
  const q=bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(delta).multiply(bone.getWorldQuaternion(new T.Quaternion()))
  bone.quaternion.slerp(q.normalize(),weight)
 }
 point(arm,elbow,hinge);point(elbow,hand,base.addScaledVector(axis,length))
}

// Ease to the drawing shoulder, then widen the shot to fit the expanded rim.
function portalFraming(focus,offset,p,d){
 const gate=drawnGate,s=T.MathUtils.smoothstep
 const near=1-s(Math.hypot(p.x-gate.x,p.z-gate.z),3,5.5)
 gate.view+=(near-gate.view)*(1-Math.exp(-7*d))
 const blend=gate.view,open=s(gate.age,1.36,2.35)
 const side=V(Math.cos(yaw),0,Math.sin(yaw))
 focus.addScaledVector(side,.13*blend)
 focus.addScaledVector(V(Math.sin(yaw),0,-Math.cos(yaw)),(.38+.46*open)*blend)
 focus.y+=.21*blend
 offset.multiplyScalar(1+blend*(.32*open+Math.max(0,.79-C.aspect)*1.6))
 if(!suit.reduced)offset.addScaledVector(side,blend*(2.1-1.26*open)*Math.min(1,C.aspect*1.4))
}

// Keep the scene graph, its simulation and the player's rig together. Build
// synchronously inside a scope so asynchronous model completion never changes
// which world the game loop is controlling.
function captureWorld(){
 return {i,S,C,keyLight,ambient,ground,avatar,body,legs,arms,scarf,shadow,glbRig,
  drapery,thrusters,mandalas,mjolnir,mjolnirMesh,cores,beam,webStrands,shockRing,
  particles,fxRig,suit,skill,weatherDrops,obstacles,towers,hooks,rooftop,climbing,
  wallNormal,trafficCars,pedestrians,envAnim,destructibles,stations,trafficLights,portalGate}
}
function bindWorld(world){
 ;({i,S,C,keyLight,ambient,ground,avatar,body,legs,arms,scarf,shadow,glbRig,
  drapery,thrusters,mandalas,mjolnir,mjolnirMesh,cores,beam,webStrands,shockRing,
  particles,fxRig,suit,skill,weatherDrops,obstacles,towers,hooks,rooftop,climbing,
  wallNormal,trafficCars,pedestrians,envAnim,destructibles,stations,trafficLights,portalGate}=world)
}
function retireWorld(world){
 world.request?.abort()
 world.keyLight.shadow.dispose()
 disposeObject(world.S)
}
function releaseWindow(gate,keep){
 if(!gate)return
 if(gate.pending!==undefined){
  cancelIdleCallback(gate.pending)
  gate.pending=undefined
 }
 gate.buffer?.dispose()
 gate.buffer=null
 const remoteSampler=gate.disc.material.uniforms.remote
 if(remoteSampler)remoteSampler.value=null
 const remote=gate.remote
 gate.remote=null
 if(remote&&remote!==keep&&remote!==drawnGate?.remote&&remote!==portalGate?.remote)retireWorld(remote)
}
function releaseWindows(keep){
 releaseWindow(drawnGate,keep)
 releaseWindow(portalGate,keep)
}
function prepareWindow(gate){
 if(gate.remote)return gate.remote
 if(gate.pending!==undefined){
  cancelIdleCallback(gate.pending)
  gate.pending=undefined
 }
 const other=gate===drawnGate?portalGate:drawnGate
 if(other?.remote?.i===gate.nextIdx)return gate.remote=other.remote
 const current=captureWorld()
 let world
 try{
  i=gate.nextIdx
  build(true)
  world=captureWorld()
  world.avatar.visible=world.shadow.visible=false
  world.ambient.intensity=.42
  world.ambient.position.set(0,1.7,1)
  world.mandalas.forEach(o=>o.visible=false)
  // One level of recursion. The distant exit still has its animated rim.
  world.portalGate.disc.visible=false
 }finally{bindWorld(current)}
 gate.remote=world
 if(!renderer.cpu&&modelFiles[world.i]){
  const request=world.request=new AbortController()
  loadGLB(world.i,request.signal).then(rig=>{
   if(request.signal.aborted){disposeObject(rig.root);return}
   attachRig(world,rig)
   if(S===world.S){glbRig=rig;thrusters=world.thrusters}
   else if(renderer.initTexture){
    const textures=new Set()
    rig.root.traverse(o=>{
     if(o.material)for(const m of Object.values(o.material))if(m?.isTexture)textures.add(m)
    })
    for(const tex of textures)renderer.initTexture(tex)
    // Warm the arrival shaders while the model is still outside the view.
    renderer.compileAsync?.(rig.root,world.C,world.S).catch(()=>{})

   }
  }).catch(err=>{if(!request.signal.aborted)console.warn('Portal using lightweight hero',err)})
 }
 return world
}
function advanceWindow(world,d){
 if(world.updated===time)return
 world.updated=time
 animateLandscape(d,world)
 world.particles.rotation.y=time*.018
 world.particles.position.y=Math.sin(time)*.5
 for(const core of world.cores){
  core.children[0].rotation.y=time*1.8
  core.children[0].position.y=1.55+.21*Math.sin(time*3)
 }
 world.portalGate.update(d)
 world.portalGate.disc.visible=false
}
// Rotate the viewer into exit coordinates without scaling their eye height.
// The exit is one chase-camera length behind the destination spawn point.
function exitDepth(index){
 return (index===3?4.9:index===4?4.5:3.15)+(w<h?.38:0)
}
function renderWindow(gate,d){
 const range=C.position.distanceTo(gate.root.position)
 // Defer construction of the *next* distant gate until the handoff is over.
 if(!gate.remote&&!crossing&&range>14&&typeof requestIdleCallback==='function'){
  gate.disc.visible=false
  if(gate.pending===undefined)gate.pending=requestIdleCallback(()=>{
   gate.pending=undefined
   if(gate.root.parent===S)prepareWindow(gate)
  },{timeout:450})
  return
 }
 const world=prepareWindow(gate),cam=world.C
 advanceWindow(world,d)
 if(!crossing&&gate.buffer&&range>14&&time-gate.lastRender<1/20&&
    gate.eye.distanceToSquared(C.position)<.04&&gate.look.angleTo(C.quaternion)<.008)return
 gate.lastRender=time
 gate.eye=C.position.clone();gate.look=C.quaternion.clone()
 const delta=C.position.clone().sub(gate.root.position)
 const back=crossing?.gate===gate?crossing.back:delta.dot(gate.forward)>0
 const transform=gate.root.quaternion.clone().invert()
 if(back)transform.premultiply(new T.Quaternion().setFromAxisAngle(up,pi))
 cam.position.copy(delta).applyQuaternion(transform)
 const distance=cam.position.z
 cam.position.z+=exitDepth(world.i)
 cam.position.y=C.position.y
 cam.quaternion.copy(transform).multiply(C.quaternion)
 cam.aspect=C.aspect;cam.fov=C.fov
 cam.near=.08;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 if(!renderer.setRenderTarget)return
 // Clip scenery on the viewer's side of the exit plane, including at
 // oblique angles. Replace only the depth row, leaving projected XY intact.
 if(distance>.1){
  const plane=new T.Plane(V(0,0,-1),exitDepth(world.i)).applyMatrix4(cam.matrixWorldInverse)
  const clip=new T.Vector4(...plane.normal.toArray(),plane.constant)
  const far=new T.Vector4(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(cam.projectionMatrixInverse)
  if(clip.dot(far)>.001){
   clip.multiplyScalar(2/clip.dot(far))
   const e=cam.projectionMatrix.elements
   e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
 }
 const quality=crossing||range<6?1:range<11?.72:range<19?.42:.22
 const width=Math.max(1,Math.round(w*ratio*quality)),height=Math.max(1,Math.round(h*ratio*quality))
 if(!gate.buffer){
  const hdr=renderer.extensions?.has('EXT_color_buffer_float')
  gate.buffer=new T.WebGLRenderTarget(width,height,{type:hdr?T.HalfFloatType:T.UnsignedByteType})
  gate.disc.material.uniforms.remote.value=gate.buffer.texture
 }else gate.buffer.setSize(width,height)
 const previous=renderer.getRenderTarget()
 const shadows=renderer.shadowMap
 const pending=shadows?.needsUpdate
 if(shadows)shadows.needsUpdate=world.keyLight.castShadow&&!world.keyLight.shadow.map
 try{
  renderer.setRenderTarget(gate.buffer)
  renderer.render(world.S,cam)
 }finally{
  renderer.setRenderTarget(previous)
  if(shadows)shadows.needsUpdate=pending
 }
}
function renderWindows(d){
 if(renderer.cpu)return
 C.updateMatrixWorld()
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(C.projectionMatrix,C.matrixWorldInverse))
 for(const gate of [drawnGate,portalGate]){
  if(!gate)continue
  if(!gate.disc.visible){
   if(gate===drawnGate&&gate.age>.08)prepareWindow(gate)
   continue
  }
  if(!frustum.intersectsSphere(new T.Sphere(gate.root.position,gate.radius)))continue
  renderWindow(gate,d)
 }
}

function enterGate(gate){
 if(!gate?.ready||crossing)return
 const world=prepareWindow(gate)
 const back=C.position.clone().sub(gate.root.position).dot(gate.forward)>0
 const facing=gate.root.quaternion.clone()
 if(back)facing.multiply(new T.Quaternion().setFromAxisAngle(up,pi))
 const radius=exitDepth(world.i)
 const focusY=world.i===3?1.43:1.19
 const end=V(.36,focusY+radius*Math.sin(.17),.17).applyQuaternion(facing)
 end.x+=gate.x;end.z+=gate.z
 const aim=facing.clone().multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),-.17))
 crossing={gate,back,facing,age:0,from:C.position.clone(),rotation:C.quaternion.clone(),end,aim,
  start:avatar.position.clone(),startPose:avatar.quaternion.clone(),fov:C.fov}
 interact.hidden=true;drag=null
 active=windup=impact=vy=mjolnirThrow=0;skill.age=2;smashing=false;climbing=false
 beam.visible=shockRing.visible=mjolnirMesh.visible=false
 webStrands.forEach(o=>o.visible=false)
}
function portalFrame(d){
 const {gate,from,rotation,aim,end,start,startPose,facing,fov}=crossing
 const world=gate.remote
 crossing.age+=d
 const u=Math.min(1,crossing.age/(suit.reduced?.34:.92))
 const t=u*u*(3-2*u)
 gate.update(d)
 animateLandscape(d,{trafficLights,trafficCars,pedestrians,destructibles,envAnim})
 C.position.lerpVectors(from,end,t)
 C.quaternion.slerpQuaternions(rotation,aim,t)
 C.fov=fov+(54-fov)*t+(suit.reduced?0:4*Math.sin(t*pi))
 C.updateProjectionMatrix()
 const split=T.MathUtils.clamp(start.distanceTo(V(gate.x,0,gate.z))*.14,.08,.43)
 const stride=T.MathUtils.smoothstep(u,0,split)
 avatar.position.lerpVectors(start,V(gate.x,0,gate.z),stride)
 avatar.quaternion.slerpQuaternions(startPose,facing,stride)
 shadow.position.copy(avatar.position);shadow.position.y=.026
 avatar.visible=shadow.visible=u<split
 world.avatar.visible=world.shadow.visible=u>=split
 const progress=(u-split)/(1-split)
 const depth=exitDepth(world.i)
 world.avatar.position.z=depth*(1-T.MathUtils.clamp(progress,0,1))
 world.shadow.position.set(0,.026,world.avatar.position.z)
 run+=d*10
 const old=avatar.visible?null:captureWorld()
 try{
  if(old)bindWorld(world)
  performancePose.update(4,0)
  if(glbRig)glbRig.update(d,1,0,false,4)
  else{animateLightweightHero(1,0,false,4);ripple(4,d)}
 }finally{if(old)bindWorld(old)}
 // A localized flare at the instant the two character silhouettes exchange.
 gate.glow.intensity+=suit.reduced?0:34*Math.exp(-((u-split)**2)/.004)
 renderWindow(gate,d)
 if(u<1){renderer.render(S,C);return}
 // Promote the exact scene and camera that were rendered into the aperture.
 const previous=captureWorld()
 modelRequest?.abort()
 releaseWindows(world)
 bindWorld(world)
 modelRequest=world.request;modelStatus.hidden=true
 drawnGate=crossing=nearStation=null
 resetSwing();intro=score=turnLean=castAge=cool=dir=perf=frames=shakeTime=yaw=0
 smashing=false;target=null;pitch=.17;velocity.set(0,0,keys.w||keys.arrowup||moveZ>.2?-strideSpeed():0)
 C.updateProjectionMatrix()
 roofZip.hidden=i!==0;ironhud.hidden=i!==1
 document.body.style.setProperty('--world',worlds[i][3])
 scene.style.backgroundImage=''
 showWorldControls(i)
 renderer.render(S,C)
 retireWorld(previous)
}
