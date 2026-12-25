// Self-contained GLB binary loader with PBR textures & skeletal rig support
const modelFiles=['spiderman','ironman','strange','hulk','thor',null,'doom','thanos']
const modelHeights=[1.86,1.96,1.91,2.36,2.07,1.85,1.94,2.04]

async function loadGLB(index,signal,progress){
 const path=modelFiles[index]+'.glb'
 // High prefers the original meshes, including both curtain actors.
 const roots=gfxQuality==='high'?['models/']:index>=6?['models/mobile/','models/']:
  index===4?['models/']:[index===0||index===3?'models/runtime/':'models/','models/mobile/']
 for(const [attempt,root] of roots.entries()){
  const request=new AbortController()
  const cancel=()=>request.abort()
  if(signal.aborted)throw new DOMException('Cancelled','AbortError')
  signal.addEventListener('abort',cancel,{once:true})
  let timer
  function heartbeat(){
   clearTimeout(timer)
   timer=setTimeout(cancel,30000)
  }
  try{
   heartbeat()
   return await readHeroGLB(index,root+path,request.signal,progress,heartbeat)
  }catch(error){
   if(signal.aborted||attempt===roots.length-1)throw error
   console.warn('Retrying model from alternate asset',path,error)
  }finally{
   clearTimeout(timer)
   signal.removeEventListener('abort',cancel)
  }
 }
}

async function readHeroGLB(index,url,signal,progress,heartbeat){
 const res=await fetch(url,{signal})
 if(!res.ok)throw new Error('Model download failed: '+res.status)
 const total=Number(res.headers?.get('content-length'))
 let buf
 if(total>0&&res.body?.getReader&&!res.headers.get('content-encoding')){
  const reader=res.body.getReader(),bytes=new Uint8Array(total)
  let offset=0
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   bytes.set(value,offset);offset+=value.length
   heartbeat();progress?.(offset/total)
  }
  if(offset!==total)throw Error('Incomplete model')
  buf=bytes.buffer
 }else buf=await res.arrayBuffer()
 heartbeat()
 const dv=new DataView(buf)
 if(dv.getUint32(0,true)!==0x46546C67)throw new Error('Invalid GLB header')

 let off=12,json=null,bin=null
 while(off<buf.byteLength){
  const len=dv.getUint32(off,true),type=dv.getUint32(off+4,true)
  const slice=new Uint8Array(buf,off+8,len)
  if(type===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(slice))
  else if(type===0x004E4942)bin=slice
  off+=8+len
 }

 const compSize={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}
 const typeCount={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
 const ArrType={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}

 function getAcc(idx){
  const acc=json.accessors[idx],bv=json.bufferViews[acc.bufferView]
  const nComp=typeCount[acc.type],bOff=(bv.byteOffset||0)+(acc.byteOffset||0)
  const stride=bv.byteStride||0,cSize=compSize[acc.componentType],TA=ArrType[acc.componentType]
  if(!stride||stride===nComp*cSize){
   return new TA(bin.buffer,bin.byteOffset+bOff,acc.count*nComp)
  }
  const out=new TA(acc.count*nComp),bView=new DataView(bin.buffer,bin.byteOffset,bin.byteLength)
  for(let k=0;k<acc.count;k++)for(let j=0;j<nComp;j++){
   const pos=bOff+k*stride+j*cSize
   if(acc.componentType===5126)out[k*nComp+j]=bView.getFloat32(pos,true)
   else if(acc.componentType===5123)out[k*nComp+j]=bView.getUint16(pos,true)
   else if(acc.componentType===5121)out[k*nComp+j]=bView.getUint8(pos)
   else if(acc.componentType===5125)out[k*nComp+j]=bView.getUint32(pos,true)
  }
  return out
 }

 // Separate colour images from linear normal, roughness and metalness data.
 const textures=new Map(),ready=[]
 function texture(ref,srgb=false){
  const id=json.textures[ref.index].source,key=id+':'+srgb
  if(textures.has(key))return textures.get(key)
  const img=json.images[id],bv=json.bufferViews[img.bufferView]
  const blob=new Blob([new Uint8Array(bin.buffer,bin.byteOffset+(bv.byteOffset||0),bv.byteLength)],{type:img.mimeType})
  const image=new Image(),url=URL.createObjectURL(blob),tex=new T.Texture(image)
  tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace
  const pending=new Promise((resolve,reject)=>{
   const abort=()=>reject(new DOMException('Cancelled','AbortError'))
   signal.addEventListener('abort',abort,{once:true})
   image.onload=()=>{
    signal.removeEventListener('abort',abort)
    try{
     // Bound decoded texture memory on phones without changing geometry or joints.
     const edge=Math.max(image.width,image.height)
     const limit=gfxQuality==='high'?(compactDevice?2048:Infinity):compactDevice||gfxQuality==='low'?1024:Infinity
     if(edge>limit){
      const canvas=document.createElement('canvas')
      canvas.width=Math.max(1,Math.round(image.width*limit/edge))
      canvas.height=Math.max(1,Math.round(image.height*limit/edge))
      const ctx=canvas.getContext('2d')
      if(ctx){ctx.drawImage(image,0,0,canvas.width,canvas.height);tex.image=canvas}
     }
     tex.needsUpdate=true;resolve()
    }catch(error){reject(error)}
   }
   image.onerror=()=>{
    signal.removeEventListener('abort',abort)
    reject(new Error('Texture decode failed: '+id))
   }
   image.src=url
  }).finally(()=>URL.revokeObjectURL(url))
  ready.push(pending);textures.set(key,tex);return tex
 }
 const materials=json.materials.map(m=>{
  const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1]
  // The raised threads are sub-pixel at gameplay distance. Their silhouette
  // supplies the detail without three more texture lookups per fragment.
  if(index===0&&m.name==='webs'&&gfxQuality!=='high'){
   return new T.MeshLambertMaterial({color:0x121119,name:m.name})
  }
  const mat=new T.MeshStandardMaterial({
   name:m.name,color:new T.Color(...c.slice(0,3)),metalness:p.metallicFactor??(p.metallicRoughnessTexture?1:.08),
   roughness:p.roughnessFactor??1,side:m.doubleSided?T.DoubleSide:T.FrontSide,
   transparent:m.alphaMode==='BLEND',depthWrite:m.alphaMode!=='BLEND',
   opacity:c[3],alphaTest:m.alphaMode==='MASK'?(m.alphaCutoff??.5):0,
   envMapIntensity:index===1?2.25:.43
  })
  if(p.baseColorTexture)mat.map=texture(p.baseColorTexture,true)
  if(p.metallicRoughnessTexture)mat.metalnessMap=mat.roughnessMap=texture(p.metallicRoughnessTexture)
  if(m.normalTexture){mat.normalMap=texture(m.normalTexture);mat.normalScale.setScalar(m.normalTexture.scale??1)}
  if(m.occlusionTexture)mat.aoMap=texture(m.occlusionTexture)
  if(m.emissiveFactor){mat.emissive.fromArray(m.emissiveFactor);if(m.emissiveTexture)mat.emissiveMap=texture(m.emissiveTexture,true)}
  return mat
 })
 await Promise.all(ready)
 if(signal.aborted){textures.forEach(t=>t.dispose());throw new DOMException('Cancelled','AbortError')}
 // Build nodes & bones
 const jointSet=new Set();
 (json.skins||[]).forEach(sk=>sk.joints.forEach(j=>jointSet.add(j)))

 const nodeObjs=json.nodes.map((n,idx)=>{
  const obj=jointSet.has(idx)?new T.Bone():new T.Group()
  obj.name=n.name||('node_'+idx)
  if(n.translation)obj.position.set(...n.translation)
  if(n.rotation)obj.quaternion.set(...n.rotation)
  if(n.scale)obj.scale.set(...n.scale)
  if(n.matrix){const m=new T.Matrix4().fromArray(n.matrix);m.decompose(obj.position,obj.quaternion,obj.scale)}
  return obj
 })

 json.nodes.forEach((n,idx)=>{
  if(n.children)n.children.forEach(c=>nodeObjs[idx].add(nodeObjs[c]))
 })

 // Build skeletons
 const skeletons=(json.skins||[]).map(sk=>{
  const bones=sk.joints.map(j=>nodeObjs[j])
  const invMats=[]
  if(sk.inverseBindMatrices!==undefined){
   const arr=getAcc(sk.inverseBindMatrices)
   for(let k=0;k<bones.length;k++)invMats.push(new T.Matrix4().fromArray(arr,k*16))
  }
  return new T.Skeleton(bones,invMats)
 })

 // Attach meshes (defer SkinnedMesh.bind until full hierarchy & scale are applied)
 const pendingBinds=[]
 json.nodes.forEach((n,idx)=>{
  if(n.mesh===undefined)return
  const mDef=json.meshes[n.mesh]
  mDef.primitives.forEach(prim=>{
   const g=new T.BufferGeometry()
   const at=prim.attributes
   if(at.POSITION!==undefined)g.setAttribute('position',new T.BufferAttribute(getAcc(at.POSITION),3))
   if(at.NORMAL!==undefined)g.setAttribute('normal',new T.BufferAttribute(getAcc(at.NORMAL),3))
   if(at.TEXCOORD_0!==undefined)g.setAttribute('uv',new T.BufferAttribute(getAcc(at.TEXCOORD_0),2))
   if(at.JOINTS_0!==undefined)g.setAttribute('skinIndex',new T.BufferAttribute(getAcc(at.JOINTS_0),4))
   if(at.WEIGHTS_0!==undefined)g.setAttribute('skinWeight',new T.BufferAttribute(getAcc(at.WEIGHTS_0),4,!!json.accessors[at.WEIGHTS_0].normalized))
   if(prim.indices!==undefined)g.setIndex(new T.BufferAttribute(getAcc(prim.indices),1))
   if(at.NORMAL===undefined)g.computeVertexNormals()
   const mat=prim.material!==undefined?materials[prim.material]:new T.MeshStandardMaterial({color:0x4b8f48})
   let meshObj
   if(n.skin!==undefined&&skeletons[n.skin]){
    meshObj=new T.SkinnedMesh(g,mat)
    pendingBinds.push([meshObj,skeletons[n.skin]])
   }else{
    meshObj=new T.Mesh(g,mat)
   }
   meshObj.castShadow=gfxQuality==='high';meshObj.receiveShadow=true;meshObj.frustumCulled=false
   nodeObjs[idx].add(meshObj)
  })
 })

 const root=new T.Group()
 const sceneDef=json.scenes[json.scene||0]
 sceneDef.nodes.forEach(ni=>root.add(nodeObjs[ni]))

 // glTF inverse bind matrices already include each mesh transform.
 pendingBinds.forEach(([mesh,sk])=>{mesh.bind(sk,new T.Matrix4());mesh.normalizeSkinWeights()})
 root.updateMatrixWorld(true)
 const joints=pendingBinds.length?namedBones(index,nodeObjs):skinStatic(root,index)
 root.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(root,true),height=modelHeights[index]
 const outer=new T.Group(),scale=height/(bounds.max.y-bounds.min.y)
 outer.add(root);root.scale.setScalar(scale);root.rotation.y=Math.PI
 root.position.y=-bounds.min.y*scale
 outer.updateMatrixWorld(true)
 return prepareMotion(outer,joints,index,height)
}

