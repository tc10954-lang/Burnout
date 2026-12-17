// The Italian coast: an 8 km x 5 km world
const MW=8000,MD=5000,CELL=25,NX=MW/CELL+1,NZ=MD/CELL+1,HS=new Float32Array(NX*NZ);
const coast=x=>1500+300*Math.sin(x/900)+150*Math.sin(x/370), VOL=[2300,-1200], HILL=[-3000,-900];
const far2=(x,z,p)=>Math.hypot(x-p[0],z-p[1]), rand=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0];
function raw(x,z){
 const d=coast(x)-z;if(d<0)return -8;
 const v=far2(x,z,VOL);
 return 1.5+Math.min(d*.02,14)+Math.max(0,d-1700)*.09*(1+.6*Math.sin(x/420)*Math.sin(z/330))+320*Math.max(0,1-v/1100)**1.6-(v<130?(130-v)*.35:0)+55*Math.max(0,1-far2(x,z,HILL)/420);
}
function terrain(x,z){
 const i=Math.max(0,Math.min(NX-1.001,(x+MW/2)/CELL)),j=Math.max(0,Math.min(NZ-1.001,(z+MD/2)/CELL)),a=i|0,b=j|0,u=i-a,v=j-b,k=b*NX+a,h=HS;
 return u+v<=1?h[k]+(h[k+1]-h[k])*u+(h[k+NX]-h[k])*v:h[k+NX+1]+(h[k+NX]-h[k+NX+1])*(1-u)+(h[k+1]-h[k+NX+1])*(1-v);
}
const roads=[],hash=new Map(),blocks=new Map(),hk=(x,z)=>Math.floor(x/50)+','+Math.floor(z/50);
const put=(m,k,v)=>m.has(k)?m.get(k).push(v):m.set(k,[v]);
function road(pts,closed,wide){
 const c=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x,0,z)),closed,'centripetal'),n=Math.ceil(c.getLength()/9),p=c.getSpacedPoints(n),hs=p.map(q=>raw(q.x,q.z));
 p.forEach((q,i)=>{let s=0;for(let k=-18;k<=18;k++)s+=hs[closed?(i+k+n)%n:Math.max(0,Math.min(n,i+k))];q.y=Math.max(1.6,s/37);put(hash,hk(q.x,q.z),[q.x,q.z,wide/2])});
 roads.push({p,closed,wide});
}
// is (x,z) at least r metres clear of every road edge?
function free(x,z,r){for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const[px,pz,hw]of hash.get(hk(x+i*50,z+j*50))||[])if(Math.hypot(x-px,z-pz)<r+hw)return false;return true}

function layRoads(){
 const shore=[-3400,-2800,-2100,-1400,-700,0,700,1400,2100,2800,3400].map(x=>[x,coast(x)-140]);
 road([...shore,[3650,300],[3000,-300],[1800,-200],[700,-500],[-300,-1100],[-1200,-900],[-1900,-1600],[-2900,-1500],[-2500,-700],[-3600,0]],true,16);
 road([[-3600,0],[-1800,150],[0,100],[1600,450],[3000,-300]],false,24);
 const spiral=[[1800,-200]];for(let k=0;k<=28;k++){const a=2.08+k*.45,r=950-k*28;spiral.push([VOL[0]+Math.cos(a)*r,VOL[1]+Math.sin(a)*r])}
 road(spiral,false,13);
 road([[-1200,-900],[-600,-1450],[-1250,-1650],[-550,-1870],[-1250,-2050],[-600,-2280],[-1600,-2350],[-1900,-1600]],false,13);
}
function level(){
 const m=new Map();for(const{p}of roads)for(const q of p)put(m,hk(q.x,q.z),q);
 for(let n=0;n<5;n++){const next=[];for(const{p}of roads)for(const q of p){let s=0,c=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const o of m.get(hk(q.x+i*50,q.z+j*50))||[])if((o.x-q.x)**2+(o.z-q.z)**2<3600){s+=o.y;c++}next.push([q,s/c])}for(const[q,y]of next)q.y=y}
}
function shapeLand(){
 const d=new Float32Array(NX*NZ).fill(999),th=new Float32Array(NX*NZ);
 for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)HS[j*NX+i]=raw(i*CELL-MW/2,j*CELL-MD/2);
 for(const{p,wide}of roads)for(const q of p){const a=Math.round((q.x+MW/2)/CELL),b=Math.round((q.z+MD/2)/CELL);
  for(let j=b-3;j<=b+3;j++)for(let i=a-3;i<=a+3;i++){if(i<0||j<0||i>=NX||j>=NZ)continue;const k=j*NX+i,dd=Math.hypot(i*CELL-MW/2-q.x,j*CELL-MD/2-q.z)-wide/2;if(dd<d[k]){d[k]=dd;th[k]=q.y}}}
 for(let k=0;k<HS.length;k++){const w=Math.max(0,Math.min(1,(65-d[k])/35));HS[k]+=(th[k]-HS[k])*w}
}
const landColour=(x,z,h)=>h<0?'#1d6f8f':far2(x,z,CITY)<560&&h>=3?'#9d928f':h<3?'#e8cf9a':far2(x,z,VOL)<620?'#4a3038':h>150?'#8d8079':h>55?'#4f6b3a':pick(['#7a9a45','#8aa84e','#a39a52']);

