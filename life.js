// Life: more roads, rail, ramps, shops, traffic by area, day/night, marks, audio
let railRoad,boards=[],marks,markN=0,carriages=[],trainI=0,spots=[],tod=0,head,towerMat,airT=0,lastShout=0,voices=true,grit,splashed=false,smashed=0;
const rampHash=new Map(),skyU={a:{value:new T.Color()},b:{value:new T.Color()},c:{value:new T.Color()}};

// ---------- winding roads and a railway ----------
const wig=(a,b,amp,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,l=Math.hypot(b[0]-a[0],b[1]-a[1]),s=i%n?(i%2?1:-1)*amp*rand(.4,1):0;return[a[0]+(b[0]-a[0])*t-(b[1]-a[1])/l*s,a[1]+(b[1]-a[1])*t+(b[0]-a[0])/l*s]});
const onLand=([x,z])=>[Math.max(-3900,Math.min(3900,x)),Math.max(-2400,Math.min(z,coast(x)-90))];
const lay0=layRoads;
layRoads=()=>{
 lay0();
 const way=(a,b,amp,w,n)=>road(wig(a,b,amp,n).map(onLand),false,w);
 for(const x of[-3200,-2100,-1000,100,1100,3400])way([x,coast(x)-140],[x+rand(-300,300),x>1500?-300:-2200],230,12,9);
 for(const z of[-500,750])way([-3700,z],[3700,z-200],170,14,16);
 way([-3600,-1900],[1500,-2300],200,12,12);
 const[cx,cz]=CITY;for(const k of[-260,0,260]){way([cx-560,cz+k],[cx+560,cz+k],10,12,4);way([cx+k,cz-520],[cx+k,cz+400],10,12,4)}
 for(const[c,r]of[[PORTO,190],[HILL,150],[LEMON,230],[RUIN,210]])road(Array.from({length:9},(_,i)=>onLand([c[0]+Math.cos(i*.7)*r*rand(.8,1.3),c[1]+Math.sin(i*.7)*r*rand(.8,1.3)])),true,11);
 road(Array.from({length:12},(_,i)=>onLand([-300+Math.cos(i/12*6.283)*2900,-350+Math.sin(i/12*6.283)*1150])),true,9);
 railRoad=roads[roads.length-1];
};

