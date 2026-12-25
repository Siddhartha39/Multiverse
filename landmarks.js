// Billboard faces are drawn once. Trim, legs, arches and steps share the
// world's existing instance batches instead of adding a mesh for each piece.
function resumeLandmarks(prop,stone,dark,silver,warm,glow){
 const box=(...a)=>prop(0,...a),post=(m,x,y,z,d,h)=>prop(2,m,x,y,z,d,h,d)
 const gold=mat(0xe7ad49,.63),ink=mat(0x122138,.57),ice=lit(0x86faff)
 const palette=['#ffa55a','#62eaff','#ffc858','#bcff94','#ffdf91','#ff9082']
 function board(x,y,z,width,angle,n,heading,sub){
  const accent=palette[i],high=width*.414
  box(ink,x,y,z,width+.12,high+.12,.14,angle)
  box(i===4?gold:glow,x,y+high*.5+.055,z,width+.14,.045,.16,angle)
  if(renderer.cpu)return
  const surface=document.createElement('canvas')
  const density=gfxQuality==='low'?1:2
  surface.width=768*density;surface.height=318*density
  const q=surface.getContext('2d')
  q.scale(density,density)
  const g=q.createLinearGradient(0,0,768,318)
  g.addColorStop(0,'#050912')
  g.addColorStop(1,['#57242c','#093456','#3b1952','#103729','#381c14','#441734'][i])
  q.fillStyle=g;q.fillRect(0,0,768,318)
  const flare=q.createRadialGradient(645,151,3,645,151,243)
  flare.addColorStop(0,accent+'55');flare.addColorStop(1,accent+'00')
  q.fillStyle=flare;q.fillRect(0,0,768,318)
  const line=(x,y,X,Y)=>{q.beginPath();q.moveTo(x,y);q.lineTo(X,Y);q.stroke()}
  const arc=(r,from=0,to=pi*2)=>{q.beginPath();q.arc(0,0,r,from,to);q.stroke()}
  q.strokeStyle=accent+'80';q.lineWidth=2;q.strokeRect(10,10,748,298)
  q.fillStyle=accent
  for(const x of [9,711])for(const y of [9,305])q.fillRect(x,y,48,4)
  q.save();q.translate(646,156)
  q.lineWidth=2
  for(let k=0;k<48;k++){
   line(0,-96,0,k%6===0?-113:-103)
   q.rotate(pi/24)
  }
  q.lineWidth=3;arc(89)
  q.strokeStyle=accent;q.lineWidth=5
  for(let k=0;k<4;k++){arc(81,.18,1.4);q.rotate(pi/2)}
  q.lineWidth=6;q.lineJoin='round';q.lineCap='round'
  if(i===4){
   // Laurel branches and a five-pointed star for the hall of honours.
   for(const side of [-1,1]){
    q.save();q.scale(side,1);arc(54,.01,1.57)
    for(let k=0;k<5;k++){
     q.beginPath();q.ellipse(53,6,5,11,.62,0,2*pi);q.fill()
     q.rotate(.28)
    }
    q.restore()
   }
   q.beginPath()
   for(let k=0;k<10;k++){
    const r=k%2?17:40
    q.lineTo(Math.sin(k*pi/5)*r,-9-Math.cos(k*pi/5)*r)
   }
   q.closePath();q.fill()
  }else if(i===1||i===2){
   for(let k=0;k<(i===1?3:2);k++){
    q.beginPath();q.moveTo(0,-53);q.lineTo(46,27);q.lineTo(-46,27);q.closePath();q.stroke()
    q.rotate(i===1?pi/5:pi)
   }
   arc(12)
  }else{
   for(let k=0;k<6;k++){
    line(0,-53,0,-30);line(0,-53,46,-27);q.rotate(pi/3)
   }
   arc(27);arc(12)
  }
  q.restore()
  q.fillStyle=accent
  q.font='bold 23px monospace'
  q.fillText(worlds[i][1].toUpperCase()+'   /   '+String(n+1).padStart(2,'0'),40,61)
  q.fillRect(41,82,76,5)
  q.fillStyle='#fff9ee'
  const two=heading.length>15&&heading.includes(' ')
  q.font='bold '+(two?52:62)+'px Arial'
  if(two){
   const split=heading.lastIndexOf(' ')
   q.fillText(heading.slice(0,split),38,147,482)
   q.fillText(heading.slice(split+1),38,201,482)
  }else q.fillText(heading,37,176,482)
  const labels=[['Meet the developer','B.Tech CSE · 2028','Contact'],['AI security','Road safety','Student marketplace','Poultry management'],null,['AI code evaluation','Freelance · CRM','Freelance · Commerce']]
  q.fillStyle=accent;q.font='bold 34px Arial'
  q.fillText(labels[i]?.[n]||sub,40,260,482)
  q.fillRect(40,282,482,2)
  const map=new T.CanvasTexture(surface)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=Math.min(gfxQuality==='low'?2:8,renderer.capabilities?.getMaxAnisotropy?.()||1)
  const o=mesh(S,new T.PlaneGeometry(width,high),new T.MeshBasicMaterial({map,toneMapped:false,fog:false}),x+Math.sin(angle)*.082,y,z+Math.cos(angle)*.082)
  o.rotation.y=angle
 }
 for(const [n,[x,z]] of locations[i].entries()){
  const [title,subtitle]=chapters[i][n],a=Math.atan2(-x,-z)
  stations.push({x,y:0,z,title,index:n})
  const dx=Math.sin(a),dz=Math.cos(a)
  const width=[5.2,3.6,2.76,3.9,2.94,3][i]
  const height=[3.75,2.86,2.33,2.82,3.41,2.3][i]
  const bx=x-dx*.72,bz=z-dz*.72
  board(bx,height,bz,width,a,n,title,subtitle)
  if(i===4||i===1){
   for(const side of [-1,1]){
    const shift=side*width*.39
    post(i===4?gold:silver,bx+shift*Math.cos(a),height*.42,bz-shift*Math.sin(a),.07,height*.84)
   }
  }
  if(i===1||i===4)obstacles.push([x,z,.82,i===4?2.15:1])
  const foot=mesh(S,new T.RingGeometry(.91,.956,32),i===4?gold:glow,x,.115,z)
  foot.rotation.x=-pi/2
  if(i===2){
   const rune=lit([0xf9616e,0x4aafff,0xb97aff,0x47e7ac,0xffba3e,0xeafcff][n])
   const ring=mesh(S,new T.TorusGeometry(1.72,.039,6,48),rune,bx,2.33,bz)
   const star=mesh(ring,new T.RingGeometry(1.77,1.795,6),rune)
   envAnim.push({o:star,type:'ring',speed:n%2?-.31:.31})
   for(let k=0;k<24;k++){
    const t=k*pi/12,offset=1.89*Math.cos(t)
    prop(1,rune,bx+offset*Math.cos(a),2.33+1.89*Math.sin(t),bz-offset*Math.sin(a),.065,k%3?.08:.19,.065,a,t)
   }
   ring.rotation.y=a
   const glyphs=mesh(ring,new T.RingGeometry(1.55,1.58,8),glow)
   envAnim.push({o:glyphs,type:'ring',speed:n%2?.42:-.42})
   post(ink,x,.16,z,1.44,.32)
  }else if(i===4){
   post(ink,x,.52,z,.85,1.04)
   for(const y of [.14,.96,1.09])post(gold,x,y,z,1.01,.09)
   // Faceted cups, medals, a patent scroll and a pair of crystal spires.
   post(gold,x,1.32,z,.16,.5)
   if(n===5){
    box(gold,x,1.68,z,.72,.76,.11,a)
    for(const y of [1.3,2.06])box(warm,x,y,z,.9,.11,.18,a)
   }else if(n===2||n===3){
    for(const s of n===2?[-1,1]:[0])prop(1,ice,x+s*.19,1.68,z,.28,1.18,.3)
   }else{
    prop(4,gold,x,1.78,z,.75,.83,.75,0,pi)
    post(warm,x,2.13,z,.78,.06)
    for(const s of [-1,1])box(gold,x+s*.4*Math.cos(a),1.91,z-s*.4*Math.sin(a),.085,.42,.1,a,-s*.4)
   }
  }else if(i===1){
   post(ink,x,.43,z,1.27,.86)
   post(silver,x,.89,z,1.35,.09);post(ice,x,.97,z,1.16,.055)
   const geometry=[()=>new T.IcosahedronGeometry(.52,1),()=>new T.SphereGeometry(.49,12,7),()=>new T.BoxGeometry(.72,.72,.72),()=>new T.OctahedronGeometry(.57)][n]()
   const hologram=mesh(S,geometry,new T.MeshBasicMaterial({color:0x79fbff,wireframe:true,transparent:true,opacity:.64}),x,1.64,z)
   hologram.rotation.x=.36;envAnim.push({o:hologram,type:'holo',baseY:1.64,phase:n*1.7})
  }else{
   for(const s of [-1,1])post(dark,bx+s*width*.35*Math.cos(a),height*.45,bz-s*width*.35*Math.sin(a),.16,height*.9)
   box(ink,bx,.3,bz,width*.83,.52,.48,a)
   if(i===3){
    for(let j=0;j<4;j++)box(silver,bx,.62+j*.18,bz,1.55,.1,.58,a)
    // Reinforced field workstations face the centre of the clearing.
    for(const side of [-1,1]){
     const ex=bx+side*1.92*Math.cos(a),ez=bz-side*1.92*Math.sin(a)
     box(ink,ex,1.82,ez,.33,3.64,.64,a)
     box(glow,ex+dx*.35,2,ez+dz*.35,.055,2.7,.05,a)
     for(let j=0;j<5;j++)box(silver,ex,.42+j*.68,ez,.43,.12,.75,a)
    }
    box(ink,bx,3.77,bz,4.38,.22,1.33,a)
    box(warm,bx+dx*.59,3.63,bz+dz*.59,2.98,.06,.09,a)
    box(dark,bx+dx*.56,1.24,bz+dz*.56,2.21,.35,.6,a)
    for(let j=-4;j<=4;j++)box(j%3?glow:warm,bx+dx*.67+j*.2*Math.cos(a),1.44,bz+dz*.67-j*.2*Math.sin(a),.12,.06,.15,a)
   }
  }
 }
 S.userData.route=stations.findIndex(st=>!readStop(i,st.index))
 if(i===0){
  // A rooftop copy keeps the original roof zip destination interactive.
  stations.push({x:13,y:8.32,z:0,title:'Rooftop · Profile',index:0})
  board(15,10.2,0,5.8,-pi/2,0,'Siddhartha Singh','PSIT   /   COMPUTER SCIENCE   /   2028')
  for(const s of [-1,1])post(ink,15,9,s*2,.19,2)
 }
 if(i===1){
  // A suspended induction chamber leaves the central flight lane open.
  for(const z of [-24,-15,-5,5,15,24]){
   for(const s of [-1,1]){
    box(ink,s*7,4,z,.62,8,.85)
    box(ice,s*6.67,4,z,.07,7.6,.16)
    box(silver,s*5.99,9,z,.65,3.6,.8,0,s*.78)
    box(glow,s*5.7,8.86,z,.16,3.45,.83,0,s*.78)
    for(let k=0;k<7;k++)box(glow,s*6.59,.7+k*.42,z+.18,.08,.05,.31)
   }
   box(ink,0,10.27,z,10.1,.51,.9)
   for(const s of [-1,1])box(ice,s*2.94,9.99,z,3.1,.065,.34)
  }
  const reactor=group(S,0,5.9,-22)
  for(let k=0;k<5;k++){
   const rim=mesh(reactor,new T.TorusGeometry(1.12+k*.52,k%2?.17:.045,8,64,pi*1.8),k%2?silver:ice)
   rim.rotation.x=k*.12
   envAnim.push({o:rim,type:'ring',speed:(k%2?1:-1)*(.25+k*.12)})
  }
  ball(reactor,lit(0xeaffe9),0,0,0,.76,.76,.76)
  if(!renderer.cpu){
   const halo=makeWorldTex(128,1,(ctx,n)=>{
    const g=ctx.createRadialGradient(64,64,0,64,64,64)
    g.addColorStop(0,'#ffffff');g.addColorStop(.15,'#8efaffd9')
    g.addColorStop(.39,'#00baff69');g.addColorStop(1,'#006aff00')
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n)
   })
   const bloom=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
   bloom.scale.setScalar(11);bloom.position.z=1.06;reactor.add(bloom)
   for(const st of stations){
    const cone=bloom.clone();cone.scale.setScalar(2.2);cone.position.set(st.x,1.43,st.z);S.add(cone)
   }
  }
  for(let k=0;k<48;k++){
   const a=k*pi/24,r=2.21
   box(k%6?ice:warm,r*Math.sin(a),5.9+r*Math.cos(a),-21.27,.057,k%6?.17:.43,.12,0,-a)
  }
  for(const side of [-1,1]){
   for(let j=0;j<23;j++){
    const z=-24+2*j
    box(ink,side*3.22,.025,z,.55,.03,1.95)
    box(ice,side*3.18,.044,z,.062,.01,1.8)
    box(silver,side*3.39,.044,z,.115,.01,.6)
    for(let n=0;n<4;n++)box(n===0?glow:ink,side*5.75,9.75,z+n*.27,.91,.09,.105)
   }
  }
  for(let k=0;k<36;k++){
   const a=k*pi/18
   box(k%3?ink:glow,3.55*Math.sin(a),5.9+3.55*Math.cos(a),-22,.44,.7,.81,0,-a)
  }
  const light=new T.PointLight(0x31cfff,42,12);reactor.add(light)
  for(const s of [-1,1])for(let k=0;k<4;k++){
   const z=-18+k*11
   for(let j=0;j<12;j++){
    box(ink,s*8.4,1+j*.34,z,.9,.3,2.9)
    box(j%4?glow:warm,s*7.93,1+j*.34,z+.7,.04,.046,.74)
   }
  }
 }
 if(i===4){
  // Centre the seat on the last prism tile in place of the single brazier.
  const velvet=mat(0x730921,.03),bronze=mat(0x734421,.48)
  velvet.roughness=.94
  const z=-13.86
  for(let k=0;k<3;k++){
   box(ink,0,.085+k*.17,z,4.5-k*.56,.17,3.13-k*.42)
   box(gold,0,.155+k*.17,z,4.54-k*.56,.035,3.17-k*.42)
  }
  box(bronze,0,.71,-12.76,1.91,.52,.64)
  box(gold,0,.97,-12.76,1.97,.05,.67)
  box(ink,0,1.012,-12.76,1.74,.06,.58)
  box(bronze,0,.89,z,2.31,.76,1.65)
  box(gold,0,1.22,z,2.43,.16,1.73)
  box(velvet,0,1.39,z+.08,1.89,.23,1.48)
  // Inset seat and padded rails inside the ceremonial outer frame.
  box(velvet,0,2.1,-13.94,1.14,1.26,.64)
  for(const side of [-1,1]){
   box(gold,.77*side,1.6,-13.48,.62,.17,.59)
   box(bronze,.51*side,1.67,-13.48,.17,.32,.72)
   box(gold,.51*side,1.78,-13.48,.21,.05,.74)
   box(velvet,.51*side,1.83,-13.48,.19,.065,.71)
   box(gold,.58*side,2.13,-13.93,.055,1.28,.65)
  }
  box(gold,0,2.49,z-.74,2.45,3.78,.42)
  box(velvet,0,2.7,z-.49,1.91,2.59,.15)
  for(let k=-6;k<=6;k++){
   const h=5.92-Math.abs(k)*.43
   box(k%2?bronze:gold,k*.35,(h+1)/2,z-1.08,.3,h-1,.35)
   prop(4,gold,k*.35,h+.33,z-1.08,.42,.68,.45)
  }
  for(let k=-3;k<=3;k++){
   box(bronze,k*.235,2.74,z-.4,.022,2.42,.045)
   for(let j=0;j<6;j++)if((j+k)%2===0)prop(1,gold,k*.235,1.79+j*.38,z-.38,.05,.06,.05)
  }
  for(let k=0;k<=24;k++){
   const a=k*pi/24
   box(k%3?gold:warm,3.51*Math.cos(a),3.36+3.51*Math.sin(a),z-1.46,.07,k%3?.23:.58,.075,0,a-pi/2)
  }
  for(const s of [-1,1]){
   box(gold,s*1.15,1.52,z,.4,1.14,1.79)
   box(ink,s*1.15,2.08,z,.47,.13,1.87)
   prop(1,gold,s*1.15,2.1,z+.95,.39,.41,.38)
   box(velvet,s*1.15,2.19,z,.37,.11,1.65)
   for(let k=0;k<5;k++)box(gold,s*1.15,1.14+k*.16,z+.91,.36,.047,.044)
   box(gold,s*1.09,2.91,z-.54,.15,3.51,.21)
   for(let k=0;k<4;k++){
    const x=s*(2.77+k*.64)
    box(velvet,x,4.67,z-2,.62,7.8-k*.5,.15)
    box(gold,x,1.02+k*.25,z-1.88,.61,.1,.09)
   }
   for(const y of [1.4,3.5,5.6])prop(1,warm,s*2.95,y,z-.7,.13,.62,.13)
  }
  for(const radius of [3.38,3.59])mesh(S,new T.TorusGeometry(radius,.05,6,72),gold,0,3.36,z-1.47)
  prop(1,ice,0,4.23,z-.31,.5,.82,.32)
  const lamp=new T.PointLight(0xffce80,27,8);lamp.position.set(0,4.7,z+2.15);S.add(lamp)
  obstacles.push([0,z,1.54,4.5])
  stations.push({x:0,y:0,z:-12.3,title:'Sit on the throne',throne:true})
 }
}

