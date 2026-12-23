let trafficCars=[],pedestrians=[],envAnim=[]

function buildSky(){
 const night=[true,true,true,false,false,true][i]
 const useNight=timeMode==='night'?true:timeMode==='day'?false:night
 const skyTop=useNight?[0x070d1c,0x05101e,0x0e0620,0x11241c,0x1b2338,0x06040b][i]:[0x4b79a1,0x2b4c6f,0x3f2b63,0x67a387,0x82b3d9,0x3c3448][i]
 const skyBot=useNight?[0x192338,0x132b42,0x2e1747,0x2d503e,0x5e4934,0x1d1424][i]:[0xd99b78,0x7ab0cc,0x9b72cf,0xc2e0c4,0xf8d9a6,0x6e5b78][i]
 S.background=new T.Color(skyBot)
 if(!renderer.cpu){
  const c=document.createElement('canvas');c.width=4;c.height=256
  const q=c.getContext('2d'),g=q.createLinearGradient(0,0,0,256)
  g.addColorStop(0,'#'+skyTop.toString(16).padStart(6,'0'))
  g.addColorStop(.65,'#'+skyBot.toString(16).padStart(6,'0'))
  g.addColorStop(1,'#'+skyBot.toString(16).padStart(6,'0'))
  q.fillStyle=g;q.fillRect(0,0,4,256)
  const skyTex=new T.CanvasTexture(c);skyTex.colorSpace=T.SRGBColorSpace
  mesh(S,new T.SphereGeometry(140,24,16),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}))
  const orbCol=useNight?0xeef6ff:0xfff1c9
  const orb=mesh(S,new T.SphereGeometry(4.2,16,16),new T.MeshBasicMaterial({color:orbCol,fog:false}),38,52,-62)
  orb.material.opacity=.92;orb.material.transparent=true
  softLight(orb,orbCol,29,0)
  if(useNight){
   const starPos=[]
   for(let s=0;s<320;s++){
    let th=rand()*pi*2,ph=rand()*pi*.44
    starPos.push(125*Math.sin(ph)*Math.cos(th),125*Math.cos(ph),125*Math.sin(ph)*Math.sin(th))
   }
   S.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(starPos,3)),new T.PointsMaterial({color:0xffffff,size:.45,fog:false})))
  }
 }
 const fogCol=useNight?[0x131b2c,0x10273b,0x27153e,0x335344,0x4c3c2d,0x191221][i]:[0x8f746d,0x4a738f,0x7e5ab0,0x89b49a,0xe6c38d,0x523c54][i]
 S.fog=new T.FogExp2(fogCol,[.014,.019,.019,.026,.016,.026][i])
 return useNight
}

