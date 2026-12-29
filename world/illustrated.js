/* Original AI-generated isometric campus and interactive car, no copied portfolio artwork. */
const W=1536,H=1024,UX=24,UZ=17;
const PINS={science:[775,299],ai:[1128,435],data:[1106,735],business:[666,805],profile:[398,507]};
const START_PIXEL=[775,520];
const toWorld=([x,y])=>({x:(x-W/2)/UX,z:(y-H/2)/UZ});
const roadPaths=[
 [[775,299],[775,365],[774,445],[775,520]],
 [[775,520],[925,520],[1040,511],[1097,482],[1128,435]],
 [[775,520],[774,585],[790,632],[860,679],[977,716],[1106,735]],
 [[775,520],[770,630],[825,748],[897,772],[873,812],[755,820],[666,805]],
 [[398,507],[530,521],[672,519],[775,520]],
 [[398,507],[299,532],[225,582],[204,636],[225,691],[290,750],[395,794],[530,821],[666,805]],
 [[398,507],[410,464],[416,380],[444,340],[507,308],[603,307],[693,316],[775,299]]
];
function distSegment(px,py,a,b){let dx=b[0]-a[0],dy=b[1]-a[1];let t=Math.max(0,Math.min(1,((px-a[0])*dx+(py-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy));}
export function imageLocation(place){return toWorld(PINS[place.id])}
export function createIllustrated(canvas,img){
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('Canvas 2D unavailable');
 let w=1,h=1,s=1,ox=0,oy=0,follow=false;
 const imagePoint=(x,z)=>[x*UX+W/2,z*UZ+H/2];
 function layout(){let r=canvas.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
 function rounded(x,y,wi,he,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,wi,he,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
 function car(x,y,a,scale){
  ctx.save();ctx.translate(x,y);
  const orient=Math.atan2(Math.sin(a)*UX,Math.cos(a)*UZ);ctx.rotate(orient);
  const k=Math.max(.56,scale);ctx.scale(k,k);
  ctx.fillStyle='rgba(52,37,29,.28)';ctx.beginPath();ctx.ellipse(4,5,16,24,0,0,Math.PI*2);ctx.fill();
  for(let dx of [-13,9])for(let dy of [-13,10])rounded(dx,dy,5,9,2,'#382f2f');
  rounded(-12,-22,24,44,7,'#8e3d31','#74372d');
  // Upper painted body, glass, individually drawn details.
  rounded(-11,-22,22,40,7,'#ca604a','#943d36');
  rounded(-9,-12,18,24,4,'#e7d8c6');
  rounded(-8,-11,16,8,2,'#587982');
  rounded(-8,6,16,7,2,'#6b8790');
  rounded(-8,-2,16,8,2,'#f1dfca');
  rounded(-9,-20,4,3,1,'#ffecb6');rounded(5,-20,4,3,1,'#ffecb6');
  rounded(-9,16,4,3,1,'#9b342e');rounded(5,16,4,3,1,'#9b342e');
  rounded(-7,20,14,2,1,'#e4cdb0');
  ctx.restore();
 }
 function draw(state,nearest){
   const [px,py]=imagePoint(state.x,state.z);
   s=Math.min(w/W,h/H)*(follow?(w<520?2.45:1.95):1);
   if(follow){ox=w/2-px*s;oy=h*.48-py*s;ox=Math.min(0,Math.max(w-W*s,ox));oy=Math.min(0,Math.max(h-H*s,oy));if(W*s<w)ox=(w-W*s)/2;if(H*s<h)oy=(h-H*s)/2}
   else{ox=(w-W*s)/2;oy=(h-H*s)/2;}
   ctx.fillStyle='#efe2d0';ctx.fillRect(0,0,w,h);ctx.drawImage(img,ox,oy,W*s,H*s);
   if(nearest){const q=PINS[nearest.id];ctx.strokeStyle='#ad432f';ctx.lineWidth=Math.max(1.5,s*3);ctx.beginPath();ctx.ellipse(ox+q[0]*s,oy+q[1]*s,Math.max(14,44*s),Math.max(8,21*s),0,0,Math.PI*2);ctx.stroke()}
   car(ox+px*s,oy+py*s,state.angle,s*1.25);
 }
 function project(x,z){let [px,py]=imagePoint(x,z);let a=ox+px*s,b=oy+py*s;return {x:a,y:b,visible:a>12&&a<w-12&&b>20&&b<h-20}}
 function canMove(x,z){
   let [px,py]=imagePoint(x,z);
   for(const p of Object.values(PINS))if(Math.hypot(px-p[0],py-p[1])<63)return true;
   if(Math.hypot(px-START_PIXEL[0],py-START_PIXEL[1])<58)return true;
   return roadPaths.some(path=>path.slice(0,-1).some((a,i)=>distSegment(px,py,a,path[i+1])<34));
 }
 layout();return {kind:'illustrated',layout,draw,project,setFollow(v){follow=v},dispose(){},canMove,locationFor:imageLocation,start:{...toWorld(START_PIXEL),angle:0}};
}
export async function loadCampusImage(){const image=new Image();image.src=new URL('./campus.webp',import.meta.url).href;await image.decode();return image}