function namedBones(index,nodes){
 const joint={}
 for(const bone of nodes){
  if(!bone.isBone)continue
  const name=bone.name.toLowerCase().replace('mixamorig:','').replace(/(_\d+)+$/,'')
  for(const side of ['l','r']){
   const long=side==='l'?'left':'right'
   const names={
    Arm:[long+'arm','upperarm_'+side,'arm_stretch.'+side],
    Elbow:[long+'forearm','lowerarm_'+side,'forearm_stretch.'+side],
    Hand:[long+'hand','hand_'+side,'hand.'+side],
    Hip:[long+'upleg','thigh_'+side,'thigh_stretch.'+side],
    Knee:[long+'leg','calf_'+side,'leg_stretch.'+side],
    Foot:[long+'foot','foot_'+side,'foot.'+side]
   }
   for(const [key,aliases] of Object.entries(names))if(aliases.includes(name))joint[side+key]=bone
  }
  if(['spine1','spine_02','spine_02.x'].includes(name)||(name==='spine'&&!joint.chest))joint.chest=bone
  if(['head','head.x'].includes(name))joint.head=bone
 }
 return joint
}

// The two OBJ conversions have no armature. Reconstruct their bind poses
// in metres. Blend adjacent segments over the joint instead of splitting faces.
function skinStatic(root,index){
 const thor=index===4,unit=thor?1:.001,parts=[],joint={},ids={},bones=[]
 root.traverse(o=>{if(o.isMesh)parts.push(o)})
 const origin=new T.Group();root.add(origin)
 function bone(name,parent,x,y,z){
  const b=new T.Bone();b.name=name
  b.position.set(x,y,z)
  if(parent)b.position.sub(joint[parent].userData.bindPoint)
  b.userData.bindPoint=V(x,y,z)
  ;(joint[parent]||origin).add(b);joint[name]=b;ids[name]=bones.length;bones.push(b)
 }
 bone('base',null,0,thor?1.06:.966,0)
 bone('chest','base',0,thor?1.25:1.105,0)
 bone('head','chest',0,thor?1.79:1.585,0)
 if(thor)bone('cape','chest',0,1.57,-.21)
 for(const s of [-1,1]){
  const l=s===1?'l':'r'
  bone(l+'Arm','chest',s*(thor?.294:.228),thor?1.622:1.437,-.026)
  bone(l+'Elbow',l+'Arm',s*(thor?.483:.304),thor?1.334:1.126,-.024)
  bone(l+'Hand',l+'Elbow',s*(thor?.62:.366),thor?1.109:.952,.024)
  // The converted gauntlets have no finger bones. Weight the palm and
  // distal plates separately so the fingers can close around the drape.
  if(!thor){
   bone(l+'Knuckles',l+'Hand',s*.387,.88,.036)
   bone(l+'Tips',l+'Knuckles',s*.392,.844,.038)
  }
  bone(l+'Hip','base',s*(thor?.121:.101),thor?1.051:.948,.005)
  bone(l+'Knee',l+'Hip',s*(thor?.152:.142),thor?.562:.509,.011)
  bone(l+'Foot',l+'Knee',s*.154,thor?.15:.101,-.028)
 }
 root.updateMatrixWorld(true)
 const sk=new T.Skeleton(bones)
 for(const [n,part] of parts.entries()){
  const geo=part.geometry
  geo.applyMatrix4(part.matrixWorld);geo.scale(unit,unit,unit)
  const pos=geo.attributes.position,indices=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4)
  for(let v=0;v<pos.count;v++){
   const x=Math.abs(pos.getX(v)),y=pos.getY(v),z=pos.getZ(v),l=pos.getX(v)>0?'l':'r'
   function mix(a,b,t){
    t=T.MathUtils.clamp(t,0,1);t=t*t*(3-2*t)
    indices[4*v]=ids[a];indices[4*v+1]=ids[b];weights[4*v]=1-t;weights[4*v+1]=t
   }
   if(thor&&n===1)mix('rHand','rHand',1)
   else if(thor&&z<-.184&&y<1.74)mix('cape','chest',(y-1.35)/.38)
   else if(y>(thor?1.73:1.55)&&x<(thor?.25:.16))mix('chest','head',(y-(thor?1.738:1.548))/.1)
   else if(y>(thor?.925:.733)&&x>(thor?.285+(1.57-y)*.39:.207+Math.max(0,1.37-y)*.092)){
    const elbow=thor?1.336:1.127,wrist=thor?1.11:.95
    if(y>elbow+.13)mix('chest',l+'Arm',(x-(thor?.245:.192))/.092)
    else if(y>wrist+.105)mix(l+'Elbow',l+'Arm',(y-elbow+.066)/.132)
    else if(!thor&&y<.902){
     if(y>.856)mix(l+'Knuckles',l+'Hand',(y-.856)/.046)
     else mix(l+'Tips',l+'Knuckles',(y-.822)/.034)
    }
    else mix(l+'Hand',l+'Elbow',(y-wrist+.048)/.096)
   }else if(y<(thor?1.11:.995)){
    const knee=thor?.565:.516,ankle=thor?.156:.117
    if(y>knee+.17)mix(l+'Hip','base',(y-(thor?.954:.858))/.143)
    else if(y>ankle+.13)mix(l+'Knee',l+'Hip',(y-knee+.069)/.138)
    else mix(l+'Foot',l+'Knee',(y-ankle+.056)/.112)
   }else mix('base','chest',(y-(thor?1.08:.995))/.23)
  }
  geo.setAttribute('skinIndex',new T.BufferAttribute(indices,4))
  geo.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  const piece=new T.SkinnedMesh(geo,part.material)
  piece.bind(sk,new T.Matrix4());piece.castShadow=gfxQuality==='high';piece.receiveShadow=true;piece.frustumCulled=false
  part.removeFromParent();origin.add(piece)
  if(thor&&n===1)joint.weapon=piece
 }
 return joint
}

