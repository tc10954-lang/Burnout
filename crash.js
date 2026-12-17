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
function burst(p,n,m,s,speed,life,grav,grow){for(let i=0;i<n&&bits.length<400;i++){const o=new T.Mesh(bitGeo,m);o.position.copy(p);o.scale.setScalar(s*(.5+Math.random()));scene.add(o);fling(o,V(rnd(speed),Math.random()*speed*.5,rnd(speed)),0,life*(.5+Math.random()),grav,grow)}}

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
let solid=(x,z)=>PILLARS.some(([px,pz])=>Math.abs(x-px)<1.4&&Math.abs(z-pz)<1.4)||(blocks.get(hk(x,z))||[]).some(([bx,bz,hw,hd])=>Math.abs(x-bx)<hw&&Math.abs(z-bz)<hd);

// v = closing speed in m/s, (dx,dz) = world direction towards whatever we hit
function impact(v,dx,dz){
 if(S.wreck||S.cool>0||v<7)return;S.cool=.5;
 const u=ride.userData, fx=Math.cos(S.h), fz=-Math.sin(S.h), front=dx*fx+dz*fz, side=dz*fx-dx*fz;
 const axis=Math.abs(front)>=Math.abs(side)?'x':'z', dir=Math.sign(axis==='x'?front:side)||1, dur=statsOf(cur)[3];
 u.hp=Math.max(0,u.hp-Math.max(0,v-14)*(13-dur)*.12);
 const dead=v>=14&&(u.hp<=0||v>42+dur*2), crash=dead||v>22+dur;
 ride.updateMatrixWorld(true);
 const at=ride.localToWorld(axis==='x'?V(dir*u.len*.45,.8,0):V(0,.9,dir*u.wid*.5));
 crumple(ride,axis,dir,dead?.55:crash?.25:Math.min(.1,v/200));
 burst(at,dead?60:crash?30:8,sparkM,.09,dead?26:14,.8,22);
 if(crash){detach(ride,axis,dir,dead?7:2);breakGlass(ride,at)}
 S.msg=(axis==='x'?(dir>0?'Front':'Rear'):(dir>0?'Right':'Left'))+' hit, '+Math.round(v*2.237)+' mph';S.msgT=2;
 if(!crash)return;
 S.shake=dead?.8:.4;S.vy=dead?5+v*.2:4;
 const spin=axis==='x'?V(rnd(5),rnd(3),-dir*(3+v*.08)):V(-dir*(4+v*.1),rnd(5),rnd(2));
 // a Driveaway is a short hop and wobble; a wreck is the full tumble
 S.wreck={t:0,dead,from:[S.x,S.z],spin:dead?spin:V(rnd(.8),dir*(2+rnd(1)),rnd(.6))};
 if(!dead)return;
 u.hp=0;S.msg='WRECKED, '+Math.round(v*2.237)+' mph';
 burst(at,35,fireM,.7,11,.7,-3,1);burst(at,20,smokeM,1,6,2,-2,.8);
 loseWheels(ride,1+Math.floor(Math.random()*2));
 for(let i=0;i<8;i++){const o=new T.Mesh(bitGeo,u.paint);o.position.copy(at);o.scale.set(.4+Math.random()*.9,.05,.3+Math.random()*.5);scene.add(o);fling(o,V(S.vx*.8+rnd(18),3+Math.random()*10,S.vz*.8+rnd(18)),.06)}
}

function driveaway(){
 let speed=12;if(solid(S.x,S.z)){[S.x,S.z]=S.wreck.from;speed=0}
 S.wreck=null;S.y=ground(S.x,S.z);S.vy=0;S.pitch=0;S.camH=S.h;S.cool=2;
 S.vx=Math.cos(S.h)*speed;S.vz=-Math.sin(S.h)*speed;S.msg='DRIVEAWAY!';S.msgT=2;
}
function wreckStep(dt){
 const W=S.wreck;W.t+=dt;if(!W.dead&&W.t>2.2)return driveaway();const t=W.t<2?dt*.25:dt;
 S.vy-=22*t;ride.position.x+=S.vx*t;ride.position.y+=S.vy*t;ride.position.z+=S.vz*t;
 const a=ride.rotation;a.x+=W.spin.x*t;a.y+=W.spin.y*t;a.z+=W.spin.z*t;
 const hit=unclip(ride,t);
 if(hit.deep>0){
  if(hit.wall){ride.position.x-=S.vx*t;ride.position.z-=S.vz*t;S.vx*=-.4;S.vz*=-.4}
  if(S.vy<-4){burst(ride.position,14,sparkM,.08,14,.5,22);S.shake=.4;W.spin.multiplyScalar(.75)}
  S.vy*=-.35;const grip=Math.pow(.2,t);S.vx*=grip;S.vz*=grip;W.spin.multiplyScalar(grip);
  if(Math.abs(S.vy)<3)for(const k of['x','z'])a[k]+=(Math.round(a[k]/Math.PI)*Math.PI-a[k])*Math.min(1,t*3);
  if(Math.hypot(S.vx,S.vz)>4)burst(ride.position,2,sparkM,.07,8,.4,22);
 }
 S.x=Math.max(-3950,Math.min(3950,ride.position.x));S.z=Math.max(-2450,Math.min(2450,ride.position.z));S.y=ride.position.y;
 effects(t);
 const c=S.h+.9+W.t*.45;cam.position.set(S.x-Math.cos(c)*9,S.y+3,S.z+Math.sin(c)*9);cam.lookAt(ride.position);cam.fov=48;
 S.shake=Math.max(0,S.shake-dt);cam.position.y+=rnd(S.shake);cam.updateProjectionMatrix();follow();R.render(scene,cam);
}