// Realistic multi-part 3D car with cabin glass, grille, mirrors, headlights, taillights, and 4 spinning alloy wheels
function buildRealCar(x,z,dirZ,colHex){
 const car=group(S,x,0,z)
 const paint=new T.MeshStandardMaterial({color:colHex,metalness:.75,roughness:.22})
 const glass=new T.MeshStandardMaterial({color:0x0f172a,metalness:.9,roughness:.08})
 const tireMat=new T.MeshStandardMaterial({color:0x14161a,metalness:.05,roughness:.88})
 const rimMat=new T.MeshStandardMaterial({color:0xd1d5db,metalness:.85,roughness:.2})
 const bumperMat=new T.MeshStandardMaterial({color:0x1f2937,metalness:.3,roughness:.5})

 // Lower body & sculpted hood/trunk
 // Rounded superellipse sections keep the roof, bonnet and trunk continuous.
 function coachwork(material,rows){
  let panel=shell(car,material,rows),p=panel.geometry.attributes.position
  for(let n=0;n<p.count;n++){
   const [y,rx,rz,offset=0]=rows[Math.floor(n/(renderer.cpu?9:33))]
   const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.39)
   const x=curve(p.getX(n)*100/rx),z=curve((p.getZ(n)*100-offset)/rz)
   p.setXYZ(n,x*rx/100,y/100,dirZ*(z*rz+offset)/100)
  }
  panel.geometry.computeVertexNormals()
  material.side=T.DoubleSide
 }
 coachwork(paint,[[79,67,121,-14],[72,85,179,-10],[65,93,202],[51,96,206],[28,94,204],[21,88,199]])
 coachwork(glass,[[122,64,70,-19],[116,72,85,-18],[79,84,133,-10],[69,85,141,-6]])
 coachwork(paint,[[126,1,1,-19],[125,49,56,-19],[121,68,78,-19],[117,72,83,-19]])
 for(let s of [-1,1]){
  block(car,bumperMat,0,.271,s*1.94,1.58,.136,.225)
  block(car,paint,s*.79,.925,-dirZ*.18,.084,.48,.084).rotation.z=s*.23
  block(car,rimMat,s*.935,.619,-dirZ*.49,.025,.035,.21)
 }
 // Side mirrors
 for(let s of [-1,1])block(car,paint,s*.92,.72,dirZ*.68,.16,.1,.14)
 // Front grille, headlights, taillights
 block(car,bumperMat,0,.42,dirZ*2.06,.86,.2,.04)
 block(car,rimMat,0,.405,-dirZ*2.06,.4,.13,.04)
 for(let s of [-1,1]){
  let lamp=block(car,lit(0xfffbeb),s*.61,.53,dirZ*1.975,.32,.103,.148)
  if(Math.abs(x)<5)softLight(lamp,0xdfedff,1.26,0)
  block(car,lit(0xef4444),s*.61,.52,-dirZ*1.975,.32,.102,.148)
 }
 // 4 spinning rubber tires with metallic alloy rims
 const wheels=[]
 for(let sx of [-1,1])for(let sz of [-1.28,1.28]){
  let wGroup=group(car,sx*.92,.32,sz)
  let tire=mesh(wGroup,new T.CylinderGeometry(.32,.32,.24,16),tireMat)
  tire.rotation.z=pi/2
  let rim=mesh(wGroup,new T.CylinderGeometry(.2,.2,.25,12),rimMat)
  rim.rotation.z=pi/2
  wheels.push(wGroup)
 }
 car.traverse(part=>{if(part.isMesh)part.castShadow=true})
 return {mesh:car,wheels}
}

// Realistic articulated pedestrian with swinging arms & legs
function buildPedestrian(x,z,dirZ,coatHex){
 const ped=group(S,x,.082,z)
 const coat=mat(coatHex,.1),pants=mat(0x1e293b,.1),skin=mat(0xd9a88a,.05),hair=mat(0x1f1a17,.1)
 if(dirZ>0)ped.rotation.y=pi
 let torso=group(ped,0,.79)
 shell(torso,coat,[[56,6,7],[50,17,10],[42,20,12],[18,15,11],[-5,17,12],[-6,0]])
 taper(torso,pants,.51,.09,.12,.072)
 block(torso,pants,0,.21,-.115,.014,.51,.013)
 ball(ped,skin,0,1.44,0,.12,.14,.12) // head
 ball(ped,hair,0,1.507,.025,.124,.095,.125)
 ball(ped,skin,0,1.432,-.118,.016,.028,.021)
 const limbs=[]
 for(let s of [-1,1]){
  let leg=group(ped,s*.1,.76,0)
  shell(leg,pants,[[7,7,8],[-8,8,9],[-34,6,7],[-48,6.5,7],[-68,5,6]])
  block(leg,mat(0x111827,.2),0,-.72,-.04,.13,.1,.22)
  let arm=group(ped,s*.206,1.24,0)
  shell(arm,coat,[[6,0],[3,7,8],[-12,7,7],[-28,6,6],[-48,4,5,-6]])
  ball(arm,skin,0,-.5,-.06,.045,.05,.045)
  limbs.push(leg,arm)
 }
 ped.traverse(o=>{if(o.isMesh)o.castShadow=true})
 return {mesh:ped,limbs,dir:dirZ,speed:1.5+rand()*.7,phase:rand()*6}
}

