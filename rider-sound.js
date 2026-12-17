// Sound effects (all synthesised, no audio files), rideable motorcycles and the rider
STATS.push('8892','aa91','7882','6672','6445','6334','6456','5683','5793','2292');
const isBike=()=>ALL[cur].cls==='Motorcycles';

// ---------- sound ----------
let ac,out,noiseBuf,engine,skid,rush,muted=false;
function loop(type,freq){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;f.type=type;f.frequency.value=freq;g.gain.value=0;s.connect(f).connect(g).connect(out);s.start();return g.gain}
function initAudio(){
 if(ac)return ac.resume();
 ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=muted?0:.4;out.connect(ac.destination);
 noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.frequency.value=600;g.gain.value=0;f.connect(g).connect(out);
 const osc=['sawtooth','square'].map(type=>{const o=ac.createOscillator();o.type=type;o.connect(f);o.start();return o});
 engine={osc,f,g:g.gain};skid=loop('bandpass',1900);rush=loop('lowpass',900);
}
const set=(p,v)=>p.setTargetAtTime(v,ac.currentTime,.05);
function fade(node,vol,dur){const g=ac.createGain(),t=ac.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);node.connect(g).connect(out);node.start(t);node.stop(t+dur)}
function noise(type,freq,vol,dur){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noiseBuf;f.type=type;f.frequency.value=freq;s.connect(f);const g=ac.createGain(),t=ac.currentTime;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);f.connect(g).connect(out);s.start(t,Math.random());s.stop(t+dur)}
function tone(type,from,to,vol,dur){if(!ac)return;const o=ac.createOscillator(),t=ac.currentTime;o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+dur);fade(o,vol,dur)}
function crashSound(power){noise('lowpass',900+power*2500,.4+power,.3+power*.8);tone('sine',120,35,.5+power,.35);for(let i=0;i<3;i++)tone('square',180+Math.random()*500,90,.12*power,.15+Math.random()*.2)}
function glassSound(){noise('highpass',4000,.5,.5);for(let i=0;i<7;i++)tone('sine',2500+Math.random()*4000,2000,.08,.1+Math.random()*.4)}
function quiet(){if(ac)for(const p of[engine.g,skid,rush])set(p,0)}
function toggleMute(){muted=!muted;if(out)out.gain.value=muted?0:.4;$('mute').textContent=muted?'Sound: off':'Sound: on'}

// ---------- rider ----------
const skin=mat('#c98e6a',0,.7), shirt=mat('#e9e4da',0,.8), jeans=mat('#2b3a5c',0,.8), helmet=mat('#d7261e',.5,.2);
function mount(){
 const s=BIKES[cur-CARS.length], f=s[2]/2, [hy,rake,sy,rise]={sport:[1,.3,.82,.02],naked:[1.02,.3,.82,.12],cafe:[.98,.3,.82,0],cruiser:[1,.45,.68,.3],chop:[1.1,.8,.6,.45],tour:[1.08,.36,.76,.2],dirt:[1.18,.32,.98,.14],scoot:[.98,.22,.76,.15]}[s[5]];
 const hx=Math.max(.3,f-rake), upright=/cruiser|chop|tour|scoot/.test(s[5]), man=new T.Group();man.position.set(-.28,sy+.16,0);ride.add(man);
 const P=(x,y,z)=>[x+.28,y-sy-.16,z], lean=upright?-.12:.22, chest=P(-.28+lean,sy+.66,0);
 tube(man,shirt,[0,0,0],chest,.15);
 for(const z of[-1,1]){
  const hand=P(hx-.09,hy+rise,z*.31), elbow=P((hx+lean-.36)/2,(sy+.5+hy+rise)/2-.04,z*.3), knee=P(.18,sy+.08,z*.21), foot=P(.08,s[5]==='scoot'?+s[3]+.12:.38,z*.23);
  const arm=[chest[0],chest[1]-.04,z*.17];
  tube(man,shirt,arm,elbow,.055);tube(man,skin,elbow,hand,.043);tube(man,jeans,[0,0,z*.1],knee,.082);tube(man,jeans,knee,foot,.064);
  box(man,dark,.22,.09,.11,foot[0]+.05,foot[1],foot[2]);
 }
 const hd=[chest[0]+.08,chest[1]+.22,0];
 add(man,new T.SphereGeometry(.175,20,16),helmet,...hd);
 add(man,new T.SphereGeometry(.178,20,10,-.9+Math.PI,1.8,1.15,.6),glass,...hd);
 ride.userData.man=man;
}
for(const v of ALL.slice(CARS.length)){const make=v.fresh;v.fresh=()=>{const m=make(),u=m.userData,w=m.children.filter(o=>o.isGroup);
 // two invisible "wheels" so the handling code still counts four
 u.wheels=[...w,new T.Object3D(),new T.Object3D()];u.wid=.8;u.r=w[0].position.y;return m}}