function launch(t,vx,vz){
 t.hit=true;t.v.set(vx*.9+rnd(8),5+Math.random()*4,vz*.9+rnd(8));t.s.set(rnd(6),rnd(8),rnd(6));
 crumple(t.m,'x',1,.45);breakGlass(t.m,t.m.position);burst(t.m.position,25,sparkM,.1,18,.8,22);
}
function effects(dt){
 const u=ride.userData;S.cool-=dt;
 for(const t of traffic){
  const p=t.m.position;
  if(!t.hit){
   p.addScaledVector(t.v,dt);if(p[t.axis]*t.dir>140)p[t.axis]=-140*t.dir;
   const dx=p.x-S.x, dz=p.z-S.z, d=Math.hypot(dx,dz);
   if(!S.wreck&&Math.abs(S.y-p.y)<2.5&&d<2+u.len*.3){
    const rel=Math.hypot(S.vx-t.v.x,S.vz-t.v.z);
    if(rel>9){impact(rel*.65,dx,dz);launch(t,S.vx,S.vz);S.vx*=.55;S.vz*=.55;S.boost+=.25}
    else{S.x-=dx/d*.4;S.z-=dz/d*.4;S.vx*=.9;S.vz*=.9}
   }
  }else{
   t.v.y-=22*dt;p.addScaledVector(t.v,dt);t.m.rotation.x+=t.s.x*dt;t.m.rotation.y+=t.s.y*dt;t.m.rotation.z+=t.s.z*dt;
   const hit=unclip(t.m,dt);
   if(hit.deep>0){
    if(hit.wall){p.x-=t.v.x*dt;p.z-=t.v.z*dt;t.v.x*=-.4;t.v.z*=-.4}
    t.v.y*=-.3;const grip=Math.pow(.2,dt);t.v.x*=grip;t.v.z*=grip;t.s.multiplyScalar(grip);
    if(Math.abs(t.v.y)<3)for(const k of['x','z'])t.m.rotation[k]+=(Math.round(t.m.rotation[k]/Math.PI)*Math.PI-t.m.rotation[k])*Math.min(1,dt*3);
   }
   if(Math.random()<dt*8)burst(p,1,smokeM,.7,1.5,2,-3,.8);
   // pile-ups
   if(t.v.length()>9)for(const o of traffic)if(!o.hit&&o.m.position.distanceTo(p)<3.5)launch(o,t.v.x,t.v.z);
  }
 }
 for(let i=bits.length-1;i>=0;i--){const b=bits[i],p=b.o.position;b.life-=dt;b.v.y-=b.grav*dt;p.addScaledVector(b.v,dt);b.o.rotation.x+=b.spin*dt;
  if(b.grow)b.o.scale.multiplyScalar(1+b.grow*dt);
  const rest=b.floor&&ground(p.x,p.z)+b.floor;
  if(rest&&p.y<rest){p.y=rest;b.v.y*=-.45;b.v.x*=.8;b.v.z*=.8;b.spin*=.7}
  if(b.life<=0){scene.remove(b.o);bits.splice(i,1)}}
 // engine fire and smoke
 fire.intensity=0;
 if(u.hp<30){ride.updateMatrixWorld(true);const e=ride.localToWorld(V(u.len*.3,.9,0));
  if(Math.random()<dt*14)burst(e,1,smokeM,.5,1.5,2,-4,.9);
  if(u.hp<=0){if(Math.random()<dt*40)burst(e,1,fireM,.45,2,.6,-5,.6);fire.position.copy(e);fire.intensity=2+Math.random()*2}}
 S.msgT-=dt;$('wreck').textContent=S.wreck&&S.wreck.dead?S.msg+'. R to recover, F to repair':S.msgT>0?S.msg:'';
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
  const v=V(0,0,0);v[axis]=14*dir;traffic.push({m,axis,dir,v,s:V(0,0,0),hit:false})});
}
function repair(){
 const c=ride.userData.paint.color;delete saved[cur];scene.remove(ride);ride=ALL[cur].fresh();ride.userData.paint.color.copy(c);scene.add(ride);reset();
}
