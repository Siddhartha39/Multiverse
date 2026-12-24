let trafficCars=[],pedestrians=[],envAnim=[],destructibles=[],stations=[],trafficLights=[],portalGate=null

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
  backdrop(useNight)
  // A seamless layer of high cloud above the panorama, lit from the horizon.
  const vapour=document.createElement('canvas');vapour.width=1024;vapour.height=256
  const sky=vapour.getContext('2d')
  for(let n=0;n<75;n++){
   const x=n*391%1024,y=87+Math.sin(n*1.47)*54+26*Math.cos(n*.81)
   const r=42+22*Math.cos(n*2.41)
   for(const shift of [-1024,0,1024]){
    if(x+shift<-r*2||x+shift>1024+r*2)continue
    sky.save();sky.translate(x+shift,y);sky.scale(1.85,.43)
    const g=sky.createRadialGradient(0,0,0,0,0,r)
    g.addColorStop(0,useNight?'#a6c9f523':i===4?'#42496768':'#fff8e84a')
    g.addColorStop(1,'#ffffff00');sky.fillStyle=g;sky.fillRect(-r,-r,r*2,r*2);sky.restore()
   }
  }
  const clouds=new T.CanvasTexture(vapour);clouds.colorSpace=T.SRGBColorSpace
  const band=mesh(S,new T.CylinderGeometry(96,96,96,64,1,true),new T.MeshBasicMaterial({map:clouds,transparent:true,depthWrite:false,side:T.BackSide,fog:false}),0,46,0)
  band.renderOrder=-6
  envAnim.push({type:'clouds',o:band})
  const skyTex=new T.CanvasTexture(c);skyTex.colorSpace=T.SRGBColorSpace
  mesh(S,new T.SphereGeometry(140,24,16),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}))
  const orbCol=useNight?0xeef6ff:0xfff1c9
  const orb=mesh(S,new T.SphereGeometry(4.2,16,16),new T.MeshBasicMaterial({color:orbCol,fog:false}),38,52,-62)
  orb.material.opacity=.92;orb.material.transparent=true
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
 S.fog=new T.FogExp2(fogCol,[.014,.019,.019,.024,.016,.026][i])
 return useNight
}

function buildRealCar(x,z,dirZ,colHex,parked=false){
 const car=group(S,x,0,z)
 const paint=new T.MeshStandardMaterial({color:colHex,metalness:.75,roughness:.22})
 const glass=new T.MeshStandardMaterial({color:0x0f172a,metalness:.9,roughness:.08})
 const tireMat=new T.MeshStandardMaterial({color:0x14161a,metalness:.05,roughness:.88})
 const rimMat=new T.MeshStandardMaterial({color:0xd1d5db,metalness:.85,roughness:.2})
 const bumperMat=new T.MeshStandardMaterial({color:0x1f2937,metalness:.3,roughness:.5})

 // Tapered longitudinal sections give the hood and roof independent curvature.
 car.rotation.y=dirZ<0?pi:0
 function shell(material,sections){
  const vertices=[],indices=[],n=16
  sections.forEach(([z,width,base,top],j)=>{
   for(let k=0;k<n;k++){
    const angle=k*2*pi/n
    const rounded=v=>Math.sign(v)*Math.pow(Math.abs(v),.51)
    const t=(1+rounded(Math.sin(angle)))/2
    vertices.push(width*rounded(Math.cos(angle)),base+(top-base)*t,z)
    if(j){
     const a=(j-1)*n+k,b=(j-1)*n+(k+1)%n
     indices.push(a,b,a+n,b,b+n,a+n)
    }
   }
  })
  const end=vertices.length/3-n
  for(let k=1;k<n-1;k++)indices.push(0,k+1,k,end,end+k,end+k+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices);g.computeVertexNormals()
  const panel=mesh(car,g,material)
  panel.castShadow=panel.receiveShadow=true
 }
 shell(paint,[[-2.14,.72,.27,.72],[-1.93,.93,.19,.83],[-1.42,.96,.16,.87],[0,.94,.16,.84],[1.28,.97,.16,.78],[1.98,.91,.2,.65],[2.14,.71,.26,.58]])
 shell(glass,[[-1.67,.78,.69,.82],[-.89,.73,.7,1.29],[-.55,.72,.7,1.34],[.35,.71,.7,1.31],[1.21,.79,.67,.77]])
 shell(paint,[[-1.04,.57,1.18,1.23],[-.74,.66,1.255,1.36],[.23,.65,1.25,1.35],[.48,.56,1.22,1.27]])
 block(car,bumperMat,0,.37,2.135,1.02,.15,.034)
 block(car,bumperMat,0,.3,-2.13,1.46,.12,.05)
 for(const s of [-1,1]){
  block(car,bumperMat,s*.721,1.03,-.24,.04,.53,.105)
  ball(car,paint,s*.87,.92,.67,.145,.06,.09)
  ball(car,lit(parked?0x94a3b8:0xfffbeb),s*.644,.534,2.064,.229,.045,.073).rotation.y=s*.38
  ball(car,lit(parked?0x7f1d1d:0xef4444),s*.647,.648,-2.072,.236,.052,.08).rotation.y=-s*.37
 }
 const wheels=[]
 for(let sx of [-1,1])for(let sz of [-1.28,1.28]){
  let wGroup=group(car,sx*.88,.32,sz)
  mesh(wGroup,new T.CylinderGeometry(.32,.32,.24,24),tireMat).rotation.z=pi/2
  mesh(wGroup,new T.CylinderGeometry(.2,.2,.25,20),rimMat).rotation.z=pi/2
  mesh(wGroup,new T.CylinderGeometry(.145,.145,.26,12),bumperMat).rotation.z=pi/2
  wheels.push(wGroup)
 }
 if(!renderer.cpu){batchRigidParts(car,true);wheels.length=0}
 return {mesh:car,wheels}
}

function buildPedestrian(x,z,dirZ,coatHex){
 const ped=group(S,x,0,z)
 const coat=mat(coatHex,.1),pants=mat(0x1e293b,.1),skin=mat(0xd9a88a,.05),hair=mat(0x1f1a17,.1)
 if(dirZ<0)ped.rotation.y=pi
 ball(ped,coat,0,1.027,0,.226,.334,.15)
 ball(ped,skin,0,1.44,0,.12,.14,.12)
 ball(ped,hair,0,1.49,.02,.125,.1,.125)
 const limbs=[]
 for(let s of [-1,1]){
  let leg=group(ped,s*.1,.76,0)
  mesh(leg,new T.CylinderGeometry(.086,.055,.69,9),pants,0,-.34,0)
  block(leg,mat(0x111827,.2),0,-.72,-.04,.13,.1,.22)
  let arm=group(ped,s*.24,1.24,0)
  ball(arm,coat,0,-.218,0,.07,.287,.078)
  ball(arm,skin,0,-.5,0,.045,.05,.045)
  limbs.push(leg,arm)
 }
 if(!renderer.cpu){
  for(const limb of limbs)batchRigidParts(limb)
  for(const limb of limbs)ped.remove(limb)
  batchRigidParts(ped)
  ped.add(...limbs)
 }
 ped.traverse(o=>{if(o.isMesh)o.castShadow=gfxQuality==='high'})
 return {mesh:ped,limbs,dir:dirZ,speed:1.5+rand()*.7,phase:rand()*6}
}

