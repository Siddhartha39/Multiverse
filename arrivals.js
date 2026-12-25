// Use viewport pixels for the stage so even a scrolled card has an exact
// landing point. The live rigs are returned to the card renderer on exit.
function createArrivals(clock,returning=-1,loadingCast=null){
 const solo=returning>=0
 const stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,4000)
 const mix=T.MathUtils.lerp,s=T.MathUtils.smoothstep
 const cast=Array.from(cards.children,(button,j)=>({seat:button.firstElementChild,j})).filter(actor=>!solo||actor.j===returning)
 const gate=makePortal(0,0,0,0,1,false,stage)
 gate.pool.visible=gate.glow.visible=false
 gate.disc.material.dispose()
 const uniforms={age:{value:0},flare:{value:0}}
 gate.disc.material=new T.ShaderMaterial({
  uniforms,
  vertexShader:`varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 p;uniform float age,flare;
   void main(){
    float r=length(p),a=atan(p.y,p.x),z=-log(max(.001,r));
    vec3 col=mix(vec3(.016,.026,.072),vec3(.19,.074,.035),r*r);
    for(int i=0;i<4;i++){
     float f=float(i)+1., spin=a+z*.37+age*(.09+.057*f);
     vec2 uv=vec2(spin*10.*f,z*6.-age*(2.+f));
     vec2 cell=floor(uv);
     float n=fract(sin(dot(cell,vec2(12.73,45.82)))*4172.61);
     vec2 d=fract(uv)-vec2(n,.5);
     col+=vec3(1.,.67,.32)*smoothstep(.85,1.,n)*exp(-length(d*vec2(44.,9.)))*r;
     col+=vec3(.094,.039,.016)*pow(.5+.5*sin(6.28318*(z*1.9-age*.7)+sin(spin*3.)*.9+f*.4),7.)*r;
    }
    col+=vec3(1.,.52,.11)*(.44*exp((r-1.)*8.)+flare*exp(-r*3.6));
    gl_FragColor=vec4(col,1.);
   }`
 })
 cam.position.z=2000
 stage.add(new T.HemisphereLight(0xfff8f3,0xa6b7cf,2.1))
 for(const [x,y,z,intensity,color] of [[-3,4,4,3.2,0xffebdb],[3,1,4,1.7,0xddeaff],[2,3,-3,5,0xffa244]]){
  const light=new T.DirectionalLight(color,intensity)
  light.position.set(x,y,z);stage.add(light)
 }
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.32
 // Reserve a complete flight, landing and return shot for each hero.
 const footer=cards.parentElement
 const ease=T.MathUtils.smootherstep
 let next=solo?.36:.69
 for(const actor of cast){
  actor.start=next
  actor.duration=[1.56,1.49,1.88,1.18,1.38,1.35][actor.j]*(solo?1:1.12)
  actor.landing=next+actor.duration
  next=actor.landing+1.03
 }
 const finalExit=cast[cast.length-1].start
 const lastLanding=cast[cast.length-1].landing
 const end=lastLanding+(solo?.43:1.32)
 const focus=V()
 // Measure before applying the camera transform. The cached centers stay
 // in stage coordinates even when the footer is magnified or scrolled.
 function measure(){
  if(!solo)footer.style.transform=''
  for(const actor of cast){
   const rect=actor.seat.getBoundingClientRect()
   actor.center=rect.left+rect.width/2-w/2+cards.scrollLeft
   actor.y=h/2-rect.top-rect.height*.64
   actor.height=rect.height
  }
  if(!solo){
   const rect=footer.getBoundingClientRect()
   footer.style.transformOrigin=(w/2-rect.left)+'px '+(h/2-rect.top)+'px'
  }
 }
 function follow(actor,dt,origin){
  const p=s(age,actor.start,actor.landing)
  const opening=ease(age,0,.86),outro=ease(age,lastLanding+.32,end)
  const track=actor.landing===lastLanding?1:1-ease(age,actor.landing+.24,actor.landing+1.03)
  const weight=opening*(1-outro)
  // Track the torso with a short lag, leaving space ahead of the motion.
  const damping=1-Math.exp(-11*dt)
  focus.x+=((actor.px||0)*.68*track-focus.x)*damping
  focus.y+=(mix(origin,(actor.py??origin)+actor.height*.1,.79*track)-focus.y)*damping
  cam.zoom=1+weight*(.26+track*(.22*ease(age,actor.start,actor.start+.5)+.31*p))
  cam.position.x=focus.x*weight
  cam.position.y=focus.y*weight
  cam.updateProjectionMatrix()
  const dx=-cam.position.x*cam.zoom,dy=cam.position.y*cam.zoom
  footer.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+cam.zoom+')'
  scene.style.transform='translate3d('+dx*.09+'px,'+dy*.09+'px,0) scale('+(1+.15*weight)+')'
  document.body.style.setProperty('--intro-focus',1-.89*weight)
 }
 const effects=portalEffects()
 let previous=clock,age=0,width=0,height=0
 function animate(actor,elapsed,radius,origin){
  const {height,j,duration}=actor
  if(!actor.rig){
   actor.rig=stagedModels.get(j)||lightweightSeat(j)
   actor.pivot=group(stage)
   actor.pivot.add(actor.rig.root)
  }
  const {rig,pivot}=actor
  const x=actor.center-cards.scrollLeft,y=actor.y
  actor.side??=Math.sign(x)||1
  const p=Math.min(1,elapsed/duration),sign=actor.side
  const t=s(p,.04,1),arc=Math.sin(pi*t),emerge=s(p,0,.26)
  const air=1-s(p,j===2?.65:.61,1)
  const contact=elapsed-duration
  const hit=s(contact,-.06,.085)*(1-s(contact,.085,.34))
  const recovery=Math.sin(pi*s(contact,.1,.42))
  const size=height*(j===3?2.04:1.91)/1.88
  const target=y+height*(j===3?.155:.119)/1.88
  let px=x*t,py=mix(origin,target,t),roll=0,pitch=0
  switch(j){
   case 0: // Swing through the low point, release, then drop onto the seat.
    px=x*(t-.095*Math.sin(2*pi*t))
    py-=radius*(.95*arc+.52*Math.sin(2*pi*t))
    roll=sign*.58*Math.sin(2*pi*t)
    break
   case 1: // Bank into a braking hover.
    px+=sign*radius*.2*arc
    py+=radius*(.78*arc+.13*Math.sin(3*pi*t))
    roll=-sign*.54*arc;pitch=-.62*arc
    break
   case 2:
    px+=radius*.22*arc
    py=mix(origin,target,s(p,.37,1))+radius*(.32+.095*Math.sin(p*4*pi))*arc
    roll=.08*arc
    break
   case 3: // Ballistic descent with a short knee compression.
    py=mix(origin,target,p*p)+radius*3.15*p*(1-p)
    pitch=-.35*arc;roll=-sign*.18*arc
    break
   case 5:
    py+=radius*.62*arc;roll=sign*2*pi*t
    break
   case 4:
    py=mix(origin,target,s(p,.39,1))+radius*.89*arc
    roll=-sign*.32*arc
    break
  }
  // Keep early arrivals breathing. End at the first cached idle pose.
  const idle=solo?0:Math.min(0,age-end)*[2.28,1.85,1.64,1.5,1.76,1.92][j]
  rig.returnPose(j*1.22+idle,air,p,hit)
  const span=mix(radius*1.16,size,s(p,.31,.97))*(.018+.982*emerge)
  pivot.scale.setScalar(span/rig.height)
  pivot.rotation.set(.152*(1-air)+pitch,pi+mix(-.62*sign,seatFacing[j],s(p,.31,.97)),roll)
  pivot.position.set(0,0,0)
  const hip=rig.bones.lHip.getWorldPosition(V()).y
  pivot.position.set(px,py-hip-size*(j===3?.10:j===2?.012:.046)*(hit-.14*recovery),260+t*260)
  actor.px=px;actor.py=py
  actor.effect=p<1||j===3&&elapsed<duration+.38?[rig.bones,p,span,elapsed-duration,px,py,x,target,j]:null
 }
 function draw(now){
  const dt=Math.min(.05,Math.max(0,(now-previous)*.001))
  // Let the portal keep moving while the actual rig downloads.
  const pending=loadingCast&&cast.find(a=>age+dt>=a.start&&loadingCast.has(a.j))
  if(pending){
   if(!pending.message){
    pending.message=true
    modelStatus.textContent='Loading '+roster[pending.j]+'…'
    modelStatus.hidden=false
   }
  }else{
   if(loadingCast)modelStatus.hidden=true
   age+=dt
  }
  previous=now
  if(w!==width||h!==height){
   width=w;height=h
   measure()
   Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
   cam.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt((compactDevice?310000:1300000)/(w*h))))
   renderer.setSize(w,h,false)
  }
  const open=s(age,0,solo?.43:.67)*(1-s(age,finalExit+.54,finalExit+1.14))
  const radius=Math.min(w*.31,h*.202),origin=h*.124
  document.body.style.setProperty('--arrival-dim',.58*open)
  gate.update(dt)
  gate.root.visible=open>.001
  gate.root.scale.setScalar(Math.max(.001,radius*open))
  gate.root.position.set(0,origin,-260)
  uniforms.age.value=age
  uniforms.flare.value=0
  const active=cast.find(a=>age<a.landing+1.03)||cast[cast.length-1]
  const overflow=Math.max(0,cards.scrollWidth-cards.clientWidth)
  if(overflow){
   let scroll=0
   for(const actor of cast){
    const center=T.MathUtils.clamp(actor.center,0,overflow)
    scroll=mix(scroll,center,solo?1:ease(age,actor.start-.67,actor.start+.05))
   }
   cards.scrollLeft=scroll*(solo?1:1-ease(age,lastLanding+.32,end))
  }
  for(const actor of cast){
   const elapsed=age-actor.start
   if(elapsed<0)continue
   uniforms.flare.value+=1.3*Math.exp(-((elapsed-.08)**2)/.013)
   animate(actor,elapsed,radius,origin)
  }
  if(!solo)follow(active,dt,origin)
  effects.clear(cam)
  for(const actor of cast)if(actor.effect)effects.draw(...actor.effect)
  renderer.render(stage,cam)
  return age>end
 }
 function dispose(){
  if(loadingCast)modelStatus.hidden=true
  for(const {rig} of cast){
   if(!rig)continue
   rig.root.removeFromParent()
   if(!rig.update)disposeObject(rig.root)
  }
  if(!solo){
   footer.style.transform=footer.style.transformOrigin=scene.style.transform=''
   document.body.style.removeProperty('--intro-focus')
  }
  effects.dispose()
  gate.dispose()
  disposeObject(stage)
  renderer.renderLists.dispose()
 }
 return {draw,dispose}
}