const sign=(text,bg)=>new T.MeshBasicMaterial({side:T.DoubleSide,map:tex(256,64,x=>{x.fillStyle=bg;x.fillRect(0,0,256,64);x.fillStyle='#fff';x.font='bold 32px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(text,128,34,236)},1,1)});
const COLS=['#b3261e','#1f6f5c','#1456d8','#7a2e8a','#c96a0a','#22303f'];
const SHOPS=['TRATTORIA NONNA','GELATERIA','PIZZERIA VESUVIO','FARMACIA','BARBIERE','OFFICINA MOTO','PANIFICIO','CAFFÈ SIRENA','FIORI','CARBURANTE','MOTEL BELLAVISTA','MERCATO'];
const ADS=['SMASH ME','VESPER V12','LUCENTE FM','BISCUIT 50'];
function reg(m,x,z,r,v){for(let i=Math.floor((x-r)/50);i<=Math.floor((x+r)/50);i++)for(let j=Math.floor((z-r)/50);j<=Math.floor((z+r)/50);j++)put(m,i+','+j,v)}

function decorate(){
 const B=new T.BoxGeometry(1,1,1).translate(0,.5,0),std=()=>new T.MeshStandardMaterial({roughness:.8});
 // ramps everywhere: fields, verges, and a few monsters
 const rl=[],ramp=(x,z,a,L,W,H)=>{const base=terrain(x,z);ramps.push([x,z,a,L,W,H,base]);rl.push([x,base,z,L,H,W,pick(['#ff8a1f','#ffd000','#e8421f']),a])};
 for(let n=0;n<1500&&rl.length<450;n++){const x=rand(-3800,3800),z=rand(-2350,coast(x)-150);if(far2(x,z,VOL)<200||!free(x,z,4)||solid(x,z))continue;const big=n%8===0;ramp(x,z,rand(0,6.28),big?30:13,big?12:7,big?9:3)}
 // shops, billboards, crop rows and street furniture along every road
 const shop=[],awn=[],crops=[],signs=SHOPS.map((s,i)=>sign(s,COLS[i%6])),ads=ADS.map((s,i)=>sign(s,COLS[(i+2)%6])),plane=new T.PlaneGeometry(10,2.5),board=new T.BoxGeometry(.3,3,9),post=[],table=new T.BoxGeometry(1,1,1),red2=mat('#c8323c',0,.6);
 let n=0;
 for(const r of roads){if(r===railRoad)continue;for(let i=20;i<r.p.length-2;i++){
  const a=r.p[i],b=r.p[i+1],l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l,h=Math.atan2(-tz,tx),s=Math.random()<.5?1:-1,nx=-tz*s,nz=tx*s,hw=r.wide/2;
  const town=far2(a.x,a.z,CITY)<560||far2(a.x,a.z,PORTO)<360||far2(a.x,a.z,HILL)<300||far2(a.x,a.z,LEMON)<300;
  if(i%(town?9:34)===0){const x=a.x+nx*(hw+11),z=a.z+nz*(hw+11);
   if(terrain(x,z)>2&&free(x,z,7)&&!solid(x,z)){n++;const y=terrain(x,z)-1,ht=rand(5,10),fx=x-nx*4.7,fz=z-nz*4.7;
    shop.push([x,y,z,12,ht,9,pick(['#f4a261','#e9d8a6','#94d2bd','#ee9b8f','#cdb4db','#f1faee']),h]);roofs.push([x,y+ht,z,13,rand(1,3),10,'#b5523b',h]);
    awn.push([x-nx*5.3,terrain(fx,fz)+3,z-nz*5.3,11,.35,2.2,pick(COLS),h]);
    const m=add(pad,plane,signs[n%12],fx,terrain(fx,fz)+5,fz);m.rotation.y=s>0?h+Math.PI:h;m.castShadow=false;
    reg(blocks,x,z,6,[x,z,6,6]);
    const px=a.x+nx*(hw+2.5),pz=a.z+nz*(hw+2.5);prop(px,terrain(px,pz)+.5,pz,table,red2,.8,.5,.95)}}
  if(i%95===47){const x=a.x+nx*(hw+3),z=a.z+nz*(hw+3),y=terrain(x,z);if(y>2&&free(x,z,1.5)){prop(x,y+2.8,z,board,ads[n%4],3,1.5,.96);const p=props[props.length-1];p.m.rotation.y=h+1.57;p.ry=h+1.57;boards.push(p);for(const k of[-3.5,3.5])post.push([x+nx*k,y,z+nz*k,.3,2,.3,'#555555'])}}
 }}
 for(let k=0;k<500;k++){const x=rand(-3800,3800),z=rand(-2350,1500),a=rand(0,3.14),c=pick(['#5f8a2f','#c9a227','#8a5a9e','#7a9a45']);if(z>coast(x)-200||far2(x,z,VOL)<650||!free(x,z,30)||Math.abs(terrain(x+20,z)-terrain(x-20,z))>3)continue;
  for(let q=-3;q<=3;q++){const px=x+Math.sin(a)*q*5,pz=z+Math.cos(a)*q*5;crops.push([px,terrain(px,pz)-.3,pz,34,1.3,1.6,c,a])}}
 inst(B,new T.MeshStandardMaterial({map:tex(64,64,windows('#ffffff','#31405e'),3,2)}),shop,true);
 inst(B,std(),awn,true);inst(B,std(),crops,false);inst(B,std(),post,true);
 inst(new T.ExtrudeGeometry(poly([[0,0],[1,0],[1,1]]),{depth:1,bevelEnabled:false}).translate(0,0,-.5),std(),rl,true);
 // rooftops: domes, penthouses, aerials and chimneys so no two blocks match
 const domes=[],tops=[];
 for(const[x,y,z,w,h,d,c]of towers){const k=Math.random(),t=y+h;if(k<.2)domes.push([x,t,z,w*.4,w*.35,w*.4,'#4f9a8a']);else if(k<.6)tops.push([x,t,z,w*.6,rand(4,14),d*.6,c]);else tops.push([x,t,z,.5,rand(8,18),.5,'#333333'])}
 for(const[x,y,z,w,h,d]of houses)if(Math.random()<.5)tops.push([x+w*.25,y+h,z,1.2,rand(2,4),1.2,'#7a3b2e']);
 // a church with bell tower and dome in each town
 for(const c of[PORTO,CITY,HILL])for(let k=0;k<60;k++){const x=c[0]+rand(-200,200),z=c[1]+rand(-200,200);if(!free(x,z,14)||terrain(x,z)<2)continue;block(stone,x,z,8,8,38,'#e9dcc0');domes.push([x,terrain(x,z)+38,z,5.5,8,5.5,'#b5523b']);break}
 inst(B,std(),tops,true);inst(new T.SphereGeometry(1,14,8,0,6.29,0,1.57),std(),domes,true);
 inst(B,std(),stone.slice(-3),true);
 // railway: gravel, sleepers, rails and a train
 const bed=[],steel=[],ties=[];const p=railRoad.p;
 for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],x=(a.x+b.x)/2,z=(a.z+b.z)/2,l=Math.hypot(b.x-a.x,b.z-a.z),h=Math.atan2(a.z-b.z,b.x-a.x),y=terrain(x,z)+.1,sx=Math.sin(h),sz=Math.cos(h);
  bed.push([x,y,z,l+.6,.2,8,'#6f5f52',h]);for(const k of[-1,1])steel.push([x+sx*k,y+.35,z+sz*k,l+.4,.18,.18,'#d0d4dc',h]);for(const k of[-.25,.25])ties.push([x+(b.x-a.x)*k,y+.2,z+(b.z-a.z)*k,.6,.15,3.2,'#3d2a1f',h])}
 inst(B,std(),bed,false);inst(B,std(),steel,false);inst(B,std(),ties,false);
 carriages=Array.from({length:7},(_,i)=>add(pad,new T.BoxGeometry(11.5,3.6,3),mat(i?'#d9d5cc':'#c0261c',.4,.4)));
}

const build0=buildPad;
buildPad=()=>{
 build0();decorate();
 for(const r of ramps)reg(rampHash,r[0],r[1],r[3]+6,r);
 ground=(x,z)=>{let h=terrain(x,z);for(const[rx,rz,a,L,w2,ht,base]of rampHash.get(hk(x,z))||[]){const dx=x-rx,dz=z-rz,u=dx*Math.cos(a)-dz*Math.sin(a),w=dx*Math.sin(a)+dz*Math.cos(a);if(u>=0&&u<=L&&Math.abs(w)<=w2/2)h=Math.max(h,base+ht*u/L)}return h};
 for(const r of roads)if(r!==railRoad)for(let i=0;i<r.p.length;i+=4)spots.push([r,i,r.p[i].x,r.p[i].z]);
 pad.traverse(o=>{if(o.material&&o.material.emissiveMap)towerMat=o.material});
 dome.material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 a,b,c;varying float h;void main(){gl_FragColor=vec4(mix(mix(a,b,smoothstep(0.,.16,h)),c,smoothstep(.16,.65,h)),1.);\n#include <encodings_fragment>\n}'});
 head=new T.PointLight(0xfff0c8,0,55);scene.add(head);
 marks=new T.InstancedMesh(new T.PlaneGeometry(1,.3).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x0a080c,transparent:true,opacity:.65,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8}),1600);
 for(let i=0;i<1600;i++)marks.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0));marks.frustumCulled=false;pad.add(marks);
};

