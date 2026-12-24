// Use viewport pixels for the stage so even a scrolled card has an exact
// landing point. The live rigs are returned to the card renderer on exit.
function createArrivals(clock){
 const stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,4000)
 const mix=T.MathUtils.lerp,s=T.MathUtils.smoothstep
 const cast=Array.from(cards.children,(button,j)=>({seat:button.firstElementChild,j}))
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
 const interval=.44,first=.53,finalExit=first+(cast.length-1)*interval
 let previous=clock,age=0,width=0,height=0
 function animate(actor,elapsed,radius,origin){
  const {seat,j}=actor
  if(!actor.rig){
   actor.rig=stagedModels.get(j)||lightweightSeat(j)
   actor.pivot=group(stage)
   actor.pivot.add(actor.rig.root)
  }
  const {rig,pivot}=actor
  const rect=seat.getBoundingClientRect()
  const x=rect.left+rect.width/2-w/2
  const y=h/2-rect.top-rect.height*.64
  const flight=Math.min(1,elapsed/1.02)
  const travel=s(flight,.12,1),emerge=s(flight,0,.35),settle=s(elapsed,.75,1.25)
  const wave=Math.sin(pi*travel)
  const facing=seatFacing[j],phase=j*1.22+Math.max(0,elapsed-1.15)*1.8*(1-s(age,finalExit+.6,finalExit+1.35))
  const action=1.15*(1-s(elapsed,.38,1.26))
  if(rig.cardPose)rig.cardPose(phase,action)
  else if(rig.arrive)rig.arrive(phase,action)
  else rig.seated(phase)
  const seatScale=rect.height/1.88*(j===3?2.04:1.91)/rig.height
  const launchScale=radius*1.18/rig.height
  const scale=mix(launchScale,seatScale,s(flight,.38,1))*(.025+.975*emerge)
  pivot.scale.setScalar(scale)
  pivot.rotation.set(.152*settle-.13*wave,pi+mix(-.65*Math.sign(x),facing,s(flight,.28,.96)),.22*wave*Math.sign(x))
  pivot.position.set(0,0,0)
  const hip=rig.bones.lHip.getWorldPosition(V()).y
  const seatHip=y+rect.height*(j===3?.155:.119)/1.88
  const landing=Math.sin(pi*s(elapsed,1,1.26))
  const lift=Math.min(h*.185,radius*1.08)*(j===3?.8:1)
  pivot.position.set(x*travel,mix(origin,seatHip,travel)+wave*lift-hip-rect.height*.066*landing,260+flight*260)
 }
 function draw(now){
  const dt=Math.min(.05,Math.max(0,(now-previous)*.001))
  age+=dt;previous=now
  if(w!==width||h!==height){
   width=w;height=h
   Object.assign(cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
   cam.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(1300000/(w*h))))
   renderer.setSize(w,h,false)
  }
  const open=s(age,0,.67)*(1-s(age,finalExit+.54,finalExit+1.14))
  const radius=Math.min(w*.31,h*.202),origin=h*.124
  document.body.style.setProperty('--arrival-dim',.58*open)
  gate.update(dt)
  gate.root.visible=open>.001
  gate.root.scale.setScalar(Math.max(.001,radius*open))
  gate.root.position.set(0,origin,-260)
  uniforms.age.value=age
  uniforms.flare.value=0
  // Follow the procession on narrow screens, then return to the first card.
  const overflow=Math.max(0,cards.scrollWidth-cards.clientWidth)
  if(overflow){
   const pan=s(age,first+.96,finalExit+1.04)*(1-s(age,finalExit+1.25,finalExit+2.05))
   cards.scrollLeft=overflow*pan
  }
  for(const actor of cast){
   const elapsed=age-first-actor.j*interval
   if(elapsed<0)continue
   uniforms.flare.value+=1.3*Math.exp(-((elapsed-.08)**2)/.013)
   animate(actor,elapsed,radius,origin)
  }
  renderer.render(stage,cam)
  return age>finalExit+(overflow?2.14:1.39)
 }
 function dispose(){
  for(const {rig} of cast){
   if(!rig)continue
   rig.root.removeFromParent()
   if(!rig.update)disposeObject(rig.root)
  }
  gate.dispose()
  disposeObject(stage)
  renderer.renderLists.dispose()
 }
 return {draw,dispose}
}
