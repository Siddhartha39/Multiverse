let trafficCars=[],pedestrians=[],envAnim=[],destructibles=[],stations=[],trafficLights=[],portalGate=null

// Two concentric banks share a seamless texture baked from a sunlit 3D density field.
function solarClouds(night){
 const map=new T.TextureLoader().load('crown-clouds.png')
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=T.RepeatWrapping
 map.repeat.x=2
 for(const [radius,height,base,angle,opacity,speed] of [
  [92,64,9,1.7,.87,.0016],[79,49,-3,.28,.98,.0038]
 ]){
  const material=new T.MeshBasicMaterial({map,side:T.BackSide,transparent:true,
   color:night?0x7585b0:0xffffff,opacity:night?opacity*.68:opacity,
   fog:false,depthWrite:false,toneMapped:false})
  const bank=mesh(S,new T.CylinderGeometry(radius,radius,height,96,1,true),material,0,base+height/2,0)
  bank.rotation.y=angle
  bank.renderOrder=radius===92?-4:-3
  envAnim.push({type:'clouds',o:bank,speed})
 }
}

// One enamel panel per octagonal face, including bevels and hammered gold borders.
function solarInlay(stone){
 if(renderer.cpu)return stone
 const map=makeWorldTex(512,1,(q,n)=>{
  q.scale(n/512,n/512)
  q.fillStyle='#dbceb2';q.fillRect(0,0,512,512)
  for(let j=0;j<8;j++){
   q.save();q.translate(j*64,0)
   const metal=q.createLinearGradient(6,0,58,0)
   ;['#7a4218','#ffdf8d','#b27226','#ffe9a3','#92531c'].forEach((c,k)=>metal.addColorStop(k/4,c))
   q.fillStyle=metal;q.fillRect(6,0,52,512)
   q.fillStyle='#112939';q.fillRect(11,0,42,512)
   q.strokeStyle=metal;q.lineWidth=3
   for(const y of [114,256,398]){
    q.beginPath()
    q.moveTo(32,y-78);q.lineTo(50,y);q.lineTo(32,y+78);q.lineTo(14,y);q.closePath();q.stroke()
    q.fillStyle=metal;q.beginPath()
    q.moveTo(32,y-30);q.lineTo(41,y);q.lineTo(32,y+30);q.lineTo(23,y);q.fill()
    q.fillStyle='#86dcf2';q.fillRect(29,y-7,6,14)
   }
   q.restore()
  }
 })
 map.anisotropy=4
 return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.015,roughness:.36,metalness:.38})
}

function buildSky(){
 const night=[true,true,true,false,false,true][i]
 const useNight=timeMode==='night'?true:timeMode==='day'?false:night
 const skyTop=useNight?[0x070d1c,0x05101e,0x0e0620,0x11241c,0x1b2338,0x06040b][i]:[0x4b79a1,0x2b4c6f,0x3f2b63,0x67a387,0x82b3d9,0x3c3448][i]
 const skyBot=useNight?[0x192338,0x132b42,0x2e1747,0x2d503e,0x5e4934,0x1d1424][i]:[0xd99b78,0x7ab0cc,0x9b72cf,0xc2e0c4,0xffebca,0x6e5b78][i]
 S.background=new T.Color(skyBot)
 if(!renderer.cpu){
  const c=document.createElement('canvas');c.width=4;c.height=256
  const q=c.getContext('2d'),g=q.createLinearGradient(0,0,0,256)
  g.addColorStop(0,'#'+skyTop.toString(16).padStart(6,'0'))
  g.addColorStop(.65,'#'+skyBot.toString(16).padStart(6,'0'))
  g.addColorStop(1,'#'+skyBot.toString(16).padStart(6,'0'))
  q.fillStyle=g;q.fillRect(0,0,4,256)
  backdrop(useNight)
  if(i===4)solarClouds(useNight)
  else{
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
     g.addColorStop(0,useNight?'#a6c9f523':'#fff8e84a')
     g.addColorStop(1,'#ffffff00');sky.fillStyle=g;sky.fillRect(-r,-r,r*2,r*2);sky.restore()
    }
   }
   const clouds=new T.CanvasTexture(vapour);clouds.colorSpace=T.SRGBColorSpace
   const band=mesh(S,new T.CylinderGeometry(96,96,96,64,1,true),new T.MeshBasicMaterial({map:clouds,transparent:true,depthWrite:false,side:T.BackSide,fog:false}),0,46,0)
   band.renderOrder=-6
   envAnim.push({type:'clouds',o:band})
  }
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
 const fogCol=useNight?[0x131b2c,0x10273b,0x1e1b32,0x335344,0x4c3c2d,0x191221][i]:[0x8f746d,0x4a738f,0x7e5ab0,0x89b49a,0xb8cee0,0x523c54][i]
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

function buildPortalGate(x,z,nextWorldIdx){
 portalGate=makePortal(x,z,i===4?pi:0,nextWorldIdx,2.21,false)
}

