let driving=false, pad, ride, ramps=[], props=[], S={};
const keys={};
const TOP={Supercars:64,Muscle:55,'Coupés':52,Roadsters:50,Hatchbacks:44,'Rally & off-road':45,'Trucks & vans':37};

// Height of the ground (flat pad or ramp) at a point
function ground(px,pz){
 let h=0;
 for(const[x,z,a,L,W,H]of ramps){const dx=px-x,dz=pz-z,u=dx*Math.cos(a)-dz*Math.sin(a),w=dx*Math.sin(a)+dz*Math.cos(a);if(u>=0&&u<=L&&Math.abs(w)<=W/2)h=Math.max(h,H*u/L)}
 return h;
}
function prop(x,y,z,geo,m,r,hh,slow){props.push({m:add(pad,geo,m,x,y,z),home:[x,y,z],v:V(0,0,0),s:V(0,0,0),r,hh,slow,hit:false})}

function buildPad(){
 pad=new T.Group();scene.add(pad);
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 x.fillStyle='#4a3d50';x.fillRect(0,0,256,256);
 for(let i=0;i<900;i++){x.fillStyle=i%2?'#5a4b61':'#3b3041';x.fillRect(Math.random()*256,Math.random()*256,3,3)}
 x.strokeStyle='#96809c';x.lineWidth=4;x.strokeRect(0,0,256,256);
 const tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(40,40);tx.encoding=T.sRGBEncoding;tx.anisotropy=8;
 const f=add(pad,new T.PlaneGeometry(400,400),new T.MeshStandardMaterial({map:tx,roughness:.85}));f.rotation.x=-Math.PI/2;f.castShadow=false;
 // x, z, direction, length, width, height
 ramps=[[30,0,0,12,8,3],[-30,25,Math.PI,12,8,3],[0,-45,Math.PI/2,16,10,4.5],[70,35,0,18,10,5]];
 const rm=mat('#d9772f',.2,.55);
 for(const[px,pz,a,L,W,H]of ramps){const o=slab(pad,rm,[[0,0],[L,0],[L,H]],W,.01);o.position.set(px,0,pz);o.rotation.y=a}
 const wood=mat('#a8743f',0,.8), orange=mat('#ff5a14',0,.6), crate=new T.BoxGeometry(1.2,1.2,1.2), cone=new T.ConeGeometry(.35,.9,14), wall=new T.BoxGeometry(.6,1,2.4);
 for(const[cx,cz]of[[20,-18],[55,-4],[-15,-12],[48,16]])for(let row=0;row<3;row++)for(let i=0;i<3-row;i++)prop(cx,.6+row*1.2,cz+(i-(2-row)/2)*1.25,crate,wood,.8,.6,.88);
 for(let i=0;i<14;i++)prop(-20+i*7,.45,14+(i%2?2.5:-2.5),cone,orange,.35,.45,.99);
 for(let i=0;i<10;i++)prop(90,.5,-12+i*2.5,wall,i%2?white:red,1,.5,.84);
}

function reset(){
 S={x:0,z:0,y:0,vx:0,vz:0,vy:0,h:0,camH:0,steer:0,boost:.5,pitch:0,shake:0};
 for(const p of props){p.m.position.set(...p.home);p.m.rotation.set(0,0,0);p.hit=false}
 resetCrash();
}
function startDrive(){
 if(lineup||ALL[cur].cls==='Motorcycles'){$('title').textContent='Pick a car first';return}
 if(!pad){buildPad();scene.add(sun.target)}
 ride=stage.children[0];scene.add(ride);
 pad.visible=true;floor.visible=plinth.visible=false;driving=true;
 document.body.classList.add('drive');document.activeElement.blur();reset();
}
function stopDrive(){
 driving=false;clearFx();if(ride.userData.hp<100)saved[cur]=ride;scene.remove(ride);pad.visible=false;floor.visible=true;document.body.classList.remove('drive');
 cam.fov=35;cam.updateProjectionMatrix();dome.position.set(0,0,0);sun.position.set(12,14,10);sun.target.position.set(0,0,0);
 const c=ride.userData.paint.color;show(cur);stage.children[0].userData.paint.color.copy(c);
}

