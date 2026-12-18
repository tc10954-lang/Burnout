// Stats, crash damage, traffic, particles and cameras
const STATS='4473 2392 6693 5556 6557 3326 4547 7766 4457 7775 7684 7847 7746 6853 6682 7783 9972 a981 9863 9a93 aaa2 7895 6885 4458 5458 5773 4439 344a 3227 2226'.split(' ');
const statsOf=i=>[...STATS[i]].map(c=>parseInt(c,16));
const saved={};ALL.forEach((v,i)=>{v.fresh=v.make;v.make=()=>{const m=saved[i];if(!m)return v.fresh();m.position.set(0,0,0);m.rotation.set(0,0,0);return m}});
function showStats(){const el=$('stats');el.hidden=lineup||cur>=STATS.length;if(!el.hidden)el.innerHTML=statsOf(cur).map((v,i)=>`<div><span>${['Speed','Acceleration','Handling','Durability'][i]}</span><b>${v}/10</b><u><i style="width:${v*10}%"></i></u></div>`).join('')}

const CAMS=['Chase','Far chase','Bonnet','Bumper','Side','Top-down'];let camMode=0;
function nextCam(){camMode=(camMode+1)%CAMS.length;$('cam').textContent='Camera: '+CAMS[camMode]}
let bits=[],traffic=[],fire;
const PILLARS=[[0,32],[-62,-10],[18,-72],[44,-52],[-20,45]];
const bitGeo=new T.BoxGeometry(1,1,1), glow=(c,opacity)=>new T.MeshBasicMaterial({color:lin(c),transparent:true,opacity,depthWrite:false});
const sparkM=glow('#ffe36b',1), fireM=glow('#ff6a10',.85), smokeM=glow('#221c24',.45), shardM=glow('#bfe6ff',.8);
const crackM=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle='#1c2638';x.fillRect(0,0,256,256);x.strokeStyle='#dcecff';
 for(let n=0;n<4;n++){const px=Math.random()*256,py=Math.random()*256;for(let a=0;a<6.28;a+=.5){x.beginPath();x.moveTo(px,py);let q=px,w=py;for(let k=1;k<5;k++){q+=Math.cos(a)*18+Math.random()*10-5;w+=Math.sin(a)*18+Math.random()*10-5;x.lineTo(q,w)}x.stroke()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.encoding=T.sRGBEncoding;return new T.MeshStandardMaterial({map:t,roughness:.5})})();
const rnd=n=>(Math.random()-.5)*n;
function fling(o,v,floor,life=99,grav=22,grow=0,spin=rnd(14)){bits.push({o,v,floor,life,grav,grow,spin})}
function burst(p,n,m,s,speed,life,grav,grow){for(let i=0;i<n&&bits.length<700;i++){const o=new T.Mesh(bitGeo,m);o.position.copy(p);o.scale.setScalar(s*(.5+Math.random()));scene.add(o);fling(o,V(rnd(speed),Math.random()*speed*.5,rnd(speed)),0,life*(.5+Math.random()),grav,grow)}}