function makeWorldTex(size,rep,draw){
 if(renderer.cpu)return null
 if(gfxQuality==="low")size=Math.min(size,256)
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
 const skyLight=S.children.find(o=>o.isHemisphereLight)
 skyLight.color.set(useNight?0xb1c9f3:0xe6f3ff)
 skyLight.groundColor.set([0x735345,0x526276,0x684338,0x596445,0x987342,0x51425b][i])
 skyLight.intensity=useNight?.78:1.13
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
 const unlitGlass=mat(useNight?0x172535:0x526d7f,.61)
 unlitGlass.roughness=.2
 const realWin=winTex?new T.MeshStandardMaterial({map:winTex,emissive:useNight?0xffaa44:0x000000,emissiveMap:useNight?winTex:null,emissiveIntensity:useNight?.75:0,roughness:.15,metalness:.75}):(useNight?warm:mat(0x7ca2c4,.8))
 const rim=new T.DirectionalLight([0x97b9ed,0x81caff,0xb994ff,0x9cc9a1,0xffdb9e,0x93a9ea][i],useNight?1.62:1.08)
 rim.position.set(-10,12,-14);S.add(rim)

 const floorColors=[0x22262e,0x2b3440,0x292632,0x3d4d2f,0xcab08b,0x2a2233]
 const floor=mat(floorColors[i],i===2?.62:i===1?.4:.1)
 // Extend Ember City beyond the skyline without stretching the street textures.
 const groundSize=i===0?390:130
 ground=mesh(S,new T.PlaneGeometry(groundSize,groundSize),floor);ground.rotation.x=-pi/2
 if(!renderer.cpu){
  const map=document.createElement('canvas');map.width=map.height=512
  const q=map.getContext('2d')
  q.fillStyle='#cfcfcf';q.fillRect(0,0,512,512)
  // Keep the same seed progression for buildings and collision volumes.
  for(let j=0;j<42000;j++){
   const darkGrain=rand()<.5,x=rand()*512,y=rand()*512,dx=rand()*3+1,dy=rand()*2+1
   if(compactDevice&&j%5)continue
   q.fillStyle=darkGrain?'#0000001e':'#ffffff1e'
   q.fillRect(x,y,dx,dy)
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
  }else if(i===2){
   for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=128){
    q.fillStyle=(x+y)%256?'#30283d34':'#dbb99318'
    q.fillRect(x,y,128,128);q.strokeRect(x,y,128,128)
    q.strokeStyle='#dfb77d74';q.strokeRect(x+5,y+5,118,118)
    q.strokeStyle='#19132cbd'
   }
   for(let k=0;k<22;k++){
    let x=rand()*512,y=rand()*512
    q.strokeStyle='#eaddd421';q.lineWidth=.9;q.beginPath();q.moveTo(x,y)
    for(let j=0;j<24;j++){x+=rand()*10;y+=rand()*12-4;q.lineTo(x,y)}
    q.stroke()
   }
  }else if(i===4||i===5){
   let sz=[0,128,256,0,256,64][i]
   for(let x=0;x<512;x+=sz)for(let y=0;y<512;y+=sz)q.strokeRect(x,y,sz,sz)
  }
  const tex=new T.CanvasTexture(map);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.setScalar(22*groundSize/130)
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
   for(let j=-w/2+1.2;j<w/2-.8;j+=2)box(rand()<.59?winMat:unlitGlass,x+j,y,z-face*d*.5,1.34,1.76,.09)
   for(let j=-d/2+1.2;j<d/2-.8;j+=2)box(rand()<.59?winMat:unlitGlass,x-side*w*.5,y,z+j,.09,1.76,1.34)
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

 // Bake distant offices into one repeated facade to keep skyline
 // detail without giving every window its own mesh or point light.
 const skyline=[]
 if((i===0||i===2)&&!renderer.cpu){
  for(let variant=0;variant<3;variant++){
   const facade=makeWorldTex(256,1,(q,n)=>{
    q.fillStyle=['#1b2838','#292637','#132232'][variant];q.fillRect(0,0,n,n)
    for(let row=0;row<12;row++)for(let col=0;col<6;col++){
     const value=Math.abs(Math.sin(row*158.7+col*71.23+variant*4.9))
     const x=col*n/6+4,y=row*n/12+4
     q.fillStyle=value<.38?(useNight?(value<.19?'#c49063':'#88afcd'):'#91afc7'):useNight?'#273646':'#46627e'
     q.fillRect(x,y,35,13)
     q.fillStyle='#101925b0'
     q.fillRect(x+16,y,2,13);q.fillRect(x,y+10,35,3)
     if(value<.25)q.fillRect(x+3,y+6,6,5)
    }
   })
   facade.anisotropy=4
   skyline.push(new T.MeshStandardMaterial({map:facade,emissiveMap:facade,emissive:0xffffff,
    emissiveIntensity:useNight?.76:.16,roughness:.36,metalness:.32}))
  }
 }
 const enamel=i===4?solarInlay(stone):null
 const crownGold=i===4?mat(0xcb9039,.72):null
 // Outer horizon ring per world
 for(let n=0;n<(gfxQuality==="low"?36:72);n++){
  let a=n*2.4,r=44+rand()*34,x=r*Math.sin(a),z=r*Math.cos(a),h=6+rand()*26
  if(i===0){
   if(Math.abs(x)<36&&Math.abs(z)<69)z=Math.sign(z)*74
   box(skyline[n%3]||stone,x,h/2,z,7.5,h,7.5)
   box(dark,x,h+.18,z,7.75,.36,7.75)
   box(silver,x-1,h+.71,z,2.9,1.1,3.2)
   if(n%4===0){
    pillar(silver,x,h+2.75,z,.14,4.5)
    box(warm,x,h+5,z,.23,.24,.23)
   }
  }
  if(i===1){
   pillar(dark,x,h/2,z,6,h);pillar(silver,x,h,z,6.5,1);pillar(glow,x,h-1,z,6.3,.3)
   box(stone,x,h*.6,z,13,.8,3,a)
  }
  if(i===2)box(skyline[n%3]||stone,x,h*.55,z,8,h*1.5,8,a)
  if(i===5){
   pillar(bark,x,h*.44,z,1.6,h)
   for(let k=0;k<7;k++){
    let radius=6-k*.64
    prop(4,i===5?dark:k%2?leaf:fern,x,h*.38+k*h*.105,z,radius*1.6,h*.46,radius*1.6,a+k,.08*Math.sin(a))
   }
  }
  if(i===4&&n%2===0){
   // Keep the sky open between distant, stepped watchtowers.
   const top=h*.63,w=3.2+h*.083
   pillar(enamel,x,top/2-2,z,w,top+4)
   pillar(stone,x,top-.8,z,w*1.09,1.65)
   for(const y of [top-1.6,top])pillar(crownGold,x,y,z,w*1.18,.32)
   prop(4,crownGold,x,top+w*.62,z,w,w*1.27,w)
   pillar(warm,x,top+w*1.3,z,.17,1.8)
  }
 }

 // Dimensional Multiverse Portal at north edge of each world
 buildPortalGate(0,i===4?24:-29,(i+1)%6)

 if(i===0){
  // WORLD 0: SPIDER-MAN — EMBER CITY (About Me)
  avenue(windowed,box,stone,dark,glow)
  const sidewalk=mat(0x3a3f4a,.05),stripe=mat(0xcdc7b5,.03),yellowLine=mat(0xe6ad3e,.04)
  for(let s of [-1,1]){
   box(sidewalk,s*9.5,.04,0,6.8,.08,140)
   // Finish the avenue with a stop line and crossing before the outer buildings.
   box(stripe,0,.009,s*64,11.7,.012,.2)
   for(let j=-5;j<=5;j++)box(stripe,j,.009,s*66,.58,.012,2.25)
   box(sidewalk,0,.04,s*69,12.2,.08,2)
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
 }else if(i===1){
  // WORLD 1: IRON MAN — ARC FORGE (Projects · Stark Aerospace & R&D Bay)
  const screenMat=new T.MeshStandardMaterial({color:0x0c2438,emissive:0x1e6091,emissiveIntensity:.7,metalness:.85,roughness:.12})
  const ledGreen=lit(0x22c55e),ledCyan=lit(0x38bdf8)
  for(let k=-2;k<=2;k++){
   let z=k*14
   for(let s of [-1,1]){
    windowed(s*13,z,6,7+Math.abs(k)*2,7,stone,true)
    // Realistic Stark server racks, diagnostic consoles & robotic assembly arms (no cartoon crystals)
    if(k!==0){
     // Brushed-steel server rack cabinet with glass front & status LEDs
     box(dark,s*7.4,1.3,z+3,1.1,2.6,.95)
     box(silver,s*7.4,2.62,z+3,1.16,.08,1.0)
     box(screenMat,s*6.84,1.45,z+3,.04,1.8,.75)
     box(ledGreen,s*6.82,2.25,z+3.22,.05,.06,.06)
     box(ledCyan,s*6.82,2.1,z+3.22,.05,.06,.06)
     // Articulated robotic lab arm on steel pedestal
     box(dark,s*7.2,.35,z-3,.9,.7,.9)
     pillar(silver,s*7.2,1.35,z-3,.26,1.3)
     box(silver,s*6.85,2.1,z-3,1.1,.18,.18,0,-s*.35)
     box(ledCyan,s*6.35,2.28,z-3,.2,.08,.12)
    }
   }
  }
  // Beyond the flight corridor, illuminated office towers and roof equipment.
  const glass=mat(useNight?0x15263e:0x62849d,.58),blue=lit(useNight?0x78b8dd:0x9bb4bd)
  const beacon=lit(0xff5235)
  for(let k=0;k<32;k+=gfxQuality==="low"?2:1){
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
 }else if(i===2){
  // WORLD 2: DOCTOR STRANGE — MIRROR RIFT (Skills · Mirror Dimension)
  // An open gallery around the skill seals, with a clear processional aisle.
  const brass=mat(0xc18a4d,.62),walnut=mat(0x532f27,.12),flame=lit(0xffdc96)
  const slate=mat(0x262033,.23)
  const masonry=makeWorldTex(512,1,(q,n)=>{
   q.fillStyle='#423746';q.fillRect(0,0,n,n)
   for(let row=0;row<24;row++)for(let col=-1;col<8;col++){
    q.fillStyle='hsl('+(12+rand()*12)+',18%,'+(33+rand()*13)+'%)'
    q.fillRect((col+row%2*.5)*n/8,row*n/24,n/8-1,n/24-1)
   }
  })
  const brick=new T.MeshStandardMaterial({map:masonry,bumpMap:masonry,bumpScale:.025,roughness:.86})
  for(const side of [-1,1]){
   // Recessed windows, stepped lintels, bronze mullions and stone pilasters.
   for(let bay=-3;bay<=3;bay++){
    const z=bay*5.6,x=side*18
    box(brick,x,5.6,z,1.1,11.2,5.6)
    for(let floor=0;floor<2;floor++){
     const y=2.58+floor*5.28
     box(walnut,x-side*.62,y,z,.24,4.45,3.95)
     box(slate,x-side*.76,y,z,.15,4.13,3.68)
     for(let j=-2;j<=2;j++){
      box(brass,x-side*.87,y,z+j*.72,.09,4.02,.056)
      for(let k=-2;k<=2;k++){
       const litPane=rand()<.29
       box(litPane?warm:unlitGlass,x-side*.84,y+k*.78,z+j*.72+.28,.045,.69,.51)
      }
     }
     for(const h of [-2.26,2.26])box(stone,x-side*.85,y+h,z,.74,.25,4.38)
    }
    for(const y of [.35,5.22,10.84,11.25])box(slate,x-side*.56,y,z,1.27,.32,5.62)
   }
   for(let k=-3;k<=3;k++){
    const x=side*11.6,z=k*5.6
    pillar(stone,x,3.97,z,.74,7.94)
    for(const y of [.22,.56,6.71,7.4,7.94]){
     pillar(slate,x,y,z,1.13,.32);pillar(brass,x,y+.18,z,1.16,.052)
    }
    box(slate,x,8.36,z,1.32,.6,5.65)
    box(brass,x,8.1,z,1.39,.095,5.66)
    if(k<3)for(let j=0;j<18;j++){
     const a=pi*(j+.5)/18
     prop(0,j===8||j===9?brass:stone,x,4.88+2.8*Math.sin(a),z+2.8+2.8*Math.cos(a),.51,.57,.72,pi/2,-a)
    }
    obstacles.push([x,z,.56,8])
   }
   // Paired floor lanterns guide the view to the portal.
   for(let k=0;k<7;k++){
    const x=side*(k%2?2.75:3.1),z=-13.4-k*2.19
    pillar(brass,x,.33,z,.26,.66)
    pillar(flame,x,.83,z,.23,.38)
    for(const y of [.12,.63,1.04])pillar(slate,x,y,z,.4,.09)
    prop(4,brass,x,1.18,z,.45,.26,.45)
   }
   for(const x of [2.22,2.32])box(brass,side*x,.019,-17,.045,.023,23)
  }
  // A single relief texture covers the recessed book spines. Shelves,
  // rails and mouldings stay three-dimensional at grazing angles.
  const bindings=makeWorldTex(1024,1,(q,n)=>{
   q.scale(n/1024,n/1024)
   q.fillStyle='#110c11';q.fillRect(0,0,1024,1024)
   const dyes=['#522526','#3a4540','#80523a','#69342b','#433534','#263139','#77422b','#422431']
   for(let row=1;row<=8;row++){
    let x=0
    while(x<1024){
     const bw=14+Math.floor(rand()*25),bh=76+rand()*42,y=row*128-bh-4
     const shade=q.createLinearGradient(x,0,x+bw,0)
     shade.addColorStop(0,'#100c11');shade.addColorStop(.19,dyes[Math.floor(rand()*8)])
     shade.addColorStop(.35,'#87664c');shade.addColorStop(.94,'#211614')
     q.fillStyle=shade;q.fillRect(x,y,bw,bh)
     q.fillStyle=rand()<.64?'#dba869ab':'#1d1718bc'
     for(const off of [6,11,28,bh-14,bh-9])q.fillRect(x+2,y+off,bw-4,1.8)
     if(rand()<.6)q.fillRect(x+4,y+17,bw-8,6)
     x+=bw+1
    }
   }
  })
  const books=new T.MeshStandardMaterial({map:bindings,bumpMap:bindings,bumpScale:.018,roughness:.76})
  const emberMap=makeWorldTex(128,1,(q,n)=>{
   const g=q.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
   g.addColorStop(0,'#fff4cb');g.addColorStop(.13,'#ffc063aa')
   g.addColorStop(.44,'#ff731936');g.addColorStop(1,'#ff500000')
   q.fillStyle=g;q.fillRect(0,0,n,n)
  })
  const bloom=new T.MeshBasicMaterial({map:emberMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:useNight?.85:.45})
  function shelves(x,z,yaw){
   const slab=(m,dx,y,d,w,h,t)=>box(m,x+dx*Math.cos(yaw)+d*Math.sin(yaw),y,z-dx*Math.sin(yaw)+d*Math.cos(yaw),w,h,t,yaw)
   slab(walnut,0,2.58,0,3.19,5.16,.66)
   slab(books,0,2.56,.34,2.91,4.48,.12)
   for(let j=0;j<=8;j++){
    slab(walnut,0,.32+j*.56,.42,3.13,.068,.32)
    slab(brass,0,.31+j*.56,.59,3.08,.015,.02)
   }
   for(const dx of [-1.51,1.51])slab(walnut,dx,2.56,.4,.17,4.98,.38)
   for(const y of [.15,5])slab(slate,0,y,.36,3.27,.3,.57)
  }
  for(const side of [-1,1]){
   for(const x of [5.74,8.9])shelves(side*x,-17.96,0)
   towers.push({x:side*7.35,z:-18.6,w:8.62,depth:2.76,height:13.2})
   towers.push({x:side*17.5,z:0,w:2.26,depth:39.2,height:11.5})
   for(let j=-2;j<=2;j++){
    shelves(side*16.48,j*5.6,-side*pi/2)
    const x=side*10.98,z=j*5.6
    // Wall-mounted torch cages and soft pools of light on the flagstones.
    pillar(brass,x,2.7,z,.22,1.17);pillar(flame,x,2.9,z,.25,.62)
    for(const h of [2.55,3.26])pillar(slate,x,h,z,.44,.12)
    if(!renderer.cpu){
     box(bloom,x-side*.22,2.91,z,1.99,2.55,.01,-side*pi/2)
     box(bloom,x,.031,z,5,.003,5)
    }
   }
   if(!renderer.cpu)for(let k=0;k<7;k++){
    const x=side*(k%2?2.75:3.1),z=-13.4-k*2.19
    box(bloom,x,.88,z+.13,1.66,1.93,.01)
    box(bloom,x,.031,z,3.4,.003,3.4)
   }
  }
  // Concentric voussoirs over the portal opening.
  for(let j=0;j<31;j++){
   const a=(j+.5)*pi/31
   for(const rad of [3.15,3.53]){
    prop(0,rad<3.3?brass:stone,rad*Math.cos(a),2.27+rad*Math.sin(a),-17.96,.35,rad*.101,.69,0,a)
   }
  }
  for(const side of [-1,1]){
   pillar(brass,side*3.15,1.14,-17.96,.37,2.28)
   pillar(stone,side*3.53,1.14,-17.96,.43,2.28)
  }
  polishedStone(floor)
  // Radial tracery above the open passage, silhouetted against amber glass.
  for(const side of [-1,1]){
   const x=side*7.32,z=-19
   box(brick,x,6.4,z,8.44,12.8,1.25)
   for(let j=-1;j<=1;j++){
    const col=x+j*3.15
    pillar(slate,col,6.43,z+.79,.84,12.86)
    for(const y of [.28,.72,5.6,11.87,12.42])pillar(brass,col,y,z+.79,1.04,.22)
   }
   for(const y of [.41,5.35,12.95])box(slate,x,y,z,8.6,.54,2.15)
  }
  box(slate,0,9.28,-19,6.24,7.98,1.22)
  const sunburst=makeWorldTex(512,1,(q,n)=>{
   const g=q.createRadialGradient(n*.5,n*.5,0,n*.5,n*.5,n*.5)
   g.addColorStop(0,'#fff5c8');g.addColorStop(.59,'#f7a354');g.addColorStop(.92,'#923e28');g.addColorStop(1,'#40192b')
   q.fillStyle=g;q.fillRect(0,0,n,n)
   for(let j=0;j<12000;j++){q.fillStyle=rand()<.5?'#ffe7a121':'#56231623';q.fillRect(rand()*n,rand()*n,rand()*12,rand()*6)}
  })
  mesh(S,new T.CircleGeometry(3.35,80),new T.MeshBasicMaterial({map:sunburst}),0,9.21,-18.32)
  for(const radius of [.64,1.52,2.86,3.35,3.56]){
   mesh(S,new T.TorusGeometry(radius,.085,6,72),brass,0,9.21,-18.21)
  }
  for(let j=0;j<24;j++){
   const a=j*pi/12,r=j%3?2.45:1.99
   prop(0,slate,r*Math.cos(a),9.21+r*Math.sin(a),-18.15,j%3?1.82:2.73,.092,.14,0,a)
   prop(1,flame,3.57*Math.cos(a),9.21+3.57*Math.sin(a),-18.14,.092,.092,.092)
  }
  if(!renderer.cpu){
   const light=new T.PointLight(0xff9144,34,15)
   light.position.set(0,4.8,-14);S.add(light)
   if(gfxQuality!=='low')for(const side of [-1,1]){
    const lamp=new T.PointLight(0xffab61,26,10)
    lamp.position.set(side*6,3.65,-14);S.add(lamp)
   }
   // The mirror fragments catch cool sky light above the amber gallery.
   const dust=new Float32Array((gfxQuality==='low'?90:310)*3)
   for(let j=0;j<dust.length;j+=3){
    dust[j]=rand()*26-13;dust[j+1]=rand()*11;dust[j+2]=rand()*34-17
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(dust,3))
   const motes=new T.Points(geo,new T.PointsMaterial({color:0xffcf82,size:.042,transparent:true,opacity:.78,depthWrite:false}))
   S.add(motes);envAnim.push({o:motes,type:'orbit'})
  }
 }else if(i===3){
  verdantGorge(prop,rand,bark,leaf,fern,useNight)
  if(!renderer.cpu){
   const blades=[]
   for(let j=0;j<(gfxQuality==="low"?250:1150);j++){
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
  const span=mesh(S,new T.PlaneGeometry(4.2,38),bridge,0,.024,6)
  span.rotation.x=-pi/2;span.receiveShadow=true
  const gold=mat(0xd7a84e,.77)
  for(let side of [-1,1]){
   box(gold,side*2.16,.025,6,.14,.05,38)
   box(dark,side*2.29,.025,6,.1,.045,38)
   for(let j=-12;j<25;j+=1.5)box(gold,side*2.42,.033,j,.22,.04,.22,.785)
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
   if(k%8===4||k===0)continue
   let a=k*pi/12,x=16*Math.sin(a),z=16*Math.cos(a)
   obstacles.push([x,z,1.31,10])
   pillar(enamel,x,5,z,1.45,10)
   for(const y of [1.05,8.95])pillar(gold,x,y,z,1.95,.25)
   for(let y of [.45,9.55]){pillar(dark,x,y,z,2.15,.9);pillar(warm,x,y+.11,z,2.21,.12)}
   box(stone,x,10.5,z,4.4,1,2.3,a)
   box(gold,x,10.95,z,4.46,.14,2.36,a)
   if(k%4===0&&k!==12){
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
 }
 resumeLandmarks(prop,stone,dark,silver,warm,glow)
 buildMoment(prop,dark,silver)
 finishArchitecture(prop,stone,dark,silver,warm,useNight,enamel)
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
   for(let j=0;j<(gfxQuality==="low"?9:22);j++){
    const a=j*2.4,r=8+j%4
    const shard=mesh(shards,new T.OctahedronGeometry(.5),glass,r*Math.cos(a),6+j%8,r*Math.sin(a))
    shard.scale.set(.6,1+j%4,.22);shard.rotation.set(a,a,.7)
   }
   envAnim.push({o:shards,type:'orbit'})
  }else if(i===4){
   for(let k=0;k<24;k++){
    if(k%8===4||k===0)continue
    const a=k*pi/12,x=16*Math.sin(a),z=16*Math.cos(a)
    for(let y of [1.19,1.32,8.7,8.82])pillar(brass,x,y,z,1.88,.09)
    for(let t=0;t<8;t++){
     const b=t*pi/4
     pillar(brass,x+.74*Math.cos(b),5,z+.74*Math.sin(b),.095,7.35)
    }
   }
  }else if(i===5){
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

const swing={zip:null,side:1,reel:0,follow:0,next:null,turn:null,forward:null,look:null,roll:0,boom:null,lead:null,tension:0}
function resetSwing(){
 Object.assign(swing,{zip:null,side:1,reel:0,follow:0,next:null,turn:null,forward:null,look:null,roll:0,boom:null,lead:null,tension:0})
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
 active=0;swing.zip=swing.next=swing.turn=null
}
function startWeb(anchor){
 const p=avatar.position
 target={position:anchor};webSide=avatar.worldToLocal(anchor.clone()).x<0?0:1
 swing.hit=.105+Math.min(.135,p.distanceTo(anchor)/190)
 swing.side=Math.sign(anchor.x)
 castAge=0;windup=0;climbing=false;intro=0;foley('web')
}
// Pick a real ledge on the side of the reaching hand, measured in the
// direction of travel. Never change the supporting wrist during an arc.
function nextLedge(p,forward,hand){
 const side=(hand?1:-1)*(forward.z<0?1:-1)
 let best=Infinity,chosen=null
 for(const hook of hooks){
  if(Math.sign(hook.x)!==side)continue
  const ahead=(hook.z-p.z)*forward.z,rise=hook.y-p.y
  if(ahead<6||ahead>32||rise<1.2||hook.y<12)continue
  const cost=Math.abs(ahead-17)+Math.abs(rise-13)*.23
  if(cost<best){best=cost;chosen=hook}
 }
 return chosen
}
function loadLine(p){
 ropeLength=p.distanceTo(target.position)
 swing.reel=Math.hypot(Math.abs(target.position.x)-2,target.position.y-6.3)
 swing.tension=0
 active=4
}
function attachLine(){
 if(active){releaseWeb();return}
 const p=avatar.position
 let forward=V(0,0,Math.cos(yaw)>=0?-1:1)
 if(p.z*forward.z>39)forward.negate()
 const anchor=nextLedge(p,forward,0)||nextLedge(p,forward,1)
 if(!anchor){cast.textContent='Move below rooftops';return}
 startWeb(anchor)
 webSide=Number(anchor.x*forward.z<0)
 swing.forward=forward
 if(p.y<=rooftop+.12&&vy<=.5)vy=9.3
 loadLine(p)
}
function queueWeb(p,turn=false){
 const hand=1-webSide
 const anchor=nextLedge(p,swing.forward,hand)
 if(!anchor)return
 swing.next={anchor,hand,age:0,hit:.105+Math.min(.135,p.distanceTo(anchor)/190),turn}
 foley('web')
}
function transferWeb(p){
 const next=swing.next
 webSide=next.hand;target={position:next.anchor}
 swing.hit=next.hit;castAge=next.age;swing.next=null
 swing.side=Math.sign(next.anchor.x)
 if(next.turn){
  swing.turn={age:0,sign:swing.side,progress:0}
 }
 loadLine(p)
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
 releaseWeb()
 startWeb(edge)
 const end=V(roof.x-Math.sign(roof.x)*1.45,roof.height,roof.z)
 const duration=.66+p.distanceTo(end)/44
 // Delay horizontal travel when starting directly against the wall.
 const clearance=Math.max(Math.abs(p.x-roof.x)-roof.w/2,Math.abs(p.z-roof.z)-roof.depth/2)
 const delay=T.MathUtils.clamp((3-clearance)/5,0,.56)
 swing.zip={from:p.clone(),end,duration,delay}
 active=duration+.1+swing.hit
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
   dir+=signedTurn(dir,Math.atan2(wallNormal.x,wallNormal.z))*(1-Math.exp(-22*d))
   if(p.y>=b.height){p.addScaledVector(wallNormal,-.91);rooftop=p.y=b.height;climbing=false;vy=0;impact=.55}
  }
 }
 if(p.y<=rooftop){p.y=rooftop;vy=0}
}

function cityMotion(p,v,d){
 if(swing.zip){
  const {from,end,duration,delay}=swing.zip,t=Math.min(1,Math.max(0,castAge-swing.hit)/duration),u=t*t*(3-2*t)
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
 // Wind the loaded web in under tension. The free hand casts in advance
 // so there is no unsupported interval between attachments.
 if(active&&!swing.turn&&!drag){
  const heading=Math.atan2(0,-swing.forward.z)
  yaw+=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*(1-Math.exp(-3.2*d))
 }
 if(active&&swing.next){
  swing.next.age+=d
  if(swing.next.age>=swing.next.hit)transferWeb(p)
 }
 if(active&&swing.turn){
  const turn=swing.turn
  turn.age+=d
  const u=Math.min(1,turn.age/1.83)
  const progress=T.MathUtils.smoothstep(u,0,1)
  // Apply the change in heading, retaining drag and gyro input.
  yaw-=turn.sign*swing.forward.z*pi*(progress-turn.progress)
  turn.progress=progress
  if(u===1){swing.forward.negate();swing.turn=null;queueWeb(p)}
 }else if(active&&castAge>.48&&!swing.next){
  const dir=swing.forward.z
  const ahead=(target.position.z-p.z)*dir
  if(p.z*dir>34)queueWeb(p,true)
  else if(ahead<1.55||castAge>1.65)queueWeb(p)
 }
 const steps=Math.max(1,Math.ceil(d*120)),dt=d/steps
 for(let n=0;n<steps;n++){
  const startY=p.y
  if(active&&castAge>=swing.hit){
   const dir=swing.forward.z
   const radial=p.clone().sub(target.position),distance=radial.length()
   radial.divideScalar(Math.max(distance,.001))
   const ahead=(target.position.z-p.z)*dir
   const phase=T.MathUtils.smoothstep(castAge,swing.hit,swing.hit+.36)
   const turn=swing.turn
   // Pump on the downswing and tuck on the rise. Only tensile forces
   // act along the strand, preserving the tangent velocity at release.
   const desired=swing.reel-2.5*T.MathUtils.smoothstep(7-ahead,0,9)
   const reel=T.MathUtils.clamp((ropeLength-desired)*5,-5,23)
   ropeLength-=reel*dt
   const stretch=distance-ropeLength
   const separating=velocity.dot(radial)+vy*radial.y+reel
   const load=stretch>0?T.MathUtils.clamp(110*stretch+17*separating,0,73)*phase:0
   swing.tension+=(load/73-swing.tension)*(1-Math.exp(-13*dt))
   const goalX=T.MathUtils.clamp(v.x*4+swing.side*1.45,-5,5)
   const curve=turn?pi*turn.progress:0
   const steer=turn?turn.sign*6.5*Math.sin(curve)-p.x*.84:(goalX-p.x)*1.65
   const approach=T.MathUtils.smoothstep(p.z*dir,31,48)
   const pace=turn?dir*Math.cos(curve)*10.5:dir*T.MathUtils.lerp(15.5+v.z*dir*3.5,11,approach)
   velocity.x+=((steer-velocity.x)*4.8-radial.x*load*.32)*dt
   velocity.z+=((pace-velocity.z)*4.3-radial.z*load*.47)*dt
   // Blend into a banked turn above the intersections at the map ends.
   const catchUp=T.MathUtils.clamp((6.8-p.y)*9-vy*4+20,0,63)
   vy+=(turn?catchUp:Math.max(load*-radial.y,catchUp*(1-T.MathUtils.smoothstep(p.y,4,7))))*dt
   vy=T.MathUtils.clamp(vy,-12,12)
  }else if(acro?.kind==='roll'){
   // Carry the impact forward, then progressively return control to the player.
   const recover=T.MathUtils.smoothstep(acro.t,.54,.97)
   velocity.clampLength(0,6.4).multiplyScalar(Math.exp(-1.95*(1-recover)*dt))
   velocity.lerp(v.clone().multiplyScalar(strideSpeed()),1-Math.exp(-13*recover*dt))
  }else if(p.y>rooftop+.02&&!climbing){
   // Air steering can redirect a web launch without adding sprint speed every frame.
   const limit=active?23:Math.max(strideSpeed(),velocity.length()*Math.exp(-.24*dt))
   velocity.multiplyScalar(Math.exp(-.24*dt)).addScaledVector(v,10*dt).clampLength(0,limit)
  }else if(!climbing&&!active)groundDrive(v,dt,strideSpeed())
  else velocity.lerp(v.clone().multiplyScalar(strideSpeed()),1-Math.exp(-13*dt))
  vy-=20*dt;p.addScaledVector(velocity,dt);p.y+=vy*dt
  resolveBuildings(p,v,dt,startY,true)
  if(!active){swing.next=null;swing.turn=null}
 }
}
// Clip the follow camera to the first facade along the sight line.
function cityCamera(focus,offset,p,d){
 // Smooth the aim and camera offset separately so changing hands does
 // not restart the zoom or cause a second delayed jump in the view.
 const speed=velocity.length(),inFlight=!!active
 const amount=inFlight?.78+.22*Math.min(1,speed/20):0
 swing.follow+=(amount-swing.follow)*(1-Math.exp(-(inFlight?4.8:3.1)*d))
 if(!swing.look){
  swing.look=focus.clone();swing.lead=V();swing.boom=offset.clone()
 }
 const bank=swing.turn?Math.sin(pi*swing.turn.age/1.83)*swing.turn.sign*swing.forward.z:0
 swing.roll+=((suit.reduced?0:bank*.058-turnLean*.024*swing.follow)-swing.roll)*(1-Math.exp(-4*d))
 const lead=velocity.clone().multiplyScalar(.096*swing.follow)
 lead.y=T.MathUtils.clamp(vy*.035,-.35,.43)*swing.follow
 swing.lead.lerp(lead,1-Math.exp(-6.5*d))
 const oldY=swing.look.y
 swing.look.lerp(focus,1-Math.exp(-13*d))
 swing.look.y=T.MathUtils.lerp(oldY,focus.y,1-Math.exp(-(13-6*swing.follow)*d))
 focus.copy(swing.look).add(swing.lead)
 offset.multiplyScalar(1+swing.follow*.56)
 offset.y+=swing.follow*.42
 // Rotate the camera boom on an arc so a reversal never crosses the hero.
 const azimuth=Math.atan2(-swing.boom.x,swing.boom.z)
 const delta=Math.atan2(-offset.x,offset.z)-azimuth
 const blend=intro>0?1:1-Math.exp(-8*d)
 const angle=azimuth+Math.atan2(Math.sin(delta),Math.cos(delta))*blend
 const radius=T.MathUtils.lerp(Math.hypot(swing.boom.x,swing.boom.z),Math.hypot(offset.x,offset.z),blend)
 swing.boom.set(-Math.sin(angle)*radius,T.MathUtils.lerp(swing.boom.y,offset.y,blend),Math.cos(angle)*radius)
 C.position.copy(focus).add(swing.boom)
 clipFollowCamera(focus,p,d)
}
function clipFollowCamera(focus,p,d){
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
 if(i===0&&limit<distance)swing.boom.copy(ray).multiplyScalar(limit)
 if(i!==0){
  const prior=suit.viewLimit??distance
  limit=Math.min(limit,prior+Math.max(.7*d,(distance-prior)*(1-Math.exp(-12*d))))
  suit.viewLimit=limit
 }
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

// The playable clearing stays flat. Cliff faces and falls start beyond the
// traversal boundary, leaving the three core paths and the north gate open.
function verdantGorge(prop,rand,bark,leaf,fern,night){
 S.fog.color.set(night?0x203e48:0xb0c6bc)
 S.fog.density=night?.026:.019
 const rock=mat(0x817d70,.02),moss=mat(0x556133,.01),shade=mat(0x354733,0)
 const masonry=mat(0xa49a81,.03)
 for(const m of [rock,moss,shade,masonry])m.roughness=.94
 if(!renderer.cpu){
  const grain=makeWorldTex(256,1,(q,n)=>{
   q.fillStyle='#b4b4aa';q.fillRect(0,0,n,n)
   for(let k=0;k<6500;k++){
    const r=1+rand()**6*29
    q.fillStyle=rand()<.5?'#25291827':'#fffde528'
    q.fillRect(rand()*n,rand()*n,r,r*(.14+rand()*.42))
   }
  })
  for(const m of [rock,masonry,moss]){
   m.map=m.bumpMap=grain;m.bumpScale=.06
  }
  const soil=makeWorldTex(512,16,(q,n)=>{
   q.fillStyle='#716148';q.fillRect(0,0,n,n)
   for(let k=0;k<26000;k++){
    const x=rand()*n,y=rand()*n,r=rand()**9*(k<2500?23:3)+.5
    q.fillStyle=['#18181232','#bda57820','#35432736','#90874f26'][k%4]
    const angle=rand()*pi
    if(compactDevice&&k%4)continue
    q.beginPath();q.ellipse(x,y,r,r*.55,angle,0,2*pi);q.fill()
   }
  })
  // A second, finer scale of grit breaks up the soil at foot level.
  const soilCanvas=soil.image,detail=soilCanvas.getContext('2d')
  for(let k=0;k<39000;k++){
   const x=rand()*soilCanvas.width,y=rand()*soilCanvas.height,dx=1+rand()
   if(compactDevice&&k%5)continue
   detail.fillStyle=k%2?'#100d0773':'#c3ac7654'
   detail.fillRect(x,y,dx,1)
  }
  soil.anisotropy=4
  const floor=ground.material
  floor.map?.dispose();floor.color.set(0xe6dfce)
  floor.map=floor.bumpMap=soil;floor.bumpScale=.017
 }
 function vine(x,y,z,length){
  const sway=rand()*.6
  prop(2,shade,x,y-length/2,z,.048,length,.048)
  for(let k=0;k<length*3;k++){
   const a=k*2.4+sway
   prop(3,k%3?leaf:fern,x+.11*Math.sin(a),y-k/3,z+.11*Math.cos(a),.17,.055,.09,a,.55)
  }
 }
 // Layered rock shelves and irregular tree crowns.
 for(let k=0;k<82;k++){
  const a=k*2.4,r=44+rand()*9,x=Math.sin(a)*r,z=Math.cos(a)*r
  const top=10+8*rand()+9*Math.abs(Math.sin(a*3))+(z<-33?6:0)
  prop(3,rock,x*1.56,0,z*1.56,14,top*(1.2+rand()),15,a,.18)
  for(let l=0;l<5;l++){
   const radius=6+rand()*3
   prop(3,rock,x,top*(l+.28)/5,z,radius,top*.25,radius,a+rand(),rand()*.25)
  }
  for(let l=0;l<6;l++)prop(3,l%2?leaf:shade,x+rand()*7-3,top+rand()*3,z+rand()*7-3,4,2,4,a+l,.23)
 }
 // Broken stone viaduct behind the portal. Wedge blocks follow each arch.
 for(let k=-2;k<=2;k++){
  const x=k*10
  for(let side of [-1,1]){
   for(let n=0;n<9;n++)prop(0,masonry,x+side*4.65,.5+n,-34,1.35,.98,2.6,0,rand()*.025)
  }
  for(let n=0;n<19;n++){
   const a=pi*(n+.5)/19
   prop(0,masonry,x+4.45*Math.cos(a),9+4.45*Math.sin(a),-34,.756,1.16,2.65,0,a-pi/2)
  }
  prop(0,rock,x,14.14,-34,10,.62,3)
  for(let n=0;n<8;n++){
   const u=x+rand()*10-5
   prop(3,moss,u,14.48,-34,1.6,.46,1.7,u)
   if(!renderer.cpu)vine(u,14.5,-32.4,1+rand()*5)
  }
 }
 if(!renderer.cpu){
  const spray=makeWorldTex(256,1,(q,n)=>{
   for(let k=0;k<1250;k++){
    const y=rand()*n,x=rand()*n
    q.fillStyle=k%3?'#d3f4ff35':'#ffffff55'
    const length=rand()*58
    q.fillRect(x,y,1+rand()*2,length);q.fillRect(x,y-n,2,length)
   }
  })
  const mist=makeWorldTex(128,1,q=>{
   const g=q.createRadialGradient(64,64,0,64,64,64)
   g.addColorStop(0,'#daffffa0');g.addColorStop(1,'#daffff00')
   q.fillStyle=g;q.fillRect(0,0,128,128)
  })
  const haze=new T.SpriteMaterial({map:mist,transparent:true,opacity:.5,depthWrite:false})
  for(const side of [-1,1]){
   const x=side*10
   for(let n=-3;n<=3;n++){
    const height=20+rand()*4
    const stream=mesh(S,new T.PlaneGeometry(.8+rand()*.65,height),new T.MeshBasicMaterial({
     map:spray,color:night?0x678495:0xc7ecf4,transparent:true,opacity:.78,depthWrite:false,side:T.DoubleSide
    }),x+n*.85,height/2,-36+rand())
    stream.rotation.x=-.06
    envAnim.push({type:'waterfall',o:stream})
   }
   for(let n=0;n<13;n++){
    const puff=new T.Sprite(haze)
    puff.position.set(x+rand()*8-4,1+rand()*2,-31+rand()*3)
    puff.scale.set(6+rand()*4,4+rand()*4,1);S.add(puff)
    envAnim.push({type:'spray',o:puff,phase:n,baseY:puff.position.y})
   }
  }
 }
 for(let n=0;n<54;n++){
  const a=n*2.4,r=22+rand()*12,x=r*Math.sin(a),z=r*Math.cos(a)
  if(Math.abs(x)<5||Math.abs(x)<13&&z<-16||Math.abs(Math.abs(x)-18)<3&&Math.abs(z-10)<4)continue
  const h=7+rand()*9
  obstacles.push([x,z,1,h])
  prop(2,bark,x,h/2,z,.74,h,.74,a)
  for(let k=0;k<6;k++){
   const b=k*pi/3,u=Math.cos(b),v=-Math.sin(b)
   prop(2,bark,x+u*.69,.36,z+v*.69,.37,2,.38,b,.95)
   prop(2,bark,x+u*1.25,h-1,z+v*1.25,.25,4,.28,b,-.76)
   for(let l=0;l<4;l++)prop(3,l===0?shade:l===3?fern:leaf,x+u*2+rand(),h+rand()*2,z+v*2+rand(),2.36,1.18,2.42,b+l,.28)
  }
  if(n%3===0&&!renderer.cpu)vine(x+1.8,h,z,3+rand()*4)
 }
 for(const x of [-15,15])for(const z of [-15,15]){
  towers.push({x,z,height:4.5,w:6,depth:6})
  for(let n=0;n<5;n++)prop(0,masonry,x,.44+n*.9,z,6,.89,6,n*.016)
  for(let k=0;k<24;k++){
   const a=k*pi/12
   prop(3,moss,x+Math.sin(a)*2.8,4.44,z+Math.cos(a)*2.8,.7,.19,.72,a)
  }
 }
 for(let k=0;k<15;k++){
  const a=k*2.4,r=6+rand()*13,x=r*Math.sin(a),z=r*Math.cos(a)
  if(Math.abs(x)<2||Math.abs(Math.abs(x)-7)<2&&Math.abs(z+6)<2)continue
  const geo=new T.DodecahedronGeometry(1,1),pos=geo.attributes.position
  for(let v=0;v<pos.count;v++){
   const u=pos.getX(v),y=pos.getY(v),w=pos.getZ(v)
   const r=1+.13*Math.sin(u*5+k)*Math.cos(w*4+y*3)
   pos.setXYZ(v,u*r,Math.min(.78,y*r)-.17*u,w*r)
  }
  geo.computeVertexNormals()
  const b=mesh(S,geo,rock,x,.56,z)
  b.scale.set(.85+rand(),.8+rand()*.6,1.12);b.rotation.set(.34,a,.17)
  b.userData={alive:true,vy:0,vx:0,vz:0};destructibles.push(b)
 }
 for(let k=0;k<700;k++){
  const a=k*2.4,r=2+rand()*30,u=.025+rand()**4*.28
  prop(3,k%3?rock:moss,Math.sin(a)*r,.01,Math.cos(a)*r,u,u*.47,u*.73,a)
 }
}

// A single batch holds the travelling filament, twisted outer fibres and
// the adhesive spokes at the wall. All coordinates are in world metres.
function webCable(){
 const cable=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,5),lit(0xeaf8ff),304)
 cable.frustumCulled=false;cable.count=0;S.add(cable)
 const tmp=new T.Object3D(),delta=V(),prev=V(),point=V(),axis=V(),across=V(),normal=V()
 function segment(a,b,r){
  delta.subVectors(b,a)
  const length=delta.length()
  if(length<.0001)return
  tmp.position.lerpVectors(a,b,.5)
  tmp.quaternion.setFromUnitVectors(up,delta.normalize())
  tmp.scale.set(r,length+.001,r);tmp.updateMatrix()
  cable.setMatrixAt(cable.count++,tmp.matrix)
 }
 cable.drawWeb=(from,to,age,hit,tension,wall)=>{
  const s=T.MathUtils.smoothstep,travel=s(age,.075,hit)
  if(!travel)return
  axis.subVectors(to,from)
  const distance=axis.length()
  axis.normalize()
  across.crossVectors(axis,up)
  if(across.lengthSq()<.001)across.set(1,0,0)
  across.normalize();normal.crossVectors(across,axis)
  const slack=(1-s(age,hit,hit+.17))*.34+.09*(1-tension)
  for(let strand=0;strand<3;strand++){
   prev.copy(from)
   for(let n=1;n<=28;n++){
    const t=n/28,amount=Math.sin(pi*t),a=t*26-age*15+strand*pi
    const coil=amount*(strand?(.019+slack*.10):0)
    point.lerpVectors(from,to,t*travel)
    point.y-=amount*slack*Math.min(1,distance*.08)
    point.addScaledVector(across,coil*Math.sin(a)+amount*slack*.24*Math.sin(13*t-age*24))
    point.addScaledVector(normal,coil*Math.cos(a))
    segment(prev,point,strand?.005:.014)
    prev.copy(point)
   }
  }
  const spread=s(age,hit-.01,hit+.08)
  if(spread){
   if(wall)across.set(0,0,1)
   else across.set(1,0,0)
   const last=V(),first=V()
   for(let k=0;k<9;k++){
    const a=k*pi/4,r=(k%2?.24:.37)*spread
    point.copy(to).addScaledVector(across,r*Math.cos(a));point.y+=r*Math.sin(a)
    if(k<8)segment(to,point,.009)
    point.lerp(to,.34)
    if(k===0)first.copy(point)
    else segment(last,k===8?first:point,.006)
    last.copy(point)
   }
  }
 }
 return cable
}
function webAimPoint(focus){
 return focus.children?.[0]?.getWorldPosition(V())||focus.position.clone().add(V(0,1.4,0))
}
function updateWeb(){
 const web=webStrands[0]
 if(!web)return
 web.count=0
 const wrist=side=>jointPosition(side?'rHand':'lHand',()=>arms[side][1].localToWorld(V(0,-.24,0)))
 if(active&&target)web.drawWeb(wrist(webSide),target.position,castAge,swing.hit,swing.tension,true)
 if(swing.next){
  const {hand,anchor,age,hit}=swing.next
  web.drawWeb(wrist(hand),anchor,age,hit,0,true)
 }
 if(skill.focus&&skill.focus.visible!==false&&skill.age<1.25&&!swing.next&&(!active||skill.hand!==webSide)){
  const goal=webAimPoint(skill.focus)
  web.drawWeb(wrist(skill.hand),goal,skill.age,skill.hit,1,false)
 }
 web.visible=web.count>0
 web.instanceMatrix.needsUpdate=web.visible
}
// Fine surface wear is shared by the prop batches within one world.
// Keep the texture seed separate from the level layout.
function finishArchitecture(prop,stone,dark,silver,warm,night,enamel){
 if(renderer.cpu||i===3)return
 let seed=912+i
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const grit=makeWorldTex(256,1,(q,n)=>{
  q.fillStyle='#dadada';q.fillRect(0,0,n,n)
  for(let j=0;j<16000;j++){
   const x=random()*n,y=random()*n,dx=1+random()*3,dy=.5+random()
   if(compactDevice&&j%5)continue
   q.fillStyle=j%2?'#1b212536':'#fffafa47'
   q.fillRect(x,y,dx,dy)
  }
  for(let j=0;j<180;j++){
   q.fillStyle='#20232d19';q.fillRect(random()*n,random()*n,4+random()*26,.67)
  }
 })
 grit.colorSpace=T.NoColorSpace
 const alloy=mat(i===4?0xb0803d:0x525e68,.74),trim=mat(i===5?0x666470:0xb79258,.62)
 for(const m of [alloy,silver,trim,dark,stone]){
  m.roughnessMap=grit
  if(!m.bumpMap){m.bumpMap=grit;m.bumpScale=.012}
  if(m.map)m.map.anisotropy=4
 }
 // Give unpainted scenery a consistent response to grazing light.
 S.traverse(o=>{
  const m=o.material
  if(o.isMesh&&!o.isSkinnedMesh&&m?.isMeshStandardMaterial&&!m.roughnessMap&&!m.transparent&&!o.parent?.isBone){
   if(o===avatar||avatar.getObjectById(o.id))return
   m.roughnessMap=grit
   o.receiveShadow=true
  }
 })
 const floor=ground.material
 floor.map.anisotropy=4
 floor.roughness=i===0?.61:i===5?.85:.44
 const surf=makeWorldTex(512,1,(q,n)=>{
  q.fillStyle='#cacaca';q.fillRect(0,0,n,n)
  for(let k=0;k<3700;k++){
   const r=1+random()**7*27
   q.fillStyle=k%2?'#12121221':'#ffffff31'
   q.fillRect(random()*n,random()*n,r,r*.41)
  }
  if(i===0||i===5)for(let k=0;k<8;k++){
   let x=random()*n,y=random()*n
   q.strokeStyle='#19191cba';q.lineWidth=1.25;q.beginPath();q.moveTo(x,y)
   for(let j=0;j<25;j++){x+=random()*9-3;y+=random()*12-5;q.lineTo(x,y)}
   q.stroke()
  }
 })
 surf.colorSpace=T.NoColorSpace;surf.repeat.setScalar(ground.geometry.parameters.width/10)
 floor.roughnessMap=surf
 const falloff=makeWorldTex(128,1,q=>{
  const g=q.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#ffffff');g.addColorStop(.36,'#ffffff8a');g.addColorStop(1,'#ffffff00')
  q.fillStyle=g;q.fillRect(0,0,128,128)
 })
 const pool=new T.MeshBasicMaterial({map:falloff,color:i===1?0x6199cc:0xffac56,transparent:true,opacity:night?.36:.1,blending:T.AdditiveBlending,depthWrite:false})
 const contact=new T.MeshBasicMaterial({map:falloff,color:0x03040c,transparent:true,opacity:.74,depthWrite:false})
 const box=(m,x,y,z,a,b,c,rot=0,tilt=0)=>prop(0,m,x,y,z,a,b,c,rot,tilt)
 const post=(m,x,y,z,width,height)=>prop(2,m,x,y,z,width,height,width)
 const base=(x,z,a,b)=>box(contact,x,.019,z,a,.001,b)
 for(const {x,z} of stations)base(x,z,5,5)
 for(const {x,z,w,depth} of towers)base(x,z,w*1.65,depth*1.6)
 if(i===0||i===1){
  const glass=mat(night?0x1d3042:0x7698ac,.61)
  glass.roughness=.17
  for(const b of towers){
   const {x,z,w,depth,height:h}=b,side=Math.sign(x)
   const face=x-side*(w*.5+.15)
   for(let k=-depth/2+.15;k<depth/2;k+=2){
    box(alloy,face,h/2,z+k,.19,h,.105)
    for(let y=3.6;y<h-1;y+=3.1){
     box(trim,face,y-.92,z+k+.79,.36,.13,1.57)
     if(random()<.35)box(glass,face,y,z+k+.79,.08,1.69,1.34)
    }
   }
   // Roof parapets, cooling fans, vents and aviation beacons.
   for(const s of [-1,1]){
    box(alloy,x,h+.16,z+s*(depth/2-.11),w,.31,.16)
    for(let n=0;n<7;n++)box(silver,x+s*w*.21,h+.72,z+s*depth*.2+n*.12-.36,1.17,.04,.048)
   }
   box(warm,x+w*.25,h+3.84,z-depth*.25,.13,.14,.13)
   if(i===0){
    box(side>0?trim:alloy,face-side*.56,2.58,z,1.42,.19,depth*.78)
    for(let k=-2;k<=2;k++)box(warm,face-side*.8,2.46,z+k*depth*.14,.26,.055,.46)
   }
  }
  if(i===0){
   for(const s of [-1,1])for(const z of [-26,-15,-7,7,15,26]){
    box(pool,s*5.52,.034,z,6,.001,7)
    box(pool,s*7.8,.093,z,3.3,.001,6)
   }
   for(let z=-58;z<60;z+=12){
    post(alloy,3.95,.016,z,.83,.026)
    for(let k=-3;k<=3;k++)box(dark,3.95,.032,z+k*.078,.54,.012,.026)
   }
  }else{
   // Service bays with pressure vessels and illuminated catwalks.
   for(const s of [-1,1])for(let k=-2;k<=2;k++){
    const z=k*14+7,x=s*13
    post(alloy,x,4,z,4.1,8)
    for(let j=0;j<=4;j++)post(silver,x,j*1.92+.3,z,4.29,.14)
    for(let j=0;j<4;j++)box(warm,s*10.72,2+j*1.52,z,.08,.11,1.65)
    obstacles.push([x,z,2.41,8.12])
   }
   for(const s of [-1,1])for(let z=-30;z<=30;z+=10){
    box(pool,s*5.8,.041,z,6,.001,9)
    box(alloy,s*7,12.74,z,5,.085,.19)
    for(let n=0;n<6;n++)box(silver,s*(4.6+n*.9),12.47,z,.07,.68,.07)
   }
  }
 }else if(i===2){
  // Folded city blocks rise around the rift at opposing angles.
  const panes=lit(night?0xe4b486:0xa7a6cf)
  for(let k=0;k<36;k++){
   const a=k*pi/18,r=42+random()*10,tilt=(k%2?1:-1)*(.23+random()*.65)
   const height=16+random()*29
   const part=(m,y,width,h,depth)=>{
    const offset=r-y*Math.sin(tilt)
    box(m,offset*Math.cos(a),10+y*Math.cos(tilt),-offset*Math.sin(a),width,h,depth,a,tilt)
   }
   part(stone,0,7,height,7)
   for(let y=-height/2+1;y<height/2;y+=2.2){
    part(alloy,y,7.25,.26,7.26)
    if(random()<.72)part(panes,y+.58,7.04,.17,7.04)
   }
   part(trim,height/2,7.6,.52,7.6)
  }
  for(let n=0;n<64;n++){
   const a=n*pi/32
   box(trim,11.65*Math.sin(a),.023,11.65*Math.cos(a),.08,.016,n%4?.36:.84,a)
  }
 }else if(i===4){
  // A terraced citadel above the falls and paired galleries.
  for(let k=-5;k<=5;k++){
   const x=k*5.4,h=36-Math.abs(k)*4.3+(k%2?3:0),z=-43+Math.abs(k)*1.5
   post(enamel,x,h/2,z,5,h)
   for(let level=2;level<h;level+=3.3)post(alloy,x,level,z,5.2,.25)
   for(let n=0;n<12;n++){
    const a=n*pi/6
    post(trim,x+2.47*Math.sin(a),h*.49,z+2.47*Math.cos(a),.19,h*.98)
   }
   prop(4,alloy,x,h+4,z,5.6,8.6,5.6)
   post(warm,x,h+9,z,.09,2)
  }
  for(let s of [-1,1])for(let k=0;k<6;k++){
   const x=s*(3+k*4.4)
   post(enamel,x,6,-24,1.36,12)
   obstacles.push([x,-24,1.02,12])
   for(const h of [.5,11.6])post(trim,x,h,-24,1.84,.65)
   box(stone,x,12.5,-24,4.45,1,1.7)
   box(alloy,x,13.1,-24,4.48,.21,1.92)
  }
 }else if(i===5){
  for(const s of [-1,1]){
   for(let z=-30;z<=30;z+=6){
    box(stone,s*6,.3,z,1,.6,6)
    post(stone,s*6,1.14,z,1.24,2.28)
    prop(4,dark,s*6,2.73,z,1.46,1.06,1.46)
    for(let n=0;n<12;n++)post(alloy,s*6,1.1,z+n*.5,.07,1.46)
    if(z%12)box(pool,s*4,.028,z,5,.001,7)
   }
   for(let k=0;k<6;k++){
    const x=s*(4.2+k*4.8)
    box(stone,x,6,-33,1.4,12,2.2)
    prop(4,dark,x,14,-33,2,4,2)
    for(let y=2;y<12;y+=3){
     box(warm,x,y,-31.84,.62,1.64,.07)
     box(alloy,x,y,-31.77,.078,1.68,.08)
     box(alloy,x,y+.26,-31.77,.68,.08,.08)
    }
   }
  }
 }
}

// Project the hall from below the tiles. The previous projection stays
// attached to the floor between captures, even when the camera turns.
function polishedStone(floor){
 if(renderer.cpu||compactDevice||gfxQuality==='low'||!renderer.setRenderTarget)return
 const buffer=new T.WebGLRenderTarget(384,216,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const camera=new T.PerspectiveCamera(),matrix=new T.Matrix4()
 const strength={value:0}
 floor.addEventListener('dispose',()=>buffer.dispose())
 floor.customProgramCacheKey=()=> 'rift-reflection'
 floor.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{reflection039:{value:buffer.texture},mirror039:{value:matrix},strength039:strength})
  shader.vertexShader='uniform mat4 mirror039; varying vec4 tile039;\n'+shader.vertexShader.replace(
   '#include <project_vertex>','#include <project_vertex>\n tile039=mirror039*modelMatrix*vec4(transformed,1.);')
  shader.fragmentShader='uniform sampler2D reflection039; uniform float strength039; varying vec4 tile039;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',`
    vec2 st=tile039.xy/max(.001,tile039.w)*.5+.5;
    float fade039=smoothstep(0.,.055,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
    float fresnel039=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    vec3 stoneLight=texture2D(reflection039,st+normal.xy*.002,1.3).rgb;
    outgoingLight+=stoneLight*strength039*fade039*(.056+.27*fresnel039);
    #include <opaque_fragment>`)
 }
 let previous=-1
 S.userData.reflectFloor=()=>{
  if(C.position.y<.1||ratio<.76){strength.value=0;return}
  if(time-previous<(gfxQuality==='high'?.033:.066))return
  previous=time
  const size=gfxQuality==='high'?640:384
  buffer.setSize(size,Math.round(size/C.aspect))
  camera.copy(C,false)
  camera.position.y*=-1
  camera.up.set(0,1,0).applyQuaternion(C.quaternion);camera.up.y*=-1
  const forward=C.getWorldDirection(V());forward.y*=-1
  camera.lookAt(forward.add(camera.position));camera.updateMatrixWorld()
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const last=renderer.getRenderTarget(),shadows=renderer.shadowMap
  const {autoUpdate,needsUpdate}=shadows
  const showShadow=shadow.visible
  ground.visible=shadow.visible=false
  shadows.autoUpdate=shadows.needsUpdate=false
  try{
   renderer.setRenderTarget(buffer);renderer.render(S,camera)
   strength.value=1
  }finally{
   ground.visible=true;shadow.visible=showShadow
   shadows.autoUpdate=autoUpdate;shadows.needsUpdate=needsUpdate
   renderer.setRenderTarget(last)
  }
 }
}
