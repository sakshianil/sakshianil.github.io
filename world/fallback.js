import {PLACES} from './places.js';
const ROAD=[[-19,-7],[-13,-12],[0,-15],[13,-12],[20,-6],[17,4],[17,11],[11,15],[0,17],[-13,15],[-20,5],[-19,-7]];
const B=[[-13,-17,5.7,5.7,4.7,'#e6c6b0','#8cabb1','round'],[13,-17,7.8,6,3.8,'#e9c9b9','#8c5a50','ai'],[21,4,6.5,7,4.4,'#e5e0d7','#958ca5','knowledge'],[11,20,7,5.2,4.2,'#f0d2b2','#b66e50','market'],[-13,20,7.1,5.4,3.8,'#f1dfc8','#956f61','library']];
const TREES=[[-23,-6],[-24,0],[-22,10],[-18,19],[-6,22],[2,24],[6,22],[19,16],[22,12],[25,4],[23,-5],[19,-11],[8,-23],[-1,-23],[-7,-23],[-18,-20],[-22,-15],[-8,8],[-6,12],[6,10],[7,-5],[5,-10],[-10,-6],[-7,-10],[2,-9],[15,8],[-16,8],[-16,0],[12,-5],[-2,21]];
export function createFallback(canvas){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Canvas 2D is unavailable');
 let w=1,h=1,s=8,cx=0,cz=0,follow=false;
 const p=(x,z,y=0)=>({x:w/2+(x-cx-(z-cz))*.7071*s,y:h*.49+((x-cx)+(z-cz))*.39*s-y*s*.86});
 function layout(){const r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
 function poly(points,color,stroke){ctx.beginPath();points.forEach(([x,z,y=0],i)=>{let a=p(x,z,y);i?ctx.lineTo(a.x,a.y):ctx.moveTo(a.x,a.y)});ctx.closePath();ctx.fillStyle=color;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.6;ctx.stroke()}}
 function ring(x,z,r,color,y=0,stroke){let points=Array.from({length:64},(_,i)=>[x+Math.cos(i*Math.PI/32)*r,z+Math.sin(i*Math.PI/32)*r,y]);poly(points,color,stroke)}
 function path(points,color,width){ctx.beginPath();points.forEach(([x,z],i)=>{let q=p(x,z,.035);i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)});ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=width*s*.77;ctx.stroke()}
 function block(x,z,wi,di,he,front,roof){let a=x-wi/2,b=x+wi/2,c=z-di/2,d=z+di/2;
   poly([[a,d],[b,d],[b,d,he],[a,d,he]],front,'#b5a494');poly([[b,c],[b,d],[b,d,he],[b,c,he]],'#bdaba0','#ab978a');poly([[a,c,he],[b,c,he],[b,d,he],[a,d,he]],roof,'#a9917e');
   let n=Math.max(2,Math.floor(wi));for(let i=0;i<n;i++){let xx=a+(i+.5)*wi/n,q=wi/n-.17;poly([[xx-q/2,d,he*.20],[xx+q/2,d,he*.20],[xx+q/2,d,he*.73],[xx-q/2,d,he*.73]],'#82989b','#b9cccc')}
 }
 function tree(x,z,i){let q=p(x,z,0);ctx.fillStyle='#58493226';ctx.beginPath();ctx.ellipse(q.x,q.y,1.1*s,.45*s,0,0,Math.PI*2);ctx.fill();let k=p(x,z,.9);ctx.strokeStyle='#806344';ctx.lineWidth=Math.max(1,s*.14);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(k.x,k.y);ctx.stroke();let color=i%5===1?'#ca86a2':i%3===0?'#547756':'#75966d';ctx.fillStyle=color;if(i%3===0){let a=p(x,z,2.7),b=p(x-.85,z+.7,.8),c=p(x+.85,z+.7,.8);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(c.x,c.y);ctx.closePath();ctx.fill()}else{let a=p(x,z,1.7);ctx.beginPath();ctx.arc(a.x,a.y,s*.71,0,Math.PI*2);ctx.fill();ctx.fillStyle=i%5===1?'#e1a8b8':'#8ba881';ctx.beginPath();ctx.arc(a.x-s*.27,a.y-s*.15,s*.55,0,Math.PI*2);ctx.fill()}}
 function car(state){let {x,z,angle}=state;let corners=[[-.7,-1.15],[.7,-1.15],[.7,1.15],[-.7,1.15]];let pts=(arr,y)=>arr.map(([dx,dz])=>[x+dx*Math.cos(angle)-dz*Math.sin(angle),z+dx*Math.sin(angle)+dz*Math.cos(angle),y]);poly(pts(corners,.22),'#51424b');poly(pts(corners,.60),'#be5946','#7c3e36');poly(pts([[-.53,-.42],[.53,-.42],[.53,.61],[-.53,.61]],1.03),'#eadac8','#625458');poly(pts([[-.47,-.36],[.47,-.36],[.47,-.63],[-.47,-.63]],.82),'#667f88');for(let dx of [-.8,.8])for(let dz of [-.68,.68]){let q=p(x+dx*Math.cos(angle)-dz*Math.sin(angle),z+dx*Math.sin(angle)+dz*Math.cos(angle),.22);ctx.fillStyle='#332c2e';ctx.beginPath();ctx.arc(q.x,q.y,s*.2,0,Math.PI*2);ctx.fill()}}
 function draw(state,nearest){cx=follow?state.x:0;cz=follow?state.z:0;s=follow?Math.min(w/27,h/25):Math.min(w/58,h/45);ctx.fillStyle='#e9dfd0';ctx.fillRect(0,0,w,h);ring(0,0,28,'#d7c8b7',-1.6);ring(0,0,27.5,'#c9a98c',-1.2);ring(0,0,27.5,'#a7b491',0,'#e2caba');
   path(ROAD,'#c9b7a9',3.3);path([[0,17],[0,11],[0,5],[0,-1],[0,-6],[0,-15]],'#c9b7a9',2.8);path([[-20,5],[-13,2],[-8,4],[0,5],[9,4],[17,4]],'#c9b7a9',2.3);
   ring(-5,0,3.2,'#d4bda8',.06);ring(-5,0,2.8,'#7daca9',.07);
   ring(0,-5,3.3,'#e6cbb2',.05);
   for(const place of PLACES){ring(place.x,place.z,1.6,'#f1dfcb',.08,nearest?.id===place.id?'#ad432f':place.color)}
   let elements=[...B.map((v,i)=>({x:v[0],z:v[1],type:'building',v,i})),...TREES.map((v,i)=>({x:v[0],z:v[1],type:'tree',i})),{x:state.x,z:state.z,type:'car'},{x:0,z:-5,type:'plaza'}].sort((a,b)=>a.x+a.z-b.x-b.z);
   for(const e of elements){if(e.type==='tree')tree(e.x,e.z,e.i);else if(e.type==='car')car(state);else if(e.type==='plaza')block(0,-5,1.1,1.1,2.3,'#5e4254','#be5946');else{let [x,z,wi,di,he,front,roof,kind]=e.v;poly([[x-wi/2-.4,z-di/2-.4],[x+wi/2+.4,z-di/2-.4],[x+wi/2+.4,z+di/2+.4],[x-wi/2-.4,z+di/2+.4]],'#e4cbb2');if(kind==='round'){ring(x,z,wi/2,'#e9c7b1',.1);block(x,z,wi*.82,di*.82,he*.65,front,roof);ring(x,z,wi/2,'#8cabb1',he*.80)}else{block(x,z,wi,di,he,front,roof);if(kind==='market')poly([[x-wi/2,z+di/2,he],[x+wi/2,z+di/2,he],[x+wi/2,z,he+1.1],[x-wi/2,z,he+1.1]],roof,'#8e5d4b');if(kind==='ai')block(x,z,1.9,1.5,.9,'#a45e53','#c87360');if(kind==='library')for(let i=0;i<3;i++){poly([[x-.7,z-.5,he+i*.2],[x+.7,z-.5,he+i*.2],[x+.7,z+.5,he+i*.2],[x-.7,z+.5,he+i*.2]],['#9b616f','#bca279','#79988c'][i])}}}}
 }
 function project(x,z,y=1.2){let q=p(x,z,y);return {...q,visible:q.x>12&&q.y>20&&q.x<w-12&&q.y<h-20}}
 layout();return {kind:'2d',layout,draw,project,setFollow(v){follow=v},dispose(){}}
}