function step(dt){
 if(S.wreck)return wreckStep(dt);
 const k=(...n)=>n.some(c=>keys[c]), {len:L,wid:W,r,paint}=ride.userData;
 const gas=k('KeyW','ArrowUp'), brake=k('KeyS','ArrowDown'), drift=k('Space'), boosting=k('ShiftLeft','ShiftRight')&&S.boost>0;
 S.steer+=(k('KeyA','ArrowLeft')-k('KeyD','ArrowRight')-S.steer)*Math.min(1,dt*10);
 const fx=Math.cos(S.h), fz=-Math.sin(S.h), rx=-fz, rz=fx, [spd,acc,hnd]=statsOf(cur), gone=4-ride.userData.wheels.length, max=(30+spd*3.6)*(1-gone*.2);
 let vf=S.vx*fx+S.vz*fz, vl=S.vx*rx+S.vz*rz;
 const air=S.y>ground(S.x,S.z)+.15;
 if(!air){
  if(gas&&vf<max)vf+=max*(.15+acc*.035)*dt;
  if(boosting)vf+=24*dt;
  if(brake)vf=Math.max(-12,vf-(vf>.5?34:10)*dt);
  const cap=boosting?max*1.35:max;if(vf>cap)vf-=(vf-cap)*1.5*dt;
  if(!gas&&!brake&&!boosting)vf*=Math.exp(-.35*dt);
  const sp=Math.abs(vf);
  S.h+=S.steer*Math.sign(vf)*Math.min(1,sp/9)*(drift?2.9:2.1)*(.7+hnd*.055)/(1+sp/80)*dt;
  const lost=vl*(1-Math.exp(-(drift?1.7:5+hnd*.6)*dt));vl-=lost;vf+=Math.sign(vf)*Math.abs(lost)*(drift?.5:.25);
 }else S.h+=S.steer*.8*dt;
 S.vx=fx*vf+rx*vl;S.vz=fz*vf+rz*vl;
 if(boosting)S.boost-=.28*dt;
 if(air)S.boost+=.35*dt;else if(drift&&Math.abs(vl)>4)S.boost+=.3*dt;

 const nx=S.x+S.vx*dt, nz=S.z+S.vz*dt;
 const way=Math.sign(vf)||1, ax=nx+fx*way*L*.45, az=nz+fz*way*L*.45;
 if((ground(nx,nz)>S.y+.9&&ground(nx,nz)-terrain(nx,nz)>1)||solid(ax,az)){const v=Math.hypot(S.vx,S.vz);impact(v,fx*way,fz*way);if(!S.wreck){S.vx*=-.35;S.vz*=-.35}else{S.vx*=-.25;S.vz*=-.25}S.shake=.4}else{S.x=nx;S.z=nz}
 if(Math.abs(S.x)>3950){S.x=Math.sign(S.x)*3950;S.vx*=-.4}
 if(Math.abs(S.z)>2450){S.z=Math.sign(S.z)*2450;S.vz*=-.4}
 const gr=ground(S.x,S.z);S.vy-=22*dt;
 if(S.y+S.vy*dt<=gr||(S.vy<1&&S.y-gr<.6)){if(S.vy<-8)S.shake=.35;if(S.vy<-34)impact(-S.vy*.7,fx,fz);S.vy=Math.min(20,Math.max(0,(gr-S.y)/dt));S.y=gr}else S.y+=S.vy*dt;

 const gf=ground(S.x+fx*L*.35,S.z+fz*L*.35), gb=ground(S.x-fx*L*.35,S.z-fz*L*.35);
 const tilt=air?Math.atan2(S.vy,Math.abs(vf)+8)*.6:Math.abs(gf-gb)<1.5?Math.atan2(gf-gb,L*.7):S.pitch;
 S.pitch+=(tilt-S.pitch)*Math.min(1,dt*10);
 if(S.wreck)return;
 ride.position.set(S.x,S.y,S.z);ride.rotation.set(Math.max(-.08,Math.min(.08,vl*.012)),S.h,S.pitch-gone*.03,'YZX');
 for(const w of ride.userData.wheels){w.rotation.z-=vf*dt/r;if(w.position.x>0)w.rotation.y=S.steer*.45}

 for(const p of props){
  const q=p.m.position;
  if(!p.hit){
   const dx=q.x-S.x, dz=q.z-S.z;
   if(Math.abs(dx*fx+dz*fz)<L/2+p.r&&Math.abs(dx*rx+dz*rz)<W/2+p.r&&q.y-S.y<3.6&&S.y<q.y+1.2){
    const j=()=>(Math.random()-.5)*8;
    p.hit=true;p.v.set(S.vx*1.15+j(),4+Math.random()*6+Math.abs(vf)*.1,S.vz*1.15+j());p.s.set(j(),j(),j());
    S.vx*=p.slow;S.vz*=p.slow;S.boost+=.06;S.shake=.25;
   }
  }else{
   p.v.y-=22*dt;q.addScaledVector(p.v,dt);p.m.rotation.x+=p.s.x*dt;p.m.rotation.y+=p.s.y*dt;p.m.rotation.z+=p.s.z*dt;
   const fl=ground(q.x,q.z)+p.hh;if(q.y<fl){q.y=fl;p.v.y*=-.35;p.v.x*=.8;p.v.z*=.8;p.s.multiplyScalar(.75)}
  }
 }
 effects(dt);
 S.boost=Math.max(0,Math.min(1,S.boost));

 view(dt,vf,boosting);
 $('speed').textContent=Math.round(Math.abs(vf)*2.237)+' mph';$('fill').style.width=S.boost*100+'%';
 R.render(scene,cam);
}

addEventListener('keydown',e=>{if(!driving)return;if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();keys[e.code]=true;if(e.code==='KeyR')reset();if(e.code==='KeyC')nextCam();if(e.code==='KeyF')repair();if(e.code==='Escape')stopDrive()});
addEventListener('keyup',e=>delete keys[e.code]);
addEventListener('blur',()=>{for(const c in keys)delete keys[c]});
for(const b of document.querySelectorAll('#pads button')){b.onpointerdown=()=>keys[b.dataset.k]=true;b.onpointerup=b.onpointercancel=b.onpointerleave=()=>delete keys[b.dataset.k]}
$('exit').onclick=stopDrive;