function tex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t}
const windows=(wall,glassCol)=>x=>{x.fillStyle=wall;x.fillRect(0,0,64,64);x.fillStyle=glassCol;for(let i=0;i<2;i++)for(let j=0;j<2;j++)x.fillRect(8+i*32,8+j*32,14,18)};
function inst(geo,m,list,shadow){
 const mesh=new T.InstancedMesh(geo,m,list.length),o=new T.Object3D();
 list.forEach(([x,y,z,sx,sy,sz,c,ry],i)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry||0;o.updateMatrix();mesh.setMatrixAt(i,o.matrix);if(c)mesh.setColorAt(i,lin(c))});
 mesh.frustumCulled=false;mesh.castShadow=shadow;mesh.receiveShadow=true;pad.add(mesh);
}
const houses=[],towers=[],roofs=[],cypress=[],bushes=[],lemons=[],stone=[];
function block(list,x,z,w,d,h,c,roof){
 const y=terrain(x,z)-1;list.push([x,y,z,w,h+1,d,c]);if(roof)roofs.push([x,y+h+1,z,w*1.08,roof,d*1.08,'#b5523b']);
 const hw=w/2+.9,hd=d/2+.9;for(let i=Math.floor((x-hw)/50);i<=Math.floor((x+hw)/50);i++)for(let j=Math.floor((z-hd)/50);j<=Math.floor((z+hd)/50);j++)put(blocks,i+','+j,[x,z,hw,hd]);
}
function town(c,r,step,fn){for(let x=c[0]-r;x<=c[0]+r;x+=step)for(let z=c[1]-r;z<=c[1]+r;z+=step){const q=far2(x,z,c);if(q<r&&terrain(x,z)>1.4&&free(x,z,step*.45+2))fn(x,z,q)}}
const PORTO=[-2600,coast(-2600)-300],CITY=[300,coast(300)-540],LEMON=[1500,600],RUIN=[-900,450];
const PLACES=[['Porto Sirena',PORTO,320],['Lucente',CITY,560],['Castelvento',HILL,300],['Monte Furioso',VOL,1000],['Lemon Terraces',LEMON,300],['The Old Ruins',RUIN,350],['The Serpent',[-900,-1900],550]];

