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
 function update(speed,air){
  pose.fill(0);weights.fill(0)
  const phase=((run+speed*.032)/(2*Math.PI)+.75)%1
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
  const ending=impact>.025
  if((windup||air||ending)&&!climbing&&!(active&&(i===0||i===1))){
   const launch=i===3?(smashing?15.5:12):i===0?8.5:7.8
   const frame=windup?82+46*(1-windup/.16):air?
    128+65*clamp(.5-.5*vy/launch):193+52*clamp(-Math.log(impact)/3.6)
   const blend=windup?fade(.16-windup,0,.068):air?1:fade(impact,.025,.16)
   layer('jump',(frame-73)/172,blend,[.93,.82,1,.82,1])
  }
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
 return {update,mix}
})()
