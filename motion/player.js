// Seconds, metres per second and downward acceleration. Only ordinary jumps
// use these curves. Flight, web constraints and the smash own their physics.
const jumpStyles=[
 {load:.16,lift:8.5,gravity:20},
 {load:.14,lift:9.6,gravity:20,recover:.43},
 {load:.19,lift:6.9,gravity:10,recover:.39},
 {load:.25,lift:13,gravity:22,recover:.56},
 {load:.18,lift:10.9,gravity:19,recover:.45},
 {load:.11,lift:8.8,gravity:23,recover:.31}
]
// Compose each pose in the same local channels as the recorded clips.
// Limbs are shoulder pitch, spread, elbow, hip pitch, hip spread, knee.
function jumpPose(pitch,twist,lean,left,right=left){
 const frame=[pitch,twist,lean,-pitch*.67,-lean*.6]
 for(const sign of [-1,1]){
  const [arm,out,elbow,hip,wide,knee]=sign<0?left:right
  frame.push(arm,out*sign,elbow,hip,wide*sign,knee,.32-(hip+knee)*.65)
 }
 return frame
}
// Load, flight, reach for ground, absorb. The last two are separated so
// the boots extend before impact and the knees compress afterwards.
const jumpFrames=[null,
 [ // Armoured launch, palms back, staggered boots and a low right arm.
  jumpPose(-.31,0,0,[-.52,.33,.56,.65,.11,-1.17]),
  jumpPose(-.12,-.08,.04,[-.38,.39,.14,.53,.09,-.79],[-.34,.39,.13,-.19,.1,-.28]),
  jumpPose(-.16,.11,0,[-.27,.51,.18,.32,.14,-.52],[-.12,.39,.16,.12,.13,-.26]),
  jumpPose(-.66,.29,-.13,[-.74,.54,.41,1.21,.23,-1.72],[.58,.29,.13,.54,.18,-1.61])
 ],
 [ // Cloak lift, open palms, one foot trailing and a soft step down.
  jumpPose(-.12,.19,0,[.69,.44,1.16,.34,.09,-.61],[.34,.44,1.39,.32,.08,-.56]),
  jumpPose(.08,-.21,.05,[.41,1.12,.62,-.24,.11,-.35],[.96,.72,.83,.69,.21,-1.15]),
  jumpPose(.02,-.08,0,[.22,.84,.53,.04,.06,-.15],[.51,.63,.8,.27,.08,-.49]),
  jumpPose(-.19,.18,.04,[.32,.66,.8,.36,.1,-.73],[.73,.44,1.04,.48,.09,-.76])
 ],
 [ // Wide squat, swinging fists and a heavy two-foot plant.
  jumpPose(-.6,0,0,[-.92,.58,.5,.92,.31,-1.57]),
  jumpPose(-.32,.15,.06,[1.83,.81,.67,1.14,.41,-1.89],[2.23,.62,.71,.79,.37,-1.64]),
  jumpPose(-.44,0,0,[.96,.74,.49,.42,.31,-.75]),
  jumpPose(-.79,0,0,[.62,.47,.21,1.08,.38,-1.86])
 ],
 [ // Hammer leads the rise, off arm counterbalances the drop.
  jumpPose(-.36,-.26,0,[.69,.38,.57,.67,.18,-1.06],[-.57,.49,.34,.48,.13,-1.02]),
  jumpPose(.04,.23,.14,[-.48,.82,.42,1.08,.18,-1.36],[2.86,.33,.19,-.26,.12,-.37]),
  jumpPose(-.29,.32,.09,[.09,1.02,.42,.37,.13,-.59],[2.17,.46,.47,.12,.14,-.35]),
  jumpPose(-.59,-.34,-.1,[-.41,.83,.39,1.05,.21,-1.6],[.94,.49,.32,.61,.16,-1.43])
 ],
 [ // Vesper scissors the legs and lands side-on.
  jumpPose(-.46,.34,.11,[-.79,.34,.47,.83,.21,-1.33],[.67,.29,.92,.51,.13,-1.12]),
  jumpPose(-.39,-.65,-.21,[1.22,.69,.65,-.63,.2,-.84],[-.83,.98,.52,1.57,.37,-1.94]),
  jumpPose(-.24,-.31,-.13,[.34,1.2,.64,.11,.11,-.36],[-.32,.93,.29,.49,.15,-.78]),
  jumpPose(-.69,.48,.17,[.62,.31,.24,.65,.29,-1.56],[-.68,.91,.45,1.16,.24,-1.74])
 ]
]
// Distance per gait cycle grows as the actor breaks into a run.
const walkCycles=[1.48,1.6,1.55,1.94,1.69,1.47]
function walkingRate(speed){
 const stride=walkCycles[i]
 // Interpolate cadence rather than speed multipliers. The latter slowed
 // the feet as the walk clip gave way to a much longer running stride.
 const walk=Math.min(speed,1.9)*2*Math.PI/stride
 const jog=[11.6,10.7,11.1,9.4,10.3,11.8][i]
 const sprint=[14.8,13.6,13.9,12,13.2,14.6][i]
 return walk+(jog-walk)*T.MathUtils.smoothstep(speed,1.9,5.55)+
  (sprint-jog)*T.MathUtils.smoothstep(speed,5.55,9.2)
}
// Recorded channels are in avatar space, radians * 1000. The actor's root
// translation is intentionally removed. Collision and gravity own world motion.
const performancePose=(()=>{
 const pose=new Float32Array(19),weights=new Float32Array(19)
 const sample=new Float32Array(19)
 const clamp=t=>Math.max(0,Math.min(1,t))
 const fade=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
 function read(track,progress){
  const frames=capturedClips[track],f=clamp(progress)*(frames.length-1)
  const lo=Math.floor(f),hi=Math.min(lo+1,frames.length-1)
  // Continuous tangents through the loop seam avoid a hitch at heel strike.
  const loop=track==='walk'||track==='run'||track==='sprint'
  const count=frames.length-1,u=f-lo
  const prev=frames[loop?(lo+count-1)%count:Math.max(0,lo-1)]
  const next=frames[loop?(hi+1)%count:Math.min(count,hi+1)]
  for(let j=0;j<19;j++){
   const a=frames[lo][j],b=frames[hi][j]
   const m=(b-prev[j])*.5,n=(next[j]-a)*.5
   sample[j]=(a+u*(m+u*(3*(b-a)-2*m-n+u*(2*(a-b)+m+n))))*.001
  }
 }
 // Compose weighted layers. The unused weight goes to the live game pose.
 function layer(track,t,amount,mask){
  if(amount<=0)return
  read(track,t)
  for(let j=0;j<19;j++){
   const a=amount*(mask?mask[j<5?0:j<8?1:j<12?2:j<15?3:4]:1)
   pose[j]+=a*(sample[j]-pose[j])
   weights[j]+=a*(1-weights[j])
  }
 }
 function mix(j,base){return base*(1-weights[j])+pose[j]}
 function signature(speed){
  const style=jumpStyles[i],frames=jumpFrames[i]
  const [load,flight,brace,plant]=frames
  let a=load,b=flight,u=0,weight=1
  if(windup){
   weight=fade(1-windup/style.load,0,.88)
  }else if(suit.jumping){
   if(vy>0)u=fade(1-vy/style.lift,0,.72)
   else{
    a=flight;b=brace
    // Extend in time for a raised platform or a longer drop.
    const height=Math.max(0,avatar.position.y-rooftop)
    const toFloor=2*height/(Math.sqrt(vy*vy+2*style.gravity*height)-vy||1)
    u=1-fade(toFloor,.04,.32)
   }
  }else{
   a=brace;b=plant
   const t=suit.landed/style.recover
   u=fade(t,0,.24)
   weight=1-fade(t,.28,1)
  }
  for(let j=0;j<19;j++){
   let amount=weight
   if(j>=5){
    const arm=(j-5)%7<3
    if(arm&&((i===3&&skill.age<.45)||(i===4&&mjolnirThrow&&j>=12)||(i===1&&suit.shot>.03&&j>=12)))continue
    if(!arm&&suit.landed<Infinity)amount*=1-.52*fade(speed,1,7)*fade(u,0,1)
   }
   pose[j]+=amount*(a[j]+(b[j]-a[j])*u-pose[j])
   weights[j]+=amount*(1-weights[j])
  }
 }
 function update(speed,air,gait=null){
  pose.fill(0);weights.fill(0)
  const phase=((run+Math.min(speed,1.9)*.032)/(2*Math.PI)+.75)%1
  const moving=fade(speed,0,1.58)*(1-air)
  const jogging=fade(speed,1.9,5.4),sprinting=fade(speed,5.6,9.1)
  if(moving>0&&!climbing){
   // Both heel strikes must line up when changing speed. The sprint
   // recording begins with the opposite foot.
   read('walk',phase)
   pose.set(sample)
   read('run',phase)
   for(let j=0;j<19;j++)pose[j]+=jogging*(sample[j]-pose[j])
   read('sprint',(phase+.5)%1)
   for(let j=0;j<19;j++){
    pose[j]=(pose[j]+sprinting*(sample[j]-pose[j]))*moving
    weights[j]=moving
   }
  }
  if(moving>0&&!active&&!climbing&&!windup&&!inStreet){
   // Preserve the captured swing, but drive the support foot backwards
   // at ground speed. Solve in the rig's rest plane before retargeting.
   const weight=moving*(1-jogging)
   const stride=walkCycles[i],roll=Math.sin(2*Math.PI*phase)
   const [upper,lower]=glbRig?.legLengths||[.45,.42]
   const reach=upper+lower
   const carriage=[.09,.016,-.024,.14,.042,.095][i]
   pose[0]-=weight*carriage
   pose[1]+=weight*(i===3?.12:.076)*Math.cos(2*Math.PI*phase)
   pose[2]+=weight*roll*(i===3?.061:.031)
   pose[3]+=weight*(carriage*.65-.038*Math.cos(4*Math.PI*phase))
   pose[4]-=weight*roll*.028
   for(let n=0;n<2;n++){
    const f=(phase+.5*n)%1,j=5+n*7
    // Smoothly reverse the ankle during swing. Matching velocity at
    // both ends avoids a sharp knee snap at toe-off or heel contact.
    const pass=fade(f,.5,1),lift=Math.sin(Math.PI*pass)
    const forward=(.25-f+pass)*stride
    const load=Math.sin(Math.PI*2*f)**2
    const push=fade(f,.39,.57)*(1-fade(f,.57,.78))
    const heel=1-fade(f,0,.115)+fade(f,.84,1)
    const drop=(i===3?.047:.031)*(1-load)
    const height=Math.min(reach*.953-drop,Math.sqrt(Math.max(0,(reach*.982)**2-forward**2)))-.092*lift-.056*push
    const knee=-Math.acos(Math.max(-1,Math.min(.998,
     (height*height+forward*forward-upper*upper-lower*lower)/(2*upper*lower))))
    const hip=Math.atan2(forward,height)-Math.atan2(lower*Math.sin(knee),upper+lower*Math.cos(knee))
    const ankle=.32-hip-knee+.11*heel-.34*push
    const blend=(1-jogging)*(1-.25*lift)
    pose[j+3]+=(hip*moving-pose[j+3])*blend
    pose[j+5]+=(knee*moving-pose[j+5])*blend
    pose[j+6]+=(ankle*moving-pose[j+6])*blend
    const swing=Math.sin(2*Math.PI*(f-.22))
    const armArc=[.42,.28,.23,.37,.36,.45][i]
    pose[j]+=(moving*(armArc*swing-.21)-pose[j])*.68*(1-jogging)
    pose[j+2]+=(moving*(.56+.21*Math.sin(2*Math.PI*(f-.31)))-pose[j+2])*.67*(1-jogging)
   }
  }
  // Retain the recorded heel strikes while changing upper-body carriage.
  if(i>0&&moving>0&&!active&&!inStreet&&!crossing){
   const stride=Math.sin(run),sway=Math.cos(run)
   const drive=moving*(.4+.6*jogging)
   if(i===1){
    pose[1]*=.68
    pose[6]-=.14*drive;pose[13]+=.14*drive
    pose[7]+=.18*drive;pose[14]+=.18*drive
   }else if(i===2){
    pose[0]+=.12*drive;pose[2]+=.045*sway*drive
    pose[5]*=.67;pose[12]*=.67;pose[14]+=.31*drive
   }else if(i===3){
    pose[1]+=.13*stride*drive;pose[2]+=.085*sway*drive
    pose[6]-=.21*drive;pose[13]+=.21*drive
   }else if(i===4&&!mjolnirThrow){
    pose[1]+=.09*drive;pose[5]-=.17*stride*drive
    pose[12]+=.32*drive;pose[14]+=.19*drive
   }else if(i===5){
    pose[0]-=.19*drive;pose[1]+=.16*stride*drive
    pose[6]-=.19*drive;pose[13]+=.19*drive
   }
  }
  if(gait){
   const {pivot,brake}=gait
   const bank=Math.abs(turnLean),load=brake*.26+pivot*.23+bank*.085
   const effort=jogging*moving
   // The clip was recorded at one speed. Match the loaded ankle's travel
   // to the actual stride, then hand the knee back to the recorded swing.
   if(effort>.001){
    const hz=walkingRate(speed)
    const cycleLength=speed*2*Math.PI/hz
    const [a,b]=glbRig?.legLengths||[.45,.42],leg=a+b
    const lead=glbRig?Math.atan(hz/68)/(2*Math.PI):0
    const support=Math.min(.155,leg*.411/cycleLength)
    for(let n=0;n<2;n++){
     const j=5+n*7
     const t=((run/(2*Math.PI)+.75+lead+.5*n+.31)%1)-.5
     const load=1-fade(Math.abs(t),support,support+(t<0?.194:.166))
     if(load===0)continue
     const travel=-t*cycleLength
     const edge=leg*.39
     const reach=Math.max(0,Math.abs(travel)-edge)
     const z=Math.sign(travel)*(Math.min(edge,Math.abs(travel))+.135*(1-Math.exp(-reach/.135)))
     const toe=fade(t,support*.54,support+.095)
     const heel=1-fade(t,-support-.062,-.025)
     const y=Math.min(.86*leg+.044*Math.sin(Math.PI*.5*Math.min(1,Math.abs(t)/support))**2,
      Math.sqrt(Math.max(.001,(.98*leg)**2-z*z)))-toe*.094
     const knee=-Math.acos(Math.max(-1,Math.min(1,(z*z+y*y-a*a-b*b)/(2*a*b))))
     const hip=Math.atan2(z,y)-Math.atan2(b*Math.sin(knee),a+b*Math.cos(knee))
     const blend=load*effort
     pose[j+3]+=(hip-pose[j+3])*blend
     pose[j+5]+=(knee-pose[j+5])*blend
     pose[j+6]+=(.32-hip-knee+.085*heel-.54*toe-pose[j+6])*blend
    }
   }
   // Settle weight into the knees and plant the outside leg on a cut.
   // Additive channels leave the idle stance and the hammer grip intact.
   pose[0]-=load*.48
   pose[1]+=.105*turnLean
   pose[3]+=load*.29
   for(let n=0;n<2;n++){
    const j=5+n*7,sign=n?1:-1,f=(phase+.5*n)%1
    const inside=Math.max(0,turnLean*sign)
    const outside=Math.max(0,-turnLean*sign)
    const step=pivot*Math.max(0,-Math.sin(2*Math.PI*f))
    const bend=load+step*.36+outside*.094
    const plant=sign*gait.plant*brake*(1-fade(speed,1,4))*.19
    pose[j+3]+=bend+plant
    pose[j+6]-=plant
    pose[j+4]+=sign*(.11*outside+.08*step)
    pose[j+5]-=2*bend
    pose[j+6]+=bend
    pose[j+1]+=sign*(bank*.11+brake*.105)
    // Drive the trailing arm back as the opposite knee comes forward.
    const pump=Math.sin(2*Math.PI*(f-.225))
    const arc=[.87,.66,.58,.81,.74,.84][i]
    const drive=effort*(.54+.17*sprinting)
    pose[j]+=drive*((arc*pump-.37)-pose[j])-.13*inside
    pose[j+2]+=drive*(1.31+.24*pump-pose[j+2])
   }
  }
  const ending=impact>.025
  if((windup||air||ending)&&!climbing&&!(active&&(i===0||i===1))){
   const launch=i===3?(smashing?15.5:12):i===0?8.5:7.8
   const frame=windup?82+46*(1-windup/jumpStyles[i].load):air?
    128+65*clamp(.5-.5*vy/launch):193+52*clamp(-Math.log(impact)/3.6)
   const blend=windup?fade(jumpStyles[i].load-windup,0,.068):air?1:fade(impact,.025,.16)
   layer('jump',(frame-73)/172,blend,[.93,.82,1,.82,1])
  }
  if(i>0&&!inStreet&&!crossing&&!active&&!tracing()&&(windup||suit.jumping||suit.landed<jumpStyles[i].recover))signature(speed)
  if(i===0&&climbing){
   layer('climb',phase,1,[.7,.54,1,.54,1])
  }else if(active||mjolnirThrow){
   const t=castAge
   const enter=fade(t,0,.085)
   if(i===0){
    layer('swing',t/1.85,enter,[.93,.26,.81,.22,.87])
   }else if(i===1){
    // Continuous thrust uses the speed and bank driven pose.
    if(suit.shot>0)layer('reach',.65-suit.shot,.5,[.2,0,0,.6,0])
   }else if(i===2){
    layer('strike',t/.48,enter*(1-fade(t,.36,.55)),[.87,.21,.72,.62,.72])
   }else if(i===3){
    layer('jump',(128+65*clamp(.5-vy/31)-73)/172,air,[.86,.08,1,.08,1])
    layer('weapon',fade(t,.78,1.54),fade(t,.78,1.27)*(1-fade(t,1.53,1.71)),[.92,.61,.16,.68,.16])
   }else if(i===4){
    if(mjolnirThrow)layer('weapon',t/.43,enter*(1-fade(t,.42,.78)),[.94,.9,.65,.66,.65])
    else layer('reach',.25+t*1.6,enter*(1-fade(t,.31,.55)),[.88,.84,.78,.74,.78])
   }else if(i===5){
    layer('sprint',phase,enter,[.7,.6,.88,.6,.88])
    layer('strike',t/.7,enter*(1-fade(t,.4,.72)),[.62,.5,0,.84,0])
   }
  }
 }
 function overlay(frame,weight){
  for(let j=0;j<19;j++){
   pose[j]+=(frame[j]-pose[j])*weight
   weights[j]+=(1-weights[j])*weight
  }
 }
 return {update,mix,overlay}
})()