function addStation(x,y,z,title,subtitle,bodyHtml,glow){
 const st=group(S,x,y,z)
 mesh(st,new T.CylinderGeometry(1.3,1.5,.16,20),mat(0x1e293b,.6))
 let ring=mesh(st,new T.TorusGeometry(1.35,.06,8,28),glow,0,.1,0);ring.rotation.x=pi/2
 let holo=mesh(st,new T.OctahedronGeometry(.45),glow,0,1.4,0)
 envAnim.push({o:holo,type:'holo',baseY:1.4,phase:x+z})
 stations.push({x,y,z,title,subtitle,bodyHtml})
}

function buildPortalGate(x,z,nextWorldIdx){
 portalGate=makePortal(x,z,0,nextWorldIdx,2.21,false)
}

function makeWorldTex(size,rep,draw){
 if(renderer.cpu)return null
 const c=document.createElement('canvas');c.width=c.height=size
 draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);return t
}

function landscape(prop,stone,dark,glow){
 trafficCars=[];pedestrians=[];envAnim=[];destructibles=[];stations=[];trafficLights=[]
 towers=[];hooks=[];portalGate=null
 rooftop=0;climbing=false;wallNormal=null

 let seed=7381+i
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const useNight=buildSky()
 S.userData.night=useNight
 keyLight.color.set(useNight?0xd2e0ff:0xffe8ca)
 keyLight.intensity=useNight?1.52:2.25
 const warm=lit(useNight?0xffd58e:0xffe9c2),silver=mat(0x8e99a6,.65),bark=mat(0x4a3525,.05),leaf=mat(0x2f5a33,.05),fern=mat(0x5b8a42,.05)
 bark.roughness=.92;leaf.roughness=.85;fern.roughness=.82

 // Realistic PBR Wall, Stone, Trim, Bark & Window Textures (replaces flat cartoon walls)
 if(!renderer.cpu){
  const wallTex=makeWorldTex(256,3,(q,sz)=>{
   if(i===0){
    // Manhattan running-bond brick & weathered mortar
    q.fillStyle='#5c3a31';q.fillRect(0,0,sz,sz)
    for(let row=0;row<16;row++){
     let y=row*16,off=(row%2)*16
     for(let col=-1;col<9;col++){
      let v=Math.floor(rand()*26)-13
      q.fillStyle=`rgb(${94+v},${54+Math.floor(v*.6)},${46+Math.floor(v*.5)})`
      q.fillRect(col*32+off+1,y+1,30,14)
     }
    }
    for(let k=0;k<4000;k++){q.fillStyle=rand()<.5?'#00000022':'#ffffff14';q.fillRect(rand()*sz,rand()*sz,2,2)}
   }else if(i===1){
    // Industrial titanium/concrete bunker panels with seams & rivets
    q.fillStyle='#4b5968';q.fillRect(0,0,sz,sz)
    q.strokeStyle='#1f2937';q.lineWidth=3
    for(let x=0;x<sz;x+=64)for(let y=0;y<sz;y+=64){
     q.strokeRect(x,y,64,64)
     q.fillStyle='#94a3b8';q.fillRect(x+5,y+5,3,3);q.fillRect(x+56,y+5,3,3);q.fillRect(x+5,y+56,3,3);q.fillRect(x+56,y+56,3,3)
    }
    for(let k=0;k<3000;k++){q.fillStyle='#0000001c';q.fillRect(rand()*sz,rand()*sz,3,2)}
   }else if(i===4){
    // Asgardian veined marble blocks
    q.fillStyle='#d6c39c';q.fillRect(0,0,sz,sz)
    q.strokeStyle='#b89e6e44';q.lineWidth=2
    for(let k=0;k<18;k++){q.beginPath();q.moveTo(rand()*sz,rand()*sz);q.bezierCurveTo(rand()*sz,rand()*sz,rand()*sz,rand()*sz,rand()*sz,rand()*sz);q.stroke()}
    q.strokeStyle='#8c734b';q.lineWidth=2
    for(let y=0;y<sz;y+=64){q.beginPath();q.moveTo(0,y);q.lineTo(sz,y);q.stroke()}
   }else{
    // Chiseled Gothic Mansion / Ashlar Stone Masonry (Nevermore / Mirror / Sakaar)
    q.fillStyle=i===5?'#292433':i===2?'#362b4d':'#3f4a3c';q.fillRect(0,0,sz,sz)
    for(let row=0;row<8;row++){
     let y=row*32,off=(row%2)*32
     for(let col=-1;col<5;col++){
      let v=Math.floor(rand()*20)-10
      let base=i===5?[48,42,58]:i===2?[60,48,84]:[68,78,64]
      q.fillStyle=`rgb(${base[0]+v},${base[1]+v},${base[2]+v})`
      q.fillRect(col*64+off+2,y+2,60,28)
     }
    }
    for(let k=0;k<4500;k++){q.fillStyle=rand()<.5?'#00000028':'#ffffff12';q.fillRect(rand()*sz,rand()*sz,2,2)}
   }
  })
  stone.color.setHex(0xffffff)
  stone.map=stone.bumpMap=wallTex
  stone.bumpScale=[.045,.035,.04,.055,.025,.055][i]
  stone.roughness=[.86,.46,.32,.9,.36,.88][i]
  stone.metalness=[.08,.45,.48,.1,.18,.12][i]

  const darkTex=makeWorldTex(128,2,(q,sz)=>{
   q.fillStyle='#1c212b';q.fillRect(0,0,sz,sz)
   for(let k=0;k<1800;k++){q.fillStyle=rand()<.5?'#0000002a':'#ffffff12';q.fillRect(rand()*sz,rand()*sz,2,2)}
  })
  dark.color.setHex(0x9aa2b6);dark.map=dark.bumpMap=darkTex;dark.bumpScale=.022;dark.roughness=.58

  const barkTex=makeWorldTex(128,2,(q,sz)=>{
   q.fillStyle='#4a3525';q.fillRect(0,0,sz,sz)
   for(let x=0;x<sz;x+=6){q.fillStyle=rand()<.5?'#2e1f14':'#5e4532';q.fillRect(x,0,3,sz)}
  })
  bark.color.setHex(0xeae1d7);bark.map=bark.bumpMap=barkTex;bark.bumpScale=.06
 }

 const winTex=makeWorldTex(64,1,(q,sz)=>{
  q.fillStyle='#0f172a';q.fillRect(0,0,sz,sz)
  const g=q.createLinearGradient(0,0,0,sz)
  if(useNight){g.addColorStop(0,'#ffd89b');g.addColorStop(1,'#b4692c')}
  else{g.addColorStop(0,'#93c5fd');g.addColorStop(1,'#334155')}
  q.fillStyle=g;q.fillRect(4,4,sz-8,sz-8)
  q.fillStyle='#161924bb';q.fillRect(5,46,19,14);q.fillRect(36,40,13,19);q.fillRect(0,55,64,9)
  q.fillStyle='#0f172a';q.fillRect(sz/2-2,0,4,sz);q.fillRect(0,sz/2-2,sz,4)
 })
 const realWin=winTex?new T.MeshStandardMaterial({map:winTex,emissive:useNight?0xffaa44:0x000000,emissiveMap:useNight?winTex:null,emissiveIntensity:useNight?.75:0,roughness:.15,metalness:.75}):(useNight?warm:mat(0x7ca2c4,.8))
 const rim=new T.DirectionalLight(worlds[i][3],useNight?2.8:1.8)
 rim.position.set(-10,12,-14);S.add(rim)

 const floorColors=[0x22262e,0x2b3440,0x3c2e5c,0x3d4d2f,0xcab08b,0x2a2233]
 const floor=mat(floorColors[i],i===2?.62:i===1?.4:.1)
 ground=mesh(S,new T.PlaneGeometry(130,130),floor);ground.rotation.x=-pi/2
 if(!renderer.cpu){
  const map=document.createElement('canvas');map.width=map.height=512
  const q=map.getContext('2d')
  q.fillStyle='#cfcfcf';q.fillRect(0,0,512,512)
  for(let j=0;j<42000;j++){
   q.fillStyle=rand()<.5?'#0000001e':'#ffffff1e'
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
  floor.map=floor.bumpMap=tex;floor.bumpScale=.028;floor.roughness=[.68,.32,.16,.95,.48,.42][i]
 }

 const box=(m,x,y,z,w,h,d,r=0)=>prop(0,m,x,y,z,w,h,d,r)
 const pillar=(m,x,y,z,w,h)=>prop(2,m,x,y,z,w,h,w)

 function windowed(x,z,w,h,d,m,registerRoof=false){
  if(registerRoof)towers.push({x,z,height:h+.3,w,depth:d})
  box(m,x,h/2,z,w,h,d)
  box(dark,x,h+.15,z,w+.28,.3,d+.28)
  let face=Math.sign(z)||1,side=Math.sign(x)||1
  const winMat=realWin
  if(!renderer.cpu){
   box(winMat,x-side*w*.5,1.31,z,.115,2.13,d*.85)
   box(warm,x-side*(w*.5+.14),2.45,z,.05,.072,d*.87)
   for(let b=-d/2;b<=d/2;b+=2)box(dark,x-side*w*.5,h/2,z+b,.2,h,.088)
  }
  box(dark,x,2.6,z,w+.32,.24,d+.32)
  box(winMat,x,1.3,z-face*d*.5,w*.72,2.1,.12)
  for(let y=3.6;y<h-1;y+=3.1){
   box(dark,x,y-1.2,z,w+.24,.2,d+.24)
   for(let j=-w/2+1.2;j<w/2-.8;j+=2)if(rand()<.68)box(winMat,x+j,y,z-face*d*.5,1.34,1.76,.09)
   for(let j=-d/2+1.2;j<d/2-.8;j+=2)if(rand()<.68)box(winMat,x-side*w*.5,y,z+j,.09,1.76,1.34)
  }
  if(h>6){
   box(silver,x-w*.22,h+.55,z-d*.22,1.3,.8,1.3)
   box(dark,x+w*.2,h+.7,z+d*.2,1.4,1.1,1.4)
   pillar(silver,x+w*.25,h+2.2,z-d*.25,.08,3.8)
  }
 }

 function lamp(x,z){
  obstacles.push([x,z,.51,4])
  pillar(dark,x,2,z,.16,4);pillar(dark,x,.35,z,.38,.7)
  box(dark,x,4,z,.64,.14,.64);box(warm,x,3.69,z,.42,.52,.42)
  if(!renderer.cpu&&useNight&&gfxQuality==='high'&&Math.abs(z)<10){
   let l=new T.PointLight(0xffc483,6.5,9);l.position.set(x,3.36,z);S.add(l)
  }
 }

 // Outer horizon ring per world
 for(let n=0;n<72;n++){
  let a=n*2.4,r=44+rand()*34,x=r*Math.sin(a),z=r*Math.cos(a),h=6+rand()*26
  if(i===0){
   if(Math.abs(x)<36&&Math.abs(z)<69)z=Math.sign(z)*74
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
   for(let k=0;k<7;k++){
    let radius=6-k*.64
    prop(4,i===5?dark:k%2?leaf:fern,x,h*.38+k*h*.105,z,radius*1.6,h*.46,radius*1.6,a+k,.08*Math.sin(a))
   }
  }
  if(i===4)prop(1,stone,x,-4,z,12,h,12,a,.18)
 }

 // Dimensional Multiverse Portal at north edge of each world
 buildPortalGate(0,-29,(i+1)%6)

 if(i===0){
  // WORLD 0: SPIDER-MAN — EMBER CITY (About Me)
  avenue(windowed,box,stone,dark,glow)
  const sidewalk=mat(0x3a3f4a,.05),stripe=lit(0xe5e7eb),yellowLine=lit(0xfacc15)
  for(let s of [-1,1]){
   box(sidewalk,s*9.5,.04,0,6.8,.08,128)
   for(let j=-62;j<=62;j+=4){
    box(yellowLine,s*.18,.008,j,.09,.01,2.4)
    box(stripe,s*5.8,.009,j,.14,.012,3.99)
   }
   for(let j=-4;j<=4;j++)box(stripe,j,.012,s*6,.58,.012,2.25)
   for(let z of [-26,-15,-7,7,15,26])lamp(s*6,z)
   // Animated Traffic Lights at intersections
   for(let z of [-8,8]){
    pillar(dark,s*5.8,2.2,z,.14,4.4)
    box(dark,s*5.2,4.3,z,1.4,.5,.22)
    let rL=mesh(S,new T.SphereGeometry(.12,8,8),lit(0xef4444),s*4.8,4.3,z)
    let gL=mesh(S,new T.SphereGeometry(.12,8,8),lit(0x22c55e),s*5.4,4.3,z)
    trafficLights.push({r:rL,g:gL,phase:z>0?0:pi})
   }
   for(let t of [-1,1]){
    for(let [x,z] of [[26,32],[39,13],[39,26]])windowed(x*s,z*t,12,14+rand()*24,12,stone,true)
    for(let z of [11,22]){
     for(let offset of [-1,0,1])obstacles.push([7.2*s,z*t+offset,1.3,1.45])
     buildRealCar(7.2*s,z*t,t,[0x334155,0x7f1d1d][z===11?0:1],true)
    }
   }
  }
  for(let k=0;k<4;k++){
   let lane=k%2?2.4:-2.4,dirZ=k%2?1:-1
   let car=buildRealCar(lane,-30+k*18,dirZ,[0xdc2626,0x2563eb,0xf59e0b,0x059669][k],false)
   car.dir=dirZ;car.speed=9.5+k*1.4;trafficCars.push(car)
  }
  for(let k=0;k<8;k++){
   let side=k%2?1:-1
   pedestrians.push(buildPedestrian(side*(6.5+rand()*1.4),-24+k*7,k<4?1:-1,[0x0d9488,0xe2e8f0,0xbe123c,0x4338ca][k%4]))
  }
  // Rooftop Bio Destination on East Tower
  addStation(13,8.32,0,'About Me · Siddhartha Singh','Ember City Rooftop','<h2>Siddhartha Singh</h2><p>Prefinal-year Computer Science student at PSIT Kanpur (graduating 2028). I build interactive web applications, 3D experiences, and AI-powered security tools that help people spot online threats.</p><a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/">GitHub ↗</a>',glow)
 }else if(i===1){
  // WORLD 1: IRON MAN — ARC FORGE (Projects · Urban Battleground)
  for(let k=-2;k<=2;k++){
   let z=k*14
   for(let s of [-1,1]){
    windowed(s*13,z,6,7+Math.abs(k)*2,7,stone,true)
    // Damaged battle debris & alien energy pylons
    if(k!==0){
     box(dark,s*8.5,.5,z+3,2.2,1,1.6,.4)
     prop(1,glow,s*7,2.2,z-3,.8,3.6,.8,k,.25)
    }
   }
  }
  // Beyond the flight corridor, illuminated office towers and roof equipment.
  const glass=mat(useNight?0x15263e:0x62849d,.58),blue=lit(useNight?0x78b8dd:0x9bb4bd)
  const beacon=lit(0xff5235)
  for(let k=0;k<32;k++){
   const a=k*pi/16,r=40+rand()*6,x=Math.sin(a)*r,z=Math.cos(a)*r
   const h=13+rand()*29
   box(glass,x,h/2,z,6.8,h,6,a)
   box(silver,x,h+.22,z,6.96,.44,6.15,a)
   box(stone,x,h+1,z,3,1.85,3,a)
   if(k%3===0){pillar(silver,x,h+4,z,.14,6);box(beacon,x,h+7,z,.24,.24,.24)}
   for(let y=2;y<h-1;y+=2.2){
    for(let j=-2;j<=2;j++){
     const dx=j*1.2*Math.cos(a)-3.03*Math.sin(a),dz=-j*1.2*Math.sin(a)-3.03*Math.cos(a)
     box(rand()<.42?dark:rand()<.33?warm:blue,x+dx,y,z+dz,1.02,.78,.09,a)
    }
   }
  }
  // Abandoned damaged vehicles
  buildRealCar(-5,-10,1,0x475569,true)
  buildRealCar(5,12,-1,0x7f1d1d,true)
  for(let k=-3;k<=3;k++){
   let z=k*10
   for(let s of [-1,1]){
    obstacles.push([s*9,z,1.39,12])
    box(dark,s*9,6,z,1.4,12,2);box(glow,s*8.26,6,z,.1,10,.21)
    box(silver,s*7,11,z,5,.8,1.5,0)
   }
   for(let s of [-1,1]){
    for(let n=0;n<5;n++){
     box(silver,s*9,1+n*2,z,1.55,.12,2.15)
     prop(0,silver,s*8.19,1+n*2,z,.14,2.64,.14,pi/2,n%2?.74:-.74)
    }
    box(glow,s*3,.012,z,.065,.015,9.88)
    for(let n=0;n<9;n++)box(warm,s*4.9,.014,z+n*.48,.74,.02,.12,.5)
   }
   // Open central air lane, with cantilevered gantries on each side.
   for(const side of [-1,1]){
    box(stone,side*7,12,z,5,1,2);box(glow,side*7,11.44,z,4,.12,.46)
   }
  }
  for(let k=0;k<5;k++){
   let drone=group(S,(k-2)*8,6+k%2*2.5,-16+k*9)
   ball(drone,silver,0,0,0,.45,.25,.45);mesh(drone,new T.TorusGeometry(.65,.05,6,18),glow).rotation.x=pi/2
   envAnim.push({o:drone,type:'drone',baseY:drone.position.y,phase:k*1.5})
  }
  // 3 Aerospace Hologram Project Stations
  addStation(-6,0,-6,'CyberGuard AI','AI Threat Screening','<h2>CyberGuard AI</h2><p>Screens suspicious links, QR codes, and APKs and explains its risk scores with AI-driven threat analysis.</p><p><b>Stack:</b> Python · FastAPI · React · AI Evaluation</p><a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/Cyberguard-AI">GitHub Repo ↗</a>',glow)
  addStation(6,0,-6,'Nevermore 3D','Interactive 3D Mansion','<h2>Nevermore 3D Portfolio</h2><p>An interactive 3D mystery mansion where visitors search rooms for clues, restore power, and trace a pattern lock.</p><p><b>Stack:</b> Three.js · WebGL · JavaScript</p><a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/portfolio-nevermore">GitHub Repo ↗</a>',glow)
  addStation(0,0,10,'BuildForge Collab','Real-Time Tools','<h2>BuildForge Collaboration</h2><p>Placed 2nd at BuildForge with real-time collaborative developer tools and low-latency sync.</p><p><b>Stack:</b> TypeScript · Node.js · WebSockets</p><a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/">View Profile ↗</a>',glow)
 }else if(i===2){
  // WORLD 2: DOCTOR STRANGE — MIRROR RIFT (Skills · Mirror Dimension)
  for(let k of [-14,14])for(let s of [-1,1]){
   towers.push({x:s*14,z:k,height:5,w:5,depth:5})
   box(stone,s*14,2.5,k,5,5,5)
   let pad=mesh(S,new T.RingGeometry(1,1.3,24),glow,s*14,5.05,k);pad.rotation.x=-pi/2
  }
  // Floating rotated Mirror Dimension buildings
  for(let n=0;n<44;n++){
   let a=n*2.4,r=9+n%7*4
   prop(n%3?1:0,n%8?stone:glow,r*Math.sin(a),5+n%7,r*Math.cos(a),1.8,2.5+n%4,1.8,a,.38)
  }
  for(let j=0;j<3;j++){
   let a=j*pi*2/3
   for(let k=0;k<3;k++){
    let ring=mesh(S,new T.TorusGeometry(4+k,.055,6,60),k===1?glow:silver,Math.sin(a)*26,4,-Math.cos(a)*26)
    ring.rotation.y=-a;envAnim.push({o:ring,type:'ring',speed:(k%2?1:-1)*(.45+k*.22)})
   }
  }
  // 3 Interactive Magical Skill Artifacts
  addStation(-8,0,-8,'Frontend Craft','React · TypeScript · Three.js','<h2>Frontend & 3D Graphics</h2><p>Building responsive, interactive web interfaces and real-time 3D WebGL experiences using React, TypeScript, Three.js, and modern CSS.</p>',glow)
  addStation(8,0,-8,'Backend & APIs','Python · FastAPI · Node.js','<h2>Backend Systems</h2><p>Designing fast, scalable REST and real-time APIs with Python, FastAPI, and Node.js.</p>',glow)
  addStation(0,0,10,'Data & AI Security','SQL · MongoDB · AI Eval','<h2>Storage & AI Security</h2><p>Managing relational and document databases (SQL, MongoDB) alongside AI coding-agent evaluation and phishing detection.</p>',glow)
 }else if(i===3){
  // WORLD 3: HULK — VERDANT CORE (Experience · Sakaar Arena + Alien Wilderness)
  // Worn radial scoring, tiered stands and floodlights around the pit.
  const chalk=mat(0xd1ad74,.14),oxide=mat(0x77342b,.31)
  for(const r of [4.6,4.77,11.7,12.1,20.2]){
   const ring=mesh(S,new T.RingGeometry(r,r+.09,120),chalk,0,.024,0)
   ring.rotation.x=-pi/2;ring.receiveShadow=true
  }
  for(let j=0;j<96;j++){
   const a=j*pi/48
   box(j%4?oxide:chalk,Math.sin(a)*11.25,.022,Math.cos(a)*11.25,.12,.02,j%4?.42:1.14,a)
   if(j%4===0){
    if(j===48)continue
    for(let tier=0;tier<5;tier++){
     const r=29+tier*1.45
     box(tier%2?oxide:dark,Math.sin(a)*r,6.6+tier*1.02,Math.cos(a)*r,r*.265,1.4,1.7,a)
    }
    if(j%12===0){
     const x=Math.sin(a)*28,z=Math.cos(a)*28
     pillar(dark,x,7,z,.39,14)
     box(oxide,x,14,z,5.6,2,.75,a)
     for(let m=-2;m<=2;m++)for(const dy of [-.4,.4]){
      box(warm,x+m*Math.cos(a)-.45*Math.sin(a),14+dy,z-m*Math.sin(a)-.45*Math.cos(a),.78,.57,.14,a)
     }
    }
   }
  }
  // Sakaar Gladiator Arena Perimeter Walls
  for(let k=0;k<18;k++){
   if(k===9)continue
   let a=k*pi/9,x=27*Math.sin(a),z=27*Math.cos(a)
   box(stone,x,3.5,z,5.5,7,2.2,a)
   box(glow,x,7.1,z,5.6,.2,2.3,a)
  }
  for(let k of [-15,15])for(let s of [-1,1]){
   towers.push({x:s*15,z:k,height:4.5,w:6,depth:6})
   box(stone,s*15,2.25,k,6,4.5,6)
  }
  // Destructible Gamma Rocks (shatter on Hulk's Gamma Smash!)
  for(let k=0;k<12;k++){
   let a=k*pi/6,r=8+k%3*4,rx=r*Math.sin(a),rz=r*Math.cos(a)
   let rock=mesh(S,new T.DodecahedronGeometry(1.05,0),mat(0x4b5563,.15),rx,.9,rz)
   rock.userData={alive:true,vy:0,vx:0,vz:0}
   destructibles.push(rock)
  }
  for(let n=0;n<72;n++){
   let a=n*2.4,r=18+rand()*18,x=Math.sin(a)*r,z=-Math.cos(a)*r
   if(Math.cos(a*3)>.48)continue
   obstacles.push([x,z,.92,11])
   pillar(bark,x,5,z,1.2,11)
   for(let b=0;b<6;b++){
    let theta=b*1.047+a
    prop(2,bark,x+Math.cos(theta),8+rand(),z-Math.sin(theta),.39,4,.39,theta,-.66)
   }
   for(let k=0;k<5;k++){
    let b=k*1.25
    const cx=x+Math.sin(b)*2,cy=10+rand()*3,cz=z+Math.cos(b)*2
    prop(3,leaf,cx,cy,cz,2.6,1.55,2.5,b)
    if(!renderer.cpu)for(let l=0;l<(gfxQuality==='high'?11:5);l++){
     const theta=l*2.4,dy=rand()*2-1
     prop(3,dy>.42?fern:leaf,cx+Math.cos(theta)*2.3,cy+dy,cz+Math.sin(theta)*2.3,1+rand(),.55+rand()*.5,1.4,theta,dy*.6)
    }
   }
   if(n%4===0)prop(3,glow,x+.8,.25,z+.6,.28,.35,.28)
  }
  if(!renderer.cpu){
   const blades=[]
   for(let j=0;j<1150;j++){
    const a=rand()*2*pi,r=4+rand()*21,x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.abs(x)<2||Math.abs(z)<1.5)continue
    for(let k=0;k<18;k++){
     const bx=x+rand()-.5,bz=z+rand()-.5
     blades.push(bx-.025,0,bz,bx+.025,0,bz,bx+rand()*.22-.11,.1+rand()*.38,bz+rand()*.21)
    }
   }
   const grass=new T.BufferGeometry()
   grass.setAttribute('position',new T.Float32BufferAttribute(blades,3));grass.computeVertexNormals()
   mesh(S,grass,new T.MeshStandardMaterial({color:0x608336,side:T.DoubleSide,roughness:1})).receiveShadow=true
  }
  // 3 Gladiator Experience Monuments
  addStation(-7,0,-6,'Handshake AI','AI Coding Agent Evaluator','<h2>Handshake AI</h2><p>Evaluating AI coding agents for correctness, architecture, and real-world software engineering quality.</p>',glow)
  addStation(7,0,-6,'Ignitia 2K27','Technical Operations Lead','<h2>Ignitia 2K27 · PSIT Kanpur</h2><p>Leading technical operations, platform engineering, and event tech infrastructure at PSIT Kanpur.</p>',glow)
  addStation(0,0,10,'Build with Bharat 2.0','NIT Delhi Semifinalist','<h2>Team Zeyotech · NIT Delhi</h2><p>Reached the semifinals of Build with Bharat 2.0 at NIT Delhi with CyberGuard AI.</p>',glow)
 }else if(i===4){
  // WORLD 4: THOR — SOLAR CROWN (Contact · Asgardian Celestial Kingdom)
  // Rainbow Cosmic Bifrost Bridge leading to Throne Room
  const bridge=mat(0x6888aa,.52)
  if(!renderer.cpu){
   const prism=makeWorldTex(512,1,(q,size)=>{
    const grad=q.createLinearGradient(0,0,size,0)
    const colors=['#2a1a25','#bc392a','#e8ad43','#378874','#28aacc','#2855a4','#87418d','#241731']
    colors.forEach((color,k)=>grad.addColorStop(k/7,color))
    q.fillStyle=grad;q.fillRect(0,0,size,size)
    for(let j=0;j<3300;j++){
     q.fillStyle=rand()<.55?'#0c183452':'#fffdda47'
     q.fillRect(rand()*size,rand()*size,rand()*2,2+rand()*155)
    }
    q.strokeStyle='#ffebad88'
    for(let k=0;k<size;k+=64)q.strokeRect(0,k,size,64)
   })
   prism.repeat.y=6
   bridge.color.setHex(0xffffff);bridge.map=bridge.bumpMap=bridge.emissiveMap=prism
   bridge.emissive.setHex(0xffffff);bridge.emissiveIntensity=.21;bridge.roughness=.25;bridge.bumpScale=.018
  }
  const span=mesh(S,new T.PlaneGeometry(4.2,38),bridge,0,.024,-6)
  span.rotation.x=-pi/2;span.receiveShadow=true
  const gold=mat(0xd7a84e,.77)
  for(let side of [-1,1]){
   box(gold,side*2.16,.025,-6,.14,.05,38)
   box(dark,side*2.29,.025,-6,.1,.045,38)
   for(let j=-24;j<13;j+=1.5)box(gold,side*2.42,.033,j,.22,.04,.22,.785)
  }
  // Cascading Waterfalls flanking the Golden Palace
  const water=makeWorldTex(256,1,(q,n)=>{
   q.fillStyle='#346a86';q.fillRect(0,0,n,n)
   for(let j=0;j<1500;j++){
    q.fillStyle=rand()<.5?'#c6f5ff55':'#124c6422'
    q.fillRect(rand()*n,rand()*n,1+rand()*4,16+rand()*84)
   }
  })
  for(let s of [-1,1]){
   let wf=mesh(S,new T.PlaneGeometry(4.5,14),new T.MeshBasicMaterial({map:water,color:0xbdefff,transparent:true,opacity:.6,side:T.DoubleSide}),s*14,7,-22)
   envAnim.push({o:wf,type:'waterfall',phase:s})
  }
  for(let k=0;k<24;k++){
   if(k%8===4)continue
   let a=k*pi/12,x=16*Math.sin(a),z=16*Math.cos(a)
   obstacles.push([x,z,1.31,10])
   pillar(stone,x,5,z,1.45,10)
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
  // Throne Room Contact Pad
  addStation(0,0,10,'Asgard Throne · Contact','Email · GitHub · LinkedIn','<h2>Connect with Siddhartha</h2><p>Ready to collaborate on web apps, 3D experiences, or AI security tools.</p><a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/">GitHub ↗</a> <a href="mailto:siddharthasingh@example.com">Email ↗</a> <button onclick="portfolio()">Full Portfolio Index</button>',glow)
 }else{
  // WORLD 5: NEVERMORE (Secret Archive · Gothic Mansion)
  windowed(0,-38,32,14,10,dark,true)
  for(let k=-2;k<=2;k++){
   let x=k*7,h=k===0?22:14
   pillar(stone,x,h/2,-33,5,h);prop(4,dark,x,h+4,-33,6,9,6)
   for(let y=3;y<h;y+=3)box(glow,x,y,-30.45,.81,1.9,.24)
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
  addStation(0,0,8,'Nevermore Secret Archive','Easter Egg Unlocked','<h2>You Unlocked Nevermore</h2><p>Congratulations on exploring all five universes! In my original Nevermore portfolio, visitors search rooms for clues, restore power, and trace a pattern lock.</p><a target="_blank" rel="noopener" href="https://github.com/Siddhartha39/portfolio-nevermore">Nevermore Source ↗</a>',glow)
 }
 // Repeated architectural details share the existing instance batches.
 if(!renderer.cpu){
  const brass=mat(0xba8844,.76),steel=mat(0x465364,.67)
  if(i===0){
   // Street drains, paving joints and fire escapes.
   for(const side of [-1,1]){
    for(let z=-34;z<=34;z+=2){
     box(dark,side*7.94,.083,z,3.65,.008,.018)
     box(silver,side*6.13,.084,z,.17,.05,1.95)
     if(z%8===0)for(let v=0;v<9;v++)box(dark,side*5.98,.012,z+v*.09,.19,.02,.047)
    }
    for(const b of towers.filter(t=>Math.sign(t.x)===side)){
     const x=b.x-side*(b.w/2+.61)
     for(let y=4;y<b.height-1;y+=3.2){
      box(steel,x,y,b.z,1.24,.12,3.4)
      box(steel,x-side*.57,y+.94,b.z,.055,.05,3.4)
      for(let k=-4;k<=4;k++)box(steel,x-side*.57,y+.47,b.z+k*.41,.045,.94,.045)
      for(let k of [-1,1])box(steel,x+side*.29,y-.52,b.z+k*1.38,.085,1.29,.085,0,-side*.68)
     }
    }
   }
  }else if(i===1){
   for(let s of [-1,1]){
    for(let j=0;j<3;j++)prop(2,j===2?brass:steel,s*(6.4+j*.48),10.33,0,.38,66,.38,pi/2,pi/2)
    for(let z=-30;z<=30;z+=5){
     box(dark,s*6.88,10,z,2.2,.15,.17)
     box(steel,s*1.97,.014,z,.035,.018,4.98)
     for(let j=0;j<10;j++)box(dark,s*2.32,.016,z+j*.07,.44,.018,.037)
    }
   }
  }else if(i===2){
   // Concentric brass inlays and orbiting glass fragments.
   for(let r of [4,4.13,8,12,12.18,20]){
    const ring=mesh(S,new T.RingGeometry(r,r+.046,120),brass,0,.017,0)
    ring.rotation.x=-pi/2
   }
   const shards=group(S),glass=mat(0x886cb1,.86)
   glass.roughness=.08
   for(let j=0;j<32;j++){
    const a=j*2.4,r=12+j%6
    const shard=mesh(shards,new T.OctahedronGeometry(.5),glass,r*Math.cos(a),3+j%8,r*Math.sin(a))
    shard.scale.set(.6,1+j%4,.22);shard.rotation.set(a,a,.7)
   }
   envAnim.push({o:shards,type:'orbit'})
  }else if(i===3){
   for(let k=0;k<18;k++){
    if(k===9)continue
    let a=k*pi/9,x=25.6*Math.sin(a),z=25.6*Math.cos(a)
    for(let y of [.42,5.85,6.51])box(steel,x,y,z,5.85,.24,.54,a)
    for(let t of [-1,1])box(dark,x+t*2.14*Math.cos(a),3.4,z-t*2.14*Math.sin(a),.52,6.8,.92,a)
    for(let j=0;j<12;j++)prop(3,stone,x+rand()*4-2,.18,z+rand()*4-2,.3+rand(),rand()*.75,.53,a)
   }
  }else if(i===4){
   for(let k=0;k<24;k++){
    if(k%8===4)continue
    const a=k*pi/12,x=16*Math.sin(a),z=16*Math.cos(a)
    for(let y of [1.19,1.32,8.7,8.82])pillar(brass,x,y,z,1.88,.09)
    for(let t=0;t<12;t++){
     const b=t*pi/6
     pillar(stone,x+.715*Math.cos(b),5,z+.715*Math.sin(b),.16,7.35)
    }
   }
  }else{
   for(const s of [-1,1]){
    for(let z=-30;z<30;z+=.65){
     pillar(steel,s*5.65,.71,z,.075,1.42)
     prop(4,brass,s*5.65,1.53,z,.17,.29,.17)
    }
    for(const y of [.3,1.24])box(steel,s*5.65,y,0,.11,.1,60)
   }
  }
 }

}

let towers=[],hooks=[]
let rooftop=0,climbing=false,ropeLength=0,wallNormal=null

const swing={zip:null,side:1,reel:0,follow:0,chain:0,forward:null,look:null,held:false,boom:null,lead:null,tension:0}
function resetSwing(){
 Object.assign(swing,{zip:null,side:1,reel:0,follow:0,chain:0,forward:null,look:null,held:false,boom:null,lead:null,tension:0})
}
function avenue(windowed,box,stone,dark,glow){
 for(const z of [-54,-36,-18,0,18,36,54]){
  const depth=z?13:9
  for(const side of [-1,1]){
   const x=side*13,height=!z&&side===1?8:16+((z/18+4)*7+(side+1)*2)%10
   windowed(x,z,6,height,depth,stone,true)
   box(glow,x,height-.36,z,6.1,.075,depth+.1)
   for(const t of [-1,1]){
    box(dark,x+side*2.9,height/2,z+t*(depth/2-.1),.28,height,.28)
    hooks.push(V(side*9.91,height-.18,z+t*(depth/2-.24)))
   }
   if(z)hooks.push(V(side*9.91,height-.18,z))
  }
 }
}
function releaseWeb(){
 if(swing.zip){vy=Math.min(11,vy);velocity.clampLength(0,21)}
 active=0;swing.zip=null
}
function startWeb(anchor){
 const p=avatar.position
 target={position:anchor};webSide=avatar.worldToLocal(anchor.clone()).x<0?0:1
 swing.side=Math.sign(anchor.x);swing.chain=0
 castAge=0;windup=0;climbing=false;intro=0;foley('web')
}
function attachLine(){
 if(active){releaseWeb();return}
 const p=avatar.position,forward=V(Math.sin(yaw),0,-Math.cos(yaw))
 let best=Infinity,chosen=null
 for(const hook of hooks){
  const delta=hook.clone().sub(p),rise=delta.y
  delta.y=0
  const ahead=delta.dot(forward),cross=Math.abs(delta.x*forward.z-delta.z*forward.x)
  if(ahead<4||ahead>26||rise<3||cross>20)continue
  const cost=Math.abs(ahead-13)+cross*.35+Math.abs(rise-17)*.25+(Math.sign(hook.x)===swing.side?10:0)
  if(cost<best){best=cost;chosen=hook}
 }
 if(!chosen){cast.textContent='Turn toward buildings';return}
 startWeb(chosen)
 swing.forward=forward
 // Carry the release velocity into the next arc. Only kick off solid ground.
 if(p.y<=rooftop+.12&&vy<=.5)vy=8.4
 swing.tension=0
 ropeLength=p.distanceTo(chosen)
 swing.reel=Math.max(6,Math.min(ropeLength-2,chosen.y-Math.max(4.5,p.y-3)))
 active=2.05
}
function zipRoof(){
 if(i!==0||examining||box.open||swing.zip)return
 const p=avatar.position,fwd=V(Math.sin(yaw),0,-Math.cos(yaw))
 let best=Infinity,roof
 for(const b of towers){
  if(Math.abs(b.x)!==13||b.depth>13||Math.abs(b.z)===39)continue
  const dx=b.x-p.x,dz=b.z-p.z
  if(p.y>=b.height-.08&&Math.abs(dx)<b.w/2+.4&&Math.abs(dz)<b.depth/2+.4)continue
  const distance=Math.hypot(dx,dz)
  const score=distance-.48*(dx*fwd.x+dz*fwd.z)+.26*Math.abs(b.height-p.y)
  if(score<best&&distance<34){best=score;roof=b}
 }
 if(!roof)return
 const edge=V(roof.x-Math.sign(roof.x)*3,roof.height,roof.z)
 startWeb(edge)
 const end=V(roof.x-Math.sign(roof.x)*1.45,roof.height,roof.z)
 const duration=.66+p.distanceTo(end)/44
 // Delay horizontal travel when starting directly against the wall.
 const clearance=Math.max(Math.abs(p.x-roof.x)-roof.w/2,Math.abs(p.z-roof.z)-roof.depth/2)
 const delay=T.MathUtils.clamp((3-clearance)/5,0,.56)
 swing.zip={from:p.clone(),end,duration,delay}
 active=duration+.1
}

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
   if(p.y>=b.height){p.addScaledVector(wallNormal,-.91);rooftop=p.y=b.height;climbing=false;vy=0;impact=.55}
  }
 }
 if(p.y<=rooftop){p.y=rooftop;vy=0}
}