// ---------- day and night: sunset, night, dawn, noon ----------
const KEYS4=[['#ff9452','#a8456f','#1c1740','#ffb878',2,.5],['#2a2f55','#151936','#05060f','#8098ff',.45,.4],['#ffc39a','#c98aa8','#4a5a9a','#ffd0a0',1.4,.55],['#cfe8ff','#7ab8f0','#2f74d0','#fff4e0',2.1,.75]];
function day(u){
 const i=u|0,f=u-i,A=KEYS4[i],B=KEYS4[(i+1)%4],col=k=>lin(A[k]).lerp(lin(B[k]),f),num=k=>A[k]+(B[k]-A[k])*f;
 skyU.a.value.copy(col(0));skyU.b.value.copy(col(1));skyU.c.value.copy(col(2));scene.fog.color.copy(col(0));sun.color.copy(col(3));sun.intensity=num(4);
 scene.children.find(o=>o.isHemisphereLight).intensity=num(5);
 const night=Math.max(0,1-Math.abs(u-1));head.intensity=night*3;if(towerMat)towerMat.emissiveIntensity=.2+night*1.4;
}

// ---------- traffic that matches the area ----------
send=t=>{let s;for(let n=0;n<60;n++){s=pick(spots);const d=Math.hypot(s[2]-S.x,s[3]-S.z);if(d>110&&d<480)break}t.r=s[0];t.i=s[1];t.way=pick([-1,1]);t.hit=false;t.m.rotation.set(0,0,0);drive(t,0)};
addTraffic=()=>{};
const want=()=>{const p=PLACES.find(([,c,r])=>far2(S.x,S.z,c)<r);return p?({'Lucente':16,'Porto Sirena':11,'Castelvento':7,'Monte Furioso':2,'The Serpent':2}[p[0]]||5):8};
function manage(){
 if(traffic.length<want()){const idx=Math.random()*CARS.length|0,m=ALL[idx].fresh();m.traverse(o=>o.castShadow=false);scene.add(m);const t={m,idx,axis:'x',dir:0,v:V(0,0,0),s:V(0,0,0)};traffic.push(t);send(t)}
 else if(traffic.length>want()){const i=traffic.findIndex(t=>Math.hypot(t.m.position.x-S.x,t.m.position.z-S.z)>250);if(i>=0){scene.remove(traffic[i].m);traffic.splice(i,1)}}
}
function horn(){tone('square',440,432,.13,.5);tone('square',349,343,.13,.5)}
function shout(){const now=performance.now()/1000;if(!voices||muted||now-lastShout<7||!window.speechSynthesis)return;lastShout=now;
 const u=new SpeechSynthesisUtterance(pick(['Ehi, attento!','Ma che fai?!','Mamma mia!','Togliti dalla strada!','La mia macchina!']));u.lang='it-IT';u.rate=1.25;u.pitch=rand(.7,1.3);speechSynthesis.speak(u)}