// ---------- hooks into the game ----------
// bikes lean into corners, applied just before drawing
let leaning=false;
function hookLean(){if(leaning)return;leaning=true;const draw=R.render.bind(R);R.render=(sc,c)=>{if(driving&&isBike()&&!S.wreck)ride.rotation.x=-S.steer*Math.min(1,Math.hypot(S.vx,S.vz)/18)*.6;draw(sc,c)}}
startDrive=()=>{
 if(lineup){$('title').textContent='Pick a vehicle first';return}
 initAudio();hookLean();
 if(!pad){buildPad();scene.add(sun.target)}
 ride=stage.children[0];scene.add(ride);pad.visible=true;floor.visible=plinth.visible=false;driving=true;
 document.body.classList.add('drive');document.activeElement.blur();reset();
};
const stop0=stopDrive, reset0=resetCrash, step0=step, impact0=impact, launch0=launch, burst0=burst;
stopDrive=()=>{quiet();if(ride.userData.man){ride.remove(ride.userData.man);delete ride.userData.man}delete ride.userData.box;stop0()};
$('exit').onclick=()=>stopDrive();
resetCrash=()=>{if(ride.userData.man){ride.remove(ride.userData.man);delete ride.userData.man}delete ride.userData.box;reset0();if(isBike())mount()};
impact=(v,dx,dz)=>{
 const went=!S.wreck&&!(S.cool>0)&&v>=7;impact0(v,dx,dz);if(!went)return;
 crashSound(Math.min(1,v/45));
 if(!S.wreck)return;
 glassSound();
 const man=ride.userData.man;
 if(S.wreck.dead&&man){delete ride.userData.man;scene.attach(man);fling(man,V(S.vx*.9+rnd(4),7+v*.08,S.vz*.9+rnd(4)),.3,99,22,0,6)}
};
launch=(t,vx,vz)=>{launch0(t,vx,vz);crashSound(.6);glassSound()};
// soft round puffs instead of flat squares
const puffGeo=new T.IcosahedronGeometry(.6,2);smokeM.opacity=.22;
burst=(p,n,m,...rest)=>{const k=bits.length;burst0(p,n,m,...rest);if(m===smokeM)for(let i=k;i<bits.length;i++)bits[i].o.geometry=puffGeo};
step=dt=>{
 const before=props.filter(p=>p.hit).length;step0(dt);
 if(props.filter(p=>p.hit).length>before){tone('triangle',220,70,.4,.18);noise('bandpass',700,.3,.15)}
 if(!ac)return;
 const speed=Math.hypot(S.vx,S.vz), top=30+statsOf(cur)[0]*3.6, gas=keys.KeyW||keys.ArrowUp;
 const gear=Math.min(4,Math.floor(speed/top*5)), rev=speed/top*5-gear;
 const base=isBike()?85:ALL[cur].cls==='Trucks & vans'?34:48, hz=base*(1+rev*1.3+gear*.14+(S.y>ground(S.x,S.z)+.2&&gas?.8:0));
 engine.osc.forEach((o,i)=>set(o.frequency,i?hz*.5:hz));set(engine.f.frequency,300+hz*5+(gas?600:0));
 const alive=!(S.wreck&&S.wreck.dead);
 set(engine.g,alive?(gas?.2:.11):0);
 set(skid,alive&&!S.wreck&&keys.Space&&speed>9&&S.y<ground(S.x,S.z)+.2?.22:0);
 set(rush,alive&&(keys.ShiftLeft||keys.ShiftRight)&&S.boost>0?.6:Math.min(.18,speed/350));
};
addEventListener('keydown',e=>{if(e.code==='KeyM')toggleMute()});
$('hud').insertAdjacentHTML('beforeend','<button id="mute" style="position:fixed;right:12px;top:132px;pointer-events:auto;background:var(--panel);text-shadow:none" onclick="toggleMute();this.blur()">Sound: on</button>');