function build(){
 town(PORTO,290,21,(x,z)=>block(houses,x,z,rand(11,15),rand(11,15),rand(6,15),pick(['#f4a261','#e76f51','#f2cc8f','#81b29a','#f4d1ae','#e5989b','#a8dadc']),rand(3,5)));
 town(CITY,540,44,(x,z,q)=>{if(q>70)block(towers,x,z,rand(20,27),rand(20,27),rand(14,34)+Math.max(0,300-q)*.14,pick(['#e8d8c4','#d9a38f','#b8c4d9','#f1e3b0','#c7a7c9']))});
 town(HILL,210,19,(x,z,q)=>{if(q>45)block(houses,x,z,rand(9,13),rand(9,13),rand(5,9),pick(['#cdbb9a','#b8a184','#d8c8a8']),rand(2,4))});
 block(towers,HILL[0],HILL[1],30,30,26,'#b8a184');for(const i of[-1,1])for(const j of[-1,1])block(houses,HILL[0]+i*20,HILL[1]+j*20,9,9,36,'#a89274',11);
 // farmhouses, trees
 for(let n=0;n<14000;n++){const x=rand(-3950,3950),z=rand(-2450,1900),h=terrain(x,z);
  if(h<3||far2(x,z,VOL)<620||PLACES.slice(0,3).some(([,c,r])=>far2(x,z,c)<r)||!free(x,z,9))continue;
  if(n%70===0)block(houses,x,z,13,10,7,'#efd9b4',4);
  else if(n%2)cypress.push([x,h-.5,z,3,rand(9,17),3,'#2f5d38']);else{const s=rand(3,6);bushes.push([x,h+s*.6,z,s,s*.8,s,pick(['#3f6b34','#557a37','#6b8a3a'])])}}
 for(let i=-9;i<=9;i++)for(let j=-7;j<=7;j++){const x=LEMON[0]+i*15,z=LEMON[1]+j*24;if(!free(x,z,8))continue;const h=terrain(x,z);bushes.push([x,h+2,z,2.6,2.4,2.6,'#3f7a30']);for(let k=0;k<4;k++)lemons.push([x+rand(-1.8,1.8),h+rand(1.5,4),z+rand(-1.8,1.8),.35,.45,.35,'#ffe135'])}
 // aqueduct and amphitheatre
 for(let k=0;k<40;k++){const x=RUIN[0]-420+k*21,z=RUIN[1]+240-k*6,y=Math.max(terrain(x,z),terrain(RUIN[0],RUIN[1]));
  if(free(x,z,3))block(stone,x,z,5,6,y-terrain(x,z)+18,'#c9a97e');stone.push([x+10,y+17,z-3,23,4,7,'#b8956a',.278])}
 for(let a=0;a<6.28;a+=.2){const x=RUIN[0]+Math.cos(a)*65,z=RUIN[1]+Math.sin(a)*65;if(free(x,z,3))block(stone,x,z,5,5,a%1.4<.4?7:15,'#d8bd92')}
}

function dress(){
 const box1=new T.BoxGeometry(1,1,1).translate(0,.5,0),white1=o=>new T.MeshStandardMaterial({roughness:.8,...o});
 inst(box1,white1({map:tex(64,64,windows('#ffffff','#3b4a66'),3,3)}),houses,true);
 inst(box1,white1({map:tex(64,64,windows('#ffffff','#2c3a58'),5,9),emissive:lin('#ffc870'),emissiveMap:tex(64,64,windows('#000000','#ffffff'),5,9),emissiveIntensity:.7}),towers,true);
 inst(box1,white1({}),stone,true);
 inst(new T.ConeGeometry(.72,1,4).rotateY(Math.PI/4).translate(0,.5,0),white1({}),roofs,true);
 inst(new T.ConeGeometry(.5,1,7).translate(0,.5,0),white1({}),cypress,true);
 inst(new T.IcosahedronGeometry(1,0),white1({flatShading:true}),bushes,true);
 inst(new T.IcosahedronGeometry(1,0),mat('#ffffff',0,.6),lemons,false);
}
let smokePuffs=[],mapBg;