// ---------- crunchier sound ----------
function burstN(freq,vol,dur,delay,type,q){if(!ac)return;if(!grit){grit=ac.createWaveShaper();grit.curve=Float32Array.from({length:256},(_,i)=>Math.tanh((i/128-1)*4));grit.connect(out)}
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime+delay;s.buffer=noiseBuf;f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q||1;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);s.connect(f).connect(g).connect(grit);s.start(t,Math.random());s.stop(t+dur)}
crashSound=p=>{if(!ac)return;tone('sine',95,27,.5+p,.9);burstN(220,1.6,.5,0,'lowpass');
 for(let i=0;i<9;i++)burstN(rand(500,3500),.6*p+.3,rand(.08,.35),rand(0,.6),'bandpass',rand(3,12));
 for(const f of[211,347,563,941])tone('triangle',f*rand(.9,1.1),f*.95,.1*p+.03,rand(.5,1.1));
 for(let i=0;i<10;i++)burstN(rand(3000,7000),.3,.07,rand(.2,1.2),'highpass')};
const splash=()=>{burstN(900,1.3,1,0,'lowpass');for(let i=0;i<14;i++)burstN(rand(300,1500),.5,.12,rand(.1,1.1),'bandpass',9);tone('sine',320,55,.5,.7)};

