// A fresh controller is created with each world. Positions are in metres.
let suit,skill
const skillNames=['Web snatch','Unibeam','Gravity well','Heavy punch','Tempest','Soul drain']
function buildAbilities(){
 suit={gait:null,jumping:false,landed:Infinity,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches,alt:0,landing:false,bank:0,power:0,pace:0,look:null,boom:null,down:false,up:false}
 skill={age:2,cool:0,focus:null,hits:new Set(),side:1}
}
function showAbilityControls(){
 extra.textContent=skillNames[i]
 liftDown.hidden=true;secondary.hidden=![1,2,4].includes(i);secondary.textContent=i===2?'Draw portal':i===4?'Throw hammer':'Repulsor'
 jump.textContent='Jump'
}
function castSkill(){
 if(tracing()||crossing||i<0||examining||box.open||skill.cool>0||smashing)return
 const p=avatar.position
 skill.age=0;skill.hits.clear();skill.side*=-1
 skill.focus=nearest()
 if(i===0){
  skill.hand=active?1-webSide:Number(avatar.worldToLocal(skill.focus.position.clone()).x>=0)
  skill.hit=.105+Math.min(.135,p.distanceTo(skill.focus.position)/190)
 }
 skill.cool=[1.4,1.7,3,.48,3.4,2][i]
 if(i===3){
  const aim=skill.focus.position.clone().sub(p);aim.y=0
  if(aim.length()<5)velocity.addScaledVector(aim.normalize(),6)
 }
}
function updateSkill(d,p){
 skill.age+=d;skill.cool=Math.max(0,skill.cool-d)
 const label=skillNames[i]+(skill.cool>.1?' '+skill.cool.toFixed(1):'')
 if(extra.textContent!==label)extra.textContent=label
 const t=skill.age
 if(i===3&&t>=.19&&t-d<.19){
  const at=p.clone().add(V(0,1.35,-1.18).applyQuaternion(avatar.quaternion))
  fxRig?.burst(at,2)
  for(const rock of destructibles)if(rock.userData.alive&&rock.position.distanceTo(at)<2.35){
   rock.userData.alive=false;rock.userData.vy=6
   rock.userData.vx=(rock.position.x-p.x)*4;rock.userData.vz=(rock.position.z-p.z)*4
  }
  for(const core of cores)if(core.position.distanceTo(at)<3.25)skill.hits.add(core)
 }
 if(t>1.25||!skill.focus)return
 const arrival=i===0?skill.hit:[0,.52,.74,.22,.44,.63][i]
 if(t>=arrival&&t-d<arrival&&(i!==3||p.distanceTo(skill.focus.position)<3.25))revealTarget(skill.focus)
 const goal=skill.focus.position
 for(const core of cores){
  if(!core.visible)continue
  const dist=p.distanceTo(core.position)
  if(i===0&&core===skill.focus&&t>skill.hit){
   core.position.lerp(p,1-Math.exp(-5*d));core.position.y=0
  }
  if(i===1&&core===skill.focus&&t>=.52)skill.hits.add(core)
  if(i===2&&core.position.distanceTo(goal)<39&&t>.25){
   core.position.lerp(goal,1-Math.exp(-1.15*d))
   if(t>.98&&core.position.distanceTo(goal)<3)skill.hits.add(core)
  }
  if(i===4&&dist<Math.min(core===skill.focus?26:14,t*32))skill.hits.add(core)
  if(i===5&&core===skill.focus&&t>.63){skill.hits.add(core);cool=0}
 }
}
function toggleFlight(){
 if(active&&!suit.landing){
  suit.landing=true;suit.alt=rooftop
  return
 }
 suit.landing=false;active=Infinity
 castAge=0;windup=0;target=nearest()
 suit.alt=Math.max(5,avatar.position.y);suit.up=suit.down=false
 liftDown.hidden=!active;jump.textContent=active?'Rise':'Jump'
 if(active)foley('jet')
}
function flightMotion(d,p,input){
 const start=p.y
 const climb=Number(!!(keys[' ']||suit.up))-Number(!!(keys.c||suit.down))
 if(climb>0)suit.landing=false
 suit.alt=suit.landing?rooftop:T.MathUtils.clamp(suit.alt+climb*11*d,.45,29)
 const cruise=suit.landing?4:keys.shift?24:14+10*stickBoost
 const speed=velocity.length(),accel=input.lengthSq()?4.3:5.6
 velocity.lerp(input.clone().multiplyScalar(cruise),1-Math.exp(-accel*d))
 // Ease off the outward component before the edge of the playable district.
 const radial=V(p.x,0,p.z),r=radial.length()
 if(r>26){
  radial.normalize()
  velocity.addScaledVector(radial,-Math.max(0,velocity.dot(radial)-(33-r)*3))
 }
 vy+=((suit.alt-p.y)*22-8*vy)*d
 vy=T.MathUtils.clamp(vy,-10,13)
 p.addScaledVector(velocity,d);p.y+=vy*d
 resolveBuildings(p,input,d,start,false)
 if(suit.landing&&p.y<=rooftop+.12){
  p.y=rooftop;vy=0;active=0;suit.landing=false;impact=.45;suit.landed=0
  liftDown.hidden=true;jump.textContent='Jump'
 }else if(p.y<=rooftop+.05)suit.alt=Math.max(suit.alt,rooftop+.55)
 const cross=velocity.x*Math.cos(yaw)+velocity.z*Math.sin(yaw)
 suit.bank+=(T.MathUtils.clamp(-cross*.025-turnLean*.32,-.58,.58)-suit.bank)*(1-Math.exp(-5*d))
 suit.pace+=(Math.min(1,speed/20)-suit.pace)*(1-Math.exp(-5*d))
}
function flightCamera(focus,offset,d){
 if(!suit.look||intro>0){
  suit.look=focus.clone();suit.boom=offset.clone()
 }
 const blend=suit.power,pace=suit.pace*blend
 focus.addScaledVector(velocity,.075*blend)
 focus.y+=T.MathUtils.clamp(vy*.04,-.34,.45)*blend-.25*pace
 suit.look.lerp(focus,1-Math.exp(-14*d));focus.copy(suit.look)
 offset.multiplyScalar(1+.22*blend+.49*pace)
 offset.y+=.48*blend
 suit.boom.lerp(offset,1-Math.exp(-9*d))
 C.position.copy(focus).add(suit.boom)
 // Keep the camera on the hero's side of nearby towers.
 for(const b of towers){
  const lo=V(b.x-b.w/2-.2,-1,b.z-b.depth/2-.2)
  const hi=V(b.x+b.w/2+.2,b.height+.16,b.z+b.depth/2+.2)
  const hit=new T.Ray(focus,suit.boom.clone().normalize()).intersectBox(new T.Box3(lo,hi),V())
  if(hit&&hit.distanceTo(focus)<C.position.distanceTo(focus)){
   C.position.copy(hit).lerp(focus,.08)
   C.position.y+=Math.max(0,1.9-hit.distanceTo(focus))
  }
 }
 C.position.y=Math.max(.42,C.position.y)
}
function repulsor(){
 if(suit.shot>0)return
 suit.aim=nearest();suit.shot=.53
}
function createJets(){
 const plumes=[],light=new T.PointLight(0x54cfff,0,5)
 S.add(light)
 const geo=new T.CylinderGeometry(1,.035,1,16,10,true)
 geo.translate(0,-.5,0)
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock:{value:0}},
  vertexShader:`varying vec2 v; varying float edge; uniform float clock;
   void main(){
    v=uv;vec3 p=position;
    float wave=sin(uv.y*34.+clock*29.+sin(uv.x*18.85)*2.);
    p.xz*=.97+.115*wave*(1.-uv.y);
    vec4 viewPos=modelViewMatrix*vec4(p,1.);
    edge=abs(dot(normalize(normalMatrix*normal),normalize(-viewPos.xyz)));
    gl_Position=projectionMatrix*viewPos;
   }`,
  fragmentShader:`varying vec2 v; varying float edge; uniform float clock;
   void main(){
    float t=v.y;
    float rings=.8+.2*sin(42.*t+clock*24.);
    vec3 color=mix(vec3(.045,.28,1.),vec3(.26,.94,1.),smoothstep(.2,.82,t));
    color=mix(color,vec3(1.,.97,.85),smoothstep(.7,1.,t));
    gl_FragColor=vec4(color,smoothstep(.02,.79,t)*rings*smoothstep(.0,.83,edge));
   }`
 })
 for(let j=0;j<4;j++){
  const plume=mesh(S,geo,material)
  const core=mesh(plume,geo,new T.MeshBasicMaterial({color:0xe9ffff,transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}))
  core.scale.set(.37,.61,.37)
  plumes.push(plume)
 }
 const down=V(0,-1,0)
 return function(p,flash){
  material.uniforms.clock.value=time
  const boost=suit.jumping?.34+.5*T.MathUtils.smoothstep(Math.abs(vy),1,8):.45*(1-T.MathUtils.smoothstep(suit.landed,0,.17))
  const throttle=Math.max(boost,suit.power)*(.68+.62*suit.pace+.32*T.MathUtils.clamp(vy/10,-1,1))
  light.position.copy(p).y+=.38;light.intensity=throttle*4
  for(let j=0;j<4;j++){
   const palm=j>=2,right=j%2===1,k=right?'r':'l',o=plumes[j]
   o.visible=throttle>.025&&!(palm&&right&&suit.shot>.05)
   if(!o.visible)continue
   const a=jointPosition(k+(palm?'Hand':'Foot'),()=>palm?arms[j%2][1].localToWorld(V(0,-.29,0)):legs[j%2][2].getWorldPosition(V()))
   const dir=V(-velocity.x*.069,-1+.53*suit.pace,-velocity.z*.069).normalize()
   if(palm){
    const knuckle=glbRig?.bones[k+'Knuckles']
    if(knuckle)a.lerp(knuckle.getWorldPosition(V()),.74)
    dir.x+=(right?1:-1)*.08;dir.normalize()
   }else a.addScaledVector(dir,.096)
   const radius=(palm?.075:.106)*Math.min(1,throttle*1.6)
   o.position.copy(a);o.quaternion.setFromUnitVectors(down,dir)
   o.scale.set(radius,(palm?.71:1.19)*throttle*(1+.085*Math.sin(51*time+j*4)),radius)
   flash(j,a,radius*10)
  }
 }
}
function energyEffects(p,ray,flash,arc,hand){
 const t=skill.age,goal=skill.focus?.position.clone().add(V(0,1.55,0))
 if(i===4){
  // Branches have a short stable lifetime, with endpoints attached to the rig.
  const surge=suit.throne?.seated>.25||active||mjolnirThrow||t<1.15||(!suit.reduced&&(suit.jumping||suit.landed<.26))
  const seq=Math.floor(time*(suit.reduced?3:surge?16:9))
  const joint=(key,x,y)=>jointPosition(key,()=>avatar.localToWorld(V(x,y,0)))
  for(const side of ['l','r']){
   const s=side==='l'?-1:1
   const shoulder=joint(side+'Arm',s*.34,1.62)
   const wrist=joint(side+'Hand',s*.45,.93)
   const foot=joint(side+'Foot',s*.18,.15)
   const hip=joint(side+'Hip',s*.17,.97)
   const charge=suit.throne?.seated||0
   if(charge>.35&&!suit.reduced){
    const origin=V(-s*1.15,2.13,-12.91)
    arc(origin,wrist,9,.21*charge)
    flash(side==='l'?0:1,origin,.45*charge)
    if(Math.sin(time*4.7+s*2)>.35)arc(shoulder,V(-s*1.07,4.15,-14.32),14,.35*charge)
   }
   for(let n=0;n<(surge?4:3);n++){
    const a=[shoulder,hip,shoulder,wrist][n],b=[wrist,foot,hip,foot][n]
    const seed=seq*91+n*13+s*5
    if(!surge&&(n+seq+(s+1)/2)%3===0)continue
    let prev=a
    for(let j=1;j<=10;j++){
     const f=j/10,r=Math.sin(pi*f),k=seed+j*3.71
     const at=a.clone().lerp(b,f).add(V((s*.16+.096*Math.sin(k))*r,.055*Math.cos(k*7),(.21+.16*Math.sin(k*4))*r).applyQuaternion(avatar.quaternion))
     ray(prev,at,surge?.011:.006)
     if(j===4||j===7)ray(at,at.clone().add(V(.18*Math.sin(k),-.13,.11*Math.cos(k))),.005)
     prev=at
    }
   }
   if(charge>.3){
    flash(side==='l'?2:3,wrist,.57)
    continue
   }
   // A surface arc over the cape remains visible from the chase view.
   const origin=avatar.localToWorld(V(s*.38,1.68,.21))
   let last=origin
   for(let n=1;n<=14;n++){
    const u=n/14,phase=seq*5.17+n*3.64+s
    const node=avatar.localToWorld(V(s*(.38+.19*Math.sin(6*u)+.07*Math.sin(phase*2.31)),1.68-u*1.12,.29+.27*u+.07*Math.cos(phase)))
    ray(last,node,surge?.013:.006)
    if(n%5===0)ray(node,node.clone().add(V(.12*Math.sin(phase),-.12,.02)),.004)
    last=node
   }
   flash(side==='l'?2:3,wrist,surge?.94:.4)
  }
  ambient.color.setHex(0x67cfff);ambient.intensity=(surge?6:1.65)*(.83+.17*Math.sin(seq*11))
 }
 if(!goal||t>1.25)return
 if(i===0){
  if(t>=skill.hit&&t<skill.hit+.16)flash(2,goal,.55*(1-(t-skill.hit)/.16))
 }else if(i===1&&t<.76){
  const chest=jointPosition('chest',()=>p.clone().add(V(0,1.36,0)))
  chest.y+=.17;chest.add(V(0,0,-.22).applyQuaternion(avatar.quaternion))
  flash(4,chest,1+2*Math.sin(t*4))
  if(t>.3)ray(chest,goal,.127*Math.sin(pi*(t-.3)/.46))
 }else if(i===2){
  for(let n=0;n<3;n++){
   const r=(1-t*.75)*(3+n*1.1)
   const point=a=>goal.clone().add(V(Math.sin(a)*r,n*.55-.55+.55*Math.sin(a*2+time*4),Math.cos(a)*r))
   for(let j=0;j<40;j++)ray(point(j*pi/20),point((j+1)*pi/20),.034)
  }
  flash(4,goal,4)
 }else if(i===4){
  for(const c of cores)if(c.visible&&(c===skill.focus||c.position.distanceTo(p)<14)&&Math.abs(c.position.distanceTo(p)-32*t)<5){
   arc(c.position.clone().add(V(0,26,0)),c.position,21,1.6)
  }
 }else if(i===5&&t<.8){
  const from=hand()
  for(let n=0;n<3;n++){
   let prev=from
   for(let j=1;j<=24;j++){
    const a=j*.51+n*2.09+time*9
    const at=from.clone().lerp(goal,j/24).add(V(Math.cos(a),Math.sin(a),0).multiplyScalar(.56*Math.sin(j*pi/24)))
    ray(prev,at,.022);prev=at
   }
  }
 }
}