function landscape(prop,stone,dark,glow){
 trafficCars.length=pedestrians.length=envAnim.length=0
 towers.length=hooks.length=0
 rooftop=0;climbing=false;wallNormal=null

 // Seed structural geometry per world so changing the lighting keeps routes intact.
 let seed=3917+i
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const useNight=buildSky()
 daynight.textContent=useNight?'☀ Day':'☾ Night'
 keyLight.color.set(useNight?0xc6ddff:0xffebce)
 keyLight.intensity=useNight?1.36:2.35
 if(!renderer.cpu)S.environment=reflectionMap(useNight)
 S.children.find(o=>o.isHemisphereLight).intensity=useNight?.84:1.42
 const warm=lit(useNight?0xffd58e:0xffe9c2),silver=mat(0x8e99a6,.65),bark=mat(0x4a3525,.05),leaf=mat(0x2f5a33,.05),fern=mat(0x5b8a42,.05)
 bark.roughness=.92;leaf.roughness=.85;fern.roughness=.82
 const rim=new T.DirectionalLight(worlds[i][3],useNight?2.8:1.8)
 rim.position.set(-10,12,-14);S.add(rim)

 const floorColors=[0x22262e,0x31404f,0x3c2e5c,0x415232,0xcab08b,0x312a38]
 const floor=mat(floorColors[i],i===2?.62:i===1?.4:.1)
 ground=mesh(S,new T.PlaneGeometry(130,130),floor);ground.rotation.x=-pi/2
 if(!renderer.cpu){
  const map=document.createElement('canvas');map.width=map.height=512
  const q=map.getContext('2d')
  q.fillStyle=i===0?'#999ca3':'#cfcfcf';q.fillRect(0,0,512,512)
  for(let j=0;j<48000;j++){
   q.fillStyle=rand()<.5?'#00000048':'#ffffff53'
   q.fillRect(rand()*512,rand()*512,rand()*3+1,rand()*2+1)
  }
  q.strokeStyle='#1519298a';q.lineWidth=2
  if(i===0){
   q.strokeStyle='#0c0e14aa';q.lineWidth=3
   for(let k=0;k<512;k+=128){q.beginPath();q.moveTo(k,0);q.lineTo(k,512);q.stroke()}
  }else if(i===1){
   for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=128){
    q.strokeRect(x,y,128,128)
    for(let k=0;k<8;k++)q.fillRect(x+12+k*12,y+7,7,3)
   }
  }else if(i===2||i===4||i===5){
   let sz=[0,128,256,0,256,64][i]
   for(let x=0;x<512;x+=sz)for(let y=0;y<512;y+=sz)q.strokeRect(x,y,sz,sz)
  }
  const tex=new T.CanvasTexture(map);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(22,22)
  floor.map=floor.bumpMap=tex;floor.bumpScale=.052;tex.anisotropy=4;floor.roughness=[.68,.32,.16,.95,.48,.42][i]
 }

 const box=(m,x,y,z,w,h,d,r=0)=>prop(0,m,x,y,z,w,h,d,r)
 const pillar=(m,x,y,z,w,h)=>prop(2,m,x,y,z,w,h,w)

 // Reuse a small set of window interiors across the instanced facades.
 const panes=[]
 if(!renderer.cpu&&[0,1,5].includes(i)){
  for(let tint of (useNight?['#ffd89c','#9ca6bc','#403e49','#172133']:['#9cbbd5','#6a8aa3','#475965','#3f566d'])){
   const pane=lit(0xffffff)
   pane.map=makeTex(128,(q,size)=>{
    const g=q.createLinearGradient(0,0,0,size)
    g.addColorStop(0,'#252837');g.addColorStop(.24,tint);g.addColorStop(.9,'#202432')
    q.fillStyle=g;q.fillRect(0,0,128,128)
    q.fillStyle='#10131bc4'
    q.fillRect(0,96,128,32);q.fillRect(8,71,29,27);q.fillRect(75,82,37,27)
    for(let x of [0,63,124])q.fillRect(x,0,4,128)
    for(let y of [0,30,124])q.fillRect(0,y,128,4)
    q.fillStyle=tint;q.fillRect(12,18,44,3);q.fillRect(74,18,42,3)
   })
   pane.map.colorSpace=T.SRGBColorSpace
   panes.push(pane)
  }
 }
 // Realistic architectural building with storefronts, window mullions, parapet & rooftop HVAC/water tower
 function windowed(x,z,w,h,d,m,registerRoof=false){
  if(registerRoof)towers.push({x,z,height:h,w,depth:d})
  box(m,x,h/2,z,w,h,d)
  // Rooftop parapet rim
  box(dark,x,h+.15,z,w+.28,.3,d+.28)
  let face=Math.sign(z)||1,side=Math.sign(x)||1
  const winMat=panes[0]||(useNight?warm:silver)
  let paneIndex=Math.round(x+z+140)
  const pane=()=>panes[paneIndex++%4]||winMat
  if(!renderer.cpu){
   for(let j=-d/2;j<=d/2;j+=2)box(dark,x-side*w*.5,h*.5,z+j,.25,h,.108)
   box(winMat,x-side*w*.5,1.3,z,.11,2.16,d*.88)
   box(warm,x-side*(w*.5+.14),2.44,z,.055,.062,d*.88)
  }
  // Ground floor storefront awning & glass
  box(dark,x,2.6,z,w+.32,.24,d+.32)
  box(winMat,x,1.3,z-face*d*.5,w*.72,2.1,.12)
  for(let y=3.6;y<h-1;y+=3.1){
   box(dark,x,y-1.2,z,w+.24,.2,d+.24)
   for(let j=-w/2+1.2;j<w/2-.8;j+=2)if(rand()<.86)box(pane(),x+j,y,z-face*d*.5,1.34,1.76,.09)
   for(let j=-d/2+1.2;j<d/2-.8;j+=2)if(rand()<.86)box(pane(),x-side*w*.5,y,z+j,.09,1.76,1.34)
  }
  // Rooftop details: HVAC unit, penthouse access door, water tower / antenna
  if(h>6){
   box(silver,x-w*.22,h+.55,z-d*.22,1.3,.8,1.3)
   box(dark,x+w*.2,h+.7,z+d*.2,1.4,1.1,1.4) // stairwell penthouse
   pillar(silver,x+w*.25,h+2.2,z-d*.25,.08,3.8)
   // Glowing rooftop pad ring for landing
   let pad=mesh(S,new T.RingGeometry(.95,1.25,24),glow,x,h+.32,z);pad.rotation.x=-pi/2
  }
 }

 function lamp(x,z){
  obstacles.push([x,z,.51,4])
  pillar(dark,x,2,z,.16,4);pillar(dark,x,.35,z,.38,.7)
  box(dark,x,4,z,.64,.14,.64);box(warm,x,3.69,z,.42,.52,.42)
  if(!renderer.cpu&&useNight&&Math.abs(z)<16){
   let l=new T.PointLight(0xffc483,11,9);l.position.set(x,3.36,z);S.add(l)
   softLight(l,0xffc379,2.6,.32)
  }
 }

 // Outer horizon ring per world
 for(let n=0;n<72;n++){
  let a=n*2.4,r=44+rand()*34,x=r*Math.sin(a),z=r*Math.cos(a),h=6+rand()*26
  if(i===0){
   box(n%2?dark:stone,x,h/2,z,7.5,h,7.5)
   for(let y=2.5;y<h;y+=3.2)box(useNight?warm:silver,x,y,z,7.6,.2,7.6)
  }
  if(i===1){
   pillar(dark,x,h/2,z,6,h);pillar(silver,x,h,z,6.5,1);pillar(glow,x,h-1,z,6.3,.3)
   box(stone,x,h*.6,z,13,.8,3,a)
  }
  if(i===2)prop(1,n%7?stone:glow,x,h*.65,z,5,h,5,a,a)
  if(i===3||i===5){
   pillar(bark,x,h*.44,z,1.6,h)
   for(let k=0;k<4;k++)prop(4,i===5?dark:k%2?leaf:fern,x,h*.45+k*3,z,10-k*1.6,12,10-k*1.6)
  }
  if(i===4)prop(1,stone,x,-4,z,12,h,12,a,.18)
 }

 if(i===0){
  // WORLD 0: EMBER CITY (Spider-Man — realistic buildings, climbable rooftops, real cars & pedestrians)
  avenue(windowed,box,stone,dark,glow)
  const sidewalk=mat(0x3a3f4a,.05),stripe=lit(0xe5e7eb),yellowLine=lit(0xfacc15)
  for(let s of [-1,1]){
   if(!renderer.cpu)for(let n=-33;n<=33;n+=2){
    box(stone,s*6.13,.085,n,.2,.17,1.94)
    box(dark,s*8,.081,n,3.7,.01,.024)
   }
   box(sidewalk,s*9.5,.04,0,6.8,.08,78)
   for(let j=-30;j<=30;j+=4){
    box(yellowLine,s*.18,.008,j,.09,.01,2.4)
    box(stripe,s*5.8,.009,j,.14,.012,3.99)
   }
   for(let j=-4;j<=4;j++)box(stripe,j,.012,s*6,.58,.012,2.25)
   for(let z of [-26,-15,-7,7,15,26])lamp(s*6,z)
   for(let t of [-1,1]){
    for(let [x,z] of [[13,39],[26,32],[39,13],[39,26]])windowed(x*s,z*t,12,14+rand()*24,12,stone,true)
    // Realistic parked cars along the curb
    for(let z of [11,22]){
     for(let offset of [-1,0,1])obstacles.push([7.2*s,z*t+offset,1.3,1.45])
     buildRealCar(7.2*s,z*t,t,[0x334155,0x7f1d1d][z===11?0:1])
    }
   }
  }
  // Real animated vehicles driving along the avenue
  for(let k=0;k<4;k++){
   let lane=k%2?2.4:-2.4,dirZ=k%2?1:-1
   let car=buildRealCar(lane,-30+k*18,dirZ,[0xdc2626,0x2563eb,0xf59e0b,0x059669][k])
   car.dir=dirZ;car.speed=9.5+k*1.4
   trafficCars.push(car)
  }
  // Real animated pedestrians on sidewalks
  for(let k=0;k<8;k++){
   let side=k%2?1:-1
   let ped=buildPedestrian(side*(8.65+rand()*.7),-24+k*7,k<4?1:-1,[0x0d9488,0xe2e8f0,0xbe123c,0x4338ca][k%4])
   pedestrians.push(ped)
  }
 }else if(i===1){
  // WORLD 1: ARC FORGE (Iron Man — aerospace hangar, climbable gantry towers & landing pads)
  for(let k=-2;k<=2;k++){
   let z=k*14
   for(let s of [-1,1]){
    windowed(s*12,z,6,7+Math.abs(k)*2,7,stone,true)
   }
  }
  for(let k=-3;k<=3;k++){
   let z=k*10
   for(let s of [-1,1]){
    obstacles.push([s*9,z,1.39,12])
    box(dark,s*9,6,z,1.4,12,2);box(glow,s*8.26,6,z,.1,10,.21)
    box(silver,s*7,11,z,5,.8,1.5,0)
    if(!renderer.cpu){
     for(let n=0;n<5;n++){
      prop(0,silver,s*8.25,1+n*2,z, .16,2.68,.17,pi/2,n%2?.74:-.74)
      box(silver,s*9,1+n*2,z,1.6,.13,2.13)
     }
     for(let n=0;n<3;n++)box(n===1?glow:dark,s*(4.9+n*.24),.035,z,.11,.055,9.99)
    }
    box(glow,s*3,.016,z,.09,.02,9.8)
    for(let j=0;j<8;j++)box(warm,s*6,.017,z+j*.5,.95,.024,.22,.48)
   }
   box(stone,0,12,z,19,1,2);box(glow,0,11.44,z,8,.12,.46)
  }
  for(let k=0;k<4;k++){
   let drone=group(S,(k-1.5)*9,6+k%2*2,-16+k*10)
   ball(drone,silver,0,0,0,.45,.25,.45);mesh(drone,new T.TorusGeometry(.65,.05,6,18),glow).rotation.x=pi/2
   envAnim.push({o:drone,type:'drone',baseY:drone.position.y,phase:k*1.5})
  }
 }else if(i===2){
  // WORLD 2: MIRROR RIFT (Doctor Strange — Sanctum astral dimension & floating climbable monoliths)
  for(let k of [-14,14])for(let s of [-1,1]){
   towers.push({x:s*14,z:k,height:5,w:5,depth:5})
   box(stone,s*14,2.5,k,5,5,5)
   let pad=mesh(S,new T.RingGeometry(1,1.3,24),glow,s*14,5.05,k);pad.rotation.x=-pi/2
  }
  for(let n=0;n<44;n++){
   let a=n*2.4,r=8+n%7*4
   prop(1,n%8?stone:glow,r*Math.sin(a),4+n%6,r*Math.cos(a),1.4,2+n%4,1.4,a,.35)
  }
  for(let j=0;j<3;j++){
   let a=j*pi*2/3
   for(let k=0;k<3;k++){
    let ring=mesh(S,new T.TorusGeometry(4+k,.048,6,60),k===1?glow:silver,Math.sin(a)*26,4,-Math.cos(a)*26)
    ring.rotation.y=-a
    if(!renderer.cpu&&k===1){
     for(let n=0;n<24;n++){
      const t=pi*n/12
      block(ring,glow,4.76*Math.sin(t),4.76*Math.cos(t),0,.046,n%3?.18:.42,.055).rotation.z=-t
     }
    }
    envAnim.push({o:ring,type:'ring',speed:(k%2?1:-1)*(.4+k*.2)})
   }
  }
 }else if(i===3){
  // WORLD 3: VERDANT CORE (Hulk — Gamma Canyon & bioluminescent redwood forest with rocky mesas)
  for(let k of [-15,15])for(let s of [-1,1]){
   towers.push({x:s*15,z:k,height:4.5,w:6,depth:6})
   box(stone,s*15,2.25,k,6,4.5,6)
  }
  for(let n=0;n<96;n++){
   let a=n*2.4,r=7+rand()*33,x=Math.sin(a)*r,z=-Math.cos(a)*r
   if(Math.cos(a*3)>.48)continue
   obstacles.push([x,z,.92,11])
   pillar(bark,x,5,z,1.2,11)
   for(let k=0;k<6;k++){
    let b=k*1.047
    if(!renderer.cpu){
     prop(3,bark,x+.59*Math.sin(b),.13,z+.59*Math.cos(b),.24,.49,1.1,b,.17)
     prop(3,stone,x+1.4*Math.sin(b),.05,z+1.4*Math.cos(b),.22,.12,.38,b,.1)
    }
    prop(3,k%2?fern:leaf,x+Math.sin(b)*2,9+rand()*5,z+Math.cos(b)*2,3.6,2.4,3.6)
    prop(4,leaf,x+Math.sin(b),.44,z+Math.cos(b),.55,1.6,.55,b,.66)
   }
   if(n%5===0)prop(3,glow,x+.8,.22,z+.6,.25,.32,.25)
  }
  for(let n=0;n<1100;n++){
   let a=n*2.4,r=rand()*34
   if(r>2&&Math.cos(a*3)<.8)for(let j=0;j<(renderer.cpu?1:3);j++)
    prop(4,n%2?leaf:fern,r*Math.sin(a)+j*.044,.08,-r*Math.cos(a),.04,.18+rand()*.29,.036,a+j,.63-j*.51)
  }
 }else if(i===4){
  // WORLD 4: SOLAR CROWN (Thor — Asgardian Bifrost temple, climbable temple terraces & braziers)
  for(let k=0;k<24;k++){
   if(k%8===4)continue
   let a=k*pi/12,x=16*Math.sin(a),z=16*Math.cos(a)
   obstacles.push([x,z,1.31,10])
   pillar(stone,x,5,z,1.45,10)
   if(!renderer.cpu)for(let j=0;j<12;j++){
    let angle=j*pi/6
    pillar(j%3?silver:warm,x+.7*Math.sin(angle),5,z+.7*Math.cos(angle),.092,8.3)
   }
   for(let y of [.45,9.55]){pillar(dark,x,y,z,2.15,.9);pillar(warm,x,y+.11,z,2.21,.12)}
   box(stone,x,10.5,z,4.4,1,2.3,-a)
   if(k%4===0){
    let bx=13*Math.sin(a),bz=13*Math.cos(a)
    pillar(dark,bx,.6,bz,.7,1.2)
    let flame=mesh(S,new T.ConeGeometry(.42,.9,8),lit(0xff922b),bx,1.55,bz)
    envAnim.push({o:flame,type:'flame',phase:k})
   }
  }
  for(let s of [-1,1]){
   towers.push({x:s*24,z:0,height:6,w:6,depth:10})
   box(stone,s*24,3,0,6,6,10)
  }
  for(let r of [5,14,19,30]){
   let ring=mesh(S,new T.RingGeometry(r-.16,r,120),warm,0,.016);ring.rotation.x=-pi/2
  }
 }else{
  // WORLD 5: NEVERMORE (Vesper — climbable gothic mansion & misty courtyard)
  windowed(0,-38,32,14,10,dark,true)
  for(let k=-2;k<=2;k++){
   let x=k*7,h=k===0?22:14
   pillar(stone,x,h/2,-33,5,h);prop(4,dark,x,h+4,-33,6,9,6)
   for(let y=3;y<h;y+=3){
    box(glow,x,y,-30.45,.81,1.9,.24)
    box(dark,x,y,-30.3,.08,2,.1)
    box(dark,x,y+.22,-30.3,.88,.09,.1)
    pillar(dark,x,y-1,-33,5.58,.19)
   }
  }
  for(let s of [-1,1])for(let j=-5;j<=5;j++){
   if(j%2)lamp(s*4,j*6)
   for(let k=0;k<5;k++){
    let x=s*(7+4*k),z=j*5+rand()
    if(Math.cos(3*Math.atan2(x,-z))>.96)continue
    obstacles.push([x,z,.76,1.2])
    box(stone,x,.61,z,.83,1.22,.29);box(dark,x,.16,z,1.2,.32,.68)
    box(silver,x,.9,z,.57,.11,.33);box(silver,x,.82,z,.12,.61,.33)
   }
  }
 }
}