// Work in the character's rest frame. Each imported skeleton uses different
// local bone axes, so convert the logical rotation into its parent's frame.
function prepareMotion(root,bones,index,height){
 const pose={},feet={},q=new T.Quaternion(),e=new T.Euler()
 for(const key of ['chest','head','lArm','lElbow','lHand','lHip','lKnee','lFoot','rArm','rElbow','rHand','rHip','rKnee','rFoot','cape']){
  const b=bones[key]
  if(!b){if(key==='cape')continue;throw Error('Missing joint '+key)}
  const basis=b.parent.getWorldQuaternion(new T.Quaternion()).normalize()
  pose[key]={bone:b,rest:b.quaternion.clone(),basis,inverse:basis.clone().invert(),last:new T.Quaternion()}
 }
 for(const side of ['l','r']){
  const delta=bones[side+'Elbow'].getWorldPosition(V()).sub(bones[side+'Arm'].getWorldPosition(V()))
  // Mixamo's upper and lower arm bind directions are different. Express
  // both in the same arm-down frame before applying the captured hinge.
  {
   const down=V(0,-1,0),elbow=bones[side+'Elbow'],hand=bones[side+'Hand']
   const fore=hand.getWorldPosition(V()).sub(elbow.getWorldPosition(V())).normalize()
   const upperFrame=new T.Quaternion().setFromUnitVectors(delta.normalize(),down)
   const foreFrame=new T.Quaternion().setFromUnitVectors(fore.applyQuaternion(upperFrame),down).multiply(upperFrame)
   pose[side+'Arm'].after=upperFrame
   pose[side+'Elbow'].before=upperFrame.clone().invert()
   pose[side+'Elbow'].after=foreFrame
   pose[side+'Hand'].before=foreFrame.clone().invert()
   pose[side+'Hand'].after=foreFrame
  }
  feet[side]=bones[side+'Foot'].getWorldPosition(V()).y
 }
 function turn(key,x,y,z,smoothing,maxAngle=Infinity){
  const p=pose[key]
  q.setFromEuler(e.set(x,y,z,'YXZ'))
  if(p.before)q.premultiply(p.before)
  if(p.after)q.multiply(p.after)
  if(!first&&maxAngle!==Infinity){
   const angle=p.last.angleTo(q)
   if(angle*smoothing>maxAngle)smoothing=maxAngle/angle
  }
  p.last.slerp(q,smoothing)
  p.bone.quaternion.copy(p.inverse).multiply(p.last).multiply(p.basis).multiply(p.rest).normalize()
 }
 // Find a few actual sole vertices on each side, including the heel and
 // toe. Ankle height alone misses contact when a recorded foot rolls over.
 const kneeOrigin=bones.lKnee.getWorldPosition(V())
 const legLengths=[bones.lHip,bones.lFoot].map(b=>b.getWorldPosition(V()).distanceTo(kneeOrigin))
 const probes=new Map()
 root.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const pos=o.geometry.attributes.position,point=V()
  const stride=Math.max(1,Math.floor(pos.count/48000))
  for(let vertex=0;vertex<pos.count;vertex+=stride){
   o.getVertexPosition(vertex,point).applyMatrix4(o.matrixWorld)
   if(point.y>.085)continue
   // Keep the extreme toe and heel as well as the lowest points.
   for(const direction of [-1,1]){
    const key=(point.x<0?'left':'right')+direction
    const score=point.y+direction*point.z*1.8
    if(!probes.has(key)||probes.get(key).score>score)probes.set(key,{o,vertex,score})
   }
   const cell=Math.floor(point.x*14)+','+Math.floor(point.z*14)
   if(!probes.has(cell)||probes.get(cell).y>point.y)probes.set(cell,{o,vertex,y:point.y})
  }
 })
 const point=V()
 const fingers=[]
 if(index===0)root.traverse(b=>{
  const part=b.name.match(/(Left|Right)Hand(Index|Middle|Ring|Pinky)([123])_/)
  if(b.isBone&&part)fingers.push({b,rest:b.quaternion.clone(),side:part[1]==='Right'?1:0,web:['Middle','Ring'].includes(part[2]),curl:[0,.54,.78,.39][+part[3]],amount:0})
 })
 // Derive the flexion axis of each imported finger from its bind pose.
 const fist=[]
 if(index===3)for(const side of ['l','r']){
  const wrist=bones[side+'Hand']
  const thumb=wrist.children.find(b=>/Finger0_/.test(b.name))
  if(!thumb)continue
  const palm=thumb.getWorldPosition(V()).sub(wrist.getWorldPosition(V()))
  wrist.traverse(b=>{
   const part=b.name.match(/Finger([1-4])([12]?)_0/)
   if(!part||!b.children.length)return
   const tip=b.children[0].getWorldPosition(V()).sub(b.getWorldPosition(V()))
   const axis=tip.cross(palm).normalize().applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert())
   fist.push({b,axis,rest:b.quaternion.clone(),angle:part[2]==='1'?1.16:part[2]?.72:.76})
  })
 }
 const hinge=V(1,0,0)
 // Preserve the final local pose across casts, transfers and releases.
 const lastArmPose=new Map()
 // Correct only the visual root. The collision body and camera stay on their
 // original path, and the correction releases during the next swing phase.
 const planted=V(),balance=V(),delta=V(),inverseFacing=new T.Quaternion()
 let supportFoot=null
 function supportStep(dt,speed,enabled){
  const phase=(run/(2*pi)+.75)%1
  const foot=phase<.5?bones.lFoot:bones.rFoot
  const jog=T.MathUtils.smoothstep(speed,1.9,5.4)
  const mid=(phase%.5)-(.25-.06*jog)
  const stance=enabled&&speed>.55&&Math.abs(mid)<.21-.105*jog
  if(stance){
   const position=foot.matrixWorld.elements
   delta.set(position[12],0,position[14])
   if(supportFoot!==foot){
    planted.copy(balance).applyQuaternion(root.parent.quaternion).add(delta)
   }
   delta.subVectors(planted,delta).applyQuaternion(inverseFacing.copy(root.parent.quaternion).invert())
   delta.y=0
   delta.clampLength(0,.055)
   balance.add(delta.sub(balance).clampLength(0,dt*1.2))
  }else balance.multiplyScalar(Math.exp(-dt*(enabled?18:26)))
  supportFoot=stance?foot:null
  root.position.x+=balance.x
  root.position.z+=balance.z
 }
 let webRecovery=0
 let first=true,groundY=0,lastSpeed=0,inertia=0,weightShift=0
 function update(d,amp,air,flying,speed){
  root.position.z=0
  if(index===0)root.rotation.set(0,0,0)
  if(first&&index===1)for(const s of ['l','r']){
   bones[s+'Knuckles'].quaternion.identity()
   bones[s+'Tips'].quaternion.identity()
  }
  const w=first?1:1-Math.exp(-19*d),swinging=index===0&&active>0
  const phase=run,breath=Math.sin(time*2.3),idle=(1-amp)*(1-air),lift=Math.min(1,speed/13)
  const gait=T.MathUtils.smoothstep(speed,1.9,5.7)
  const crouch=Math.max(impact,windup?1-windup/jumpStyles[index].load:0)
  const rise=T.MathUtils.smoothstep(vy,-5,6)
  const heavy=index===3, agile=index===0
  const bank=swinging?(webSide?1:-1):0
  const reaching=swinging&&swing.next
  const exchange=reaching?T.MathUtils.smoothstep(reaching.age,0,reaching.hit):0
  const drive=swinging?Math.tanh(vy*.15):0
  const pull=swinging?T.MathUtils.smoothstep(castAge,0,.26)*(swing.zip?1:.66+.34*swing.tension):0
  const pitch=flying?-.08-1.04*suit.pace+.013*vy:swinging?.22:-(amp*(.055+.18*gait)+.38*crouch+air*(.07+.23*(1-rise)))
  const twist=Math.sin(phase)*amp*(heavy?.19:.126)
  const mix=performancePose.mix
  const wind=T.MathUtils.clamp(speed/16,0,1)
  const lean=heavy?.14*amp:index===1?.06*amp:index===2?-.045*amp:0
  const curl=pull*(.1+.32*drive-.13*swing.tension)
  const punch=heavy&&skill.age<.46?Math.sin(pi*T.MathUtils.smoothstep(skill.age,.025,.405)):0
  // Let the feet brake first. The torso follows and the head leads turns.
  const grounded=(1-air)*(climbing||active||flying||windup?0:1)
  const accel=first?0:(speed-lastSpeed)/Math.max(d,.001)
  lastSpeed=speed
  inertia+=(T.MathUtils.clamp(accel/28,-1,1)*grounded-inertia)*(1-Math.exp(-9*d))
  const relax=idle*grounded*(1-impact)*(1-T.MathUtils.smoothstep(speed,.24,1.62))
  const sway=Math.sin(time*1.06+index)*.55+.45*Math.sin(time*.52+index)
  const stance=[.16,.035,.045,.22,.085][index]*relax
  const lead=turnLean*grounded
  const gaitDrive=grounded*amp*(inStreet||crossing||acro||suit.moment||suit.throne?0:1)
  const chestRoll=(heavy?.064:.038)*Math.cos(phase-.33)*gaitDrive
  const strideTwist=(heavy?.055:.092)*Math.sin(phase-.18)*gaitDrive
  const inhale=relax*(.76*breath+.24*Math.sin(time*3.1+index))
  const brace=grounded*(suit.gait?.brake||0)
  const settle=grounded*impact*(heavy?.22:.15)
  // Shift over the supporting leg before lifting the other foot on a pivot.
  const pivot=(suit.gait?.pivot||0)*grounded
  const load=((heavy?.063:.039)*Math.min(1,speed/1.78)*(1-air)+.05*pivot)*Math.cos(phase-.23)-.056*lead
  weightShift+=(load+relax*(.027+.019*sway)-weightShift)*(1-Math.exp(-15*d))
  const recoil=-inertia*(heavy?.37:.28)
  turn('chest',
   mix(0,pitch+.022*inhale)-settle-lean+curl-.24*punch+.44*recoil-stance,
   mix(1,twist)+strideTwist+.16*lead+relax*(.11+.04*sway)-skill.side*.46*punch-bank*(.27*pull-.36*exchange),
   mix(2,.043*amp*Math.cos(phase))+chestRoll+(flying?suit.bank:suit.gait ? .21*lead : -turnLean*.2)-bank*(.28*pull-.23*exchange)-.038*relax*sway,w)
  turn('head',
   mix(3,-pitch*.73-.012*inhale)+settle*.63-curl*.74+lean*.62+stance*.74-.26*recoil,
   .44*lead-.095*relax-twist*.76-strideTwist*.76+relax*.073*Math.sin(time*.85),
   mix(4,0)-.73*chestRoll-.09*lead,first?1:1-Math.exp(-24*d))
  if(bones.cape)turn('cape',.09+.28*amp+.48*air+.085*wind+.043*Math.sin(time*4),.035*Math.sin(time*2)-turnLean*.26,0,w)
  // Track fast stance changes closely, then soften the last step.
  const striding=suit.gait&&!air&&!active&&!windup&&!acro&&!inStreet&&!crossing&&!suit.moment&&!suit.throne
  const legBlend=striding?1-Math.exp(-(19+49*gait*(1-.76*suit.gait.brake))*d):w
  const legLimit=striding?15*d:Infinity
  // Hold the same wrist for the whole swing, even when crossing the anchor.
  const line=swinging?root.parent.worldToLocal(target.position.clone()).sub(V(webSide?.19:-.19,1.49,0)).applyQuaternion(q.copy(pose.chest.last).invert()).normalize():null
  for(const side of ['l','r']){
   const right=side==='r',sign=right?1:-1,t=phase+(right?Math.PI:0)
   // Phase offset compensates for joint smoothing at higher cadence.
   const cycle=t+Math.atan(Math.min(speed*2,15)/19)
   const stride=amp*Math.sin(cycle),bend=amp*Math.max(0,Math.cos(cycle))
   const support=amp*Math.max(0,-Math.cos(cycle))
   let upper=-.14-(.51+.31*gait)*stride-.26*amp*gait-.48*crouch
   let fore=.18+amp*(.24+.81*gait)+.12*bend,spread=heavy?.34:.18,wrist=0
   let thigh=(.62+.06*gait)*stride+(.4+.29*gait)*bend+.13*support+.53*crouch
   let shin=-.075-(.74+.63*gait)*bend-.26*support-1.04*crouch
   if(air>.01){
    const tuck=right?1:.3
    thigh+=air*(tuck*(.59+.66*rise)-.27+.54*(1-rise))
    shin-=air*(.36+.58*tuck+.25*rise)
    upper+=air*(rise*1.8-.48)
    spread+=air*(agile?.99:.59)*(1-.55*rise)
    fore+=air*.26
   }
   if(flying){
    const flight=suit.pace
    thigh=-1.13*flight+.075+sign*(.12+.12*suit.bank)
    shin=-.19+.12*flight
    upper=-.33+.18*flight+sign*suit.bank*.32
    spread=.44-.23*flight+sign*suit.bank*.2
    fore=.13;wrist=1.03
   }else if(swinging){
    upper=right===!!webSide?2.62:-.81+.48*drive
    fore=.24+.22*(1-swing.tension);spread=right===!!webSide?.12:.54
    const folded=right!==!!webSide
    thigh=folded?.79+.34*rise:-.29+.2*rise
    shin=folded?-1.03-.3*rise:-.35-.25*(1-rise)
   }else if(index===0&&climbing){
    upper=2.18+.67*Math.sin(t);fore=.38;spread=.22
    thigh=.79-.61*Math.sin(t);shin=-1.39*thigh
   }else if(index===2&&active){
    const push=T.MathUtils.smoothstep(castAge,0,.19)
    upper=.55+.92*push;fore=1.35-1.14*push;spread=.45-.2*push;wrist=.82
   }else if(index===3&&air>.12){
    upper=smashing?.38+2.42*T.MathUtils.smoothstep(vy,-13,-3):.82+1.1*rise
    fore=smashing?.18:.55;spread=smashing?.12:.61
   }else if(index===3&&impact>.18){
    upper=.27;fore=.14;spread=.16
   }else if(index===4&&active&&right){
    upper=2.93;fore=.12;spread=.25

   }else if(index===4&&mjolnirThrow>0&&right){
    upper=1.58+1.17*Math.exp(-castAge*12);fore=.16;spread=.1
   }
   upper+=relax*(sign*.15-.12+.045*Math.sin(time*1.8+sign))-.14*inertia
   fore+=relax*(.18-sign*.09+.04*breath)
   // Let the wrist trail the elbow and spread the arms slightly under braking.
   const follow=.12*gaitDrive*Math.cos(t-.45)-.1*brace+.034*inhale
   const j=right?12:5
   // Keep bulky armour clear of the ribcage, even when the performer
   // crossed their elbow in front of the torso.
   const outward=sign*mix(j+1,sign*spread)
   const clearance=heavy?.26:index===4?.16:.09
   const abduction=sign*(Math.max(clearance,outward)+.035*inhale+.075*brace)
   if(agile){
    const casting=reaching&&right===!!reaching.hand
    const pulling=swinging&&right===!!webSide
    const flex=casting?.18:T.MathUtils.clamp(mix(j+2,fore),.1,pulling?.38:1.78)
    const reach=pulling?Math.atan2(Math.max(0,-line.z),-line.y):0
    const shoulder=casting?2.28:pulling?T.MathUtils.clamp(reach-.12,1.35,3.04):T.MathUtils.clamp(mix(j,upper),-1.08,2.76)
    const sweep=casting?.32:pulling?T.MathUtils.clamp(sign*line.x,.075,.9):climbing?.15:Math.max(.14,Math.min(.52,Math.abs(abduction)))
    // Bring the forearm inward only while the elbow is in front of the body.
    const inward=.19*amp*Math.max(0,Math.sin(shoulder+flex))
    const smooth=first?1:1-Math.exp(-(swinging?15:18)*d)
    turn(side+'Arm',shoulder,sign*inward,sign*sweep,smooth,11*d)
    turn(side+'Elbow',flex,0,-sign*.04,smooth,12*d)
    turn(side+'Hand',casting?.41:pulling?.14:climbing?.38:-.07+follow,0,0,smooth)
   }else if(heavy&&punch>0&&sign===skill.side){
    turn(side+'Arm',.24+1.45*punch,0,sign*.22,w)
    turn(side+'Elbow',1.18-punch,0,0,w)
    turn(side+'Hand',0,0,0,w)
   }else if(index===1&&right&&suit.shot>.03){
    const aim=suit.aim.position.clone().sub(root.parent.position)
    turn(side+'Arm',1.54+Math.atan2(aim.y,Math.hypot(aim.x,aim.z))-pitch,0,.06,w)
    turn(side+'Elbow',.08,0,0,w)
    turn(side+'Hand',1.1,0,0,w)
   }else{
    const carry=index===4&&right&&!active&&!mjolnirThrow&&!suit.jumping&&!windup&&suit.landed>=jumpStyles[4].recover
    const swingScale=carry?.48:heavy?.83:1
    turn(side+'Arm',mix(j,upper)*swingScale,sign*.095*amp,abduction,w)
    turn(side+'Elbow',Math.min(carry?1.04:heavy?1.42:1.86,mix(j+2,fore)),0,-sign*.07,w)
    turn(side+'Hand',index===1&&suit.jumping?.93:index===2&&suit.jumping?.57:wrist+(carry?0:follow),0,0,w)
   }
   const tuck=pull*(sign===bank?-.39+.48*exchange:.51-.47*exchange)+.23*drive
   const stagger=relax*sign*(agile?.19:heavy?.105:.085)
   const flex=stance*.68+.045*relax+.07*Math.abs(inertia)*grounded
   turn(side+'Hip',mix(j+3,thigh)+tuck+curl*.48+flex+stagger,-.07*sign*relax+lead*.13,sign*(.045+pull*.17+stance*.43)+lead*.047+mix(j+4,0)*.48,legBlend,legLimit)
   turn(side+'Knee',mix(j+5,shin)-Math.max(0,tuck)*.81-2*flex,0,0,legBlend)
   const footPitch=flying?-.24+.13*suit.pace:-(thigh+shin)*.79-.22*bend
   // The source toe points down at rest, while the game boots rest flat.
   const stepping=pivot*Math.max(0,Math.cos(t))
   turn(side+'Foot',mix(j+6,footPitch+.32)-.32+flex-stagger-.14*stepping,.27*lead*stepping,0,legBlend)
  }
  if(agile&&acro){
   const {kind,t}=acro,roll=kind==='roll',spin=kind!=='leap'
   const ease=T.MathUtils.smoothstep
   const fold=ease(t,0,roll?.22:.28)*(1-ease(t,.65,1))
   const reach=roll?Math.sin(pi*ease(t,0,.36)):0
   const twist=roll?.31:.22
   turn('chest',spin?-.71:-.27,twist,.13,fold)
   turn('head',spin?-.58:.23,-twist*.7,0,fold)
   for(const side of ['l','r']){
    const sign=side==='r'?1:-1
    const knee=spin?1.97+sign*.14:sign>0?1.52:-.42
    turn(side+'Hip',knee,0,sign*.22,fold)
    turn(side+'Knee',spin?-2.36:sign>0?-1.83:-1.17,0,0,fold)
    turn(side+'Foot',spin?.16:-.32,0,0,fold)
    turn(side+'Arm',spin?.93+sign*.16:sign>0?-.78:1.73,0,sign*(spin?.34:.86),fold)
    turn(side+'Elbow',spin?1.42:.54,0,0,fold)
    if(reach){
     turn(side+'Arm',1.16+sign*.24,0,sign*.27,reach)
     turn(side+'Elbow',.31,0,0,reach)
    }
   }
   if(spin){
    const angle=-2*pi*ease(t,roll?0:.06,roll?.93:.94)
    const pivot=height*.535
    root.rotation.x=angle
    root.rotation.z=fold*(roll?.31:.13)
    root.position.z=-pivot*Math.sin(angle)
   }
  }
  for(const f of fist){
   const curl=suit.moment||skill.age<.5||smashing||suit.jumping||suit.landed<.25?1:.18
   f.b.quaternion.slerp(q.setFromAxisAngle(f.axis,f.angle*curl).premultiply(f.rest),w)
  }
  for(const f of fingers){
   const casting=(reaching&&f.side===reaching.hand)||(skill.age<.52&&skill.focus&&f.side===skill.hand)
   const grip=climbing?.08:(casting||swinging&&f.side===webSide)?(f.web?1.16:.06):.22+.72*amp
   f.amount+=(grip-f.amount)*w
   f.b.quaternion.copy(f.rest).multiply(q.setFromAxisAngle(hinge,f.amount*f.curl))
  }
  root.position.y=0
  root.position.x=weightShift
  if(agile&&acro){
   const pivot=height*.535
   root.position.x+=pivot*Math.sin(root.rotation.z)
   root.position.y=pivot*(1-Math.cos(root.rotation.x)*Math.cos(root.rotation.z))
  }
  const pivotLift=root.position.y
  if(air<1){
   root.parent.updateWorldMatrix(true,false);root.updateMatrixWorld(true)
   let offset=Infinity
   for(const {o,vertex} of probes.values()){
    o.getVertexPosition(vertex,point).applyMatrix4(o.matrixWorld)
    offset=Math.min(offset,point.y-root.parent.position.y)
   }
   if(!probes.size)for(const s of ['l','r']){
    offset=Math.min(offset,bones[s+'Foot'].getWorldPosition(point).y-root.parent.position.y-feet[s])
   }
   // During a shoulder roll, the support point travels from palms to back to boots.
   if(agile&&acro?.kind==='roll'){
    for(const key of ['head','chest','lArm','rArm','lHip','rHip','lKnee','rKnee','lHand','rHand','lElbow','rElbow']){
     const radius=key==='head'?.21:key==='chest'?.175:key.endsWith('Hip')?.145:.095
     offset=Math.min(offset,bones[key].matrixWorld.elements[13]-root.parent.position.y-radius)
    }
   }
   const contact=agile&&acro?.kind==='roll'?.007-offset:T.MathUtils.clamp(.007-offset,!agile&&(windup||suit.landed<.56)?-.56:-.24,.2)
   groundY=first?contact:Math.max(contact,groundY+(contact-groundY)*(1-Math.exp(-48*d)))
  }else if(!suit.jumping||vy<=0)groundY=0
  // Let the loaded legs finish extending during the first frames off the floor.
  if(suit.jumping&&vy>0)groundY*=Math.exp(-14*d)
  root.position.y=pivotLift+groundY*(suit.jumping&&vy>0?1:1-air)
  supportStep(d,speed,striding&&!climbing&&!suit.jumping&&suit.landed>.2&&Math.abs(turnLean)<.48)
  // Aim the wrist after the captured torso twist. Limit the correction
  // when the anchor passes behind the shoulder during release.
  if(agile){
   function aimWrist(side,end,blend,web=true){
    const arm=bones[side+'Arm'],hand=bones[side+'Hand']
    const origin=arm.getWorldPosition(V())
    const current=hand.getWorldPosition(V()).sub(origin).normalize()
    const desired=end.clone().sub(origin).normalize()
    if(web){
     // Stop at the shoulder when a facade passes behind the player.
     const frame=avatar.getWorldQuaternion(new T.Quaternion())
     const sign=side==='r'?1:-1
     desired.applyQuaternion(frame.clone().invert())
     desired.x=sign*Math.max(.08,sign*desired.x)
     desired.y=Math.max(.08,desired.y)
     desired.z=Math.min(.22,desired.z)
     desired.normalize().applyQuaternion(frame)
    }
    const delta=new T.Quaternion().setFromUnitVectors(current,desired)
    const parent=arm.parent.getWorldQuaternion(new T.Quaternion())
    delta.premultiply(parent.clone().invert()).multiply(parent)
    arm.quaternion.slerp(arm.quaternion.clone().premultiply(delta),blend*Math.min(1,1.28/Math.max(.001,delta.angleTo(new T.Quaternion()))))
   }
   if(swinging)aimWrist(webSide?'r':'l',target.position,T.MathUtils.smoothstep(castAge,0,.12)*(1-exchange*.87))
   if(reaching)aimWrist(reaching.hand?'r':'l',reaching.anchor,T.MathUtils.smoothstep(reaching.age,0,.14))
   if(!reaching&&skill.focus&&skill.focus.visible!==false&&skill.age<.62&&(!swinging||skill.hand!==webSide)){
    const side=skill.hand?'r':'l',t=skill.age
    const reach=T.MathUtils.smoothstep(t,0,.115)*(1-T.MathUtils.smoothstep(t,.23,.62))
    turn(side+'Arm',1.54,0,skill.hand?.14:-.14,reach)
    turn(side+'Elbow',.12,0,0,reach)
    turn(side+'Hand',.45,0,0,reach)
    aimWrist(side,webAimPoint(skill.focus),reach,false)
   }
   // The contact half of each climb stroke descends at wall speed.
   // On recovery, lift the palm away from the facade before reaching up.
   if(climbing&&wallNormal){
    for(const side of ['l','r']){
     const sign=side==='r'?1:-1
     const cycle=(avatar.position.y/1.22+(sign>0?.5:0))%1
     const recovery=Math.max(0,cycle*2-1)
     const lift=cycle<.5?.31-cycle*1.22:-.30+.61*T.MathUtils.smoothstep(recovery,0,1)
     const goal=avatar.position.clone().addScaledVector(wallNormal,-.27+.13*Math.sin(pi*recovery))
     goal.add(V(.3*sign*wallNormal.z,1.59+lift,-.3*sign*wallNormal.x))
     const pole=V(sign*.7,-.68,.4).applyQuaternion(avatar.quaternion)
     reachJoint(bones[side+'Arm'],bones[side+'Elbow'],bones[side+'Hand'],goal,pole)
    }
   }
   webRecovery=swinging||climbing?.2:Math.max(0,webRecovery-d)
   for(const side of ['l','r']){
    for(const part of ['Arm','Elbow','Hand']){
     const joint=bones[side+part]
     if(!joint)continue
     const q=joint.quaternion,prev=lastArmPose.get(joint)
     if(!prev)lastArmPose.set(joint,q.clone())
     else if(webRecovery>0&&!acro){
      prev.rotateTowards(q,(part==='Hand'?8:part==='Arm'?10:12)*d)
      q.copy(prev)
     }else prev.copy(q)
    }
   }
  }
  first=false
  if(bones.weapon)bones.weapon.visible=mjolnirThrow<=0||castAge<.24
 }
 // Local pose for the curtain sequence. Game pose state is independent.
 function stagePose(sign,stride,force,breath){
  turn('chest',-.065+.175*force+.009*breath,-sign*.09*stride,.035*stride,1)
  turn('head',.056-.153*force,sign*(.18-.13*force+.077*stride),-.029*stride,1)
  for(const side of ['l','r']){
   const dir=side==='r'?1:-1
   turn(side+'Arm',1.15,0,.08*dir,1)
   turn(side+'Elbow',.42,0,0,1)
   turn(side+'Hand',0,0,0,1)
   turn(side+'Hip',.25,0,0,1)
   turn(side+'Knee',-.5,0,0,1)
   turn(side+'Foot',.25,0,0,1)
   if(index===1){
    bones[side+'Knuckles'].rotation.z=dir*(.85+.14*force)
    bones[side+'Tips'].rotation.z=dir*.91
   }
  }
  for(const f of fingers){
   f.amount=1.37+.16*force
   f.b.quaternion.copy(f.rest).multiply(q.setFromAxisAngle(hinge,f.amount*f.curl))
  }
 }
 function solo(d,state){
  const {torso,twist,sides}=soloAngles(state),w=first?1:1-Math.exp(-17*d)
  turn('chest',torso,twist,0,w)
  turn('head',-torso*.74,-twist*.62,0,w)
  if(bones.cape)turn('cape',.17+state.release*.43,0,-twist*.31,w)
  for(const [n,side] of ['l','r'].entries()){
   const a=sides[n]
   turn(side+'Arm',a.arm,0,a.out,w)
   turn(side+'Elbow',a.elbow,0,0,w)
   turn(side+'Hand',index===1?state.reach:0,0,0,w)
   turn(side+'Hip',a.hip,0,(n?1:-1)*(.09+.12*state.reach),w)
   turn(side+'Knee',a.knee,0,0,w)
   turn(side+'Foot',-a.hip-a.knee-.32*state.airborne,0,0,w)
  }
  for(const f of fist)f.b.quaternion.slerp(q.setFromAxisAngle(f.axis,f.angle).premultiply(f.rest),w)
  for(const f of fingers)f.b.quaternion.slerp(q.setFromAxisAngle(hinge,f.curl*(f.web?1:.18)).premultiply(f.rest),w)
  root.position.set(0,0,0)
  root.parent.updateWorldMatrix(true,false);root.updateMatrixWorld(true)
  let low=Infinity
  for(const {o,vertex} of probes.values()){
   o.getVertexPosition(vertex,point).applyMatrix4(o.matrixWorld)
   low=Math.min(low,point.y-root.parent.position.y)
  }
  if(Number.isFinite(low))root.position.y=T.MathUtils.clamp(.006-low,-.48,.19)*(1-state.jump)*(1-state.airborne)
  first=false
 }
 function seated(phase){
  seatedAngles(index,phase,turn)
  for(const f of fingers)f.b.quaternion.copy(f.rest).multiply(q.setFromAxisAngle(hinge,f.curl*.48))
  for(const f of fist)f.b.quaternion.copy(f.rest).multiply(q.setFromAxisAngle(f.axis,f.angle*.57))
  if(index===1)for(const s of ['l','r']){
   bones[s+'Knuckles'].rotation.z=(s==='r'?1:-1)*.38
   bones[s+'Tips'].rotation.z=(s==='r'?1:-1)*.42
  }
  if(bones.cape)turn('cape',.14+.05*Math.sin(phase),0,0,1)
 }
 function cardPose(phase,t,launch=false){
  root.position.set(0,0,0)
  seated(phase)
  if(launch)launchAngles(index,phase,t,turn)
  else leapAngles(index,phase,t,turn)
  if(bones.cape)turn('cape',.14+.53*Math.sin(pi*T.MathUtils.smoothstep(t,.28,1.6)),0,0,1)
 }
 function returnPose(phase,air,progress,impact){
  root.position.set(0,0,0)
  seated(phase)
  returnAngles(index,phase,air,progress,impact,turn)
  if(bones.cape)turn('cape',.14+.05*Math.sin(phase)+air*(index===2?.24:.57),0,air*.12,1)
 }
 function royalPose(sit,lean,t,weight){
  royalAngles(sit,lean,t,(key,x,y,z)=>turn(key,x,y,z,weight))
 }
 return {root,bones,update,height,legLengths,stagePose,solo,seated,cardPose,returnPose,royalPose}
}