function cityMotion(p,v,d){
 if(swing.zip){
  const {from,end,duration,delay}=swing.zip,t=Math.min(1,castAge/duration),u=t*t*(3-2*t)
  const before=p.clone()
  const travel=Math.max(0,(t-delay)/(1-delay))
  p.lerpVectors(from,end,travel*travel*(3-2*travel))
  // Rise above the parapet before crossing the building face.
  p.y=from.y+(end.y-from.y)*(1-(1-u)**3)+Math.sin(Math.PI*u)*3.2
  velocity.subVectors(p,before).divideScalar(Math.max(.001,d))
  vy=velocity.y;velocity.y=0
  if(t===1){rooftop=p.y=end.y;velocity.set(0,0,0);vy=0;impact=.8;releaseWeb();footfall(.9)}
  return
 }
 const steps=Math.max(1,Math.ceil(d*120)),dt=d/steps
 for(let n=0;n<steps;n++){
  const startY=p.y
  if(active){
   if(v.lengthSq()<.01)velocity.x+=(-p.x*3.5-velocity.x*2.9)*dt
   const drive=3.8+Math.min(53,Math.max(0,14-velocity.dot(swing.forward))*7)
   velocity.addScaledVector(v,dt*10).addScaledVector(swing.forward,dt*drive).clampLength(0,23)
  }else if(p.y>rooftop+.02&&!climbing){
   velocity.multiplyScalar(Math.exp(-.24*dt)).addScaledVector(v,10*dt).clampLength(0,23)
  }else velocity.lerp(v.clone().multiplyScalar(strideSpeed()),1-Math.exp(-13*dt))
  vy-=20*dt;p.addScaledVector(velocity,dt);p.y+=vy*dt
  if(active){
   // A damped, tension-only line takes up slack over several substeps.
   // It can pull along the rope but never pushes or cancels tangent speed.
   const radial=p.clone().sub(target.position),distance=radial.length()
   radial.divideScalar(Math.max(distance,.001))
   const speed=3.4+9*(1-T.MathUtils.smoothstep(startY,1,5))
   const reel=Math.min(speed,(ropeLength-swing.reel)*5)
   ropeLength-=reel*dt
   const stretch=distance-ropeLength
   const separating=velocity.dot(radial)+vy*radial.y+reel
   const load=stretch>0?T.MathUtils.clamp(175*stretch+22*separating,0,66):0
   swing.tension+=(load/66-swing.tension)*(1-Math.exp(-13*dt))
   velocity.x-=radial.x*load*dt
   velocity.z-=radial.z*load*dt
   vy-=radial.y*load*dt
   const past=radial.dot(swing.forward)
   if(castAge>.5&&((past>.18&&vy>4.4)||past>.38||active<=d)){
    releaseWeb()
    swing.chain=.21
   }
  }
  resolveBuildings(p,v,dt,startY,true)
 }
 if(swing.chain>0){
  swing.chain-=d
  if(swing.chain<=0&&(keys.q||swing.held)&&!active&&!climbing)attachLine()
 }
}
// Clip the follow camera to the first facade along the sight line.
function cityCamera(focus,offset,p,d){
 // Smooth the aim and camera offset separately so changing hands does
 // not restart the zoom or cause a second delayed jump in the view.
 const speed=velocity.length(),inFlight=active||swing.chain>0
 const amount=inFlight?.78+.22*Math.min(1,speed/20):Math.min(1,speed/19)*.77
 swing.follow+=(amount-swing.follow)*(1-Math.exp(-(inFlight?4.8:3.1)*d))
 if(!swing.look){
  swing.look=focus.clone();swing.lead=V();swing.boom=offset.clone()
 }
 const lead=velocity.clone().multiplyScalar(.067*swing.follow)
 lead.y=T.MathUtils.clamp(vy*.035,-.35,.43)*swing.follow
 swing.lead.lerp(lead,1-Math.exp(-6.5*d))
 swing.look.lerp(focus,1-Math.exp(-16*d))
 focus.copy(swing.look).add(swing.lead)
 offset.multiplyScalar(1.12+swing.follow*.59)
 offset.y+=swing.follow*.42
 if(swing.boom.dot(offset)<0)swing.boom.copy(offset)
 else swing.boom.lerp(offset,intro>0?1:1-Math.exp(-10*d))
 C.position.copy(focus).add(swing.boom)
 const ray=C.position.clone().sub(focus),distance=ray.length()
 if(distance<.01)return
 ray.normalize()
 let limit=distance
 for(const b of towers){
  if(Math.abs(b.x-p.x)>b.w/2+distance+4||Math.abs(b.z-p.z)>b.depth/2+distance+4)continue
  let near=0,far=limit
  for(const axis of ['x','y','z']){
   const center=axis==='y'?b.height/2:b[axis],half=(axis==='x'?b.w:axis==='z'?b.depth:b.height)/2+.15
   const start=center-focus[axis],inv=1/(ray[axis]||.000001)
   const a=(start-half)*inv,bound=(start+half)*inv
   near=Math.max(near,Math.min(a,bound));far=Math.min(far,Math.max(a,bound))
  }
  if(near<far&&near>.05)limit=Math.min(limit,Math.max(.42,near-.15))
 }
 // Lift the camera over the player when a wall shortens the view.
 if(limit<distance)swing.boom.copy(ray).multiplyScalar(limit)
 const lift=Math.max(0,2.35-limit)
 C.position.copy(focus).addScaledVector(ray,limit)
 C.position.y+=lift
 C.position.y=Math.max(.35,C.position.y)
}

