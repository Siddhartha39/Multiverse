// One actor, a breakaway street prop and a continuous camera move.
// B opens the sequence from any world. The exploration checkpoint is separate.
let inStreet=false,checkpoint=null,sequence=null
const sceneNames=['Web sling','Reactor overdrive','Mirror collapse','Gamma impact','Thunderfall','Shadow fracture']
function switchFight(){
 if(i<0||examining||box.open||crossing)return
 const world=i
 if(!inStreet){
  checkpoint={position:avatar.position.clone(),score,yaw,pitch,dir,cores:cores.map(o=>({visible:o.visible,p:o.position.clone()}))}
  fly(world,true)
 }else{
  const saved=checkpoint
  fly(world)
  if(!saved)return
  avatar.position.copy(saved.position);score=saved.score;yaw=saved.yaw;pitch=saved.pitch;dir=saved.dir
  cores.forEach((o,k)=>{o.visible=saved.cores[k].visible;o.position.copy(saved.cores[k].p)})
  document.getElementById('progress').textContent=score+' / 3'
  checkpoint=null
 }
}
function soloSequence(){
 const smooth=T.MathUtils.smoothstep,aim=V(1.68,0,.94),look=V(),eye=V()
 const wall=group(S),slab=mat(0x625a51,.06),pieces=[]
 slab.roughness=.94
 // Adjacent triangular prisms share fracture vertices before the impact.
 // Every piece uses the same two geometries, including the smaller chips.
 const prism=new T.BufferGeometry()
 const coords=[0,0,-.5,1,0,-.5,0,1,-.5,0,0,.5,1,0,.5,0,1,.5]
 const faces=[0,2,1,3,4,5,0,1,4,0,4,3,1,2,5,1,5,4,2,0,3,2,3,5]
 prism.setAttribute('position',new T.Float32BufferAttribute(faces.flatMap(n=>coords.slice(n*3,n*3+3)),3))
 prism.computeVertexNormals()
 const chunks=new T.InstancedMesh(prism,slab,32)
 const chips=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),slab,42)
 for(const batch of [chunks,chips]){
  batch.frustumCulled=false;batch.receiveShadow=true;batch.castShadow=false
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);wall.add(batch)
 }
 const grid=Array.from({length:5},(_,row)=>Array.from({length:5},(_,col)=>
  V((col-2)*.44+(col%4?.115*Math.cos(row*19+col*4):0),row*.316+(row%4?.087*Math.sin(row*7+col*53):0),0)))
 function fragment(batch,id,base,shape){
  const angle=pieces.length*2.399,j=pieces.length
  const v=V(Math.sin(angle)*3.25+1.84,2.4+(j*17%13)*.4,Math.cos(angle)*2.27-.64)
  const piece=new T.Object3D()
  pieces.push({piece,base,v,angle,shape,batch,id})
 }
 function triangle(a,b,c){
  const center=a.clone().add(b).add(c).multiplyScalar(1/3)
  const shape=new T.Matrix4().makeBasis(b.clone().sub(a),c.clone().sub(a),V(0,0,.32))
  shape.setPosition(a.clone().sub(center))
  fragment(chunks,pieces.length,center,shape)
 }
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const a=grid[row][col],b=grid[row][col+1],c=grid[row+1][col],e=grid[row+1][col+1]
  if((row+col)%2){triangle(a,b,c);triangle(b,e,c)}
  else{triangle(a,b,e);triangle(a,e,c)}
 }
 for(let j=0;j<42;j++){
  const a=j*2.39
  fragment(chips,j,V(.78*Math.sin(a),.2+j%10*.09,.11*Math.cos(a)),new T.Matrix4().makeScale(.06+j%5*.013,.052,.076))
 }
 const shine=new T.PointLight(worlds[i][3],0,9)
 S.add(shine)
 const ring=mesh(S,new T.RingGeometry(.94,1,100),new T.MeshBasicMaterial({color:worlds[i][3],transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
 ring.rotation.x=-pi/2
 const track={t:0,slow:false,replay,tick,drawPower}
 const hit=4.72
 function replay(){
  track.t=0;active=0;impact=0;run=0;skill.age=5;skill.focus=null
  track.started=false;track.burst=false;track.slow=false;track.finished=false
  scenePlay.textContent='Replay';sceneSlow.textContent='Slow motion'
  sceneName.textContent=roster[i]+'  /  '+sceneNames[i]
 }
 function tick(dt){
  const ready=!!glbRig||i===5||renderer.cpu||modelStatus.textContent==='Using lightweight model'
  const d=ready&&!track.finished?dt*(track.slow?.42:1):0
  const t=track.t=Math.min(8.5,track.t+d),p=avatar.position
  const advance=smooth(t,0,2.36),charge=smooth(t,2.12,2.92),recover=smooth(t,5.36,7.32)
  const drive=smooth(t,3.14,4.75),reach=charge*(1-recover)
  const release=smooth(t,4.14,4.69)*(1-smooth(t,4.84,5.7))
  const hop=Math.max(0,Math.min(1,(t-3.14)/1.58))
  const jump=4*hop*(1-hop),blast=Math.max(0,t-hit)
  const airborne=i===1?smooth(t,2.59,3.62)*(1-smooth(t,5.13,6.41)):0
  const crouch=(charge-smooth(t,2.95,3.31))*.88+1.03*smooth(t,4.52,4.8)*(1-smooth(t,4.85,5.68))
  const dash=i===5?smooth(t,4.08,4.72):drive
  const startX=i===3||i===5?-1.94:-.92
  const travel=[.83,.06,.03,2.99,.17,3.43][i]
  const old=p.clone()
  p.set(startX+travel*dash,0,-3.78+advance*3.76+.72*dash)
  p.y=i===3?jump*2.48:i===0?jump*1.19:i===1?airborne*(1.38+.08*Math.cos(t*4)):i===2?.37*reach:0
  velocity.subVectors(p,old).divideScalar(Math.max(d,.001))
  vy=velocity.y;velocity.y=0
  const speed=velocity.length(),air=Math.min(1,p.y*5)
  avatar.rotation.y=pi+(.1+1.07*reach)+(i===0?2*pi*smooth(t,3.48,4.48):0)
  run+=d*speed*3.54
  castAge=Math.max(0,t-3.12);target={position:aim}
  active=t>=3.12&&t<5.28?1:0
  suit.power=airborne;suit.pace=.13*airborne;suit.bank=0
  suit.shot=i===1&&t>3.56&&t<4.04?4.04-t:0;suit.aim=target
  smashing=i===3&&!!active
  skill.age=t>=4.24?t-4.24:5;skill.focus=t>=4.24?target:null
  performancePose.update(speed,air)
  const stance={reach,release,crouch,jump,airborne,t}
  if(glbRig)glbRig.solo(d,stance)
  else{
   const pose=soloAngles(stance)
   body.rotation.set(pose.torso,pose.twist,0)
   body.position.y=1-.21*crouch
   for(let n=0;n<2;n++){
    const [arm,elbow]=arms[n],[hip,knee,foot]=legs[n]
    const a=pose.sides[n]
    arm.rotation.set(a.arm,0,a.out);elbow.rotation.x=a.elbow
    hip.rotation.set(a.hip,0,(n?1:-1)*.13);knee.rotation.x=a.knee;foot.rotation.x=-a.knee-a.hip
   }
   ripple(speed,d)
  }
  avatar.updateMatrixWorld(true)
  shadow.position.set(p.x,.024,p.z);shadow.material.opacity=.85-.64*air
  if(i===2)mandalas.forEach((circle,n)=>{
   circle.visible=reach>.08
   if(glbRig)circle.position.copy(glbRig.bones[n?'rHand':'lHand'].getWorldPosition(V()))
   circle.scale.setScalar(reach);circle.rotation.z=t*(n?2:-2)
  })
  const lift=i===2?smooth(t,3,4.64):0
  wall.position.copy(aim)
  if(i===0)wall.position.x-=.55*smooth(t,4.14,4.69)
  for(const {piece,base,v,angle,batch,id,shape} of pieces){
   piece.position.copy(base)
   if(t<hit){
    piece.position.y+=lift*(.8+Math.sin(angle)*.48)
    piece.rotation.set(lift*angle*.01,lift,0)
   }else{
    const u=blast*(suit.reduced?.7:1)
    piece.position.addScaledVector(v,1.12*(1-Math.exp(-u)))
    const rest=batch===chips?.057:.164
    piece.position.y=Math.max(rest,base.y+lift*(.8+Math.sin(angle)*.48)+v.y*u-6.8*u*u)
    if(piece.position.y<=rest)piece.position.y=rest+.11*Math.abs(Math.sin(u*13+angle))*Math.max(0,1.58-u)
    const spin=smooth(u,0,1.25)
    piece.rotation.set((Math.floor(angle)%3-1)*pi*spin,Math.sin(angle)*pi*(1-spin)*spin,angle*.11*spin)
   }
   piece.updateMatrix()
   batch.setMatrixAt(id,piece.matrix.multiply(shape))
  }
  chunks.instanceMatrix.needsUpdate=chips.instanceMatrix.needsUpdate=true
  if(t>=hit&&!track.burst){track.burst=true;fxRig?.burst(aim.clone().add(V(0,.55,0)),4.3)}
  shine.position.copy(aim);shine.position.y=1.2;shine.intensity=(suit.reduced?9:42)*release
  ring.visible=t>=hit&&blast<.94;ring.position.set(aim.x,.062,aim.z);ring.scale.setScalar(.16+blast*10);ring.material.opacity=.78*(1-smooth(blast,.05,.94))
  ambient.position.copy(p).y+=1.48;ambient.intensity=reach*2.65
  for(const a of envAnim)streetAnimation(a,d)
  fxRig?.update(d,p,airborne>.05)
  const wide=smooth(t,2.25,3.78)*(1-smooth(t,5.64,7.92))
  const distance=(4.77+.5*(1-advance)+wide*2.55)*Math.max(1,.83*C.aspect**-.91)
  const pan=suit.reduced?0:.23*Math.sin(t*.74-.82)
  const focus=V(p.x*(1-wide*.63)+aim.x*wide*.42,1.1+p.y*.7,p.z)
  const desired=V(focus.x+distance*Math.sin(pan),.85+wide*.94+p.y*.55,focus.z+distance*Math.cos(pan))
  const blend=track.started?1-Math.exp(-d*7.6):1
  eye.lerp(desired,blend);look.lerp(focus,blend);track.started=ready
  C.position.copy(eye);C.lookAt(look);C.fov=42+wide*3;C.updateProjectionMatrix()
  renderer.render(S,C)
  sceneProgress.style.transform='scaleX('+t/8.5+')'
  if(t>=8.5){track.finished=true;scenePlay.textContent='Replay scene'}
 }
 function drawPower(ray,flash,arc,hand){
  const t=track.t
  if(t<2.94||t>5.28)return
  const at=aim.clone().add(V(0,.82,0)),right=hand(),left=jointPosition('lHand',()=>arms[0][1].getWorldPosition(V()))
  if(i===0&&t<4.8){
   at.x=wall.position.x
   for(const a of [right,left]){
    ray(a,at,.014)
    for(let j=0;j<7;j++)ray(at,at.clone().add(V(Math.cos(j*.9)*.55,Math.sin(j*.9)*.36,.22)),.008)
   }
  }
  if(i===2&&t<4.8)for(const a of [right,left]){ray(a,at,.018);flash(1,a,1)}
  if(i===4&&t>4.2&&t<4.95)arc(at.clone().add(V(1,19,-1)),at,29,1.2)
  if(i===3){flash(1,right,.38);flash(2,left,.38)}
  if(t>4.62&&t<5.15)flash(3,at,4*(1-smooth(t,4.69,5.15)))
 }
 replay()
 return track
}
// Blend recorded footfalls into character-specific anticipation, strike and follow-through.
function soloAngles({reach,release,crouch,jump,airborne,t}){
 const mix=performancePose.mix,torso=mix(0,-.11-.39*crouch-.21*release+.045*Math.sin(t*3))
 const twist=(i===5?.88:.3)*reach-.62*release
 const sides=[]
 for(let n=0;n<2;n++){
  const s=n?1:-1,j=5+7*n
  let arm=.25,elbow=1.1,out=.18
  if(i===0){arm=1.54-.61*release;elbow=.18+release*.77;out=.24}
  if(i===1){arm=n?1.57-.95*release:-.45;elbow=.16;out=.33}
  if(i===2){arm=1.28+.42*release;elbow=.7-.51*release;out=.63-.47*release}
  if(i===3){arm=.65+2.28*jump-.25*crouch;elbow=.25;out=.36}
  if(i===4){arm=n?2.89-2.21*release:.41;elbow=n?.14:.63;out=.42}
  if(i===5){arm=n?-.76+2.41*release:1.09-1.82*release;elbow=.29;out=.39}
  sides.push({
   arm:mix(j,-.16)*(1-reach)+reach*arm,elbow:mix(j+2,.27)*(1-reach)+elbow*reach,
   out:s*(.19+reach*(out-.19)),
   hip:mix(j+3,.15)+.72*crouch+jump*(n?.81:-.21)+s*(.14*reach+.14*airborne),
   knee:mix(j+5,-.29)-1.29*crouch-jump*(n?1.17:.42)
  })
 }
 return {torso,twist,sides}
}