// The dais is centred on the bridge. Body and camera share a single clock,
// so a slow frame cannot leave the camera behind the seated character.
function royalAction(){
 const state=suit.throne
 if(state){
  if(state.phase!=='hold')return
  state.phase='rise';state.age=0
  state.eye.copy(C.position);state.rotation.copy(C.quaternion);state.fov=C.fov
  interact.hidden=true
  return
 }
 if(active||mjolnirThrow||windup||Math.abs(vy)>.1||avatar.position.y>.1)return
 reset()
 const start=avatar.position.clone()
 const facing=Math.atan2(start.x,start.z+12.12)
 suit.throne={phase:'approach',age:0,start,dir,facing,eye:C.position.clone(),
  rotation:C.quaternion.clone(),fov:C.fov,duration:.8+start.distanceTo(V(0,0,-12.12))*.31}
 document.body.classList.add('royal')
 interact.hidden=true;shadow.visible=false
 velocity.set(0,0,0);intro=turnLean=impact=0;skill.age=3
 S.userData.remoteUntil=0
}
function royalAngles(sit,lean,t,turn){
 const breath=Math.sin(t*1.65)
 turn('chest',-.36*lean+sit*(.065+.017*breath),.035*sit,.009*breath*sit)
 turn('head',.24*lean-.13*sit,.104*Math.sin(t*.68)*sit,0)
 turn('cape',-.08*sit+.22*lean,0,0)
 for(const side of ['l','r']){
  const s=side==='l'?-1:1
  const bend=sit*(1.54+s*.035)+.27*lean
  turn(side+'Hip',bend,-s*.22*sit,s*(.085+.22*sit))
  turn(side+'Knee',-bend-.29*lean-s*.063*sit,0,0)
  turn(side+'Foot',.28*lean+.055*s*sit,0,0)
  turn(side+'Arm',.51*lean+sit*(s>0?.24:.39),s*.07,s*(.22+.29*sit))
  turn(side+'Elbow',.2+sit*(s>0?.81:1.18)+.18*lean,0,-s*.12)
  turn(side+'Hand',-.23*sit,0,0)
 }
}
function royalFrame(d){
 const r=suit.throne,p=avatar.position,s=T.MathUtils.smoothstep
 const rising=r.phase==='rise',still=r.phase==='hold'
 r.age+=d
 const t=r.age,approach=r.duration
 const progress=rising?1-s(t,.08,1.04):still?1:s(t,approach+.42,approach+1.41)
 const walk=rising?s(t,.95,3.1):s(t,0,approach)
 const turn=rising||still?1:s(t,approach*.68,approach+.56)
 const stride=still?0:Math.sin(pi*walk)
 const lean=Math.sin(pi*progress)*(rising?1.14:.94)
 const angle=(a,b,u)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u
 dir=angle(angle(r.dir,r.facing,s(t,0,.38)),pi,turn)
 avatar.rotation.y=dir
 if(rising)p.set(0,0,-12.79+walk*6.09)
 else p.lerpVectors(r.start,V(0,0,-12.79),walk)
 p.z-=.58*progress
 const steps=s(-p.z,11.55,12.79)
 p.y=.98*steps-.39*progress-.09*lean
 const pace=stride*(rising?4.25:2.65)
 run+=pace*d*3.3
 performancePose.update(pace,0)
 if(glbRig)glbRig.update(d,stride*.8,0,false,pace)
 else animateLightweightHero(stride*.8,0,false,pace)
 const blend=rising?1-s(t,.9,1.32):still?1:s(t,approach-.07,approach+.47)
 if(glbRig){
  glbRig.royalPose(progress,lean,time,blend)
  glbRig.root.position.y*=1-blend
 }else{
  const joints={chest:body,head:portrait}
  for(const [k,side] of ['l','r'].entries()){
   ;[joints[side+'Hip'],joints[side+'Knee'],joints[side+'Foot']]=legs[k]
   ;[joints[side+'Arm'],joints[side+'Elbow']]=arms[k]
  }
  royalAngles(progress,lean,time,(key,x,y,z)=>{
   const joint=joints[key]
   if(joint)joint.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),blend)
  })
 }
 avatar.updateMatrixWorld(true)
 if(progress>0){
  const pelvis=jointPosition('lHip',()=>legs[0][0].getWorldPosition(V()))
  const settle=rising||still?0:.036*Math.sin(pi*s(t,approach+1.16,approach+1.62))
  p.y+=(1.625-settle-pelvis.y)*progress
  avatar.updateMatrixWorld(true)
  // Brace on the rails as weight transfers to and from the seat.
  if(glbRig&&progress>.42)for(const side of ['l','r']){
   const bones=glbRig.bones,sign=side==='l'?1:-1
   const arm=bones[side+'Arm'],elbow=bones[side+'Elbow'],hand=bones[side+'Hand']
   if(!arm||!elbow||!hand)continue
   const goal=hand.getWorldPosition(V()).lerp(V(sign*.51,1.926,-13.035),s(progress,.42,.94))
   reachJoint(arm,elbow,hand,goal,V(sign*.38,-1,0))
  }
  avatar.updateMatrixWorld(true)
 }
 r.seated=progress
 const reduced=suit.reduced
 const orbit=reduced?0:.18*Math.sin((still?t:0)*.32)+.32*(1-progress)
 const focus=V(0,2.14,-13.29)
 const distance=5.3+Math.max(0,1-C.aspect)*2.4
 const eye=V(Math.sin(orbit)*distance,1.87+.32*(1-progress),focus.z+Math.cos(orbit)*distance)
 const mix=rising?s(t,0,3.1):still?1:s(t,0,approach+1.52)
 if(rising){
  // Swing around the walking figure and finish at the gameplay camera offset.
  const radius=4.5+(w<h?1.15:0)
  const startAngle=Math.atan2(r.eye.x,r.eye.z+13.29)
  const azimuth=T.MathUtils.lerp(startAngle,pi,s(t,.4,3.1))
  const range=T.MathUtils.lerp(distance,radius*Math.cos(.17),mix)-1.1*Math.sin(pi*mix)
  focus.set(-.36*mix,2.14-.95*mix,p.z+.08*(1-mix))
  C.position.set(focus.x+range*Math.sin(azimuth),
   T.MathUtils.lerp(r.eye.y,1.19+radius*Math.sin(.17),mix)+.86*Math.sin(pi*mix),
   focus.z+range*Math.cos(azimuth))
 }else{
  C.position.lerpVectors(r.eye,eye,mix)
  if(!reduced)C.position.x+=(r.eye.x<0?-1:1)*Math.sin(pi*mix)*1.65
 }
 C.lookAt(focus)
 C.quaternion.slerpQuaternions(r.rotation,C.quaternion.clone(),rising?s(t,0,.85):still?1:s(t,0,.65))
 C.fov=T.MathUtils.lerp(r.fov,rising?54:36,mix);C.updateProjectionMatrix()
 cool=Math.max(0,cool-d);skill.cool=Math.max(0,skill.cool-d)
 ambient.position.copy(p).add(V(0,1.72,.84))
 animateLandscape(d,{trafficLights,trafficCars,pedestrians,destructibles,envAnim})
 portalGate.update(d);fxRig?.update(d,p,false)
 renderWindows(d);renderer.render(S,C)
 if(!rising&&!still&&mix>=1){
  r.phase='hold';r.age=0
  interact.hidden=false;interact.textContent=compactDevice?'Stand up':'F · Stand up'
 }
 if(rising&&mix>=1){
  suit.throne=null;document.body.classList.remove('royal');suit.chase=null
  shadow.visible=true;nearStation=null;dir=yaw=pi;pitch=.17;reset()
 }
}
