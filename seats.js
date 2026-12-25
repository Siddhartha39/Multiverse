// Angles are in each rig's neutral frame. Keep the hips planted while
// the weight shifts through the shoulders and the shins swing independently.
const seatFacing=[.39,-.34,.22,-.26,-.41,.35]
function seatedAngles(j,phase,turn){
 const breath=Math.sin(phase),shift=Math.sin(phase+.85)
 const lean=[.29,.13,.12,.36,.2,.22][j]
 const spread=[.26,.19,.13,.35,.21,.17][j]
 const look=[.17,.13,.23,.11,.16,.21][j]
 turn('chest',-lean+.036*breath,.064*shift,.032*shift,1)
 turn('head',lean*.8-.04+.067*Math.sin(2*phase),look*Math.sin(phase-.4),-.043*shift,1)
 for(const side of ['l','r']){
  const sign=side==='r'?1:-1
  const kick=[.26,.12,.09,.075,.13,.19][j]*Math.sin(2*phase+sign*1.12)*(.68+.32*Math.sin(phase+sign))
  const braced=(j===1||j===4)&&sign===1
  turn(side+'Hip',1.54+.045*sign,-sign*spread,.06*sign,1)
  turn(side+'Knee',-1.66+kick-.09*sign,0,0,1)
  turn(side+'Foot',-.22-kick*.42,0,sign*.05,1)
  turn(side+'Arm',braced?-.15:.53+.08*sign-.048*breath,sign*.16,sign*(braced?.27:spread*.94),1)
  turn(side+'Elbow',braced?.19:1.08+.07*Math.sin(phase+.48+sign*.35),sign*.19,0,1)
  turn(side+'Hand',-.43+.07*Math.sin(phase-.54+sign),sign*.06*shift,0,1)
 }
}

function lightweightSeat(index){
 // The unlockable sixth hero uses the game's procedural skeleton.
 const old=captureWorld(),head=portrait
 try{
  i=index;avatar=new T.Group();body=group(avatar,0,1);legs=[];arms=[];scarf=[]
  outfit(lit(worlds[i][3]))
  const bones={head:portrait,chest:body}
  for(const [n,s] of ['l','r'].entries()){
   ;[bones[s+'Hip'],bones[s+'Knee'],bones[s+'Foot']]=legs[n]
   ;[bones[s+'Arm'],bones[s+'Elbow']]=arms[n]
  }
  const turn=(key,x,y,z)=>bones[key]?.rotation.set(x,y,z,'YXZ')
  return {root:avatar,bones,height:1.9,seated:phase=>seatedAngles(index,phase,turn),
   returnPose:(phase,a,p,b)=>returnAngles(index,phase,a,p,b,turn),
   arrive:(phase,t)=>leapAngles(index,phase,t,turn)}
 }finally{bindWorld(old);portrait=head}
}

// Bake one small transparent frame per idle menu tick. Playback then costs
// only a canvas copy per card, even on a repeat visit after playing.
const seatFrames=40
const seatLoop=(()=>{
 const size=compactDevice?112:160,frames=seatFrames,cache=[],actors=new Map()
 let controller,stage,cam,pivot,rim,cursor=0,loaded=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function add(j,rig){
  if(j<5&&rig.update)stagedModels.set(j,rig)
  actors.set(j,rig)
 }
 async function load(signal){
  const pending=[]
  for(let j=0;j<cards.children.length;j++){
   if(cache[j]?.length===frames)continue
   cache[j]??=[]
   if(stagedModels.has(j))add(j,stagedModels.get(j))
   else if(!modelFiles[j])add(j,lightweightSeat(j))
   else pending.push(j)
  }
  for(const j of pending){
   if(signal.aborted)return
   try{
    const rig=await loadGLB(j,signal)
    if(signal.aborted){disposeObject(rig.root);return}
    add(j,rig)
   }catch(error){
    if(!signal.aborted)add(j,lightweightSeat(j))
   }
  }
 }
 function setup(){
  stage=new T.Scene();pivot=group(stage)
  cam=new T.OrthographicCamera(-.94,.94,1.2,-.68,.1,20)
  cam.position.set(0,.92,6);cam.lookAt(0,0,0)
  stage.add(new T.HemisphereLight(0xfff8f3,0xa6b7cf,2.1))
  for(const [x,y,z,intensity,color] of [[-3,4,4,3.2,0xffebdb],[3,1,4,1.7,0xddeaff],[2,3,-3,5,0xff8844]]){
   rim=new T.DirectionalLight(color,intensity)
   rim.position.set(x,y,z);stage.add(rim)
  }
  renderer.setPixelRatio(1);renderer.setSize(size*(compactDevice?1:2),size*(compactDevice?1:2),false)
  renderer.setClearColor(0,0);renderer.shadowMap.enabled=false
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.32
  controller=new AbortController()
  load(controller.signal)
  loaded=true
 }
 function bake(j,rig){
  const seq=cache[j],phase=2*pi*seq.length/frames+j*1.22
  pivot.add(rig.root)
  rig.seated(phase)
  const scale=(j===3?2.04:1.91)/rig.height
  pivot.scale.setScalar(scale)
  pivot.rotation.y=pi+seatFacing[j]
  pivot.position.y=0;pivot.updateMatrixWorld(true)
  pivot.position.y=(j===3?.155:.119)-rig.bones.lHip.getWorldPosition(V()).y
  rim.color.set(worlds[j][3])
  renderer.render(stage,cam)
  const image=document.createElement('canvas')
  image.width=image.height=size
  image.getContext('2d').drawImage(view,0,0,size,size)
  seq.push(image)
  rig.root.removeFromParent()
  if(seq.length===frames||reduced.matches){
   actors.delete(j)
   if(!rig.update)disposeObject(rig.root)
  }
 }
 function draw(t){
  if(!renderer||renderer.cpu)return
  if(!loaded){
   setup()
   // Fill every available seat before the overlay disappears.
   for(const [j,rig] of actors)bake(j,rig)
  }
  const n=cards.children.length
  for(let k=0;k<n;k++){
   const j=cursor++%n
   if(actors.has(j)){bake(j,actors.get(j));break}
  }
  paint(t)
 }
 // Replay the existing seats without resizing the portal's WebGL canvas.
 function paint(t,except=-1){
  for(let j=0;j<cards.children.length;j++){
   if(j===except)continue
   const seq=cache[j]
   if(!seq?.length)continue
   const button=cards.children[j],canvas=button.firstElementChild
   if(seq.length===frames)seq.start??=t
   const frame=reduced.matches?0:seq.length<frames?seq.length-1:Math.floor((t-seq.start)*frames/40/[69,85,96,105,89,82][j])%frames
   if(canvas.last===frame)continue
   if(canvas.width!==size||canvas.height!==size)canvas.width=canvas.height=size
   const ctx=canvas.getContext('2d')
   ctx.clearRect(0,0,size,size);ctx.drawImage(seq[frame],0,0)
   canvas.last=frame
  }
 }
 function stop(){
  controller?.abort()
  for(const rig of actors.values())if(!rig.update)disposeObject(rig.root)
  actors.clear();loaded=false;stage=cam=pivot=rim=null
 }
 function sync(j,t){
  if(cache[j])cache[j].start=t
 }
 return {draw,stop,paint,sync}
})()