function disposeObject(root){
 const used=new Set()
 root.traverse(o=>{
  if(o.isInstancedMesh)used.add(o)
  if(o.geometry)used.add(o.geometry)
  if(o.skeleton)used.add(o.skeleton)
  if(o.material){
   used.add(o.material)
   for(const value of Object.values(o.material))if(value?.isTexture)used.add(value)
  }
 })
 if(root.environment)used.add(root.environment)
 for(const obj of used)obj.dispose()
}

const stagedModels=new Map()
let modelRequest
function mountModel(index,owner){
 if(renderer.cpu||!modelFiles[index])return
 const request=modelRequest=new AbortController()
 modelStatus.hidden=false;modelStatus.textContent='Loading '+roster[index]+'…'
 const warm=stagedModels.get(index)
 stagedModels.delete(index)
 for(const remaining of stagedModels.values())disposeObject(remaining.root)
 stagedModels.clear()
 owner.userData.loading=true
 const pending=warm?Promise.resolve(warm):loadGLB(index,request.signal,f=>{
  if(!request.signal.aborted)modelStatus.textContent='Loading '+roster[index]+' · '+Math.round(f*99)+'%'
 })
 pending.then(rig=>{
  if(owner!==avatar||request.signal.aborted||index!==i){disposeObject(rig.root);return}
  if(index===2){
   const ink=new T.MeshBasicMaterial({color:0xff9f1c,side:T.DoubleSide})
   for(let n=0;n<2;n++){
    const circle=group(S)
    mesh(circle,new T.TorusGeometry(.16,.009,6,24),ink)
    mesh(circle,new T.RingGeometry(.09,.12,6),ink)
    circle.visible=false;mandalas.push(circle)
   }
  }
  attachRig({S,avatar:owner,mandalas},rig)
  glbRig=rig;rig.update(1/60,0,0,false,0)
  owner.userData.loading=false
  if(i===1)thrusters=[]
  inspectDirty=true;modelStatus.hidden=true
  if(!examining&&velocity.length()<.3&&!active&&!matchMedia('(prefers-reduced-motion: reduce)').matches)intro=1
 }).catch(error=>{
  if(request.signal.aborted||owner!==avatar)return
  if(glbRig){glbRig.root.removeFromParent();disposeObject(glbRig.root);glbRig=null}
  if(!body.parent)owner.add(body)
  outfit(lit(worlds[index][3]))
  owner.userData.loading=false
  console.warn('Character model unavailable',error)
  modelStatus.textContent='Using lightweight model'
 })
}
function jointPosition(key,fallback){
 return glbRig?glbRig.bones[key].getWorldPosition(V()):fallback()
}

