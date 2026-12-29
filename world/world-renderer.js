import * as THREE from './vendor/three.module.min.js';
import {PLACES} from './places.js';
const COLORS={grass:0xa7b491,earth:0xc9a98c,paper:0xf7efe5,stone:0xe2caba,road:0xc9b7a9,lane:0xfff5dc,deep:0x493849,coral:0xbe5946,glass:0x718b90,wood:0x885d4a,tree:0x5d805e,pink:0xc983a1};
const ROAD=[[-19,-7],[-13,-12],[0,-15],[13,-12],[20,-6],[17,4],[17,11],[11,15],[0,17],[-13,15],[-20,5],[-19,-7]];
const BUILDINGS={science:{x:-13,z:-17,w:5.7,d:5.7},ai:{x:13,z:-17,w:7.8,d:6},data:{x:21,z:4,w:6.5,d:7},business:{x:11,z:20,w:7,d:5.2},profile:{x:-13,z:20,w:7.1,d:5.4}};
const seeded=(n)=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
function material(c,roughness=.85,metalness=0){return new THREE.MeshStandardMaterial({color:c,roughness,metalness,flatShading:false})}
const cache=new Map();
function mat(c){if(!cache.has(c))cache.set(c,material(c));return cache.get(c)}
function mesh(geometry,c,pos,parent){let m=new THREE.Mesh(geometry,c?.isMaterial?c:(typeof c==='number'?mat(c):material(c)));m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(w,h,d,c,x,y,z,parent){return mesh(new THREE.BoxGeometry(w,h,d),c,[x,y,z],parent)}
function cyl(rt,rb,h,c,x,y,z,parent,segments=24){return mesh(new THREE.CylinderGeometry(rt,rb,h,segments),c,[x,y,z],parent)}
function orb(r,c,x,y,z,parent,detail=0){return mesh(new THREE.IcosahedronGeometry(r,detail),c,[x,y,z],parent)}
function flatDisc(r,c,x,z,y,parent){let m=mesh(new THREE.CircleGeometry(r,40),c,[x,y,z],parent);m.rotation.x=-Math.PI/2;return m}
function lineBetween(a,b,r,c,group){let v=new THREE.Vector3(...a),w=new THREE.Vector3(...b),dir=w.clone().sub(v);let m=mesh(new THREE.CylinderGeometry(r,r,dir.length(),8),c,v.add(w).multiplyScalar(.5).toArray(),group);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return m}
function flatShadow(x,z,rx,rz,parent){let m=new THREE.Mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({color:0x453e30,transparent:true,opacity:.10,depthWrite:false}));m.rotation.x=-Math.PI/2;m.scale.set(rx,rz,1);m.position.set(x,.065,z);parent.add(m)}
function makeRoad(points,width,parent,closed=false){
 const path=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,.045,z)),closed,'centripetal');
 const count=140,verts=[],indices=[];
 for(let i=0;i<=count;i++){let p=path.getPoint(i/count),t=path.getTangent(i/count);let n=new THREE.Vector3(-t.z,0,t.x).normalize().multiplyScalar(width/2);verts.push(...p.clone().add(n).toArray(),...p.clone().sub(n).toArray());if(i<count){let j=i*2;indices.push(j,j+2,j+1,j+1,j+2,j+3)}}
 let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
 let roadmat=material(COLORS.road);roadmat.side=THREE.DoubleSide;let road=mesh(geo,roadmat,[0,0,0],parent);road.castShadow=false;
 let length=path.getLength();for(let d=0;d<length;d+=2.1){let u=d/length,p=path.getPointAt(u),t=path.getTangentAt(u);let m=box(.09,.022,1.05,COLORS.lane,p.x,.066,p.z,parent);m.rotation.y=Math.atan2(t.x,t.z);m.castShadow=false;}
 return path;
}
function tree(x,z,scale,type,parent,seed=1){
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);parent.add(g);flatShadow(0,0,.7,.5,g);
 cyl(.10,.18,1.2,0x806344,0,.6,0,g,7);
 if(type==='pine'){for(let i=0;i<3;i++){let cone=mesh(new THREE.ConeGeometry(.92-i*.19,1.35,7),i%2===0?0x527755:0x708d67,[0,1.22+i*.68,0],g);cone.rotation.y=seed;}
 }else{const c=type==='pink'?COLORS.pink:COLORS.tree;orb(.88,c,0,1.86,0,g,1);orb(.62,type==='pink'?0xe1a7b3:0x72966c,.54,1.7,-.14,g,0);orb(.6,type==='pink'?0xd897a8:0x60875d,-.49,1.62,.2,g,0);orb(.56,c,0,2.38,-.1,g,0);}
 return g;
}
function shrubs(x,z,n,parent){for(let i=0;i<n;i++){let xx=x+(seeded(i+2)-.5)*2.1,zz=z+(seeded(i+12)-.5)*2.1;orb(.35+seeded(i+32)*.27, i%2?0x5e825d:0x78966c,xx,.35,zz,parent,0)}}
function planter(x,z,w,d,parent){box(w,.28,d,0xc0a284,x,.14,z,parent);box(w-.18,.10,d-.18,0x777e5b,x,.32,z,parent);for(let i=0;i<Math.floor(w*1.6);i++){let xx=x-w/2+.38+i*.63;orb(.34,0x81965f,xx,.62,z,parent,0);}}
function pergola(x,z,w,d,parent){
 for(const dx of [-w/2,w/2])for(const dz of [-d/2,d/2])box(.13,2,.13,COLORS.wood,x+dx,1,z+dz,parent);
 for(let i=0;i<6;i++)box(.10,.12,d+.35,COLORS.wood,x-w/2+i*w/5,2.03,z,parent);
}
function windows(x,z,w,d,h,accent,g){
 const n=Math.max(2,Math.floor(w/1.3));
 for(let i=0;i<n;i++){let xx=-w/2+(i+.5)*w/n;box(w/n-.16,h*.61,.045,COLORS.glass,x+xx,h*.52+.21,z+d/2+.025,g);box(.055,h*.61+.08,.075,accent,x+xx,h*.52+.21,z+d/2+.07,g);box(w/n-.15,.05,.07,0xd4e1d8,x+xx,h*.52+.21,z+d/2+.071,g)}
 for(const side of [-1,1])for(let i=0;i<Math.floor(d/1.35);i++){let zz=-d/2+(i+.5)*d/Math.floor(d/1.35);box(.047,h*.59,d/Math.floor(d/1.35)-.18,COLORS.glass,x+side*(w/2+.025),h*.53+.21,z+zz,g)}
}
function pavilion(place,wall,roof,accent,g,type){
 let b=BUILDINGS[place],{x,z,w,d}=b,h=type==='knowledge'?3.8:3.1;
 flatShadow(x,z,w*.65,d*.66,g);
 box(w+1.15,.22,d+1.2,0xd8beaa,x,.11,z,g);box(w+.52,.16,d+.58,0xf2dbbe,x,.30,z,g);
 box(w,h,d,wall,x,h/2+.4,z,g);windows(x,z,w,d,h,accent,g);
 box(w+.42,.36,d+.42,roof,x,h+.58,z,g);
 if(type==='market'){
   // An original terracotta roof and canopy, not a depiction of an actual shop.
   const sh=new THREE.Shape();sh.moveTo(-w/2-.4,0);sh.lineTo(w/2+.4,0);sh.lineTo(0,1.55);sh.closePath();let rg=new THREE.ExtrudeGeometry(sh,{depth:d+.7,bevelEnabled:false});mesh(rg,roof,[x,h+.76,z-d/2-.35],g);
   box(w+.3,.16,1.45,0xdba468,x,h*.65,z+d/2+.75,g);
   for(let i=0;i<4;i++){let xx=x-w/2+.7+i*(w-1.4)/3;box(.52,.46,.54,0x8e694e,xx,.52,z+d/2+.75,g);box(.42,.10,.46,0xd5c4a4,xx,.8,z+d/2+.75,g)}
   for(let n=0;n<3;n++)planter(x-2.0+n*2.0,z+4,1.65,.85,g);
 }else if(type==='ai'){
   // Roof-mounted abstract processor and antenna.
   box(2.1,.16,1.85,0x3c4548,x,h+.83,z,g);box(.84,.24,.84,COLORS.coral,x,h+1.01,z,g);
   for(let i=0;i<5;i++){box(.065,.07,.45,0xd6c4a3,x-0.8+i*.4,h+.95,z+.79,g);box(.065,.07,.45,0xd6c4a3,x-.8+i*.4,h+.95,z-.79,g)}
   for(let i=0;i<3;i++){box(.72,1.15,.72,0x775760,x+w/2+.55,.82,z-1+i*.84,g);box(.065,.08,.42,COLORS.coral,x+w/2+.93,1.1,z-1+i*.84,g)}
 }else if(type==='knowledge'){
   box(w+.46,.17,d+.5,accent,x,2.42,z,g);box(w*.7,.24,d*.75,0x9888a2,x,h+.72,z,g);for(let i=0;i<5;i++)box(.32,.68,.2,0xe3c7b5,x-1.8+i*.5,1.02,z+d/2+.04,g);
 }else{
   // Stacks of books as a small original sculpture.
   for(let i=0;i<5;i++){let b=box(1.7-i*.14,.25,1.08+i*.08,[0x8b5964,0xd7b486,0x80969b,0x587568,0xaa745f][i],x+.6+i*.10,h+.90+i*.25,z,g);b.rotation.y=.07*i}
 }
 box(w*.40,.095,.8,0xe4cdb8,x,.18,z+d/2+.66,g);
}
function science(g){
 let {x,z}=BUILDINGS.science;
 flatShadow(x,z,3.8,3.6,g);cyl(3.43,3.43,.25,0xe6c9af,x,.125,z,g,40);cyl(3.05,3.05,.24,0xf2ddcb,x,.36,z,g,40);cyl(2.73,2.73,2.7,0xf3ddd1,x,1.82,z,g,40);
 for(let k=0;k<12;k++){let a=k*Math.PI/6;let xx=x+2.68*Math.sin(a),zz=z+2.68*Math.cos(a);let pane=box(.89,1.72,.10,COLORS.glass,xx,1.83,zz,g);pane.rotation.y=a;cyl(.07,.07,2.1,0xd5bca4,x+2.73*Math.sin(a+.17),1.78,z+2.73*Math.cos(a+.17),g,7)}
 cyl(2.9,2.9,.26,0xd1ae97,x,3.31,z,g,40);let dome=mesh(new THREE.SphereGeometry(2.68,24,12,0,Math.PI*2,0,Math.PI*.5),0xa2b4b1,[x,3.44,z],g);dome.scale.y=.64;
 cyl(.11,.11,.45,COLORS.wood,x,5.30,z,g,12);orb(.21,0xc39373,x,5.63,z,g,0);
 // Abstract molecule sculpture in the grass.
 const nodes=[[x-5.0,1.1,z+3.1],[x-4.35,1.85,z+3.85],[x-3.85,1.15,z+4.8],[x-4.75,.65,z+4.8]];
 for(let i=0;i<nodes.length;i++){orb(.28,i%2?COLORS.coral:0x698b86,...nodes[i],g,1);if(i>0)lineBetween(nodes[i-1],nodes[i],.055,0x8b8177,g)}
}
function waterFeature(g){const x=-5,z=0;flatDisc(3.2,0xd4bda8,x,z,.066,g);flatDisc(2.82,0x7daca9,x,z,.072,g);flatDisc(2.35,0x8bb9b4,x,z,.076,g);let ring=mesh(new THREE.TorusGeometry(1.2,.018,6,40),0xb9d7cd,[x,.086,z],g);ring.rotation.x=Math.PI/2;for(let i=0;i<4;i++)orb(.19,0xc9b08c,x+Math.cos(i*Math.PI/2)*3.02,.16,z+Math.sin(i*Math.PI/2)*3.02,g,0)}
function createCampus(scene){
 const g=new THREE.Group();scene.add(g);
 cyl(27.5,26.8,1.4,COLORS.earth,0,-.8,0,g,80);cyl(27.5,27.5,.20,COLORS.grass,0,-.10,0,g,80);
 // Pale island perimeter and paths define an open miniature campus.
 let outline=mesh(new THREE.TorusGeometry(27.24,.15,8,90),0xe2caba,[0,.04,0],g);outline.rotation.x=Math.PI/2;
 makeRoad(ROAD.slice(0,-1),3.1,g,true);
 makeRoad([[0,17],[0,11],[0,5],[0,-1],[0,-6],[0,-15]],2.7,g);
 makeRoad([[-20,5],[-13,2],[-8,4],[0,5],[9,4],[17,4]],2.35,g);
 waterFeature(g);
 // Warm plaza around the centre, with a minimalist monolith.
 flatDisc(3.3,0xe6cbb2,0,-5,.075,g);cyl(.55,.74,.12,COLORS.deep,0,.14,-5,g,6);
 box(.75,2.5,.42,0x5e4254,0,1.43,-5,g);box(.82,.14,.48,COLORS.coral,0,2.75,-5,g);
 science(g);pavilion('ai',0xe8c9b9,0x8c5a50,0x97756d,g,'ai');
 pavilion('data',0xe6e1d7,0x958ca5,0xa79eaf,g,'knowledge');
 pavilion('business',0xf0d2b2,0xb66e50,0x8f684e,g,'market');
 pavilion('profile',0xf1dfc8,0x956f61,0x8c7161,g,'career');
 // Landscaping: paths stay open, trees cluster on pedestrian edges.
 const treeSpots=[[-23,-6],[-24,0],[-22,10],[-18,19],[-6,22],[2,24],[6,22],[19,16],[22,12],[25,4],[23,-5],[19,-11],[8,-23],[-1,-23],[-7,-23],[-18,-20],[-22,-15],[-8,8],[-6,12],[6,10],[7,-5],[5,-10],[-10,-6],[-7,-10],[2,-9],[15,8],[-16,8],[-16,0],[12,-5],[-2,21]];
 treeSpots.forEach(([x,z],i)=>tree(x,z,.65+seeded(i+9)*.40,i%5===1?'pink':i%3===0?'pine':'broad',g,i));
 for(const [x,z] of [[-19,-12],[-7,-16],[6,-17],[19,-13],[-17,10],[18,10],[-9,19],[15,19]])shrubs(x,z,5,g);
 for(const [x,z] of [[-4,-10],[-17,2],[9,8],[6,-7]])planter(x,z,2.2,1.0,g);
 pergola(-9,9,2.5,1.9,g);
 // Thin parking pads and colored marker rings are the five real destinations.
 const rings=[];
 for(const p of PLACES){
  flatDisc(1.6,0xf1dfcb,p.x,p.z,.085,g);
  const c=new THREE.Color(p.color);
  let rg=mesh(new THREE.TorusGeometry(1.43,.065,8,40),material(c),[p.x,.11,p.z],g);rg.rotation.x=-Math.PI/2;rings.push(rg);
  cyl(.08,.14,.9,c,p.x+1.16,.5,p.z-.15,g,8);orb(.21,c,p.x+1.16,1.06,p.z-.15,g,0);
 }
 return {g,rings}
}
function buildCar(scene){
 const group=new THREE.Group();group.position.y=.12;scene.add(group);
 flatShadow(0,0,.90,1.35,group);
 box(1.42,.42,2.30,COLORS.coral,0,.47,0,group);
 box(1.31,.16,2.37,0x55464b,0,.24,0,group);
 box(1.29,.34,.54,0xd77a62,0,.64,-.83,group);
 box(1.12,.54,1.13,0xe8d7c6,0,.95,.08,group);
 box(.98,.34,.055,0x607a83,0,.98,-.505,group);box(.98,.32,.055,0x607a83,0,.96,.665,group);
 for(const x of [-.57,.57])box(.05,.32,.74,0x657a80,x,.99,.08,group);
 for(const x of [-.78,.78])for(const z of [-.72,.72]){let tire=cyl(.30,.30,.22,0x3a3835,x,.32,z,group,16);tire.rotation.z=Math.PI/2;let hub=cyl(.16,.16,.235,0xb6aaa0,x,.32,z,group,12);hub.rotation.z=Math.PI/2}
 for(const x of [-.48,.48]){box(.26,.12,.07,0xffe6a5,x,.48,-1.18,group);box(.26,.10,.07,0x9b4439,x,.48,1.19,group)}
 box(.60,.13,.06,0xdec7ab,0,.35,-1.205,group);box(.62,.10,.06,0xdec7ab,0,.35,1.2,group);
 return group
}
export function create3D(canvas,context){
 const renderer=new THREE.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'low-power'});
 // No post-processing pipeline or WebGPU dependency, so static rendering remains lightweight.
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.setClearColor(0xe9dfd0,1);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xe9dfd0);
 const camera=new THREE.OrthographicCamera(-32,32,28,-28,.1,220);
 scene.add(new THREE.HemisphereLight(0xfff9ea,0x827c6b,2.0));
 const sun=new THREE.DirectionalLight(0xfff2d8,2.25);sun.position.set(-25,48,28);scene.add(sun);
 const fill=new THREE.DirectionalLight(0xd8e4ed,.45);fill.position.set(20,25,-30);scene.add(fill);
 const base=flatDisc(39,0xd7c8b7,0,0,-1.55,scene);base.material= new THREE.MeshBasicMaterial({color:0xd9cbb9,transparent:true,opacity:.34});base.scale.set(1,1,1);
 const {rings}=createCampus(scene),car=buildCar(scene);
 let w=1,h=1,follow=false,positionState={x:0,z:0};
 function layout(){let r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);renderer.setSize(w,h,false);camera.updateProjectionMatrix();}
 function draw(state,nearest){
  positionState=state;let aspect=w/h;let width=follow?Math.max(23,aspect*20):Math.max(60,aspect*46);let height=width/aspect;
  camera.left=-width/2;camera.right=width/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();
  const tx=follow?state.x:0,tz=follow?state.z:0;camera.position.set(tx+43,47,tz+49);camera.lookAt(tx,0,tz);camera.updateMatrixWorld();
  car.position.set(state.x,.11,state.z);car.rotation.y=-state.angle;
  rings.forEach((r,i)=>{let active=nearest?.id===PLACES[i].id;r.scale.setScalar(active?1.12:1);r.material.color.set(active?0xc64d39:PLACES[i].color)});
  renderer.render(scene,camera);
 }
 function project(x,z,y=1.2){let v=new THREE.Vector3(x,y,z).project(camera);return {x:(v.x+1)*w/2,y:(1-v.y)*h/2,visible:v.z>-1&&v.z<1&&Math.abs(v.x)<.94&&Math.abs(v.y)<.94}}
 layout();return {kind:'3d',layout,draw,project,setFollow(v){follow=v},dispose(){renderer.dispose()}}
}
export {ROAD,BUILDINGS,createCampus,buildCar};