// Buildings and overhead lines share coordinates with collision, rooftop landing, and web-swinging.
const towers=[],hooks=[]
let rooftop=0,climbing=false,ropeLength=0,wallNormal=null

function avenue(windowed,box,stone,dark,glow){
 for(let z of [-18,0,18]){
  const depth=z?11:8,height=z?11:8
  for(let side of [-1,1]){
   let x=side*13
   windowed(x,z,6,height,depth,stone,true)
   box(glow,x,height-.36,z,6.1,.075,depth+.1)
   for(let t of [-1,1])box(dark,x+side*2.9,height/2,z+t*(depth/2-.1),.28,height,.28)
  }
  for(let at of z?[z-3,z+3]:[0]){
   for(let s of [-1,1])box(dark,s*10.35,(height+15)/2,at,.19,15-height,.19)
   box(dark,0,14.9,at,20.9,.085,.085)
   for(let x of [-7,0,7]){
    hooks.push(V(x,14.85,at))
    box(glow,x,14.85,at,.45,.21,.25)
   }
  }
 }
}

function attachLine(){
 if(active){active=0;return}
 const p=avatar.position,forward=V(Math.sin(yaw),0,-Math.cos(yaw))
 let best=Infinity
 target=null
 for(let hook of hooks){
  let delta=hook.clone().sub(p);delta.y=0
  const ahead=delta.dot(forward)
  if(ahead<1||delta.length()>28)continue
  const cost=delta.addScaledVector(forward,-12).lengthSq()
  if(cost<best){best=cost;target={position:hook}}
 }
 if(!target){
  for(let hook of hooks){
   let d=hook.distanceTo(p)
   if(d<30&&d<best){best=d;target={position:hook}}
  }
 }
 if(!target){cast.textContent='No anchor';tone(120);return}
 const dirVec=target.position.clone().sub(p);dirVec.y=0;dirVec.normalize()
 velocity.addScaledVector(dirVec,11).clampLength(0,19)
 vy=Math.max(8,vy);active=1.85;climbing=false
 ropeLength=p.distanceTo(target.position)
 tone(520)
}