function unclip(m,dt){
 if(!m.userData.box){const p=m.position.clone(),r=m.rotation.clone();m.position.set(0,0,0);m.rotation.set(0,0,0);m.updateMatrixWorld(true);m.userData.box=new T.Box3().setFromObject(m);m.position.copy(p);m.rotation.copy(r)}
 const{min:a,max:b}=m.userData.box;m.updateMatrixWorld(true);let deep=0;
 for(const x of[a.x,a.x/2,0,b.x/2,b.x])for(const y of[a.y,b.y])for(const z of[a.z,0,b.z]){const q=V(x,y,z).applyMatrix4(m.matrixWorld);deep=Math.max(deep,ground(q.x,q.z)-q.y)}
 const wall=deep>1.2;m.position.y+=wall?deep*Math.min(1,dt*8):deep;return{deep,wall}
}
// axis 'x' = front/rear, 'z' = sides
function crumple(m,axis,dir,amount){
 delete m.userData.box;
 const half=(axis==='x'?m.userData.len:m.userData.wid)/2, reach=axis==='x'?1.4:.7;
 for(const o of m.children){if(!o.isMesh)continue;const p=o.geometry.attributes.position;
  for(let i=0;i<p.count;i++){const q=V(p.getX(i),p.getY(i),p.getZ(i)), w=q.clone().add(o.position), over=w[axis]*dir-(half-reach);if(over<=0)continue;
   const n=Math.sin(w.x*37+w.y*91+w.z*53);q[axis]-=dir*over*amount*(.7+.3*n);q.y+=n*amount*.2*over;p.setXYZ(i,q.x,q.y,q.z)}
  p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere()}
}
function breakGlass(m,at){for(const o of m.children)if(o.material===glass){o.material=crackM;burst(at,30,shardM,.09,12,1,22)}}
// Tear real parts (lights, bumpers, mirrors, wings) off the side that was hit
function detach(m,axis,dir,n){
 const parts=m.children.filter(o=>o.isMesh&&/Box|Cylinder/.test(o.geometry.type)&&o.position[axis]*dir>.3);
 for(const o of parts.sort(()=>Math.random()-.5).slice(0,n)){scene.attach(o);fling(o,V(S.vx*.7+rnd(12),3+Math.random()*7,S.vz*.7+rnd(12)),.08)}
}
function loseWheels(m,n){
 for(let i=0;i<n&&m.userData.wheels.length;i++){const w=m.userData.wheels.splice(Math.floor(Math.random()*m.userData.wheels.length),1)[0];scene.attach(w);fling(w,V(S.vx+rnd(16),4+Math.random()*9,S.vz+rnd(16)),m.userData.r)}
}
let solid=(x,z)=>PILLARS.some(([px,pz])=>Math.abs(x-px)<1.4&&Math.abs(z-pz)<1.4);

