const roster=['Spider-Man','Iron Man','Doctor Strange','Hulk','Thor','Vesper']
let mandalas=[],mjolnir=null,glbRig=null

// Smooth anatomical lofted shell from centimetre cross-sections [y, rx, rz, zOffset]
function shell(parent,material,rows){
 const n=renderer.cpu?8:parent===body&&i===3?64:32,xyz=[],indices=[],uv=[]
 for(let r=0;r<rows.length;r++){
  let [y,rx,rz=rx,z=0]=rows[r]
  let start=xyz.length/3
  for(let j=0;j<=n;j++){
   let a=j*2*pi/n,k=start+j,l=k+1
   uv.push(j/n,r/Math.max(1,rows.length-1))
   xyz.push(rx*Math.sin(a)/100,y/100,(z+rz*Math.cos(a))/100)
   if(start&&j<n)indices.push(k-n-1,k,l,l,l-n-1,k-n-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(indices);g.computeVertexNormals()
 // Match normals across the duplicated texture seam.
 const normals=g.attributes.normal
 for(let j=0;j<xyz.length/3;j+=n+1){
  const avg=V().fromBufferAttribute(normals,j).add(V().fromBufferAttribute(normals,j+n)).normalize()
  for(let k of [j,j+n])normals.setXYZ(k,avg.x,avg.y,avg.z)
 }
 return mesh(parent,g,material)
}

function makeTex(size,draw){
 if(renderer.cpu)return null
 const c=document.createElement('canvas');c.width=c.height=size
 draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t
}

function seamCurve(parent,m,r,...points){
 const path=new T.CatmullRomCurve3(points.map(a=>V(...a).multiplyScalar(.01)))
 return mesh(parent,new T.TubeGeometry(path,renderer.cpu?6:18,r,renderer.cpu?4:8,false),m)
}

function softLight(parent,col,intensity=.3,z=0){
 if(renderer.cpu)return null
 const l=new T.PointLight(col,intensity,2.5)
 l.position.z=z;parent.add(l);return l
}

function buildFace(head,skinMat,eyeCol,hairMat,style){
 const large=style==='normal',beard=style==='beard',goatee=style==='goatee',hood=style==='hooded'
 const rx=large?1.15:beard?1.035:goatee?.965:1,shade=skinMat.color.clone()
 const stubble=beard?new T.Color(0x633d22):hairMat.color.clone()
 const hair=hairMat.clone();hair.color.lerp(stubble,beard?.67:0)
 // Width, depth and offset follow the skull, zygoma, mandible and chin.
 const slices=[[14,0,0,1],[13,4,5,1],[11,6.8,8,1],[8,8.1,10,1],[5,8.55,10.9,1],[2,8.4,11.1,1],[0,8.5,10.9,.9],[-2,8.4,10.7,.9],[-4,7.9,10.3,.6],[-6,7.4,9.7,0],[-8,6.9,8.9,-.9],[-9,6.45,8,-2],[-10,5.5,6.5,-3.45],[-11,4.1,5,-4.8],[-11.7,2.6,3,-6.2],[-12,0,0,-7]]
 function section(y){
  let j=1;while(j<slices.length-1&&slices[j][0]>y)j++
  const a=slices[j-1],b=slices[j],t=(a[0]-y)/(a[0]-b[0])
  return [1,2,3].map(k=>a[k]+t*(b[k]-a[k]))
 }
 const bell=(d,r)=>Math.exp(-d*d/(r*r))
 function features(x,y){
  const u=Math.abs(x)
  const ridge=bell(u-3.25,2.45)*bell(y-2.7-.14*u,.72)
  const socket=bell(u-3.15,1.85)*bell(y-1.25,1)
  const cheek=bell(u-4.3,2.4)*bell(y+.67,1.52)
  const nose=bell(x,.88)*bell(y-.1,3.45)*1.73+bell(x,1.02)*bell(y+1.84,.92)*1.66+bell(u-1.11,.58)*bell(y+2.24,.56)*.85
  const muzzle=bell(x,3.3)*bell(y+4.45,1.9)
  const chin=bell(x,3.25)*bell(y+8.9,1.95)
  const line=y+5.14+.13*Math.cos(x*1.8)+Math.pow(u/3,.9)*.23
  const lips=bell(x,2.25)*bell(line,.61)
  return {height:ridge*(large?1.35:.82)-socket*.33+cheek*.84+nose+muzzle*.91+chin*1.02+lips*.47,shade:1-.44*socket-.19*bell(y+2.8,.58)*bell(x,1.9)-.17*bell(u-4,1.6)*bell(y+4.3,2),lips,line}
 }
 function faceZ(x,y){
  const [w,r,z]=section(y)
  return z-r*Math.sqrt(Math.max(0,1-(x/(rx*w))**2))-features(x,y).height
 }
 const cols=renderer.cpu?32:144,rows=renderer.cpu?34:114
 const geo=new T.PlaneGeometry(1,1,cols,rows),pos=geo.attributes.position,colors=[]
 for(let row=0;row<=rows;row++){
  const y=14-26*row/rows,[w,r,off]=section(y)
  for(let j=0;j<=cols;j++){
   const a=j*2*pi/cols,x=w*rx*Math.sin(a),front=Math.max(0,-Math.cos(a)),u=Math.abs(x)
   const f=features(x,y),tone=shade.clone()
   let z=off+r*Math.cos(a)-f.height*Math.min(1,front*2.2)
   if(front>.1){
    tone.multiplyScalar(f.shade*(.88+.12*front))
    tone.lerp(new T.Color(large?0x263d20:0x933d38),f.lips*.59)
    if((beard||goatee)&&y<-3){
     const patch=(y<-6.4&&u<(goatee?2.58:7.7))||(y<-4.1&&u>2.5&&u<3.38)||(beard&&u>3.4&&y<-7.4+.74*u)
     if(patch){
      const amount=Math.min(1,(-y-3)*.48)
      tone.lerp(stubble,amount*(.949+.047*Math.sin(j*21+row*9)))
      z-=amount*(beard?.22:.15)
     }
    }
   }
   pos.setXYZ(row*(cols+1)+j,x/100,y/100,z/100)
   colors.push(tone.r,tone.g,tone.b)
  }
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 const dermis=skinMat.clone();dermis.color.set(0xffffff);dermis.vertexColors=true;dermis.side=T.DoubleSide;dermis.roughness=.72
 if(renderer.cpu){dermis.vertexColors=false;dermis.color.copy(shade)}
 mesh(head,geo,dermis)
 const dark=mat(large?0x122312:0x371d1b,0),sclera=mat(0xbdb9af,.02),iris=mat(eyeCol,.08),pupil=mat(0x070809,.1)
 iris.color.multiplyScalar(.36)
 const lip=mat(large?0x263923:0x652e29,0)
 function stroke(m,r,pts){return seamCurve(head,m,r,...pts.map(([x,y,d])=>[x,y,faceZ(x,y)-d]))}
 for(let s of [-1,1]){
  const x=3.1*s,y=1.3,z=faceZ(x,y)
  ball(head,sclera,x/100,.013,(z+.14)/100,.0145,.0061,.006)
  ball(head,iris,x/100,.013,(z-.44)/100,.0056,.0057,.0019)
  ball(head,pupil,x/100,.013,(z-.6)/100,.00285,.003,.001)
  ball(head,lit(0xffffff),x/100-.0014,.015,(z-.69)/100,.0011,.0011,.0006)
  stroke(hair,large?.0048:.0031,[[1.12*s,large?2.18:2.87,.12],[2.83*s,3.22,.12],[4.33*s,3.39,.15],[5.46*s,3.03,.07]])
  stroke(dark,.00125,[[1.68*s,1.23,.1],[3.1*s,1.8,.27],[4.62*s,1.5,.12]])
  ball(head,dark,.009*s,-.0253,(faceZ(.93,-2.53)-.03)/100,.00385,.0019,.002)
  ball(head,skinMat,rx*.084*s,0,.001,.011,.023,.016)
  if(beard||goatee)stroke(hair,.0057,[[.14*s,-3.72,.1],[1.3*s,-3.94,.13],[2.57*s,-4.38,.14],[3.01*s,-5.74,.17]])
 }
 stroke(lip,.00155,[[-2.55,-5.27,.01],[-1,-5.16,.06],[0,-5.29,.05],[1,-5.16,.06],[2.55,-5.27,.01]])
 if(hood)return
 const cap=shell(head,hair,[[15.4,0],[14.6,4.8,6.5,1],[12.3,7.8,9.4,1],[9,9.1,11.3,1],[6.8,9.2,11.5,2],[4,9.25,10.4,3.8],[0,9,8.5,5],[-5,8,7,5],[-9,5,5,4],[-10,0]])
 cap.scale.x=rx
 const strand=hair.clone();strand.color.multiplyScalar(1.55)
 for(let j=-9;j<=9;j++){
  const u=j/9,x=u*8.2*rx,y=6.8+1.42*Math.sin(Math.abs(u)*pi)-3*u*u
  const lock=seamCurve(head,j%3?hair:strand,large?.009:.011,[x,y,-9.3+6*u*u],[x+.48,10.9-3.5*u*u,-8+4*u*u],[x*.79+1.7,14.9-5*u*u,-2.5],[x*.83,13-5*u*u,5])
  lock.scale.y=large?.95+.07*Math.sin(j*3.9):1+.029*Math.sin(j*3.4)
 }
 if(goatee)for(let s of [-1,1])seamCurve(head,mat(0x929394),.009,[s*8.38,2,-3.7],[s*8.47,6,-4],[s*7.65,9,-5])
}

function buildHand(elbow,gloveMat,accentMat,s,scale=1){
 const hand=group(elbow,0,-.298,0)
 hand.rotation.y=s*.58;hand.scale.setScalar(scale)
 ball(hand,gloveMat,0,-.015,0,.037,.057,.046)
 for(let j=0;j<4;j++){
  const z=(j-1.5)*.021
  ball(hand,gloveMat,-s*.007,-.076,z,.017,.032-j*.001,.012).rotation.z=-s*.43
  ball(hand,gloveMat,-s*.028,-.09,z,.021,.013,.012)
 }
 ball(hand,gloveMat,-s*.03,-.032,-.038,.018,.034,.018).rotation.set(.63,0,-s*.38)
 if(accentMat)ball(hand,accentMat,s*.032,-.012,0,.007,.024,.022)
}

function outfit(glow){
 drapery=null;thrusters=[];mandalas=[];mjolnir=null;glbRig=null
 if(i===0)return spiderMan(glow)
 if(i===1)return ironMan(glow)
 if(i===2)return doctorStrange(glow)
 if(i===3)return hulk(glow)
 if(i===4)return thor(glow)
 return vesper(glow)
}

// 0: SPIDER-MAN (crimson/navy webbed suit, glowing cyan eyes, cyan piping, web-shooters)
function spiderMan(glow){
 const webTex=makeTex(512,(q,sz)=>{
  q.fillStyle='#fbdad8';q.fillRect(0,0,sz,sz)
  q.strokeStyle='#421921';q.lineWidth=3.6
  for(let y=0;y<=sz;y+=64){q.beginPath();q.moveTo(0,y);for(let x=0;x<sz;x+=64)q.quadraticCurveTo(x+32,y+20,x+64,y);q.stroke()}
  for(let x=0;x<=sz;x+=64){q.beginPath();q.moveTo(x,0);q.lineTo(x,sz);q.stroke()}
 })
 const suitTex=makeTex(64,(q,sz)=>{
  q.fillStyle='#dadde3';q.fillRect(0,0,sz,sz);q.fillStyle='#91959c'
  for(let y=0;y<sz;y+=4)for(let x=0;x<sz;x+=4)q.fillRect(x+((y/4)%2)*2,y,2,2)
 })
 const redSuit=new T.MeshStandardMaterial({color:0xd6242a,metalness:.14,roughness:.58,map:webTex,bumpMap:webTex,bumpScale:.003})
 const blueSuit=new T.MeshStandardMaterial({color:0x142645,metalness:.18,roughness:.66,map:suitTex,bumpMap:suitTex,bumpScale:.002})
 const blackTrim=new T.MeshStandardMaterial({color:0x12151c,metalness:.35,roughness:.42})
 const cyanGlow=new T.MeshBasicMaterial({color:0x5cecff})

 shell(body,redSuit,[[67,6.2,6.8],[58,7.2,7.8],[53,13.5,10],[50,20,11],[45,22.5,12.5],[40,22,13.5,-1],[34,19.8,13,-1],[28,17.2,11.5],[20,14.8,10.5],[13,14.2,10],[7,15.8,10.8],[0,17.5,12],[-6,16.5,11.5],[-12,9,8],[-13,0]])
 shell(body,blueSuit,[[22,15.3,10.7],[14,14.6,10.2],[7,16.1,11],[1,17.7,12.2],[-6,16.8,11.7],[-11,10.5,9]])
 seamCurve(body,cyanGlow,.005,[-15,15,2],[-11,15,-8],[0,14.5,-10.8],[11,15,-8],[15,15,2],[11,15,9],[0,14.5,10.8],[-11,15,9],[-15,15,2])

 let head=portrait=group(body,0,.724,-.018)
 shell(head,redSuit,[[14.5,0],[13,4.8,5.8],[10.5,7.8,9],[6.5,9.4,10.8],[1.5,9.8,11.3],[-4.5,9.1,10.5],[-9,7.6,8.8,-2],[-12.5,4.8,5.8,-4.5],[-13.5,0,0,-5.5]])
 for(let s of [-1,1]){
  const lens=lit(0xe6f6ff)
  panel(head,blackTrim,[[.4,2.1,-11.55],[3,4.4,-11.18],[7.8,7.1,-7.1],[8.3,4,-6.7],[7.4,.04,-8.6],[4.4,-1.7,-10.6],[2.1,-1.5,-11.4]],s,-1,.46)
  panel(head,lens,[[1.26,1.9,-12.1],[3.5,3.71,-11.95],[7.26,5.93,-8.7],[7.43,3.52,-8.7],[6.64,.48,-10.1],[4.36,-.96,-11.85],[2.59,-.86,-12.25]],s,-1,.41)
 }
 for(let side of [-1,1]){
  let emblem=group(body,0,.418,side*.145-.009)
  ball(emblem,blackTrim,0,-.009,0,.016,.032,.008)
  ball(emblem,blackTrim,0,.023,0,.013,.013,.009)
  for(let s of [-1,1])for(let j=0;j<4;j++){
   const up=j<2?1:-1,end=j===0||j===3?6.5:9.7
   seamCurve(emblem,blackTrim,.004,[s,up*1.4,0],[s*3.2,up*(end===6.5?3:1.7),0],[s*end,up*(end===6.5?5:2.5),-side*1.1],[s*(end+.6),up*(end===6.5?8:5.1),-side*1.85])
  }
 }
 for(let s of [-1,1]){
  for(let z of [-1,1]){
   seamCurve(body,cyanGlow,.005,[s*20,49,4*z],[s*16,46,8.5*z],[s*10,38,11.5*z-1],[0,29,11.5*z])
   seamCurve(body,blackTrim,.011,[s*21,44,4.5*z],[s*13,36,10.8*z-1],[0,25,11.5*z])
  }
  let hip=group(avatar,s*.098,.956),knee=group(hip,0,-.45),foot=group(knee,0,-.42)
  shell(hip,blueSuit,[[6,0],[1,8,10],[-6,9.5,10.8],[-16,9.7,11.4,-1],[-25,8.7,9.8,-1],[-35,6.8,7.8,-1],[-42,5.8,6.8],[-47,5.8],[-50,0]])
  seamCurve(hip,cyanGlow,.004,[s*8.5,-5,0],[s*9.5,-16,-1],[s*7.5,-31,-2.5],[s*5.8,-41,-2.5])
  shell(knee,blueSuit,[[5,0],[3,5.8,6],[0,6.1,6.8],[-6,5.8,6],[-14,7.1,7.8,2],[-19,6.6,7,2]])
  shell(knee,redSuit,[[-18,6.7,7.1,2],[-24,5.8,6.2,1.5],[-32,4.7,5.1,1],[-41,4.4,5],[-43,0]])
  seamCurve(knee,cyanGlow,.004,[s*6,-18,1],[s*5.2,-28,1],[s*4.8,-38,0])
  shell(foot,redSuit,[[5,5,6],[0,5.5,8,-2],[-3,6,13,-6],[-6,6.3,14,-7],[-7,0]])
  shell(foot,blackTrim,[[-6,6.4,14,-7],[-8,6.2,14,-7],[-8.5,5.8,14,-7],[-8.5,0]])
  let arm=group(body,s*.222,.462),elbow=group(arm,0,-.316);arm.rotation.z=s*.127
  shell(arm,redSuit,[[8,0],[6,5.2,6.8],[2,8,8.8],[-5,8.2,8.8],[-11,6.6,7],[-19,6.3,7.2],[-26,5,5.8],[-32,4.6,5],[-35,0]])
  seamCurve(arm,cyanGlow,.004,[s*7,-4,0],[s*7.5,-14,0],[s*6,-26,0])
  shell(elbow,blueSuit,[[4,0],[1,4.7,5],[-6,5.9,6.3],[-14,5.4,5.8]])
  shell(elbow,redSuit,[[-13,5.6,5.9],[-21,4.1,4.5],[-26,3.8,4.1]])
  taper(elbow,blackTrim,-.24,.048,.046,.042)
  block(elbow,blackTrim,s*.042,-.245,-.018,.024,.044,.032)
  block(elbow,cyanGlow,s*.054,-.245,-.022,.008,.014,.014)
  buildHand(elbow,redSuit,cyanGlow,s)
  legs.push([hip,knee,foot]);arms.push([arm,elbow])
 }
}

// 1: IRON MAN (crimson & gold Mark armor, arc reactor, glowing eye slits, boot/back thrusters)
function ironMan(glow){
 const redArmor=new T.MeshStandardMaterial({color:0xda1718,metalness:.76,roughness:.235})
 const goldArmor=new T.MeshStandardMaterial({color:0xffc361,metalness:.83,roughness:.235})
 const darkSteel=new T.MeshStandardMaterial({color:0x1e293b,metalness:.7,roughness:.35})
 const arcGlow=new T.MeshBasicMaterial({color:0x7dd3fc})

 body.scale.x=1.06
 shell(body,redArmor,[[68,6.5,6.5],[58,8,7.5],[52,20.5,11.5],[43,23.5,12.6,-1],[32,19.8,12.5],[19,15.5,10],[9,17,11.5],[0,18.5,12.5],[-8,16,11],[-13,6,6],[-14,0]])
 shell(body,goldArmor,[[30,18.5,10.8],[22,16,9.8],[15,15.2,9.4]])
 // Chest arc reactor
 let arc=group(body,0,.43,-.18)
 mesh(arc,new T.TorusGeometry(.062,.009,10,48),darkSteel)
 mesh(arc,new T.TorusGeometry(.053,.004,8,48),goldArmor)
 for(let n=0;n<12;n++){
  const a=n*pi/6
  block(arc,arcGlow,.053*Math.cos(a),.053*Math.sin(a),-.007,.009,.005,.003).rotation.z=a
 }
 ball(arc,arcGlow,0,0,0,.046,.046,.012)
 mesh(arc,new T.TorusGeometry(.034,.003,6,32),darkSteel,0,0,-.009)
 ball(arc,lit(0xe5ffff),0,0,-.012,.029,.029,.005)
 softLight(arc,0x75dfff,.34,0)

 // Helmet with gold faceplate & glowing cyan eye slits
 let head=portrait=group(body,0,.736,-.018);head.scale.x=1/1.06
 shell(head,redArmor,[[15,0],[13.5,6.4,7.4],[10.5,9.6,10.4],[5,10.4,11.3],[0,10.1,11],[-6,9.2,10.2,-1],[-11,6.6,7.6,-3],[-13,0]])
 shell(head,goldArmor,[[11,6.5,7,-2],[7,8.2,9,-1],[1,8.5,9.8,-1],[-5,7.8,9,-1.5],[-9,5.5,6,-4]])
 for(let s of [-1,1]){

  ball(head,goldArmor,s*.102,0,.01,.015,.046,.042)
 }

 for(let s of [-1,1]){
  let backFlame=mesh(body,new T.ConeGeometry(.05,.38,8),new T.MeshBasicMaterial({color:0x60a5fa,transparent:true,opacity:.85}),s*.11,.22,.19)
  backFlame.rotation.x=pi*.8;backFlame.visible=false;thrusters.push(backFlame)

  let hip=group(avatar,s*.102,.956),knee=group(hip,0,-.45),foot=group(knee,0,-.42)
  shell(hip,redArmor,[[6,0],[1,8.5,10.5],[-9,9.8,11.8],[-19,9.6,10.8,-1],[-34,7.8,8.8,-1],[-46,6.5,6.8],[-50,0]])
  shell(hip,goldArmor,[[-11,10,12],[-18,10.3,12.2],[-28,9.4,10.4,-1]])
  ball(knee,darkSteel,0,0,-.042,.07,.08,.05)
  taper(knee,darkSteel,-.31,.069,.063,.029)
  taper(knee,goldArmor,-.345,.061,.059,.028)
  shell(knee,redArmor,[[4,5.8],[-5,6.8],[-14,7.8,8.8,2],[-23,6.8,7.8,2],[-36,5.4,6],[-45,5.8]])
  shell(foot,redArmor,[[7,5.8,6],[0,6.5,9.5,-2],[-3,7.2,14.5,-6.5],[-8,7.4,14.8,-6.8],[-8,0]])
  let bootFlame=mesh(foot,new T.ConeGeometry(.06,.45,8),new T.MeshBasicMaterial({color:0x60a5fa,transparent:true,opacity:.85}),0,-.28,-.04)
  bootFlame.rotation.x=pi;bootFlame.visible=false;thrusters.push(bootFlame)

  let arm=group(body,s*.242,.465),elbow=group(arm,0,-.322);arm.rotation.z=s*.12
  shell(arm,redArmor,[[8.5,0],[5.5,7.5,8.5],[-4,8.5,9.5],[-14,6.8,7.8],[-22,7,7.5],[-32,5.2],[-35,0]])
  shell(arm,goldArmor,[[-12,7.2,8],[-21,7.3,7.8]])
  shell(elbow,redArmor,[[5,0],[1,5.8],[-8,6.8],[-24,4.4],[-31,4.4,4.8]])
  buildHand(elbow,redArmor,arcGlow,s)
  legs.push([hip,knee,foot]);arms.push([arm,elbow])
 }
 armourDetails(head,redArmor,goldArmor,darkSteel,arcGlow)
}

// 2: DOCTOR STRANGE (Cloak of Levitation, navy mystic tunic, Eye of Agamotto, Eldritch mandalas)
function doctorStrange(glow){
 const tunic=new T.MeshStandardMaterial({color:0x1b2b4b,metalness:.1,roughness:.78})
 const cloak=new T.MeshStandardMaterial({color:0x991b1b,metalness:.08,roughness:.72})
 const gold=new T.MeshStandardMaterial({color:0xd99b26,metalness:.75,roughness:.28})
 const skin=new T.MeshStandardMaterial({color:0xe2b698,metalness:.04,roughness:.58})
 const hair=new T.MeshStandardMaterial({color:0x241f24,metalness:.06,roughness:.7})
 const eldritch=new T.MeshBasicMaterial({color:0xff9f1c,side:T.DoubleSide})

 shell(body,tunic,[[68,6.5,6.5],[58,8,7.5],[52,19.5,11],[43,22,13,-1],[32,19,12],[19,15,10],[9,16.5,11],[0,18,12],[-8,16,11],[-13,6,6],[-14,0]])
 taper(body,gold,.075,.185,.185,.065,.72) // sash
 // Eye of Agamotto amulet
 let eye=group(body,0,.44,-.147)
 mesh(eye,new T.TorusGeometry(.038,.008,8,20),gold)
 ball(eye,lit(0x4ade80),0,0,-.009,.02,.012,.014)
 for(let s of [-1,1])seamCurve(eye,gold,.004,[-4.8,0,-1.4],[0,s*1.65,-1.6],[4.8,0,-1.4])
 // High Cloak of Levitation collar
 for(let s of [-1,1]){
  seamCurve(body,gold,.0038,[s*8,56,-6],[s*6,50,-11.3],[0,44,-14.6])
  seamCurve(body,cloak,.009,[s*16,51,-7.7],[s*12,44,-12.2],[0,29,-13.4],[-s*14,16,-6])
  const lapel=group(body,s*.125,.557,.027)
  lapel.rotation.z=-s*.39
  shell(lapel,cloak,[[22,0,0,7],[16,3,6,4],[8,4,9,0],[0,6,11,0],[-6,3,8]])
  seamCurve(lapel,gold,.005,[0,22,7],[s*3,16,4],[s*4,8,0],[s*6,0,0])
 }

 let head=portrait=group(body,0,.736,-.018)
 buildFace(head,skin,0x60a5fa,hair,'goatee')

 for(let s of [-1,1]){
  let hip=group(avatar,s*.102,.956),knee=group(hip,0,-.45),foot=group(knee,0,-.42)
  shell(hip,tunic,[[6,0],[1,8.5,10.5],[-9,9.8,11.8],[-19,9.6,10.8,-1],[-34,7.8,8.8,-1],[-46,6.5,6.8],[-50,0]])
  shell(knee,tunic,[[4,5.8],[-5,6.8],[-14,7.8,8.8,2],[-23,6.8,7.8,2],[-36,5.2,5.8],[-45,5.8]])
  shell(foot,mat(0x1e1b24,.2),[[7,5.8,6],[0,6.5,9.5,-2],[-3,7.2,14.5,-6.5],[-8,7.4,14.8,-6.8],[-8,0]])
  let arm=group(body,s*.236,.465),elbow=group(arm,0,-.322);arm.rotation.z=s*.12
  shell(arm,tunic,[[8.5,0],[5.5,7.5,8.5],[-4,8.5,9.5],[-14,6.8,7.8],[-22,7,7.5],[-32,5.2],[-35,0]])
  shell(elbow,tunic,[[5,0],[1,5.8],[-8,6.8],[-24,4.4],[-31,4.4,4.8]])
  for(let j=0;j<5;j++)taper(elbow,j%2?tunic:gold,-.14-j*.027,.064-j*.004,.065-j*.004,.016)
  buildHand(elbow,skin,null,s)
  // Eldritch Mandala Ring on each wrist
  let ring=group(elbow,0,-.31,-.08)
  mesh(ring,new T.TorusGeometry(.16,.009,6,24),eldritch)
  mesh(ring,new T.RingGeometry(.09,.12,6),eldritch)
  ring.visible=false;mandalas.push(ring)
  legs.push([hip,knee,foot]);arms.push([arm,elbow])
 }
 // Flowing Cloak of Levitation
 drape(cloak)
}

// 3: HULK (massive muscular green anatomy, heavy brow, torn purple pants)
function hulk(glow){
 const greenSkin=new T.MeshStandardMaterial({color:0x3f8f3d,metalness:.06,roughness:.62})
 const pants=new T.MeshStandardMaterial({color:0x582c7a,metalness:.05,roughness:.85})
 const hair=new T.MeshStandardMaterial({color:0x141619,metalness:.05,roughness:.8})

 avatar.scale.set(1.26,1.16,1.22)
 const outline=[[68,7,7],[59,9,9],[54,18,12],[51,25,14.5],[46,27,16,-1],[42,27,16.5,-1],[37,25,15.5],[31,22,14],[26,20,13],[19,18,12],[9,19,13],[0,20,14],[-8,18,12.5],[-13,8,7],[-14,0]]
 const sections=[]
 for(let j=0;j<outline.length-1;j++){
  const a=outline[j],b=outline[j+1]
  for(let t=0;t<1;t+=renderer.cpu?.5:.125)sections.push([0,1,2,3].map(k=>(a[k]||0)*(1-t)+(b[k]||0)*t))
 }
 sections.push([ -14,0 ])
 const torso=shell(body,greenSkin,sections)
 const pos=torso.geometry.attributes.position
 for(let k=0;k<pos.count;k++){
  let x=pos.getX(k),y=pos.getY(k),z=pos.getZ(k)
  if(z<=0){
   const u=Math.abs(x)
   let muscle=.047*Math.exp(-(((u-.122)/.096)**4+((y-.414)/.071)**4))
   for(let r=0;r<3;r++)muscle+=.021*Math.exp(-(((u-.058)/.052)**2+((y-.301+.069*r)/.036)**2))
   pos.setZ(k,z-muscle*Math.min(1,-z/.09))
   continue
  }
  const blade=Math.exp(-((Math.abs(x)-.105)**2/.006+(y-.42)**2/.014))
  const spine=Math.exp(-x*x/.00052-(y-.365)**2/.043)
  pos.setZ(k,z+(.025*blade-.012*spine)*Math.min(1,z/.12))
 }
 torso.geometry.computeVertexNormals()
 shell(body,pants,[[10,19.5,13.5],[0,20.5,14.5],[-8,18.5,13],[-12,9,8]])

 let head=portrait=group(body,0,.74,-.018);head.scale.set(.86,.9,.86)
 buildFace(head,greenSkin,0x84cc16,hair,'normal')
 for(let s of [-1,1]){
  seamCurve(body,pants,.008,[s*17,9,7],[s*12,9,11.4],[0,9,13.6])


 }

 for(let s of [-1,1]){
  let hip=group(avatar,s*.125,.956),knee=group(hip,0,-.45),foot=group(knee,0,-.42)
  shell(hip,pants,[[6,0],[1,10.5,12],[-9,11.5,13],[-19,11,12,-1],[-34,9,10,-1],[-44,8,8.5],[-48,0]])
  shell(knee,greenSkin,[[4,7.5],[-5,8.2],[-14,9.2,10,2],[-23,8.5,9.5,2],[-36,6.8,7.5],[-45,7.2]])
  shell(foot,greenSkin,[[7,7,7],[0,7.5,10.5,-2],[-3,8.5,15,-6.5],[-8,8.5,15,-6.8],[-8,0]])
  let arm=group(body,s*.285,.465),elbow=group(arm,0,-.322);arm.rotation.z=s*.16
  shell(arm,greenSkin,[[9,0],[6,9.5,10],[-4,10.5,11],[-14,9,9.5],[-22,8.8,9],[-32,7.2],[-35,0]])
  shell(elbow,greenSkin,[[5,0],[1,7.8],[-8,8.5],[-24,6.2],[-31,6.2,6.5]])
  buildHand(elbow,greenSkin,null,s,1.38)
  legs.push([hip,knee,foot]);arms.push([arm,elbow])
 }

}

// 4: THOR (Asgardian armor, crimson cape, bearded Norse face, Mjolnir hammer)
function thor(glow){
 const silver=new T.MeshStandardMaterial({color:0xcbd5e1,metalness:.82,roughness:.24})
 const darkArmor=new T.MeshStandardMaterial({color:0x1e293b,metalness:.5,roughness:.45})
 const cape=new T.MeshStandardMaterial({color:0xb91c1c,metalness:.08,roughness:.74})
 const gold=new T.MeshStandardMaterial({color:0xeab308,metalness:.8,roughness:.25})
 const skin=new T.MeshStandardMaterial({color:0xe2b494,metalness:.04,roughness:.58})
 const blonde=new T.MeshStandardMaterial({color:0xd9a74a,metalness:.1,roughness:.62})

 body.scale.x=1.1
 shell(body,darkArmor,[[68,6.5,6.5],[58,8,7.5],[52,20.5,11],[43,23.5,13.5,-1],[32,19.5,12.5],[19,15,10],[9,16.5,11],[0,18.5,12.5],[-8,16,11],[-13,6,6],[-14,0]])
 // 6 iconic Asgardian silver chest discs
 for(let r=0;r<3;r++)for(let s of [-1,1]){
  let disc=mesh(body,new T.CylinderGeometry(.045,.045,.02,14),silver,s*(.075-r*.008),.47-r*.1,-.125)
  disc.rotation.x=pi/2
  const rim=mesh(body,new T.TorusGeometry(.043,.005,6,32),gold,s*(.075-r*.008),.47-r*.1,-.138)
  ball(body,darkArmor,rim.position.x,rim.position.y,-.137,.032,.032,.006)
 }
 taper(body,gold,.075,.188,.188,.07,.72)

 let head=portrait=group(body,0,.736,-.018);head.scale.x=1/1.1
 buildFace(head,skin,0x7dd3fc,blonde,'beard')
 for(let j=-5;j<=5;j++){
  const lock=ball(head,blonde,j*.018,-.035+.009*Math.cos(j*7),.068-.001*j*j,.032,.154-.003*Math.abs(j),.047)
  lock.rotation.x=-.28+.08*Math.sin(j*4);lock.rotation.z=j*.04+.09*Math.cos(j*2)
 }

 for(let s of [-1,1]){
  ball(body,silver,s*.22,.48,0,.088,.07,.085)
  seamCurve(body,silver,.009,[s*19,49,-8],[s*16,37,-9],[s*11,24,-9],[0,13,-11.6])
  for(let n=0;n<3;n++)panel(body,darkArmor,[[10,56-n*3,-9],[22,55-n*3,-8],[30,49-n*3,-6],[27,46-n*3,-10],[13,51-n*3,-11]],s)
  let hip=group(avatar,s*.104,.956),knee=group(hip,0,-.45),foot=group(knee,0,-.42)
  shell(hip,darkArmor,[[6,0],[1,8.5,10.5],[-9,9.8,11.8],[-19,9.6,10.8,-1],[-34,7.8,8.8,-1],[-46,6.5,6.8],[-50,0]])
  shell(knee,darkArmor,[[4,5.8],[-5,6.8],[-14,7.8,8.8,2],[-23,6.8,7.8,2],[-36,5.2,5.8],[-45,5.8]])
  shell(foot,mat(0x3b281c,.2),[[7,5.8,6],[0,6.5,9.5,-2],[-3,7.2,14.5,-6.5],[-8,7.4,14.8,-6.8],[-8,0]])
  let arm=group(body,s*.245,.465),elbow=group(arm,0,-.322);arm.rotation.z=s*.12
  shell(arm,skin,[[8.5,0],[5.5,7.5,8.5],[-4,8.5,9.5],[-14,6.8,7.8],[-22,7,7.5],[-32,5.2],[-35,0]])
  shell(elbow,silver,[[5,0],[1,5.8],[-8,6.8],[-24,4.4],[-31,4.4,4.8]])
  buildHand(elbow,skin,silver,s)
  if(s===1){
   // Mjolnir hammer in Thor's right hand
   mjolnir=group(elbow,0,-.34,-.08)
   taper(mjolnir,mat(0x5c3a21,.15),0,.018,.018,.34)
   block(mjolnir,silver,0,-.18,0,.13,.13,.22)
   for(let j=0;j<6;j++)taper(mjolnir,gold,-.08+j*.043,.019,.019,.007)
   for(let z of [-1,1])block(mjolnir,darkArmor,0,-.18,z*.083,.135,.135,.008)
   block(mjolnir,lit(0x93c5fd),0,-.18,-.115,.08,.06,.01)
   mjolnir.rotation.x=-pi/2
  }
  legs.push([hip,knee,foot]);arms.push([arm,elbow])
 }
 drape(cape)
}

// 5: VESPER (Nevermore secret assassin)
function vesper(glow){
 const armor=new T.MeshStandardMaterial({color:0x231f2e,metalness:.55,roughness:.35})
 const coat=new T.MeshStandardMaterial({color:0x12101a,metalness:.14,roughness:.78})
 const trim=new T.MeshStandardMaterial({color:0xff4d6d,metalness:.5,roughness:.3})
 const skin=new T.MeshStandardMaterial({color:0xd6c7c2,metalness:.04,roughness:.58})
 const hair=new T.MeshStandardMaterial({color:0x0f0e14,metalness:.08,roughness:.68})

 shell(body,coat,[[68,6.5,6.5],[58,8,7.5],[52,19.5,11],[43,22,13,-1],[32,19,12],[19,15,10],[9,16.5,11],[0,18,12],[-8,16,11],[-13,6,6],[-14,0]])
 shell(body,armor,[[54,8.5,7.8],[48,20.5,11.5],[40,22,13],[32,19,12]])
 let head=portrait=group(body,0,.736,-.018)
 buildFace(head,skin,0xff5757,hair,'hooded')
 shell(head,coat,[[19,0,0,6],[16,8.5,9.5,4],[11,12.5,14.5,1],[7,13.2,15.5,0],[5,13.2,10,4],[-6,13.2,12,4],[-15,15.5,13,5],[-20,18.5,13,5]])
 for(let s of [-1,1]){
  seamCurve(head,coat,.023,[0,8,-13.6],[s*7,6.7,-11],[s*10,0,-6],[s*13,-14,-6])
  seamCurve(head,trim,.003,[0,8,-16],[s*7,6.7,-13.4],[s*10,0,-8.4],[s*13,-14,-8.4])
  panel(body,armor,[[2,51,-13],[16,53,-9],[22,45,-7],[16,35,-10],[2,28,-13]],s)
 }
 shell(head,armor,[[0,8.6,10,-2.4],[-3,8.8,11,-3],[-9,7.5,9,-3],[-13,4,7,-4]])
 for(let s of [-1,1]){
  let hip=group(avatar,s*.102,.956),knee=group(hip,0,-.45),foot=group(knee,0,-.42)
  shell(hip,coat,[[6,0],[1,8.5,10.5],[-9,9.8,11.8],[-19,9.6,10.8,-1],[-34,7.8,8.8,-1],[-46,6.5,6.8],[-50,0]])
  shell(knee,coat,[[4,5.8],[-5,6.8],[-14,7.8,8.8,2],[-23,6.8,7.8,2],[-36,5.2,5.8],[-45,5.8]])
  shell(foot,armor,[[7,5.8,6],[0,6.5,9.5,-2],[-3,7.2,14.5,-6.5],[-8,7.4,14.8,-6.8],[-8,0]])
  let arm=group(body,s*.236,.465),elbow=group(arm,0,-.322);arm.rotation.z=s*.12
  shell(arm,coat,[[8.5,0],[5.5,7.5,8.5],[-4,8.5,9.5],[-14,6.8,7.8],[-22,7,7.5],[-32,5.2],[-35,0]])
  shell(elbow,armor,[[5,0],[1,5.8],[-8,6.8],[-24,4.4],[-31,4.4,4.8]])
  buildHand(elbow,armor,trim,s)
  let sword=group(body,0,.32,.21);sword.rotation.z=s*.688
  for(let k=0;k<6;k++)taper(sword,k%2?armor:trim,.433+k*.028,.032,.032,.019)
  block(sword,armor,0,0,0,.048,1.18,.04);block(sword,glow,0,.398,0,.205,.032,.055)
  legs.push([hip,knee,foot]);arms.push([arm,elbow])
 }
 drape(coat)
}

let portrait,drapery
// A single pleated surface follows the shoulders. Motion travels towards the hem.
function drape(fabric){
 const cols=renderer.cpu?10:30,rows=renderer.cpu?8:20
 const geo=new T.PlaneGeometry(1,1,cols,rows)
 const cloth=fabric.clone()
 cloth.side=T.DoubleSide;cloth.vertexColors=true
 const colors=[],edge=new T.Color(i===2?0xeab452:i===4?0x972f27:0xf04d6a)
 for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
  const tint=(x===0||x===cols||y===rows)?edge:fabric.color
  colors.push(tint.r,tint.g,tint.b)
 }
 cloth.color.set(0xffffff)
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const panel=mesh(body,geo,cloth,0,.555,i===5?.275:.145)
 panel.frustumCulled=false
 drapery={geo,cols,rows,flow:0}
 ripple(0,0)
}
function ripple(speed,d){
 if(!drapery)return
 const {geo,cols,rows}=drapery,pos=geo.attributes.position
 drapery.flow+=(Math.min(1,speed/9)-drapery.flow)*(1-Math.exp(-6*d))
 const flow=drapery.flow
 for(let y=0;y<=rows;y++){
  const t=y/rows,wave=Math.sin(5*time-6*t),angle=.16+flow*.86+.09*wave
  for(let x=0;x<=cols;x++){
   const u=x/cols*2-1,fold=Math.cos(14*u+.55*wave*t)
   const len=t*((i===5?.94:1.28)-.11*u*u+.018*fold)
   pos.setXYZ(y*(cols+1)+x,u*(.214+t*(i===2?.27:.155))+.054*t*t*wave,
    -len*Math.cos(angle)-.034*u*u,len*Math.sin(angle)+fold*(.016+t*.027)+.054*(1-u*u))
  }
 }
 pos.needsUpdate=true;geo.computeVertexNormals()
}
// Coordinates are in centimetres. The outer lip follows the host surface,
// while the inset facets catch the light as the character turns.
function panel(parent,m,points,side=1,front=-1,rise=.35){
 const verts=[],idx=[],n=points.length
 const center=points.reduce((v,p)=>v.add(V(...p)),V()).divideScalar(n)
 const normal=V().crossVectors(V(...points[0]).sub(center),V(...points[1]).sub(center))
 const flip=normal.z*side*front<0
 function tri(a,b,c){idx.push(a,flip?c:b,flip?b:c)}
 for(const [level,lift] of [[1,-.32],[.98,0],[.88,rise]]){
  for(const p of points){
   const v=V(...p).lerp(center,1-level)
   verts.push(side*v.x*.01,v.y*.01,(v.z+lift*front)*.01)
  }
 }
 verts.push(side*center.x*.01,center.y*.01,(center.z+rise*1.4*front)*.01)
 for(let j=0;j<n;j++){
  const k=(j+1)%n
  for(let a of [0,n]){
   tri(a+j,a+k,a+n+k);tri(a+j,a+n+k,a+n+j)
  }
  tri(n*2+j,n*2+k,n*3)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx)
 // Smooth the enamel across the crown but keep the bevel edges sharp.
 geo.computeVertexNormals()
 const flat=geo.toNonIndexed();flat.computeVertexNormals()
 const normalOut=flat.attributes.normal,v=V(),smooth=V()
 for(let j=0;j<idx.length;j++){
  if(j%15<12)continue
  v.fromBufferAttribute(normalOut,j)
  smooth.fromBufferAttribute(geo.attributes.normal,idx[j])
  if(v.dot(smooth)>.18)v.lerp(smooth,.84).normalize()
  normalOut.setXYZ(j,v.x,v.y,v.z)
 }
 return mesh(parent,flat,m)
}
function armourDetails(head,red,gold,steel,light){
 const accent=mat(0xb30f17,.77),chrome=mat(0x86929b,.81)
 const white=lit(0xe8ffff);white.toneMapped=false
 shell(body,steel,[[63,7,7],[58,9,9],[55,12,11],[54,11,10]])
 shell(body,red,[[59,10,9.5],[57,13,11],[54,16,12],[52,13,10]])
 shell(body,steel,[[13,16.3,11.7],[7,17.9,12.4],[1,19.1,13],[-5,18,13]])
 for(let z of [-1,1]){
  for(let j=0;j<4;j++){
   const y=33-j*6.45,w=15-j*.8,d=13.45-j*.51
   panel(body,j%2?accent:red,[[-w,y+1,z*(d-4)],[-6,y-1,z*d],[0,y-1.6,z*(d+.7)],[6,y-1,z*d],[w,y+1,z*(d-4)],[w-1,y-4,z*(d-4)],[0,y-7.4,z*(d+.2)],[1-w,y-4,z*(d-4)]],1,z,.5)
  }
 }
 for(let s of [-1,1]){
  // Brow, temple recess, cheek and jaw.
  panel(head,gold,[[.02,10,-10],[6.4,11,-7.9],[8.7,6,-8.8],[7,3.3,-11.4],[1,2.4,-13.1],[0,3,-13.1]],s,-1,.19)
  panel(head,steel,[[.65,2.25,-13.45],[7.35,3.42,-11.6],[6.4,.72,-12.1],[1.92,.18,-13.25]],s,-1,.12)
  panel(head,white,[[1.02,1.93,-13.8],[6.78,2.83,-12.25],[5.9,1.39,-12.7],[2.12,.84,-13.7]],s,-1,.08)
  panel(head,gold,[[0,2.41,-13.41],[1.9,.17,-13.25],[6.5,.55,-11.85],[7.7,-2.4,-10.3],[4.3,-6.5,-11.8],[0,-6.3,-12.55]],s,-1,.24)
  panel(head,accent,[[7.8,1,-10.6],[9.35,-1.75,-7.3],[7.5,-7,-8],[4.3,-11,-10.3],[4.5,-6.8,-11.7]],s)
  panel(head,red,[[0,14.8,1],[6,13,2],[9,8,5],[8,3,8],[4,1,11],[0,2,11.6]],s,1)
  let ear=mesh(head,new T.CylinderGeometry(.042,.042,.022,18),steel,.101*s,.004,.005)
  ear.rotation.z=pi/2
  mesh(head,new T.TorusGeometry(.034,.005,6,20),gold,.114*s,.004,.005).rotation.y=pi/2
  // Swept pectoral plates, split around the recessed reactor.
  panel(body,red,[[.2,54,-13],[9,55,-12],[21,50,-8],[23,44,-8],[18,36,-12],[9,34,-15],[5.1,38,-15.8],[6.9,43,-16],[4,48.5,-15],[.2,50,-14.6]],s,-1,.65)
  panel(body,gold,[[8,53,-12.8],[17,54,-9],[22,50,-7.8],[16,50,-11.5]],s)
  panel(body,steel,[[7.8,34,-14],[18,36,-9.9],[15,31,-10],[7,29,-13.5]],s)
  // Layered scapular shields, vent slots and lower rib guards.
  panel(body,red,[[2,54,11.2],[12,56,9.7],[21,49,7.1],[22,41,6.5],[17,33,9.4],[8,32,13.8],[3,38,14.5]],s,1,.65)
  panel(body,steel,[[5,49,14],[17,50,10.4],[15.1,39,12.8],[6,36,14.9]],s,1,.46)
  for(let k=0;k<5;k++){
   const y=48-k*2.05
   const slat=group(body,s*(.11-.001*k),y*.01,.133+.003*k)
   slat.rotation.set(.06,s*.29,s*.21)
   block(slat,k===0?light:k===4?gold:red,0,0,0,.091-k*.006,.009,.013)
  }
  for(let j=0;j<3;j++){
   let y=36-j*7
   panel(body,j===1?gold:accent,[[7,y,13.8-j*.63],[18-j,y+4,9],[16-j,y-2,9],[8,y-5,12.6-j*.56]],s,1)
  }
  seamCurve(body,steel,.004,[s*.58,52,-13.75],[s*5,49,-15.75],[s*7.7,43,-16.36],[s*5.6,38,-16.2],[s*9,33.7,-15.24])
  seamCurve(body,accent,.005,[s*19,48,-10],[s*16.3,43,-13.82],[s*11.4,37,-15.46])
  const [arm,forearm]=arms[s===1?1:0], [hip,knee,foot]=legs[s===1?1:0]
  shell(arm,red,[[10,0],[9.7,6,6],[7.6,9,9.5],[4,10.2,11],[-5,10.8,11.5],[-7,10.6,11.3]])
  shell(arm,steel,[[-7.4,11.4,12],[-9,10.5,11],[-10,9.4,10]])
  shell(arm,gold,[[-9,10.6,11.1],[-10,10.1,10.65],[-11.4,8,9]])
  shell(arm,steel,[[-25,6.7,7.2],[-28,6.8,7],[-31,6,6],[-35,4,5]])
  shell(forearm,red,[[-4,6.8,7],[-7,8.3,8.4],[-15,7.3,7.6],[-26,4.9,5.8]])
  shell(forearm,steel,[[-25,5.3,6.1],[-27,5.1,5.9],[-29,4.6,5.2]])
  for(let z of [-1,1]){
   panel(arm,accent,[[-6,6,z*8],[3,7,z*9],[9,2,z*7],[9,-5,z*7],[1,-7,z*11.8],[-6,-5,z*10.4]],s,z,.7)
   seamCurve(arm,steel,.004,[-s*7,4,z*8],[0,5.7,z*10.8],[s*7,4,z*8.65],[s*10,-3,z*5.2])
   panel(forearm,gold,[[0,-6,z*8.8],[5,-9,z*7.6],[2,-21,z*6.9],[0,-23,z*6.8]],s,z)
   panel(hip,red,[[1,-6,z*12],[8,-9,z*8],[8,-23,z*7],[4,-32,z*8],[1,-23,z*11.8]],s,z)
   panel(knee,red,[[-5,-10,z*7.8],[0,-6,z*8],[5,-10,z*7.8],[3,-24,z*8],[0,-32,z*7],[-3,-24,z*8]],s,z)
  }
  panel(knee,accent,[[-6,3,-7],[0,6,-9],[6,3,-7],[7,-3,-8],[0,-10,-9],[-7,-3,-8]])
  shell(foot,steel,[[-6,7.6,15,-6],[-8,7.6,15,-6],[-8.5,0]])
 }
 panel(head,steel,[[-4,-6.3,-12],[0,-5.98,-12.8],[4,-6.3,-12],[4.2,-7.1,-12],[0,-6.8,-12.8],[-4.2,-7.1,-12]])
 panel(head,gold,[[-4,-7.1,-12],[0,-6.98,-12.6],[4,-7.1,-12],[3.1,-10.6,-11.3],[-3.1,-10.6,-11.3]])
 panel(head,red,[[-4.1,13,-6.9],[4.1,13,-6.9],[3.1,7.4,-13.1],[-3.1,7.4,-13.1]])
 for(let k=0;k<6;k++){
  let y=.511-k*.056
  panel(body,steel,[[-3.1,y*100+2.8,14.7],[3.1,y*100+2.8,14.7],[2.3,y*100-1.6,14.8],[0,y*100-2.65,14.7],[-2.3,y*100-1.6,14.8]],1,1,.65)
  block(body,k===1||k===2?light:chrome,0,y,.158,.027,.006,.006)
 }
}
