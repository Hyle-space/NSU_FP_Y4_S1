/* Three.js r149, локальная копия. Все модели — учебные схемы, не численный расчёт. */
(function () {
'use strict';
const T=window.THREE;
if(!T){window.Lab3D=null;return;}
// r149: корректно интерпретируем цвета материалов как sRGB, как и текстуры glTF.
T.ColorManagement.legacyMode=false;
const C={cream:0xead4b7,red:0xd64c50,blue:0x8fc2f0,copper:0xb87346,steel:0xaeb7c2,dark:0x121a22};
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const metal=(color=C.steel,roughness=.27)=>new T.MeshStandardMaterial({color,metalness:.92,roughness,envMapIntensity:.7});
const matte=(color=C.cream)=>new T.MeshStandardMaterial({color,roughness:.65,envMapIntensity:.35});
function bytes(text){return Uint8Array.from(atob(text),c=>c.charCodeAt(0)).buffer;}
let batteryAsset=null;
const batteryReady=new Promise(resolve=>{
  if(!window.LAB_ASSETS||!T.GLTFLoader){resolve(null);return;}
  new T.GLTFLoader().parse(bytes(LAB_ASSETS.battery),'',gltf=>{
    const model=gltf.scene,box=new T.Box3().setFromObject(model),size=box.getSize(V()),center=box.getCenter(V());model.position.sub(center);
    const holder=new T.Group();holder.add(model);
    if(size.y>=size.x&&size.y>=size.z)holder.rotation.z=-Math.PI/2;
    else if(size.z>=size.x)holder.rotation.y=Math.PI/2;
    const oriented=new T.Group();oriented.add(holder);oriented.scale.setScalar(1.4/Math.max(size.x,size.y,size.z));
    model.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;m.material.envMapIntensity=.65;}});
    batteryAsset=oriented;resolve(oriented);
  },e=>{console.warn('Battery asset unavailable',e);resolve(null);});
});
function loadAsset(key){return new Promise(resolve=>{if(!window.LAB_ASSETS||!LAB_ASSETS[key]){resolve(null);return;}new T.GLTFLoader().parse(bytes(LAB_ASSETS[key]),'',gltf=>{const m=gltf.scene,b=new T.Box3().setFromObject(m),c=b.getCenter(V()),wrapper=new T.Group();m.position.sub(c);wrapper.add(m);wrapper.userData.size=b.getSize(V());resolve(wrapper);},e=>{console.warn(key,e);resolve(null);});});}
const cupReady=loadAsset('cup'),kronaReady=loadAsset('krona');
function kronaLabel(){const c=document.createElement('canvas');c.width=512;c.height=1024;const x=c.getContext('2d');x.fillStyle='#121416';x.fillRect(0,0,512,1024);x.fillStyle='#bc895a';x.fillRect(0,0,512,240);x.fillStyle='#f0e8de';x.textAlign='center';x.font='500 56px Bahnschrift,sans-serif';x.fillText('КРОНА',256,405);x.font='700 190px Bahnschrift,sans-serif';x.fillText('9V',256,660);x.font='400 26px Bahnschrift,sans-serif';x.fillText('БАТАРЕЙКА',256,840);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.flipY=false;t.anisotropy=4;return t;}
function port(g,name,point,direction=[0,1,0]){const p=new T.Object3D();p.name='port:'+name;p.position.copy(Array.isArray(point)?V(...point):point);p.userData.direction=direction;g.add(p);return p;}
function localPort(p,space){space.updateWorldMatrix(true,true);return space.worldToLocal(p.getWorldPosition(V()));}
function portDirection(p,space){const d=V(...p.userData.direction).transformDirection(p.matrixWorld),q=space.getWorldQuaternion(new T.Quaternion()).invert();return d.applyQuaternion(q).normalize();}
function connect(g,name,start,end,points,r=.03,color=0x96313b,insulated=true){
  const a=localPort(start,g),b=localPort(end,g),da=portDirection(start,g),db=portDirection(end,g);
  const stub=Math.min(.13,a.distanceTo(b)*.22),path=[a,a.clone().addScaledVector(da,stub),...points.map(p=>Array.isArray(p)?V(...p):p),b.clone().addScaledVector(db,stub),b];
  const m=tube(g,path,r,color,false,insulated);m.name=name;m.userData.connection={start,end,radius:r};return m;
}
function meshTopPort(g,name,m){m.geometry.computeBoundingBox();g.updateWorldMatrix(true,true);const b=m.geometry.boundingBox,p=V((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)/2);m.localToWorld(p);g.worldToLocal(p);return port(g,name,p);}
function surfacePort(g,name,m,x,z){g.updateWorldMatrix(true,true);const ray=new T.Raycaster(g.localToWorld(V(x,5,z)),V(0,-1,0).transformDirection(g.matrixWorld)),hit=ray.intersectObject(m,false)[0];if(!hit)throw new Error('No contact surface: '+name);return port(g,name,g.worldToLocal(hit.point.clone()));}
function krona(g,pos=[0,0,0],height=1.38){const root=new T.Group();root.name='Krona9V';root.position.set(...pos);g.add(root);root.userData.ready=kronaReady.then(asset=>{if(!asset)return;const a=asset.clone(true);a.scale.setScalar(height/asset.userData.size.y);a.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();m.material.envMapIntensity=.6;
  if(m.material.name==='blue'){m.material.map=null;m.material.color.setHex(0x16181b);m.material.metalness=.25;}
  if(m.material.name.includes('9v_label')){m.material.map=kronaLabel();m.material.color.setHex(0xffffff);m.material.roughness=.4;}
  if(m.name==='Top_cap'){m.material.map=null;m.material.color.setHex(0xb88955);m.material.metalness=.8;}
  });root.add(a);root.updateWorldMatrix(true,true);
  const plus=meshTopPort(root,'9v-positive-post',a.getObjectByName('Positive_snap'));
  const minus=meshTopPort(root,'9v-negative-post',a.getObjectByName('Negative_snap'));
  const cap=new T.Group();cap.name='9V snap connector';root.add(cap);
  const y=Math.max(plus.position.y,minus.position.y);
  mesh(cap,roundBox(.67,.09,.34,.035),matte(0x171a1e),[0,y+.095,0]).name='Snap connector body';
  for(const [p,r] of [[plus,.075],[minus,.10]]){disc(cap,r,.04,metal(),[p.position.x,p.position.y+.005,0]);disc(cap,.038,.065,metal(),[p.position.x,p.position.y+.035,0]);}
  const outputs=[];
  for(const [i,color] of [[0,0x96313b],[1,0x253a50]]){const x=i? .17:-.17;const sleeve=cyl(cap,.043,.17,new T.MeshStandardMaterial({color,roughness:.5}),[x,y+.095,.205]);sleeve.rotation.x=Math.PI/2;outputs.push(port(cap,i?'9v-negative-lead':'9v-positive-lead',[x,y+.095,.29],[0,0,1]));}
  root.userData.positivePort=outputs[0];root.userData.negativePort=outputs[1];root.userData.posts=[plus,minus];root.userData.body=a;
  return root;
});return root;}
function studio(renderer){
  if(!window.LAB_ASSETS||!T.RGBELoader)return null;
  const image=new T.RGBELoader().parse(bytes(LAB_ASSETS.studio));
  const tex=new T.DataTexture(image.data,image.width,image.height,T.RGBAFormat,image.type);tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
  const pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromEquirectangular(tex).texture;pmrem.dispose();tex.dispose();return env;
}
function roundBox(w,h,d,r=.06){
  r=Math.min(r,w*.45,h*.45,d*.45);
  const s=new T.Shape(),x=-w/2+r,y=-h/2+r;s.moveTo(x,y-r);s.lineTo(w/2-r,y-r);s.quadraticCurveTo(w/2,y-r,w/2,y);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,y);s.quadraticCurveTo(-w/2,y-r,x,y-r);
  const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r*.35,bevelSegments:3,curveSegments:8,steps:1});g.translate(0,0,-d/2+r);return g;
}
function mesh(g,geometry,material,p=[0,0,0]){const m=new T.Mesh(geometry,material);m.position.set(...p);g.add(m);return m;}
function tube(g,points,r=.025,color=C.copper,closed=false,insulated=false){const curve=new T.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p),closed,'centripetal',.15);return mesh(g,new T.TubeGeometry(curve,Math.max(48,Math.min(1200,points.length*7)),r,10,closed),insulated?new T.MeshPhysicalMaterial({color,roughness:.4,clearcoat:.35,metalness:0,envMapIntensity:.35}):metal(color));}
function line(g,points,color=C.blue,opacity=.3){const m=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,transparent:true,opacity}));g.add(m);return m;}
function cyl(g,r,h,mat,p=[0,0,0],r2=r){return mesh(g,new T.CylinderGeometry(r,r2,h,48,1,true),mat,p);}
function sphere(g,r,mat,p){return mesh(g,new T.SphereGeometry(r,24,16),mat,p);}
function disc(g,r,h,mat,p){return mesh(g,new T.CylinderGeometry(r,r,h,48),mat,p);}
function ring(g,r,thick,mat,p){const m=mesh(g,new T.TorusGeometry(r,thick,10,72),mat,p);m.rotation.x=Math.PI/2;return m;}
function sign(g,text,color,p,size=.3){
  const c=document.createElement('canvas');c.width=128;c.height=128;const x=c.getContext('2d');
  x.clearRect(0,0,128,128);x.fillStyle=color;x.textAlign='center';x.textBaseline='middle';x.font=`500 ${text.length>2?Math.min(48,190/text.length):90}px Bahnschrift, sans-serif`;x.fillText(text,64,69);
  const tex=new T.CanvasTexture(c);const s=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false,transparent:true}));s.position.set(...p);s.scale.set(size,size,1);g.add(s);return s;
}
function arrow(g,from,dir,length,color){const a=new T.ArrowHelper(V(...dir).normalize(),V(...from),length,color,.17,.1);g.add(a);return a;}
function glass(g,x=0,y=0,r=.9,h=1.9){
  const root=new T.Group();root.position.set(x,y,0);g.add(root);
  root.name='Cup';root.userData.ready=cupReady.then(asset=>{if(!asset)return;const a=asset.clone(true);a.scale.set(r/.405,h,r/.405);a.traverse(m=>{if(m.isMesh){m.userData.isCup=true;m.material=new T.MeshPhysicalMaterial({color:0xffffff,opacity:1,transmission:.99,thickness:.002,ior:1.35,roughness:.14,metalness:0,clearcoat:0,envMapIntensity:.04,side:T.FrontSide,depthWrite:true});}});root.add(a);root.userData.surface=a;return root;});
  return root;
}
function liquidInCup(cup,h,fill){
  const ready=cup.userData.ready.then(()=>{let wall;cup.traverse(m=>{if(m.userData.isCup)wall=m;});if(!wall)return;
    cup.updateWorldMatrix(true,true);const matrix=cup.matrixWorld.clone().invert().multiply(wall.matrixWorld),a=wall.geometry.attributes.position,rows=new Map();
    for(let i=0;i<a.count;i++){if(a.getX(i)<=0||Math.abs(a.getZ(i))>1e-6)continue;const p=V(a.getX(i),a.getY(i),a.getZ(i)).applyMatrix4(matrix),key=Math.round(p.y*1e6),r=Math.hypot(p.x,p.z);if(!rows.has(key)||rows.get(key)>r)rows.set(key,r);}
    const table=Array.from(rows,([y,r])=>[y/1e6,r]).sort((a,b)=>a[0]-b[0]),bottom=-h*.462,top=h*(fill-.5);
    const radius=y=>{for(let i=1;i<table.length;i++)if(table[i][0]>=y){const [y0,r0]=table[i-1],[y1,r1]=table[i];return r0+(r1-r0)*(y-y0)/(y1-y0);}return table.at(-1)[1];};
    const profile=[[0,bottom],[radius(bottom)-.004,bottom],...table.filter(p=>p[0]>bottom&&p[0]<top).map(([y,r])=>[r-.004,y]),[radius(top)-.004,top],[0,top],[0,bottom]];
    const m=mesh(cup,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),96),new T.MeshPhysicalMaterial({color:0x4a8fae,transparent:true,opacity:.24,roughness:.16,clearcoat:.35,depthWrite:false,envMapIntensity:.3,side:T.FrontSide}));m.name='Liquid inside cup';m.userData.bounds={bottom,top};cup.userData.liquid=m;return m;
  });return ready;
}
function clip(g,contact,color=0x902e35){
  const root=new T.Group();root.name='Electrode clamp';root.position.set(contact[0],contact[1]+.18,contact[2]);g.add(root);
  mesh(root,roundBox(.17,.28,.14,.025),new T.MeshPhysicalMaterial({color,roughness:.45,clearcoat:.3}),[0,.05,0]);
  for(const z of [-.055,.055]){const jaw=mesh(root,new T.BoxGeometry(.11,.25,.025),metal(),[0,-.18,z]);jaw.rotation.x=z>0?.12:-.12;for(let i=0;i<4;i++)mesh(root,new T.BoxGeometry(.11,.018,.015),metal(0x747a80),[0,-.23+i*.035,z]);}
  root.userData.contactPort=port(root,'clamp-contact',[0,-.18,0]);root.userData.cablePort=port(root,'clamp-cable',[0,.19,0]);return root;
}
function battery(g,pos=[0,0,0],scale=1,voltage='4,5 В'){
  const b=new T.Group();b.position.set(...pos);b.scale.setScalar(scale);g.add(b);
  const fallback=new T.Group();b.add(fallback);const body=disc(fallback,.2,1.36,matte(0x17384d));body.rotation.z=Math.PI/2;for(const x of [-.64,.64]){const cap=disc(fallback,.195,.07,metal(),[x,0,0]);cap.rotation.z=Math.PI/2;}
  b.name='AA battery holder';
  const count=voltage==='4,5 В'?3:1;
  b.userData.positivePort=port(b,'AA-positive',[.87,-.07,count===3?.46:0],[1,0,0]);
  b.userData.negativePort=port(b,'AA-negative',[-.87,-.07,count===3?-.46:0],[-1,0,0]);
  b.userData.ready=batteryReady.then(asset=>{if(!asset)return;b.remove(fallback);
    if(count===3){mesh(b,roundBox(1.62,.10,1.43,.035),matte(0x11171f),[0,-.24,0]);for(const z of [-.70,.70])mesh(b,roundBox(1.62,.19,.055,.02),matte(0x11171f),[0,-.105,z]);for(const x of [-.79,.79])mesh(b,roundBox(.05,.22,1.43,.02),matte(0x11171f),[x,-.08,0]);}
    for(let i=0;i<count;i++){const c=asset.clone(true);c.position.z=count===1?0:(i-1)*.46;if(i===1)c.rotation.y=Math.PI;b.add(c);for(const x of [-.72,.72]){const contact=disc(b,.095,.04,metal(0xbaa57a),[x,0,c.position.z]);contact.rotation.z=Math.PI/2;}}
    if(count===3){tube(b,[[.72,0,-.46],[.75,.06,-.23],[.72,0,0]],.022,0xbba67b);tube(b,[[-.72,0,0],[-.75,.06,.23],[-.72,0,.46]],.022,0xbba67b);}
    for(const [x,z] of [[.72,count===3?.46:0],[-.72,count===3?-.46:0]])tube(b,[[x,0,z],[Math.sign(x)*.80,-.07,z],[Math.sign(x)*.87,-.07,z]],.025,0xbba67b);
    return b;
  });
  return b;
}
function scope(){
  const root=new T.Group(),base=new T.Group(),top=new T.Group(),leaves=new T.Group(),rod=new T.Group();root.add(base,top,leaves,rod);
  const cup=glass(base,0,-.45,.72,1.9);disc(top,.76,.045,matte(0x806044),[0,.55,0]);disc(top,.76,.008,matte(0xb99a75),[0,.577,0]);
  for(let k=0;k<3;k++)ring(top,.76,.004,matte(0xc0a37f),[0,.536+k*.012,0]);
  const putty=sphere(top,.145,new T.MeshStandardMaterial({color:0xa04446,roughness:.87}),[0,.62,0]);putty.scale.set(1,.5,1);
  const stem=cyl(top,.019,1.34,metal(),[0,.67,0]);stem.name='Electroscope stem';
  const hook=tube(top,[[0,0,0],[0,-.10,0],[.04,-.14,0],[.08,-.10,0],[.065,-.06,0]],.012,C.steel);
  const pin=disc(top,.013,.065,metal(),[.04,-.128,0]);pin.rotation.x=Math.PI/2;
  const foil=new T.SphereGeometry(.24,64,48),fp=foil.attributes.position;
  for(let i=0;i<fp.count;i++){const v=V(fp.getX(i),fp.getY(i),fp.getZ(i)),f=1+.025*Math.sin(v.x*170)*Math.cos(v.y*141)*Math.sin(v.z*119);fp.setXYZ(i,v.x*f,v.y*f,v.z*f);}foil.computeVertexNormals();mesh(top,foil,metal(0xc5ccd2,.24),[0,1.58,0]);
  const leaf=[];
  for(let i=0;i<2;i++){const pivot=new T.Group();pivot.position.set(.04,-.14,(i-.5)*.025);leaves.add(pivot);const fg=new T.PlaneGeometry(.22,.82,10,28),p=fg.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j);p.setZ(j,.002*Math.sin(y*82+x*11)+.001*Math.cos(x*160+y*24));}fg.computeVertexNormals();const f=mesh(pivot,fg,new T.MeshStandardMaterial({color:0xc9cdd2,metalness:1,roughness:.38,side:T.DoubleSide,envMapIntensity:.65}),[0,-.41,0]);f.name='Foil leaf '+i;leaf.push(pivot);}
  const rodMesh=disc(rod,.065,1.65,new T.MeshPhysicalMaterial({color:0x42657a,roughness:.34,clearcoat:.5}));rodMesh.rotation.z=Math.PI/2;
  for(const x of [-.79,.79]){const end=ring(rod,.065,.01,matte(0x8294a3),[x,0,0]);end.rotation.x=0;end.rotation.y=Math.PI/2;}
  rod.position.set(-1.7,1.6,.1);sign(rod,'−','#8fc2f0',[0,.13,.08],.26);sign(rod,'−','#8fc2f0',[-.4,.13,.08],.26);
  const charges=new T.Group();top.add(charges);const ballSign=sign(charges,'−','#8fc2f0',[0,1.62,.27],.34);
  const ls=leaf.map(p=>sign(p,'−','#8fc2f0',[0,-.48,.025],.20));
  root.userData.cup=cup;root.userData.leafMeshes=leaf.map(p=>p.children[0]);root.userData.hook=hook;root.userData.pin=pin;root.userData.ready=cup.userData.ready;
  let q=0,spread=0;
  return {root,labels:[['Шарик из фольги',()=>V(.65,1.55+top.position.y,0)],['Два лепестка',()=>V(1.1,-.6+leaves.position.y,0)],['Стакан',[-1.1,-.8,0]]],update(t,dt,s){
    const goal=s.charge==='charged'||s.charge==='near'?1:0;q+=(goal-q)*Math.min(1,dt*4.5);
    leaf[0].rotation.z=-.4*q-.01;leaf[1].rotation.z=.4*q+.01;
    const wanted=s.assembly===false?1:0;spread+=(wanted-spread)*Math.min(1,dt*4);
    top.position.y=spread*.55;leaves.position.y=spread*.25;
    rod.visible=s.showRod!==false&&s.assembly!==false;rod.position.x=s.charge==='charged'?-1.02:s.charge==='near'?-1.18:-1.8;rod.position.y=1.6+top.position.y;
    charges.visible=q>.1;ls.forEach(x=>x.visible=q>.1);ballSign.material.opacity=q;
    // При индукции шарик положительный; суммарный заряд прибора остаётся нулевым.
    if(ballSign.userData.induction!==(s.charge==='near')){const near=s.charge==='near';ballSign.userData.induction=near;const c=ballSign.material.map.image,ctx=c.getContext('2d');ctx.clearRect(0,0,128,128);ctx.fillStyle=near?'#d64c50':'#8fc2f0';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 90px Bahnschrift, sans-serif';ctx.fillText(near?'+':'−',64,69);ballSign.material.map.needsUpdate=true;}
  }};
}
function staticModel(stream=false){
  const root=new T.Group(),rod=new T.Group();root.add(rod);rod.position.set(stream?-.9:0,1.0,0);
  const r=cyl(rod,.09,2.7,new T.MeshPhysicalMaterial({color:0x5b8fa5,roughness:.25,clearcoat:.7}),[0,0,0],.09);r.rotation.z=Math.PI/2;
  for(const x of [-1.35,1.35]){const rim=ring(rod,.09,.01,matte(0x8dc1d4),[x,0,0]);rim.rotation.x=0;rim.rotation.y=Math.PI/2;}
  const signs=[-.9,-.3,.3,.9].map(x=>sign(rod,'−','#8fc2f0',[x,.12,.11],.24));
  if(stream){
    const spout=tube(root,[[1.15,2.05,0],[1.15,1.85,0],[.78,1.85,0],[.65,1.73,0],[.65,1.45,0]],.10,C.steel);ring(root,.10,.01,metal(),[.65,1.45,0]);
    const drops=[];const waterMat=new T.MeshPhysicalMaterial({color:0x5da6cf,roughness:.06,metalness:.1,clearcoat:1,transparent:true,opacity:.8});for(let i=0;i<80;i++){const drop=sphere(root,.035,waterMat,[.65,0,0]);drop.scale.y=1.5;drops.push(drop);}
    root.userData.spout=spout;root.userData.drops=drops;
    return {root,labels:[['Трубочка',[-1.5,1.45,0]],['Струйка воды',[1.65,-.55,0],'blue']],update(t,dt,s){rod.rotation.z=.18;signs.forEach(x=>x.visible=s.staticOn);drops.forEach((m,i)=>{const f=((i/80+t*.22)%1);m.position.set(.65-(s.staticOn?.7:0)*Math.pow(f,.75),1.43-f*3,0);});}};
  }
  const papers=[];for(let i=0;i<16;i++){const m=mesh(root,new T.PlaneGeometry(.15+.03*(i%3),.19),new T.MeshStandardMaterial({color:C.cream,side:T.DoubleSide}),[(i%4-1.5)*.65,-1.15,Math.floor(i/4)*.38-.6]);m.rotation.x=-Math.PI/2;papers.push(m);}
  return {root,labels:[['Заряженная трубочка',[0,1.55,0]],['Нейтральные бумажки',[0,-1.4,.7]]],update(t,dt,s){signs.forEach(x=>x.visible=s.staticOn);papers.forEach((p,i)=>{const a=s.staticOn?(Math.sin(t*1.3+i*.8)+1)/2:0;p.position.y=-1.15+a*(1.25+.25*Math.sin(i));p.rotation.x=-Math.PI/2+a*.9;});}};
}
function conductivity(zoom=false){
  const root=new T.Group(),ions=new T.Group();root.name=zoom?'Ions in cup':'Conductivity tester';root.add(ions);
  const cx=zoom?0:1.35,h=zoom?2.7:1.75,cup=glass(root,cx,-.2,zoom?1.02:.66,h),liquidReady=liquidInCup(cup,h,zoom?.78:.72);
  const lx=cx-(zoom?.57:.35),rx=cx+(zoom?.57:.35);
  const electrodes=[lx,rx].map(x=>disc(root,.035,zoom?2.8:1.8,metal(),[x,.05,0]));
  const tips=electrodes.map((m,i)=>meshTopPort(root,i?'right electrode':'left electrode',m));
  let led,glow,pack;const clamps=[];
  if(zoom){sign(root,'−','#8fc2f0',[lx,1.53,.1],.28);sign(root,'+','#d64c50',[rx,1.53,.1],.28);}
  else{
    pack=battery(root,[-2.1,-.65,0],.68,'4,5 В');
    const resistor=disc(root,.13,.62,matte(0xb39c75),[-.48,1.2,0]);resistor.name='Resistor';resistor.rotation.z=Math.PI/2;
    for(const [x,c] of [[-.65,0x9d3d39],[-.51,0x9d3d39],[-.37,0x563f32],[-.23,0xc2a157]]){const band=disc(root,.132,.022,matte(c),[x,1.2,0]);band.rotation.z=Math.PI/2;}
    tube(root,[[-.95,1.2,0],[-.79,1.2,0]],.016,C.steel);tube(root,[[-.17,1.2,0],[-.01,1.2,0]],.016,C.steel);
    const resIn=port(root,'resistor in',[-.95,1.2,0],[-1,0,0]),resOut=port(root,'resistor out',[-.01,1.2,0],[1,0,0]);
    led=mesh(root,new T.LatheGeometry([[0,0],[.13,0],[.13,.18],[.12,.24],[.09,.29],[.04,.32],[0,.33]].map(p=>new T.Vector2(...p)),48),new T.MeshPhysicalMaterial({color:0x8b2530,emissive:C.red,emissiveIntensity:0,roughness:.12,clearcoat:1,metalness:.1}),[.48,1.3,0]);led.name='LED';disc(root,.16,.04,new T.MeshPhysicalMaterial({color:0xb43a43,roughness:.2,clearcoat:1}),[.48,1.3,0]);
    tube(root,[[.40,1.3,0],[.40,1.02,0],[.18,.98,0]],.016,C.steel);tube(root,[[.56,1.3,0],[.56,1.02,0],[.78,.98,0]],.016,C.steel);
    const ledIn=port(root,'LED anode',[.18,.98,0],[-1,0,0]),ledOut=port(root,'LED cathode',[.78,.98,0],[1,0,0]);
    connect(root,'resistor to LED',resOut,ledIn,[],.016,C.steel,false);
    tips.forEach((p,i)=>clamps.push(clip(root,p.position.toArray(),i?0x2f4256:0x96333d)));
    connect(root,'LED to electrode',ledOut,clamps[0].userData.cablePort,[[.86,1.45,.03]],.029,0x96333d);
    connect(root,'battery positive to resistor',pack.userData.positivePort,resIn,[[-1.13,-.15,.35],[-1.18,.75,.1]],.029,0x96333d);
    connect(root,'electrode to battery negative',clamps[1].userData.cablePort,pack.userData.negativePort,[[2.50,1.35,.15],[2.70,-.6,.25],[2.30,-1.40,.2],[-2.50,-1.40,-.46],[-3.18,-1.0,-.46]],.029,0x283b50);
    glow=new T.PointLight(C.red,0,2);glow.position.copy(led.position);root.add(glow);
  }
  const particles=[];for(let i=0;i<(zoom?26:18);i++){const plus=i%2===0,item=new T.Group();ions.add(item);const m=sphere(item,zoom?.085:.043,matte(plus?C.red:C.blue));m.name='Ion '+i;if(zoom)sign(item,plus?'+':'−',plus?'#ffb7b5':'#d6ecff',[0,0,.092],.12);particles.push(item);}
  root.userData.cup=cup;root.userData.particles=particles;root.userData.electrodes=electrodes;root.userData.clamps=clamps;root.userData.battery=pack;root.userData.ready=Promise.all([liquidReady,pack?pack.userData.ready:Promise.resolve()]);
  return {root,labels:zoom?[['Минус',[lx,1.60,0],'blue'],['Плюс',[rx,1.60,0]]]:[['Лампочка',[.62,1.95,0]],['Вода',[1.4,-1.4,0],'blue']],update(t,dt,s){
    const strength=[.015,.16,1,.025,.7][s.solution||0];const active=s.circuitOn!==false;
    if(led){led.material.emissiveIntensity=active?strength*3:0;glow.intensity=active?strength*.8:0;}
    particles.forEach((m,i)=>{m.visible=zoom||i<Math.round(strength*17);const direction=(i%2===0?1:-1)*(zoom?-1:1),speed=active?.13:0,f=((i*.237+t*speed*direction)%1+1)%1;m.position.set(cx+(f-.5)*(zoom?1.02:.54),zoom?-1.05+(i%5)*.34:-.90+(i%5)*.24,Math.sin(i*2.1)*(zoom?.14:.10));});
  }};
}
function makeBalloon(parent){
  const g=new T.Group();g.name='Balloon';parent.add(g);const latex=new T.MeshPhysicalMaterial({color:0xd9384b,roughness:.23,metalness:0,clearcoat:.85,clearcoatRoughness:.16,envMapIntensity:.65});
  const body=sphere(g,.6,latex);body.scale.set(.86,1.1,.83);mesh(g,new T.ConeGeometry(.065,.13,24),latex,[0,-.72,0]);
  tube(g,[[0,-.79,0],[-.06,-1.1,.02],[.04,-1.45,.04],[-.11,-1.8,0]],.006,0xccbda6);return g;
}
function balloon(){
  const root=new T.Group(),head=new T.Group();root.add(head);head.position.set(-.85,-.18,0);
  const skin=new T.MeshStandardMaterial({color:0xd2a17e,roughness:.66,envMapIntensity:.3});const face=sphere(head,.63,skin);face.scale.set(.88,1.05,.83);
  for(const x of [-.55,.55]){const e=sphere(head,.12,skin,[x,-.02,0]);e.scale.set(.6,1,.7);}
  sphere(head,.075,skin,[0,-.07,.55]);for(const x of [-.18,.18]){sphere(head,.06,matte(0xe5e1db),[x,.09,.47]);sphere(head,.027,matte(0x2a2020),[x,.09,.525]);}
  tube(head,[[-.1,-.27,.475],[0,-.29,.50],[.1,-.27,.475]],.009,0x905847);
  disc(head,.14,.35,skin,[0,-.73,0]);const shirt=sphere(head,.63,new T.MeshStandardMaterial({color:0x35556e,roughness:.85}),[0,-1.0,0]);shirt.scale.set(1.12,.48,.65);
  mesh(head,new T.SphereGeometry(.64,48,24,0,Math.PI*2,0,Math.PI*.43),matte(0x4a2d1e),[0,.07,0]).scale.set(.88,1,.84);
  const hair=[];for(let i=0;i<22;i++){const p=new T.Group();p.position.set((i%8-3.5)*.075,.62,-.12+Math.floor(i/8)*.11);head.add(p);tube(p,[[0,0,0],[.015,.12,.01],[.035,.24,0],[.02,.32,.015]],.013,0x5f3a23);hair.push(p);}
  const b=makeBalloon(root);b.position.set(1.05,.55,0);let charge=0;root.userData.frame=new T.Box3(V(-1.6,-1.5,-.65),V(1.85,1.8,.65));
  return {root,labels:[],update(t,dt,s){const elapsed=t-(s.rubAt||0),rubbing=s.balloonMode==='rub'&&elapsed<2.4,charged=s.balloonMode!=='ready';charge+=((charged?1:0)-charge)*Math.min(1,dt*3);
    const target=rubbing?V(-.18,1.0+Math.sin(elapsed*12)*.09,.05):s.balloonMode==='ready'?V(1.15,.5,0):V(.65,.85,0);b.position.lerp(target,Math.min(1,dt*4));b.rotation.z=rubbing?Math.sin(elapsed*12)*.08:-.08;
    hair.forEach((p,i)=>{p.scale.y=.28+charge*.95;p.rotation.z=-.65-charge*(.35+(i%3)*.10);p.rotation.x=Math.sin(i)*.06;});
  }};
}
function puck(parent){const g=new T.Group();parent.add(g);disc(g,.55,.24,metal(0xb8bec4,.2));disc(g,.51,.008,metal(0xd4d8dd,.16),[0,.123,0]);ring(g,.55,.006,metal(0x74808a),[0,-.085,0]);disc(g,.045,.0008,matte(0xb13240),[.28,.1274,0]);disc(g,.045,.0008,matte(0x436e97),[-.28,-.1204,0]);return g;}
function paperclip(parent){const p=[[.04,-.26,0],[.04,.14,0]];for(let j=0;j<=20;j++){const a=j/20*Math.PI;p.push([-.035+.075*Math.cos(a),.14+.075*Math.sin(a),0]);}p.push([-.11,-.24,0]);for(let j=0;j<=20;j++){const a=Math.PI+j/20*Math.PI;p.push([.005+.115*Math.cos(a),-.24+.115*Math.sin(a),0]);}p.push([.12,.18,0]);for(let j=0;j<=20;j++){const a=j/20*Math.PI;p.push([-.015+.135*Math.cos(a),.18+.135*Math.sin(a),0]);}p.push([-.15,-.2,0]);return tube(parent,p,.018,C.steel);}
function permanentMagnet(){
  const root=new T.Group(),m=puck(root),card=new T.Group(),clipRoot=new T.Group(),wood=new T.Group(),plastic=new T.Group();root.add(card,clipRoot,wood,plastic);
  const board=mesh(card,roundBox(3.2,.028,1.45,.025),matte(0xb99c76));mesh(card,new T.BoxGeometry(3.15,.015,1.42),matte(0x7a5b3e),[0,-.022,0]);board.geometry.computeBoundingBox();const cardBox=new T.Box3().setFromObject(card),magnetBox=new T.Box3().setFromObject(m),cardTop=cardBox.max.y,nearY=cardBox.min.y-magnetBox.max.y-.004,clipTop=magnetBox.max.y+.0185;
  const c=paperclip(clipRoot);c.rotation.x=-Math.PI/2;
  mesh(wood,roundBox(.16,1.05,.07,.045),matte(0xb78b55)).rotation.z=.8;
  const straw=cyl(plastic,.06,1.2,new T.MeshPhysicalMaterial({color:0x6aafc4,clearcoat:.65,roughness:.2}));straw.rotation.z=Math.PI/2;
  for(const x of [-.6,.6]){const r=ring(plastic,.06,.009,matte(0xb6dbe4),[x,0,0]);r.rotation.x=0;r.rotation.y=Math.PI/2;}
  let pull=0,slide=0;root.userData.frame=new T.Box3(V(-2.1,-1.55,-.85),V(1.75,.7,.95));
  return {root,labels:[],update(t,dt,s){const cardboard=!!s.showCardboard,near=!!s.magnetNear;card.visible=cardboard;wood.visible=!cardboard&&s.testItem==='wood';plastic.visible=!cardboard&&s.testItem==='plastic';clipRoot.visible=cardboard||s.testItem==='clip';
    pull+=((near?1:0)-pull)*Math.min(1,dt*4);const target=s.magnetMoving&&near?Math.sin(t*.9)*.85:0;slide+=(target-slide)*Math.min(1,dt*4);
    if(cardboard){m.position.set(slide,near?nearY:-1.4,.53);clipRoot.position.set(near?slide:clipRoot.position.x,cardTop+.0185,.42);clipRoot.rotation.z=0;}
    else{m.position.set(-1.5+pull*.8,.0,0);clipRoot.position.set(1.1-pull*1.4,-.15+pull*(clipTop+.15),.05);clipRoot.rotation.z=0;wood.position.set(1.0,-.12,0);plastic.position.set(1.0,-.12,0);}
  }};
}
function compare(){const root=new T.Group(),b=makeBalloon(root),g=new T.Group();b.position.set(-1.15,.7,0);b.scale.setScalar(.8);root.add(g);g.position.set(1.1,-.15,0);puck(g);const c=paperclip(g);c.rotation.x=-Math.PI/2;c.position.set(.4,.1463,.05);return{root,labels:[],update(t){b.rotation.z=Math.sin(t*.5)*.05;}};}
function water(){
  const root=new T.Group(),dish=new T.Group(),magnet=new T.Group(),electrodes=new T.Group(),pepper=new T.Group(),wires=new T.Group();root.name='Water motor';root.add(dish,magnet,electrodes,wires);dish.add(pepper);
  const profile=[[0,-.73],[1.75,-.73],[1.91,-.70],[2.02,-.53],[2.03,-.41],[2.015,-.37],[1.99,-.36],[1.96,-.40],[1.90,-.58],[1.78,-.64],[0,-.64],[0,-.73]];
  const plate=mesh(dish,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),144),new T.MeshPhysicalMaterial({color:0xf4f6f8,roughness:.16,transmission:.94,thickness:.008,ior:1.44,clearcoat:.4,envMapIntensity:.65,side:T.FrontSide}));plate.name='One-piece plastic dish';
  const wp=[[0,-.632],[1.775,-.632],[1.892,-.576],[1.937,-.44],[0,-.44],[0,-.632]];
  const waterBody=mesh(dish,new T.LatheGeometry(wp.map(p=>new T.Vector2(...p)),128),new T.MeshPhysicalMaterial({color:0x4a8fae,roughness:.16,transparent:true,opacity:.32,clearcoat:.3,depthWrite:false,envMapIntensity:.35,side:T.FrontSide}));waterBody.name='Water volume';
  const sameMagnet=puck(magnet);sameMagnet.scale.setScalar(1.4);magnet.position.y=-.909;
  const centralRod=disc(electrodes,.045,.85,metal(),[0,-.175,0]),outerRing=ring(electrodes,1.78,.04,metal(C.copper),[0,-.475,0]);centralRod.name='Central electrode';outerRing.name='Outer electrode';
  const centerTip=meshTopPort(electrodes,'center electrode tip',centralRod);
  const ringTip=surfacePort(electrodes,'ring contact',outerRing,1.78,0);
  const clamps=[clip(electrodes,centerTip.position.toArray(),0x303943),clip(electrodes,ringTip.position.toArray(),0x303943)];
  const centerSign=sign(electrodes,'+','#f1ede7',[0,.50,.10],.18);
  const pack=krona(root,[2.9,-.04,-.35]);let redLead=null,blackLead=null,lastWired=0,currentSetting=1,wasVisible=false,ready=false;
  function leads(p){if(!ready)return;for(const m of [redLead,blackLead])if(m){wires.remove(m);m.geometry.dispose();m.material.dispose();}
    const center=clamps[0].userData.cablePort,outer=clamps[1].userData.cablePort,high=[[.30,1.05,-.12],[1.5,1.20,-.30],[2.4,1.10,-.10]],side=[[2.28,.05,-.62],[3.64,.02,-.82],[3.62,.84,-.70],[3.36,.96,.08]];
    redLead=connect(wires,'9V positive lead',p===1?center:outer,pack.userData.positivePort,p===1?high:side,.029,0x9b3039);
    blackLead=connect(wires,'9V negative lead',p===1?outer:center,pack.userData.negativePort,p===1?side:high,.029,0x2e4256);lastWired=p;
  }
  root.userData.ready=pack.userData.ready.then(()=>{ready=true;leads(currentSetting);return root;});
  root.userData.battery=pack;root.userData.electrodes=[centralRod,outerRing];root.userData.clamps=clamps;root.userData.plate=plate;root.userData.water=waterBody;
  const random=n=>{const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x);};
  const particles=[];for(let i=0;i<110;i++){const p=sphere(pepper,.014+(i%3)*.003,matte(i%5<2?C.cream:0x131e25));p.scale.set(1,.4,1.4);p.userData.r=.28+Math.sqrt(random(i+1))*1.35;p.userData.a=random(i+237)*Math.PI*2;particles.push(p);}
  root.userData.particles=particles;
  let phase=0,omega=0,spread=0;
  return {root,labels:[['В центре',()=>V(.1,.80+electrodes.position.y,.3)],['Кольцо',()=>V(1.9,-.4+electrodes.position.y,.7)],['Магнит снизу',()=>magnet.position.clone().add(V(-.9,0,.1))]],update(t,dt,s){
    const current=s.current||1,bfield=s.field||1,on=s.waterOn!==false,magnetOn=s.magnetOn!==false;
    currentSetting=current;
    const target=on&&magnetOn?current*bfield*.45:0;omega+=(target-omega)*Math.min(1,dt*1.4);phase+=dt*omega;
    particles.forEach(p=>{const a=p.userData.a+phase*(.7+.12/p.userData.r);p.position.set(Math.cos(a)*p.userData.r,-.433,Math.sin(a)*p.userData.r);});
    const wanted=s.waterAssembly===false?1:0;spread+=(wanted-spread)*Math.min(1,dt*3);
    if(Math.abs(spread-wanted)<.001)spread=wanted;
    dish.position.y=spread*.45;electrodes.position.y=spread*1.0;wires.visible=spread===0;
    magnet.rotation.z=bfield===1?0:Math.PI;magnet.position.y=-.909-spread*.15;magnet.position.x=-spread*.9;magnet.visible=magnetOn;
    if(ready&&wires.visible&&(lastWired!==current||!wasVisible))leads(current);wasVisible=wires.visible;
    centerSign.visible=on;centerSign.material.rotation=0;
    if(centerSign.userData.polarity!==current){centerSign.userData.polarity=current;const c=centerSign.material.map.image,x=c.getContext('2d');x.clearRect(0,0,128,128);x.fillStyle='#f1ede7';x.textAlign='center';x.textBaseline='middle';x.font='bold 90px Bahnschrift,sans-serif';x.fillText(current===1?'+':'−',64,69);centerSign.material.map.needsUpdate=true;}
  }};
}
function hero(){const root=new T.Group();const a=scope(),b=conductivity(),c=permanentMagnet(),d=water(),rigs=[a,b,c,d];for(const [m,x,y,z,scale] of [[a,-1.85,.65,-.5,.64],[b,-1.4,-.6,1,.40],[c,1.55,1.1,-.8,.7],[d,1.2,-.5,1,.60]]){m.root.position.set(x,y,z);m.root.scale.setScalar(scale);root.add(m.root);}root.userData.rigs=rigs;root.userData.ready=Promise.all(rigs.map(r=>r.root.userData.ready));return{root,labels:[],update(t,dt){a.update(t,dt,{charge:'charged',showRod:false});b.update(t,dt,{solution:2,circuitOn:true});c.update(t,dt,{testItem:'clip',magnetNear:true});d.update(t,dt,{waterOn:true,current:1,field:1});}};}
class Lab3D{
  constructor(container,labelContainer){
    this.container=container;this.labelContainer=labelContainer;this.cache={};this.t=0;this.state={};this.running=true;this.drag={x:0,y:0,active:false};this.yaw=.15;this.pitch=.34;this.zoom=1;
    this.renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.outputEncoding=T.sRGBEncoding;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.setClearColor(0,0);container.appendChild(this.renderer.domElement);
    this.renderer.toneMappingExposure=.9;this.scene=new T.Scene();this.scene.environment=studio(this.renderer);this.camera=new T.PerspectiveCamera(32,1,.1,100);this.target=V(0,0,0);
    this.scene.add(new T.HemisphereLight(0xc2d4e3,0x1b1510,.38));const key=new T.DirectionalLight(0xffead0,1.1);key.position.set(-3,6,5);this.scene.add(key);const rim=new T.DirectionalLight(0x8fc2f0,.6);rim.position.set(4,3,-4);this.scene.add(rim);
    const grid=new T.GridHelper(20,40,0x374957,0x273846);grid.position.y=-2.1;grid.material.transparent=true;grid.material.opacity=.09;this.scene.add(grid);
    const c=this.renderer.domElement;c.tabIndex=0;c.setAttribute('aria-label','3D-модель. Перетаскивание поворачивает, колесо меняет масштаб. Кнопка «Заново» сбрасывает вид.');
    c.addEventListener('pointerdown',e=>{this.drag={x:e.clientX,y:e.clientY,active:true};c.setPointerCapture(e.pointerId);});
    c.addEventListener('pointermove',e=>{if(!this.drag.active)return;this.yaw-=(e.clientX-this.drag.x)*.007;this.pitch=Math.max(-.1,Math.min(1.2,this.pitch+(e.clientY-this.drag.y)*.005));this.drag.x=e.clientX;this.drag.y=e.clientY;});
    const end=()=>this.drag.active=false;c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
    c.addEventListener('wheel',e=>{e.preventDefault();this.zoom=Math.max(.65,Math.min(1.8,this.zoom+e.deltaY*.001));},{passive:false});
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(container);this.resize();
    this.last=performance.now();this.loop=this.loop.bind(this);requestAnimationFrame(this.loop);
  }
  resize(){const w=this.container.clientWidth,h=this.container.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.frameBox)this.updateCamera();}
  show(type,state){if(this.active)this.active.root.visible=false;this.type=type;this.state=state;this.t=0;this.resetView();this.labelContainer.innerHTML='';
    if(type==='chart'){this.active=null;return;}
    if(!this.cache[type]){const builders={hero,scope,balloon,stream:()=>staticModel(true),conductivity,ions:()=>conductivity(true),magnet:permanentMagnet,compare,water};this.cache[type]=builders[type]();this.scene.add(this.cache[type].root);}
    this.active=this.cache[type];this.active.root.visible=true;this.labels=(this.active.labels||[]).map(([text,p,color])=>{const el=document.createElement('div');el.className='model-label '+(color||'');el.textContent=text;this.labelContainer.appendChild(el);return{el,anchor:typeof p==='function'?p:()=>V(...p)};});
    this.active.update(0,1,state);this.frameBox=null;this.measureBounds();const active=this.active;Promise.resolve(active.root.userData.ready).then(()=>{if(this.active===active)this.measureBounds();});
  }
  measureBounds(){if(!this.active)return;const root=this.active.root,box=new T.Box3(),points=[];root.updateWorldMatrix(true,true);
    const corners=(b,matrix)=>{for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(V(x,y,z).applyMatrix4(matrix));};
    root.traverse(o=>{if(!o.isMesh)return;let visible=true;for(let p=o;p&&p!==root;p=p.parent)if(!p.visible)visible=false;if(!visible&&!o.userData.connection)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;box.union(b.clone().applyMatrix4(o.matrixWorld));corners(b,o.matrixWorld);});
    if(root.userData.frame){box.union(root.userData.frame.clone().applyMatrix4(root.matrixWorld));corners(root.userData.frame,root.matrixWorld);}if(!box.isEmpty()){box.expandByScalar(.1);this.frameBox=box;this.framePoints=points;box.getCenter(this.target);this.updateCamera();}}
  resetView(){this.yaw=this.type==='water'?.2:this.type==='scope'?.28:.13;this.pitch=this.type==='water'?.62:this.type==='magnet'?.42:.26;this.zoom=1;this.target.set(this.type==='water'?.4:0,this.type==='water'?-.1:0,0);}
  updateCamera(){
    const back=V(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch)),right=V(Math.cos(this.yaw),0,-Math.sin(this.yaw)),up=V().crossVectors(back,right),tan=Math.tan(this.camera.fov*Math.PI/360);let distance=6;
    if(this.framePoints){distance=0;for(const p of this.framePoints){const x=p.x-this.target.x,y=p.y-this.target.y,z=p.z-this.target.z,depth=x*back.x+y*back.y+z*back.z,horizontal=x*right.x+y*right.y+z*right.z,vertical=x*up.x+y*up.y+z*up.z;distance=Math.max(distance,depth+Math.abs(horizontal)/(tan*this.camera.aspect*.84),depth+Math.abs(vertical)/(tan*.84));}}
    this.camera.position.copy(this.target).addScaledVector(back,distance*this.zoom);this.camera.lookAt(this.target);this.camera.updateMatrixWorld(true);
  }
  updateLabels(){if(!this.active||!this.labels)return;const w=this.container.clientWidth,h=this.container.clientHeight;
    for(const l of this.labels){const p=l.anchor().applyMatrix4(this.active.root.matrixWorld).project(this.camera),hide=p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1||(this.type==='water'&&l.el.textContent==='Магнит снизу'&&this.state.magnetOn===false);l.el.hidden=hide;if(hide)continue;
      const halfW=l.el.offsetWidth/2,halfH=l.el.offsetHeight/2,x=(p.x+1)*w/2,y=(1-p.y)*h/2;l.el.style.left=Math.max(halfW+8,Math.min(w-halfW-8,x))+'px';l.el.style.top=Math.max(halfH+8,Math.min(h-halfH-8,y))+'px';}
  }
  loop(now){const dt=Math.min((now-this.last)/1000,.05);this.last=now;const step=this.running?dt:0;if(this.running)this.t+=step;if(this.active)this.active.update(this.t,step,this.state);
    this.updateCamera();this.scene.updateMatrixWorld();
    this.updateLabels();
    this.renderer.render(this.scene,this.camera);requestAnimationFrame(this.loop);
  }
}
window.Lab3D=Lab3D;
})();