// Unified rooftop + wall-climb collision so ANY character can land/walk on building roofs,
// and Spider-Man can wall-climb up any building face!
function resolveBuildings(p,v,d,startY,allowWallClimb){
 const wasClimbing=climbing;climbing=false;rooftop=0
 for(const b of towers){
  const halfW=(b.w||6)/2+.31,halfD=b.depth/2+.31
  const dx=p.x-b.x,dz=p.z-b.z,ax=halfW-Math.abs(dx),az=halfD-Math.abs(dz)
  if(ax<=0||az<=0)continue
  if(startY>=b.height-.08||(!wasClimbing&&p.y>=b.height-.05)){
   rooftop=Math.max(rooftop,b.height)
   continue
  }
  wallNormal=ax<az?V(Math.sign(dx),0,0):V(0,0,Math.sign(dz))
  p.addScaledVector(wallNormal,Math.min(ax,az))
  velocity.addScaledVector(wallNormal,-velocity.dot(wallNormal))
  active=0
  if(allowWallClimb&&v.dot(wallNormal)<-.4){
   climbing=true;vy=5.4;p.y=startY+vy*d
   dir=Math.atan2(wallNormal.x,wallNormal.z)
   if(p.y>=b.height){p.addScaledVector(wallNormal,-.55);rooftop=p.y=b.height;climbing=false;vy=0}
  }
 }
 if(p.y<=rooftop){p.y=rooftop;vy=0}
}