// Pose each joint in the same neutral frame used by the seated idle loop.
function returnAngles(j,phase,air,p,hit,turn){
 const wave=Math.sin(pi*p),release=T.MathUtils.smoothstep(p,.56,.73)
 seatedAngles(j,phase,(key,x,y,z)=>{
  const right=key[0]==='r',sign=right?1:-1
  let arm=.6,out=.61,elbow=.36,hip=.34,knee=-.72,lean=-.16
  switch(j){
   case 0:
    arm=right?2.88-1.84*release:-.63+1.35*release
    out=right?.15+.68*release:1.08;elbow=right?.17:.45
    hip=right?1.62-.85*release:-.2+1.42*release;knee=right?-1.7:-.72-wave*.57
    lean=.16-.49*release;break
   case 1:
    arm=-.36+.21*wave;out=.37;elbow=.12
    hip=-.58*wave+.1*sign;knee=-.19;lean=-.19*wave;break
   case 2:
    arm=.58;out=1.23+.12*Math.sin(p*4*pi);elbow=.75
    hip=right?.52:.08;knee=right?-.78:-.35;lean=.05;break
   case 3:
    arm=2.42-2.05*p;out=.96;elbow=.72
    hip=.38+wave*(1.1+.25*sign);knee=-.6-wave*1.05;lean=-.37;break
   case 4:
    arm=right?2.93:-.51;out=right?.19:.74;elbow=.19
    hip=right?.83:-.24;knee=right?-1.16:-.44;break
  }
  // Shoulder, forearm and shin follow the torso at different rates.
  const trail=Math.sin(p*2*pi-.4)*air
  elbow+=.17*trail+.1*sign*wave
  arm+=.14*sign*wave
  knee-=.21*wave*(right?.54:1)
  const angles={Hip:[hip,0,.14*sign],Knee:[knee,0,0],Foot:[-.34,0,0],
   Arm:[arm,0,out*sign],Elbow:[elbow,0,0],Hand:[j===1?1.03:-.16,0,0]}
  const [a,b,c]=key==='chest'?[lean,.14*wave,0]:key==='head'?[-lean*.75,-.14*wave,0]:angles[key.slice(1)]
  const brace=hit*(j===3?.46:j===2?.035:.18)
  const bend=key==='chest'?-1:key==='head'?.6:key.endsWith('Knee')?-.65:0
  turn(key,x+(a-x)*air+brace*bend,y+(b-y)*air,z+(c-z)*air,1)
 })
}