function attachRig(world,rig){
 const owner=world.avatar
 owner.scale.setScalar(1)
 for(const circle of world.mandalas)world.S.add(circle)
 for(const part of [...owner.children])if(!part.isLight){
  owner.remove(part);disposeObject(part)
 }
 owner.add(rig.root)
 world.glbRig=rig
 if(world.i===1)world.thrusters=[]
}

function rotateToward(bone,child,destination){
 const origin=bone.getWorldPosition(V())
 const before=child.getWorldPosition(V()).sub(origin).normalize()
 const after=destination.clone().sub(origin).normalize()
 const world=bone.getWorldQuaternion(new T.Quaternion())
 const delta=new T.Quaternion().setFromUnitVectors(before,after)
 bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(delta).multiply(world)).normalize()
}
// Analytic two-link solve with the elbow/knee plane fixed by a pole.
function reachJoint(start,joint,tip,goal,pole){
 const base=start.getWorldPosition(V()),mid=joint.getWorldPosition(V())
 const a=base.distanceTo(mid),b=mid.distanceTo(tip.getWorldPosition(V()))
 const axis=goal.clone().sub(base),d=T.MathUtils.clamp(axis.length(),Math.abs(a-b)+.001,a+b-.001)
 axis.normalize()
 const along=(a*a-b*b+d*d)/(2*d)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const hinge=base.addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
 rotateToward(start,joint,hinge);rotateToward(joint,tip,goal)
}