function cityMotion(p,v,d){
 const startY=p.y
 if(active){
  velocity.addScaledVector(v,10*d).clampLength(0,22)
  ropeLength=Math.max(4,ropeLength-11*d)
 }else if(p.y>rooftop+.02&&!climbing){
  velocity.multiplyScalar(Math.exp(-.42*d)).addScaledVector(v,10*d).clampLength(0,22)
 }else velocity.lerp(v.clone().multiplyScalar(keys.shift?11:7.5),1-Math.exp(-13*d))
 vy-=20*d;p.addScaledVector(velocity,d);p.y+=vy*d
 if(active){
  const radial=p.clone().sub(target.position)
  if(radial.length()>ropeLength){
   radial.normalize();p.copy(target.position).addScaledVector(radial,ropeLength)
   const outward=Math.max(0,velocity.dot(radial)+vy*radial.y+(ropeLength>4?11:0))
   velocity.addScaledVector(radial,-outward);velocity.y=0;vy-=outward*radial.y
  }
 }
 resolveBuildings(p,v,d,startY,true)
}

// Broad sky light and narrow highlights for polished surfaces.
function reflectionMap(night){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=256
 const q=canvas.getContext('2d'),sky=q.createLinearGradient(0,0,0,256)
 sky.addColorStop(0,night?'#556892':'#9dcfff')
 sky.addColorStop(.47,night?'#a2b4d2':'#fff0d8')
 sky.addColorStop(.54,night?'#262430':'#79726b')
 sky.addColorStop(1,'#14161d')
 q.fillStyle=sky;q.fillRect(0,0,512,256)
 for(let x of [36,46,173,324,341,444]){
  q.fillStyle=x<100?'#ffe1b8':'#f3ffff';q.fillRect(x,46,x%2?30:7,84)
 }
 const tex=new T.CanvasTexture(canvas)
 tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace
 return tex
}
function softLight(parent,color,radius,y){
 if(renderer.cpu)return
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const q=canvas.getContext('2d'),gradient=q.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'#ffffffcc');gradient.addColorStop(.32,'#ffffff45');gradient.addColorStop(1,'#ffffff00')
 q.fillStyle=gradient;q.fillRect(0,0,64,64)
 const light=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),color,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 light.position.y=y;light.scale.setScalar(radius);parent.add(light)
}