// ---------- every frame ----------
const step3=step,mx=new T.Matrix4(),q=new T.Quaternion(),UP=V(0,1,0);
step=dt=>{
 if(!S.wreck)manage();
 tod=(tod+dt/90)%4;day(tod);
 // train
 const p=railRoad.p,n=p.length-1;trainI=(trainI+24*dt/9)%n;
 carriages.forEach((c,k)=>{const i=(trainI-k*1.45+n)%n,j=i|0,a=p[j],b=p[j+1],f=i-j;c.position.set(a.x+(b.x-a.x)*f,0,a.z+(b.z-a.z)*f);c.position.y=terrain(c.position.x,c.position.z)+2.4;c.rotation.y=Math.atan2(a.z-b.z,b.x-a.x);
  const dx=c.position.x-S.x,dz=c.position.z-S.z,d=Math.hypot(dx,dz);if(d<5&&!S.wreck&&S.y<c.position.y+1){impact(40,dx,dz);S.x-=dx/(d||1)*(5-d);S.z-=dz/(d||1)*(5-d);S.vx*=.4;S.vz*=.4}});
 step3(dt);if(!driving)return;
 const speed=Math.hypot(S.vx,S.vz),fx=Math.cos(S.h),fz=-Math.sin(S.h),{len:L,wid}=ride.userData,air=S.y>ground(S.x,S.z)+.25,back=(k,y)=>V(S.x-fx*L*.4-fz*k,S.y+y,S.z-fz*L*.4+fx*k);
 head.position.set(S.x+fx*10,S.y+2.5,S.z+fz*10);
 if(S.msg==='SPLASH!'){if(!splashed)splash();splashed=true}else splashed=false;
 if(S.wreck)return;
 if(air)airT+=dt;else{if(airT>1){S.msg='BIG AIR '+airT.toFixed(1)+'s';S.msgT=2;S.boost=Math.min(1,S.boost+.3);burstN(120,1.5,.3,0,'lowpass')}airT=0}
 if(!air&&speed>8&&(keys.Space||((keys.KeyS||keys.ArrowDown)&&speed>15))){
  q.setFromAxisAngle(UP,Math.atan2(-S.vz,S.vx));
  for(const k of(isBike()?[0]:[-wid*.38,wid*.38])){const at=back(k,0);at.y=ground(at.x,at.z)+.22;mx.compose(at,q,V(speed*dt+.3,1,1));marks.setMatrixAt(markN++%1600,mx);if(Math.random()<.25)burst(at,1,smokeM,.5,1.5,.9,-3,1.2)}
  marks.instanceMatrix.needsUpdate=true}
 if((keys.ShiftLeft||keys.ShiftRight)&&S.boost>0)burst(back(0,.45),1,fireM,.3,1.5,.12,0,0);
 const now=performance.now()/1000;
 for(const t of traffic){if(t.hit)continue;const d=Math.hypot(t.m.position.x-S.x,t.m.position.z-S.z);if(d<11&&speed>18&&now>(t.honk||0)){t.honk=now+5;horn();if(Math.random()<.5)shout()}}
 const k=boards.filter(b=>b.hit).length;if(k>smashed){S.msg='BILLBOARD '+k+' / '+boards.length;S.msgT=2;S.boost=1}smashed=k;
};
const reset3=reset;reset=to=>{reset3(to);for(const b of boards)b.m.rotation.y=b.ry;smashed=0;airT=0};
const stop3=stopDrive;stopDrive=()=>{stop3();day(0);head.intensity=0;scene.fog.color.copy(lin('#ff9452'));scene.children.find(o=>o.isHemisphereLight).intensity=.5;sun.intensity=2};
addEventListener('keydown',e=>{if(!driving)return;if(e.code==='KeyT')tod=(Math.floor(tod)+1)%4;if(e.code==='KeyV'){voices=!voices;S.msg='Voices '+(voices?'on':'off');S.msgT=1.5}});