// Full-screen world map (M to open/close, Esc to close).
let worldMapOpen=false,worldMapUIReady=false;
function drawWorldMap(){
 if(!worldMapOpen||!mapBg)return;
 const canvas=$('worldMapCanvas'),rect=canvas.getBoundingClientRect();
 const dpr=Math.min(window.devicePixelRatio||1,2),w=rect.width,h=rect.height;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 }
 const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#17251e';ctx.fillRect(0,0,w,h);
 const scale=Math.min((w-70)/MW,(h-110)/MD),mw=MW*scale,mh=MD*scale;
 const ox=(w-mw)/2,oy=(h-mh)/2+15,px=x=>ox+(x+MW/2)*scale,pz=z=>oy+(z+MD/2)*scale;
 ctx.drawImage(mapBg,ox,oy,mw,mh);
 const colours=['#ffb36b','#75c9ff','#d5b3ff','#ff704d','#a5e68a','#f5df91','#e99bcd'];
 PLACES.forEach(([name,pos,r],i)=>{
  ctx.beginPath();ctx.arc(px(pos[0]),pz(pos[1]),r*scale,0,Math.PI*2);
  ctx.fillStyle=colours[i]+'18';ctx.fill();ctx.strokeStyle=colours[i];ctx.lineWidth=2;
  ctx.setLineDash([8,5]);ctx.stroke();ctx.setLineDash([]);
 });
 PLACES.forEach(([name,pos],i)=>{
  const x=px(pos[0]),y=pz(pos[1]);ctx.font='bold 15px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.lineWidth=4;ctx.strokeStyle='#17251e';ctx.strokeText(name,x,y);ctx.fillStyle=colours[i];ctx.fillText(name,x,y);
 });
 const x=px(S.x),y=pz(S.z);ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);
 ctx.fillStyle='#ffeb3b';ctx.shadowColor='#ffeb3b';ctx.shadowBlur=16;ctx.fill();ctx.shadowBlur=0;
 ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
}
function setupWorldMapUI(){
 if(worldMapUIReady)return;worldMapUIReady=true;
 const overlay=document.createElement('div');overlay.id='worldMapOverlay';
 overlay.style.cssText='position:fixed;inset:0;z-index:99999;display:none;background:#101b18;color:white;font-family:Arial,sans-serif;';
 overlay.innerHTML=`
  <canvas id="worldMapCanvas" style="position:absolute;inset:0;width:100%;height:100%"></canvas>
  <div style="position:absolute;top:22px;left:28px;pointer-events:none;text-shadow:0 2px 5px black">
   <div style="font-size:30px;font-weight:bold;letter-spacing:3px">THE ITALIAN COAST</div>
   <div style="font-size:13px;color:#b9c9bd;margin-top:5px">WORLD MAP · 8 KM × 5 KM</div>
  </div>
  <div style="position:absolute;bottom:22px;left:28px;font-size:13px;color:#d5dfd7;text-shadow:0 2px 5px black">M / ESC — CLOSE MAP</div>`;
 document.body.appendChild(overlay);
 const toggle=()=>{worldMapOpen=!worldMapOpen;overlay.style.display=worldMapOpen?'block':'none';if(worldMapOpen)drawWorldMap();};
 const button=document.createElement('button');button.textContent='M  WORLD MAP';
 button.style.cssText='position:fixed;right:20px;bottom:20px;z-index:1000;padding:11px 17px;background:#263c32;color:white;border:1px solid #8da995;border-radius:5px;font-weight:bold;cursor:pointer;letter-spacing:1px;';
 button.onclick=toggle;document.body.appendChild(button);
 window.addEventListener('keydown',e=>{
  if(e.code==='KeyM'&&!e.repeat&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){
   e.preventDefault();e.stopPropagation();toggle();
  }
  if(e.code==='Escape'&&worldMapOpen){e.preventDefault();e.stopPropagation();worldMapOpen=false;overlay.style.display='none';}
 });
 window.addEventListener('resize',()=>{if(worldMapOpen)drawWorldMap();});
}