// v = closing speed in m/s, (dx,dz) = world direction towards whatever we hit
// ---------- how badly does a hit hurt? ----------
// A vehicle is only wrecked when a hit reaches its own boost speed (scaled by durability), and the engine
// is what dies: the front takes the full force, rears and sides survive far more.
const boostSpeed=i=>(30+statsOf(i)[0]*3.6)*1.35, wreckSpeed=i=>boostSpeed(i)*(.75+.05*statsOf(i)[3]), massOf=i=>i>=CARS.length?.35:.6+statsOf(i)[3]*.25, choose=a=>a[Math.random()*a.length|0];
function judge(idx,h,nx,nz,vn){
 const front=nx*Math.cos(h)-nz*Math.sin(h),side=nx*Math.sin(h)+nz*Math.cos(h),axis=Math.abs(front)>=Math.abs(side)?'x':'z',dir=Math.sign(axis==='x'?front:side)||1;
 const sev=vn*(front*front*(front>0?1:.45)+side*side*.35),ws=wreckSpeed(idx);
 return{axis,dir,ws,ratio:sev/ws,dead:sev>=ws,crash:vn>=boostSpeed(idx)*.35};
}
// ---------- sparks and flashes ----------
const sparkM2=new T.MeshBasicMaterial({color:lin('#ffe6a0'),blending:T.AdditiveBlending,transparent:true,depthWrite:false});let flash;
function sparks(p,n,speed,dir){for(let i=0;i<n&&bits.length<700;i++){const o=new T.Mesh(bitGeo,sparkM2),v=V(rnd(speed),Math.random()*speed*.7,rnd(speed));if(dir)v.addScaledVector(dir,speed*.7);o.position.copy(p);o.scale.set(.05,.05,.3);scene.add(o);bits.push({o,v,floor:.05,life:.4+Math.random()*.7,grav:18,grow:0,spin:0,streak:true})}}
function pop(p,power){if(!flash){flash=new T.PointLight(0xffb060,0,50);scene.add(flash)}flash.position.copy(p);flash.intensity=power}
// ---------- crash cutscene cameras: a random sequence of shots every time ----------
const SEQ=[[['hood',.9],['orbit',1.5],['top',1.3]],[['low',1.4],['flyby',1.4],['orbit',1.3]],[['crane',2],['side',1.3],['orbit',1.2]],[['side',1.2],['hood',.8],['top',1.3],['orbit',1.2]],[['flyby',1.3],['low',1.2],['crane',1.6]]];
function cinema(W){
 const C=W.cine,seq=C.seq,c=ride.position;let acc=0,i=0;
 while(i<seq.length-1&&W.t>acc+seq[i][1]){acc+=seq[i][1];i++}
 const kind=seq[i][0],k=Math.min(1,(W.t-acc)/seq[i][1]);
 if(C.i!==i){C.i=i;C.o={a:Math.random()*6.28,d:7+Math.random()*5,s:choose([-1,1]),p:c.clone()}}
 const o=C.o,dir=C.dir,px=-dir.z*o.s,pz=dir.x*o.s;let x=c.x,y=c.y,z=c.z,fov=50;
 switch(kind){
  case 'orbit':{const a=o.a+o.s*k*1.4;x=c.x+Math.cos(a)*o.d;y=c.y+3+k*2;z=c.z+Math.sin(a)*o.d;fov=52-k*14;break}
  case 'low':{x=o.p.x+dir.x*o.d+px*3;z=o.p.z+dir.z*o.d+pz*3;y=ground(x,z)+.6;fov=70-k*35;break}
  case 'flyby':{x=o.p.x+px*8+dir.x*(-12+k*26);z=o.p.z+pz*8+dir.z*(-12+k*26);y=c.y+1.8;fov=45;break}
  case 'crane':{x=c.x-dir.x*(6+k*5);z=c.z-dir.z*(6+k*5);y=c.y+3+k*15;fov=55;break}
  case 'top':{x=c.x-dir.x*3;z=c.z-dir.z*3;y=c.y+24-k*8;break}
  case 'side':{x=c.x+px*o.d;z=c.z+pz*o.d;y=c.y+2.2;fov=42;break}
  case 'hood':{const q2=ride.localToWorld(V(-.2,S.roof+.3,0));x=q2.x;y=q2.y;z=q2.z;fov=78;break}
 }
 cam.position.set(x+rnd(S.shake*.5),Math.max(y,ground(x,z)+.7)+rnd(S.shake*.5),z);
 if(kind==='hood')cam.lookAt(ride.localToWorld(V(ride.userData.len+14,.4,0)));else cam.lookAt(c.x,c.y+.8,c.z);
 cam.fov=fov;cam.updateProjectionMatrix();
}
function moveProps(t){for(const q of props)if(q.hit){const m=q.m.position;q.v.y-=22*t;m.addScaledVector(q.v,t);q.m.rotation.x+=q.s.x*t;q.m.rotation.y+=q.s.y*t;q.m.rotation.z+=q.s.z*t;const fl=ground(m.x,m.z)+q.hh;if(m.y<fl){m.y=fl;q.v.y*=-.35;q.v.x*=.8;q.v.z*=.8;q.s.multiplyScalar(.75)}}}
// a wreck sends a shockwave through nearby traffic and crates
function shock(p,power){
 for(const t of traffic)if(!t.hit&&t.m.position.distanceTo(p)<18){const d=V(t.m.position.x-p.x,0,t.m.position.z-p.z).normalize();hurt(t,d.x*power*.5+t.v.x,d.z*power*.5+t.v.z,null,power*.6)}
 for(const q of props)if(!q.hit&&q.m.position.distanceTo(p)<16){const d=V(q.m.position.x-p.x,0,q.m.position.z-p.z).normalize();q.hit=true;q.v.set(d.x*power*.35+rnd(4),6+Math.random()*8,d.z*power*.35+rnd(4));q.s.set(rnd(10),rnd(10),rnd(10))}
}
// v = closing speed (m/s), (dx,dz) = world direction towards whatever we hit. Nothing is announced here: the cutscene shows it, then tells you.
function impact(v,dx,dz){
 if(S.wreck||S.cool>0||v<7)return;S.cool=.5;
 const u=ride.userData,j=judge(cur,S.h,dx,dz,v);ride.updateMatrixWorld(true);
 const at=ride.localToWorld(j.axis==='x'?V(j.dir*u.len*.45,.8,0):V(0,.9,j.dir*u.wid*.5));
 crumple(ride,j.axis,j.dir,Math.min(.55,.06+.5*j.ratio));
 u.hp=j.dead?0:Math.max(12,u.hp-60*j.ratio*j.ratio);
 sparks(at,j.dead?80:j.crash?45:14,j.crash?20:10);pop(at,j.crash?6:2);
 if(j.crash){detach(ride,j.axis,j.dir,j.dead?7:2);breakGlass(ride,at)}
 if(!j.crash)return;
 const dir=V(S.vx,0,S.vz);if(dir.length()<1)dir.set(Math.cos(S.h),0,-Math.sin(S.h));dir.normalize();
 const big=Math.min(1,v/45),spin=j.axis==='x'?V(rnd(6*big),rnd(5),-j.dir*(2+7*big)):V(-j.dir*(3+8*big),rnd(5),rnd(3));
 spin.multiplyScalar(j.dead?1.4:.8);
 S.shake=j.dead?.9:.5;S.vy=(j.dead?8:6)+v*.08;
 S.wreck={t:0,sim:0,dead:j.dead,from:[S.x,S.z],spin,cine:{seq:choose(SEQ),dir}};
 if(!j.dead)return;
 burst(at,35,fireM,.7,11,.7,-3,1);burst(at,20,smokeM,1,6,2,-2,.8);
 loseWheels(ride,1+Math.floor(Math.random()*2));
 for(let i=0;i<8;i++){const o=new T.Mesh(bitGeo,u.paint);o.position.copy(at);o.scale.set(.4+Math.random()*.9,.05,.3+Math.random()*.5);scene.add(o);fling(o,V(S.vx*.8+rnd(18),3+Math.random()*10,S.vz*.8+rnd(18)),.06)}
 shock(at,v);
}
// back on the road exactly where the cutscene left you, facing however you ended up
function driveaway(){
 let x=S.x,z=S.z;const[hx,hz]=S.wreck.from;
 for(let k=1;k<=10&&solid(x,z);k++){x=S.x+(hx-S.x)*k/10;z=S.z+(hz-S.z)*k/10}
 S.x=x;S.z=z;S.y=ground(x,z);S.h=S.camH=ride.rotation.y;ride.rotation.set(0,S.h,0,'YZX');
 const sp=solid(x+Math.cos(S.h)*6,z-Math.sin(S.h)*6)?0:9;
 S.vx=Math.cos(S.h)*sp;S.vz=-Math.sin(S.h)*sp;S.vy=0;S.pitch=0;S.cool=1.5;S.wreck=null;S.msg='DRIVEAWAY!';S.msgT=2;
}
function wreckStep(dt){
 const W=S.wreck,end=W.dead?3:2.3;W.t+=dt;
 if(!W.dead&&W.t>3.4)return driveaway();
 const t=W.t<.12?dt*.03:W.t<end?dt*.22:dt*Math.min(1,.22+(W.t-end)*1.2);W.sim+=t;   // a freeze-frame at impact, then slow-mo
 S.vy-=22*t;ride.position.x+=S.vx*t;ride.position.y+=S.vy*t;ride.position.z+=S.vz*t;
 const a=ride.rotation;a.x+=W.spin.x*t;a.y+=W.spin.y*t;a.z+=W.spin.z*t;
 const hit=unclip(ride,t);
 if(hit.deep>0){
  if(hit.wall){ride.position.x-=S.vx*t;ride.position.z-=S.vz*t;S.vx*=-.4;S.vz*=-.4}
  if(S.vy<-4){sparks(ride.position,25,14);pop(ride.position,3);S.shake=.4;W.spin.multiplyScalar(.8)}
  S.vy*=-.4;const grip=Math.pow(.25,t);S.vx*=grip;S.vz*=grip;W.spin.multiplyScalar(grip);
  if(Math.abs(S.vy)<3&&W.sim>.4){const m=W.dead?Math.PI:2*Math.PI;for(const k of['x','z'])a[k]+=(Math.round(a[k]/m)*m-a[k])*Math.min(1,t*4)}
  if(Math.hypot(S.vx,S.vz)>4)sparks(ride.position,3,6,V(-S.vx,1,-S.vz).normalize());
 }
 moveProps(t);
 S.x=Math.max(-3950,Math.min(3950,ride.position.x));S.z=Math.max(-2450,Math.min(2450,ride.position.z));S.y=ride.position.y;
 effects(t);S.shake=Math.max(0,S.shake-dt);cinema(W);follow();R.render(scene,cam);
}
// ---------- cars you hit: they get hurt, stay hittable, and the survivors come back ----------
function hurt(t,vx,vz,j,vn){
 if(!t.hit){t.dead=false;t.n=0}
 j=j||{axis:'x',dir:1,ratio:vn/wreckSpeed(t.idx),dead:false};const P=Math.min(1,vn/45);
 t.hit=true;t.mode='fly';t.rest=0;t.cool=.8;t.dead=t.dead||j.dead;t.v.set(vx,2+vn*.1+Math.random()*3,vz);
 t.s.set(rnd(9*P),rnd(6*P),rnd(9*P));if(j.axis==='z')t.s.x=-j.dir*(3+8*P);else t.s.z=-j.dir*(2+6*P);
 crumple(t.m,j.axis,j.dir,Math.min(.55,.08+.5*j.ratio));if(vn>12)breakGlass(t.m,t.m.position);sparks(t.m.position,20+vn,12);
}
function launch(t,vx,vz){hurt(t,vx,vz,null,Math.hypot(vx,vz))}
// a proper two-way collision: momentum swaps, both cars are judged on where they were hit
function collide(t,nx,nz,vn){
 const mp=massOf(cur),mt=massOf(t.idx),J=1.35*vn/(mp+mt),jt=judge(t.idx,t.m.rotation.y,-nx,-nz,vn);
 S.vx-=J*mt*nx;S.vz-=J*mt*nz;
 hurt(t,t.v.x+J*mp*nx,t.v.z+J*mp*nz,jt,vn);
 impact(vn,nx,nz);S.boost=Math.min(1,S.boost+.2);
}
function settle(t){
 const p=t.m.position;
 if(t.dead){t.mode='dead';t.v.set(0,0,0);return}
 t.n=(t.n||0)+1;t.m.rotation.set(0,t.m.rotation.y,0);p.y=ground(p.x,p.z)+.1;t.sp=0;t.h=t.m.rotation.y;
 if(t.n>2){t.dead=true;t.mode='dead';t.v.set(0,0,0)}                      // a third beating and it stays down, smoking
 else if(Math.hypot(p.x-S.x,p.z-S.z)<150&&Math.random()<.6){t.mode='chase';t.t=11}   // revenge
 else toRoad(t);
}
function toRoad(t){
 const p=t.m.position;
 if(typeof nearest!=='function'||!t.r){t.mode='idle';t.v.set(0,0,0);return}
 const at=nearest(p.x,p.z,[t.r]);t.tpI=Math.min(at.i,t.r.p.length-2);t.tp=t.r.p[t.tpI];t.mode='back';
}
function steer(t,dt){
 const p=t.m.position,chase=t.mode==='chase',tx=chase?S.x+S.vx*.4:t.tp.x,tz=chase?S.z+S.vz*.4:t.tp.z;
 const want=Math.atan2(-(tz-p.z),tx-p.x),dh=Math.atan2(Math.sin(want-t.h),Math.cos(want-t.h));
 t.h+=Math.max(-2.4*dt,Math.min(2.4*dt,dh));t.sp=Math.min(chase?31:14,t.sp+16*dt);
 t.v.set(Math.cos(t.h)*t.sp,0,-Math.sin(t.h)*t.sp);p.x+=t.v.x*dt;p.z+=t.v.z*dt;p.y=ground(p.x,p.z)+.1;t.m.rotation.set(0,t.h,0);
 if(chase){t.t-=dt;if(t.t<=0||Math.hypot(p.x-S.x,p.z-S.z)>280)toRoad(t)}
 else if(Math.hypot(p.x-t.tp.x,p.z-t.tp.z)<7){t.i=t.tpI;t.way=Math.random()<.5?1:-1;t.hit=false;t.mode='lane'}
}
function tick(t,dt){
 const p=t.m.position,r=t.m.rotation;
 if(t.mode==='fly'){
  t.v.y-=22*dt;p.addScaledVector(t.v,dt);r.x+=t.s.x*dt;r.y+=t.s.y*dt;r.z+=t.s.z*dt;
  const h=unclip(t.m,dt);
  if(h.deep>0){
   if(h.wall){p.x-=t.v.x*dt;p.z-=t.v.z*dt;t.v.x*=-.4;t.v.z*=-.4}
   if(t.v.y<-5)sparks(p,10,10);
   t.v.y*=-.3;const g=Math.pow(.25,dt);t.v.x*=g;t.v.z*=g;t.s.multiplyScalar(g);
   if(Math.abs(t.v.y)<3){const m=t.dead?Math.PI:2*Math.PI;for(const k of['x','z'])r[k]+=(Math.round(r[k]/m)*m-r[k])*Math.min(1,dt*3)}
   t.rest=Math.hypot(t.v.x,t.v.z)<3?t.rest+dt:0;
  }else t.rest=0;
  if(t.rest>1.1)settle(t);
  if(t.v.length()>9)for(const o of traffic)if(!o.hit&&o.m.position.distanceTo(p)<3.5)hurt(o,t.v.x,t.v.z,null,t.v.length());   // pile-ups
 }else if(t.mode==='chase'||t.mode==='back')steer(t,dt);
 if(t.dead){if(Math.random()<dt*30)burst(p,1,fireM,.5,2,.6,-5,.6);if(Math.random()<dt*12)burst(p,1,smokeM,.8,1.5,2.5,-3,.8)}
 else if(t.mode==='fly'&&Math.random()<dt*8)burst(p,1,smokeM,.7,1.5,2,-3,.8);
}
function trafficStep(dt){
 const u=ride.userData;
 for(const t of traffic){
  const p=t.m.position;t.cool=Math.max(0,(t.cool||0)-dt);
  if(!t.hit&&t.dir){p.addScaledVector(t.v,dt);if(p[t.axis]*t.dir>140)p[t.axis]=-140*t.dir}
  if(t.hit)tick(t,dt);
  if(S.wreck||t.cool>0)continue;
  const rx=p.x-S.x,rz=p.z-S.z,wx=S.vx-t.v.x,wz=S.vz-t.v.z;
  let dx=rx,dz=rz;if(Math.hypot(rx+wx*dt*.5,rz+wz*dt*.5)<Math.hypot(rx,rz)){dx=rx+wx*dt*.5;dz=rz+wz*dt*.5}   // catch fast hits between frames
  const d=Math.hypot(dx,dz)||1;
  if(d<2.3+u.len*.28&&Math.abs(S.y-p.y)<2.5){
   const nx=dx/d,nz=dz/d,vn=wx*nx+wz*nz;
   if(vn>3){collide(t,nx,nz,vn);t.cool=.7}else if(vn>-2){S.x-=nx*.25;S.z-=nz*.25}
  }
 }
}
function effects(dt){
 const u=ride.userData;S.cool-=dt;if(flash)flash.intensity*=Math.pow(.01,dt);
 trafficStep(dt);
 for(let i=bits.length-1;i>=0;i--){const b=bits[i],p=b.o.position;b.life-=dt;b.v.y-=b.grav*dt;p.addScaledVector(b.v,dt);b.o.rotation.x+=b.spin*dt;if(b.streak){b.o.lookAt(p.x+b.v.x,p.y+b.v.y,p.z+b.v.z);b.o.scale.z=Math.min(1.6,.12+b.v.length()*.05)}
  if(b.grow)b.o.scale.multiplyScalar(1+b.grow*dt);
  const rest=b.floor&&ground(p.x,p.z)+b.floor;
  if(rest&&p.y<rest){p.y=rest;b.v.y*=-.45;b.v.x*=.8;b.v.z*=.8;b.spin*=.7}
  if(b.life<=0){scene.remove(b.o);bits.splice(i,1)}}
 if(driving&&!S.wreck&&u.wheels.length<4&&Math.hypot(S.vx,S.vz)>8&&S.y<ground(S.x,S.z)+.3&&Math.random()<dt*45)sparks(ride.localToWorld(V(-u.len*.25,.1,u.wid*.4)),2,6);   // rim sparks
 // engine fire and smoke
 fire.intensity=0;
 if(u.hp<30){ride.updateMatrixWorld(true);const e=ride.localToWorld(V(u.len*.3,.9,0));
  if(Math.random()<dt*14)burst(e,1,smokeM,.5,1.5,2,-4,.9);
  if(u.hp<=0){if(Math.random()<dt*40)burst(e,1,fireM,.45,2,.6,-5,.6);fire.position.copy(e);fire.intensity=2+Math.random()*2}}
 S.msgT-=dt;$('wreck').textContent=S.wreck?(S.wreck.dead&&S.wreck.t>3.2?'WRECKED. R to recover, F to repair':''):S.msgT>0?S.msg:'';
 $('dmg').style.width=(100-u.hp)+'%';
}