// Screen-space light and trails follow the projected joints of the live rig.
function portalEffects(index,camera=null){
 const layer=document.createElement('canvas'),ctx=layer.getContext('2d')
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
 if(camera)layer.style.cssText+=';position:fixed;z-index:11'
 view.after(layer)
 const fade=T.MathUtils.smoothstep
 function stroke(points,color,width){
  ctx.beginPath()
  for(const point of points)ctx.lineTo(...point)
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 }
 function glow(x,y,r,color){
  const light=ctx.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,'white');light.addColorStop(.18,color);light.addColorStop(1,'transparent')
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function clear(stageCamera){
  const ratio=Math.min(devicePixelRatio,1.5)
  if(layer.width!==Math.round(w*ratio)||layer.height!==Math.round(h*ratio)){
   layer.width=Math.round(w*ratio);layer.height=Math.round(h*ratio)
  }
  ctx.setTransform(ratio,0,0,-ratio,w*ratio/2,h*ratio/2)
  ctx.clearRect(-w/2,-h/2,w,h)
  if(stageCamera){
   ctx.scale(stageCamera.zoom,stageCamera.zoom)
   ctx.translate(-stageCamera.position.x,-stageCamera.position.y)
  }
 }
 function draw(bones,p,size,lag,px,py,x,target,j=index){
  if(camera)clear()
  ctx.save()
  ctx.lineCap='round';ctx.lineJoin='round'
  ctx.globalAlpha=fade(p,.08,.22)*(1-fade(p,.67,.96))
  const joint=name=>{
   const point=(bones[name]||bones[name[0]+'Elbow']).getWorldPosition(V())
   if(camera){
    point.project(camera)
    return [point.x*w/2,point.y*h/2]
   }
   return [point.x,point.y]
  }
  if(j===0){
   const [a,b]=joint('rHand'),release=camera?fade(p,.64,.78):fade(p,.56,.71)
   const end=[x*(camera?.28:.48),h*.52]
   const start=[T.MathUtils.lerp(a,end[0],release),T.MathUtils.lerp(b,end[1],release)]
   const mid=[(start[0]+end[0])/2+12*release,(start[1]+end[1])/2]
   stroke([start,mid,end],'#18365799',4)
   stroke([start,mid,end],'#f1fbff',1.7)
   stroke([start,[mid[0]+3,mid[1]],end],'#d9f6ffaa',.7)
  }else if(j===1){
   for(const side of ['l','r'])for(const part of ['Foot','Hand']){
    const [a,b]=joint(side+part),[u,v]=joint(side+(part==='Foot'?'Knee':'Elbow'))
    const r=size*(part==='Foot'?.047:.032),len=r*(5.6+.6*Math.sin(80*p)+3*Math.sin(p*pi))
    ctx.save();ctx.translate(a,b);ctx.rotate(Math.atan2(b-v,a-u))
    const jet=ctx.createLinearGradient(0,0,len,0)
    jet.addColorStop(0,'white');jet.addColorStop(.24,'#c7faff');jet.addColorStop(.52,'#47bfffcc');jet.addColorStop(1,'#267eff00')
    ctx.fillStyle=jet;ctx.beginPath();ctx.moveTo(0,-r*.7);ctx.lineTo(len,0);ctx.lineTo(0,r*.7);ctx.fill()
    glow(0,0,r*3,'#50dfff');ctx.restore()
   }
  }else if(j===2){
   for(const side of ['l','r']){
    const [a,b]=joint(side+'Hand')
    ctx.save();ctx.translate(a,b);ctx.rotate(p*5*(side==='l'?1:-1))
    ctx.shadowColor='#ff8512';ctx.shadowBlur=6
    for(const n of [32,3,4,48]){
     const r=size*(n===48?.105:.088)
     const points=Array.from({length:n+1},(_,k)=>[r*Math.cos(2*pi*k/n),r*Math.sin(2*pi*k/n)])
     stroke(points,'#ffe095',1.2)
    }
    ctx.restore()
   }
  }else if(j===3&&lag>-.04){
   const t=fade(lag,-.04,.38)
   ctx.globalAlpha=.86*(1-t)
   for(let k=0;k<32;k++){
    const a=x+(k%2?1:-1)*size*(.09+t*(.25+.42*Math.abs(Math.sin(k*24))))
    const b=target+size*(Math.sin(t*pi)*.26*Math.abs(Math.cos(k*7))-.11*t)
    ctx.fillStyle=k%3?'#b4e695':'#efffc6';ctx.fillRect(a,b,2+k%4,2+k%3)
   }
   ctx.beginPath();ctx.ellipse(x,target,size*(.12+t*.72),size*(.02+t*.09),0,0,2*pi)
   ctx.strokeStyle='#c1ffb0';ctx.lineWidth=3*(1-t);ctx.stroke()
  }else if(j===5){
   for(const side of ['l','r']){
    const [a,b]=joint(side+'Hand')
    glow(a,b,size*.09,'#ff343c')
    for(let k=0;k<9;k++){
     const t=(p*2+k/9)%1
     stroke([[a+t*size*.23,b-t*size*.32],[a+t*size*.24,b-t*size*.36]],'#ff8054',1.6)
    }
   }
  }else if(j===4){
   const hand=joint('rHand'),seed=Math.floor(p*21)
   function bolt([a,b],[u,v],id){
    const points=Array.from({length:19},(_,k)=>{
     const t=k/18,f=size*Math.sin(pi*t)*.055
     return [a+(u-a)*t+f*Math.sin(73*k+seed*51+id),b+(v-b)*t+f*Math.cos(41*k+seed*3+id)]
    })
    ctx.shadowColor='#238aff';ctx.shadowBlur=10
    stroke(points,'#409affaa',4);stroke(points,'#e6fdff',1.35)
   }
   bolt([px+size*.38,h*.52],hand,1)
   bolt(hand,joint('lHand'),2)
   bolt(joint('lHand'),joint('lFoot'),3)
   glow(...hand,size*.16,'#5fceff')
  }
  ctx.restore()
 }
 return {clear,draw,dispose:()=>layer.remove()}
}