buildPad=()=>{
 pad=new T.Group();scene.add(pad);PILLARS.length=0;layRoads();level();shapeLand();
 const geo=new T.PlaneGeometry(MW,MD,NX-1,NZ-1);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,col=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){p.setY(i,HS[i]);lin(landColour(p.getX(i),p.getZ(i),HS[i])).toArray(col,i*3)}
 geo.setAttribute('color',new T.BufferAttribute(col,3));geo.computeVertexNormals();
 const land=add(pad,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.95,flatShading:true}));land.castShadow=false;
 const sea=add(pad,new T.PlaneGeometry(30000,30000),mat('#1d6f8f',.55,.22),0,-.3,0);sea.rotation.x=-Math.PI/2;sea.castShadow=false;
 const tar=new T.MeshStandardMaterial({map:tex(64,128,x=>{x.fillStyle='#45404a';x.fillRect(0,0,64,128);x.fillStyle='#f4f1ea';x.fillRect(2,0,3,128);x.fillRect(59,0,3,128);x.fillStyle='#ffd23f';x.fillRect(30,0,4,70)},1,1),roughness:.8,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 for(const[ri,{p:pts,wide}]of roads.entries()){const v=[],uv=[],idx=[];
  pts.forEach((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/l*wide/2,nz=(b.x-a.x)/l*wide/2;
   for(const s of[1,.5,0,-.5,-1]){const x=q.x+nx*s,z=q.z+nz*s;v.push(x,terrain(x,z)+.12+ri*.015,z);uv.push((1-s)/2,i/2)}
   if(i)for(let c=0,k=i*5;c<4;c++)idx.push(k-5+c,k+c,k-4+c,k-4+c,k+c,k+c+1)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();add(pad,g,tar).castShadow=false}
 build();dress();
 // ramps along the coast road and motorway, crates by the roadside
 const wood=mat('#a8743f',0,.8),lemonBox=mat('#f2c530',0,.7),stall=mat('#c8323c',0,.6),crate=new T.BoxGeometry(1.2,1.2,1.2),rampM=mat('#d9772f',.2,.55);
 for(const r of[roads[0],roads[1]])for(let i=60;i<r.p.length-10;i+=1){const a=r.p[i],b=r.p[i+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;
  if(i%170===0){const x=a.x-tz*r.wide/4,z=a.z+tx*r.wide/4,h=Math.atan2(-tz,tx),base=terrain(x,z);ramps.push([x,z,h,14,6,3,base]);const o=slab(pad,rampM,[[0,0],[14,0],[14,3]],6,.01);o.position.set(x,base,z);o.rotation.y=h}
  const inTown=far2(a.x,a.z,CITY)<580||far2(a.x,a.z,PORTO)<360||far2(a.x,a.z,LEMON)<320;
  if(i%(inTown?4:45)===0){const s=i%8?1:-1,x=a.x-tz*s*(r.wide/2+1.5),z=a.z+tx*s*(r.wide/2+1.5),h=terrain(x,z);for(let k=0;k<2;k++)prop(x,h+.6+k*1.2,z,crate,far2(x,z,LEMON)<320?lemonBox:inTown?stall:wood,.8,.6,.93)}}
 // volcano, lighthouse, boats
 const vy=terrain(...VOL),lava=add(pad,new T.CircleGeometry(75,32),new T.MeshBasicMaterial({color:lin('#ff5a10')}),VOL[0],vy+2,VOL[1]);lava.rotation.x=-Math.PI/2;
 for(let i=0;i<10;i++){const s=add(pad,new T.IcosahedronGeometry(30,2),new T.MeshBasicMaterial({color:lin('#4a3d48'),transparent:true,opacity:.35,depthWrite:false}),VOL[0],vy,VOL[1]);s.castShadow=s.receiveShadow=false;smokePuffs.push(s)}
 const lx=3450,lz=coast(3450)-50,ly=terrain(lx,lz);add(pad,new T.CylinderGeometry(5,8,60,16),white,lx,ly+30,lz);add(pad,new T.CylinderGeometry(6,6,8,16),red,lx,ly+62,lz);add(pad,new T.SphereGeometry(4,16,12),lamp,lx,ly+69,lz);
 for(let i=0;i<40;i++){const x=PORTO[0]+rand(-350,350),z=coast(x)+rand(35,240),a=rand(-.6,.6);box(pad,white,11,1.6,4,x,.6,z).rotation.y=a;box(pad,white,.3,11,.3,x,6,z)}
 // minimap picture
 mapBg=document.createElement('canvas');mapBg.width=192;mapBg.height=120;const m=mapBg.getContext('2d');
 for(let i=0;i<192;i+=2)for(let j=0;j<120;j+=2){const x=i/192*MW-MW/2,z=j/120*MD-MD/2;m.fillStyle=landColour(x,z,terrain(x,z));m.fillRect(i,j,2,2)}
 m.strokeStyle='#fff';m.lineWidth=1;for(const{p}of roads){m.beginPath();for(const q of p)m.lineTo((q.x/MW+.5)*192,(q.z/MD+.5)*120);m.stroke()}
 m.fillStyle='#ff3b1f';for(const[,c]of PLACES)m.fillRect((c[0]/MW+.5)*192-2,(c[1]/MD+.5)*120-2,4,4);
 dome.material.depthWrite=false;dome.renderOrder=-1;
};
ground=(x,z)=>{let h=terrain(x,z);for(const[rx,rz,a,L,w2,ht,base]of ramps){const dx=x-rx,dz=z-rz;if(dx*dx+dz*dz>400)continue;const u=dx*Math.cos(a)-dz*Math.sin(a),w=dx*Math.sin(a)+dz*Math.cos(a);if(u>=0&&u<=L&&Math.abs(w)<=w2/2)h=Math.max(h,base+ht*u/L)}return h};
solid=(x,z)=>(blocks.get(hk(x,z))||[]).some(([bx,bz,hw,hd])=>Math.abs(x-bx)<hw&&Math.abs(z-bz)<hd);

// ---------- where you are, and traffic that follows the roads ----------
function nearest(x,z,list=roads){let best,d=1e12;for(const r of list)for(let i=0;i<r.p.length;i++){const q=r.p[i],e=(q.x-x)**2+(q.z-z)**2;if(e<d){d=e;best={r,i}}}return best}
function send(t){
 const at=nearest(S.x,S.z,[pick([roads[0],roads[1]])]),n=at.r.p.length-1;
 t.r=at.r;t.i=(at.i+pick([-1,1])*rand(20,60)+n)%n;t.way=pick([-1,1]);t.hit=false;t.m.rotation.set(0,0,0);drive(t,0);
}
function drive(t,dt){
 const p=t.r.p,n=p.length-1;t.i+=t.way*14*dt/9;
 if(t.i<0||t.i>=n){if(t.r.closed)t.i=(t.i+n)%n;else{t.way*=-1;t.i=Math.max(0,Math.min(n-.01,t.i))}}
 const k=t.i|0,a=p[k],b=p[k+1],f=t.i-k,l=Math.hypot(b.x-a.x,b.z-a.z)||1,fx=(b.x-a.x)/l*t.way,fz=(b.z-a.z)/l*t.way,lane=t.r.wide/4;
 const x=a.x+(b.x-a.x)*f-fz*lane,z=a.z+(b.z-a.z)*f+fx*lane;
 t.m.position.set(x,terrain(x,z)+.1,z);t.m.rotation.y=Math.atan2(-fz,fx);t.v.set(fx*14,0,fz*14);
}
const TRAFFIC=[3,6,8,28,29,26,0,23,7,5];
function addTraffic(){TRAFFIC.forEach(idx=>{const m=ALL[idx].fresh();scene.add(m);const t={m,idx,axis:'x',dir:0,v:V(0,0,0),s:V(0,0,0)};traffic.push(t);send(t)})}
const fog=(a,b,f)=>{scene.fog.near=a;scene.fog.far=b;cam.far=f;cam.updateProjectionMatrix()};
const clearTraffic=resetCrash;resetCrash=()=>{clearTraffic();for(const t of traffic)scene.remove(t.m);traffic.length=0};
const reset2=reset;
reset=to=>{
 const [x,z]=to||(S.x!==undefined?[S.x,S.z]:[-2100,coast(-2100)-140]);reset2();
 const{r,i}=nearest(x,z),k=Math.min(i,r.p.length-2),a=r.p[k],b=r.p[k+1],h=Math.atan2(-(b.z-a.z),b.x-a.x);
 S.x=a.x;S.z=a.z;S.y=terrain(a.x,a.z);S.h=S.camH=h;ride.position.set(S.x,S.y,S.z);addTraffic();fog(250,2600,5000);
 if(!$('map')){$('hud').insertAdjacentHTML('beforeend','<canvas id="map" width="192" height="120" style="position:fixed;left:16px;top:66px;pointer-events:auto;cursor:pointer;border:2px solid #fff9"></canvas><div id="place" style="position:fixed;left:16px;top:192px;font-style:italic;font-size:26px"></div>');
  $('map').onclick=e=>{const b=e.target.getBoundingClientRect();reset([((e.clientX-b.left)/b.width-.5)*MW,((e.clientY-b.top)/b.height-.5)*MD])}}
 setupWorldMapUI();
};
const stop2=stopDrive;stopDrive=()=>{stop2();fog(55,150,400)};
const step2=step;let clockT=0;
step=dt=>{
 for(const t of traffic){const far=Math.hypot(t.m.position.x-S.x,t.m.position.z-S.z);
  if(far>750||(t.hit&&far>300)){if(t.hit){scene.remove(t.m);t.m=ALL[t.idx].fresh();scene.add(t.m)}send(t)}else if(!t.hit)drive(t,dt)}
 for(const p of props)p.m.visible=far2(p.m.position.x,p.m.position.z,[S.x,S.z])<700;
 clockT+=dt;smokePuffs.forEach((s,i)=>{const k=(clockT*.04+i/10)%1;s.position.set(VOL[0]+k*k*260,terrain(...VOL)+k*330,VOL[1]);s.scale.setScalar(.6+k*3);s.material.opacity=.4*(1-k)});
 step2(dt);if(worldMapOpen)drawWorldMap();if(!driving)return;
 if(!S.wreck&&S.y<-2){reset();S.msg='SPLASH!';S.msgT=2}
 const m=$('map').getContext('2d');m.drawImage(mapBg,0,0);m.fillStyle='#ffef3a';m.beginPath();m.arc((S.x/MW+.5)*192,(S.z/MD+.5)*120,4,0,7);m.fill();
 const here=PLACES.find(([,c,r])=>far2(S.x,S.z,c)<r);$('place').textContent=here?here[0]:'';
};