function follow(){dome.position.copy(cam.position);sun.position.set(S.x+12,S.y+14,S.z+10);sun.target.position.set(S.x,S.y,S.z)}
function view(dt,vf,boosting){
 S.camH+=Math.atan2(Math.sin(S.h-S.camH),Math.cos(S.h-S.camH))*Math.min(1,dt*4.5);
 const L=ride.userData.len, far=camMode===1, back=keys.KeyB, h=back?S.h+Math.PI:S.camH, d=(far?12:6)+L*.5+Math.abs(vf)*.03, at=V(S.x,S.y+1.1,S.z);
 ride.updateMatrixWorld(true);
 if(back||camMode<2)cam.position.set(S.x-Math.cos(h)*d,S.y+(far?4.5:2.7),S.z+Math.sin(h)*d);
 else if(camMode<4){const bonnet=camMode===2;cam.position.copy(ride.localToWorld(bonnet?V(-.2,S.roof+.3,0):V(L/2+.3,.75,0)));at.copy(ride.localToWorld(V(L+20,bonnet?.6:.75,0)))}
 else if(camMode===4)cam.position.set(S.x+Math.sin(S.h)*11,S.y+2.2,S.z+Math.cos(S.h)*11);
 else cam.position.set(S.x-Math.cos(S.h)*8,S.y+30,S.z+Math.sin(S.h)*8);
 S.shake=Math.max(0,S.shake-dt);cam.position.y=Math.max(cam.position.y+rnd(S.shake),ground(cam.position.x,cam.position.z)+.8);cam.lookAt(at);
 cam.fov=42+Math.abs(vf)*.25+(boosting?8:0);cam.updateProjectionMatrix();follow();
}