// The existing world artwork sits behind all playable geometry. Mirrored
// repeats meet at the horizon without visible edges as the camera rotates.
function backdrop(night){
 const sky=document.createElement('canvas');sky.width=512;sky.height=256
 const q=sky.getContext('2d'),g=q.createLinearGradient(0,0,0,256)
 g.addColorStop(0,night?'#425580':'#8bbcf3')
 g.addColorStop(.44,night?'#8498b2':'#ffe6c1')
 g.addColorStop(.53,night?'#282735':'#807566')
 g.addColorStop(1,'#191923')
 q.fillStyle=g;q.fillRect(0,0,512,256)
 for(let x of [13,54,60,177,312,392,445]){
  q.fillStyle=x<90?'#ffe3bb':'#edfaff'
  q.fillRect(x,53,x%2?27:5,79)
 }
 const env=new T.CanvasTexture(sky)
 env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
 S.environment=env
 if(i===1){
  const softbox=new T.PointLight(0xffdfc9,9,4,2)
  softbox.position.set(-.82,1.94,-1.65)
  avatar.add(softbox)
 }
 const panorama=new T.TextureLoader().load(i+'.webp')
 panorama.colorSpace=T.SRGBColorSpace
 panorama.wrapS=T.MirroredRepeatWrapping;panorama.repeat.x=6
 const m=new T.MeshBasicMaterial({map:panorama,side:T.BackSide,transparent:true,opacity:night?.53:.68,depthWrite:false,fog:false,toneMapped:false,vertexColors:true})
 const geo=new T.CylinderGeometry(106,106,77,96,24,true)
 const rgba=[]
 for(let j=0;j<geo.attributes.position.count;j++){
  const t=geo.attributes.uv.getY(j),fade=Math.sin(Math.PI*t)
  rgba.push(night?.64:1,night?.72:1,night?.88:1,fade*fade)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4))
 const distant=mesh(S,geo,m,0,16);distant.renderOrder=-5
 const fill=new T.DirectionalLight(night?0xd8e7ff:0xffead6,night?1.15:.65)
 fill.position.set(-4,5,-6);S.add(fill)
}

// Merge rigid pieces in parent space. Use vertex colours for trim so each
// vehicle needs only paint, glass, trim and lamp draws. Wheels are axially
// symmetric, so their appearance doesn't depend on spin.
function batchRigidParts(parent,car=false){
 const sets=new Map(),old=[],v=V(),normal=new T.Matrix3()
 parent.updateMatrixWorld(true)
 const inverse=parent.matrixWorld.clone().invert()
 parent.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,key=m.isMeshBasicMaterial?'lit':car&&m.roughness<.3&&m.roughness!==.2?m:'solid'
  if(!sets.has(key))sets.set(key,{pos:[],norm:[],colors:[],idx:[]})
  const {pos,norm,colors,idx}=sets.get(key),base=pos.length/3
  const g=o.geometry,matrix=new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)
  normal.getNormalMatrix(matrix)
  for(let j=0;j<g.attributes.position.count;j++){
   v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(matrix)
   pos.push(v.x,v.y,v.z)
   v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(normal)
   norm.push(v.x,v.y,v.z)
   colors.push(m.color.r,m.color.g,m.color.b)
  }
  const n=g.index?g.index.count:g.attributes.position.count
  for(let j=0;j<n;j++)idx.push(base+(g.index?g.index.getX(j):j))
  old.push(o)
 })
 for(const o of old){o.removeFromParent();o.geometry.dispose()}
 for(const [key,data] of sets){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(data.pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(data.norm,3))
  g.setIndex(data.idx)
  const material=key==='lit'?lit(0xffffff):key==='solid'?mat(0xffffff,.14):key
  if(typeof key==='string'){
   g.setAttribute('color',new T.Float32BufferAttribute(data.colors,3));material.vertexColors=true
  }
  const o=mesh(parent,g,material)
  o.castShadow=key!=='lit'&&gfxQuality==='high'
  o.receiveShadow=key!=='lit'
 }
}