function clearFx(){for(const b of bits)scene.remove(b.o);for(const t of traffic)scene.remove(t.m);bits=[];traffic=[];if(fire)fire.intensity=0;$('wreck').textContent=''}
function resetCrash(){
 clearFx();
 if(!fire){fire=new T.PointLight(0xff6a20,0,30);scene.add(fire);for(const[x,z]of PILLARS)box(pad,mat('#b9b2bd',0,.9),2,4,2,x,2,z)}
 ride.position.set(0,0,0);ride.rotation.set(0,0,0);S.roof=new T.Box3().setFromObject(ride).max.y;
 if(ride.userData.hp===undefined)ride.userData.hp=100;else if(ride.userData.hp<=0)ride.userData.hp=35;
 S.cool=0;S.msgT=0;
 [['x',-28,1],['x',-34,-1],['x',60,1],['x',66,-1],['z',62,1],['z',-55,-1],['z',-68,1],['x',-90,1]].forEach(([axis,c,dir],i)=>{
  const m=ALL[[3,6,8,28,29,26,0,23][i]].fresh();m.position[axis]=(-80+i*35)*dir;m.position[axis==='x'?'z':'x']=c;m.rotation.y=axis==='x'?(dir>0?0:Math.PI):-dir*Math.PI/2;scene.add(m);
  const v=V(0,0,0);v[axis]=14*dir;traffic.push({m,axis,dir,v,s:V(0,0,0),hit:false,idx:[3,6,8,28,29,26,0,23][i]})});
}
function repair(){
 const c=ride.userData.paint.color;delete saved[cur];scene.remove(ride);ride=ALL[cur].fresh();ride.userData.paint.color.copy(c);scene.add(ride);reset();
}
