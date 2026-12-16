const R=new T.WebGLRenderer({antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;
document.body.prepend(R.domElement);
const scene=new T.Scene(), cam=new T.PerspectiveCamera(35,1,.1,400);
const sky=()=>new T.Mesh(new T.SphereGeometry(150,32,24),new T.ShaderMaterial({side:T.BackSide,
 vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying float h;void main(){vec3 c=mix(vec3(1.,.58,.32),vec3(.66,.27,.44),smoothstep(0.,.16,h));gl_FragColor=vec4(mix(c,vec3(.11,.09,.25),smoothstep(.16,.65,h)),1.);gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(2.2));\n#include <encodings_fragment>\n}'}));
const dome=sky();scene.add(dome);
const studio=new T.Scene();studio.add(sky());
for(const[x,y,z,w,d]of[[0,12,0,14,3],[0,9,9,16,1],[0,9,-9,16,1]])box(studio,new T.MeshBasicMaterial({color:0xffffff}),w,.3,d,x,y,z);
scene.environment=new T.PMREMGenerator(R).fromScene(studio,0,.1,200).texture;
scene.fog=new T.Fog(lin('#ff9452'),55,150);
scene.add(new T.HemisphereLight(0xffd0b0,0x302048,.5));
const sun=new T.DirectionalLight(0xffb878,2);sun.position.set(12,14,10);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-30,right:30,top:30,bottom:-30});sun.shadow.bias=-.0005;scene.add(sun);
const floor=add(scene,new T.CircleGeometry(150,64),mat('#3a2a3c',.3,.55),0,-.11,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
const plinth=add(scene,new T.CylinderGeometry(4.2,4.4,.1,72),mat('#5a4a5e',.5,.35),0,-.05,0);
const stage=new T.Group();scene.add(stage);

let cur=0, lineup=false, yaw=.75, pitch=.2, dist=12, drag=null;
function button(parent,text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;parent.append(b);return b}
const items=ALL.map((v,i)=>{if(!i||v.cls!==ALL[i-1].cls){const h=document.createElement('h2');h.textContent=v.cls;$('list').append(h)}return button($('list'),v.n,()=>show(i))});

function clear(){stage.traverse(o=>o.geometry&&o.geometry.dispose());stage.clear()}
function show(i){
 cur=(i+ALL.length)%ALL.length;lineup=false;clear();
 const m=ALL[cur].make();stage.add(m);plinth.visible=true;
 dist=6+m.userData.len*1.25;pitch=.2;
 $('title').textContent=ALL[cur].n;showStats();
 items.forEach((b,k)=>b.setAttribute('aria-current',k===cur));
}
function showAll(){
 lineup=true;clear();plinth.visible=false;
 ALL.forEach((v,i)=>{const m=v.make();m.position.set((i%8-3.5)*7,-.1,(Math.floor(i/8)-2)*5.5);stage.add(m)});
 dist=60;pitch=.6;yaw=1.2;$('title').textContent=ALL.length+' vehicles';showStats();
 items.forEach(b=>b.setAttribute('aria-current',false));
}
button($('bar'),'Previous',()=>show(cur-1));
button($('bar'),'Next',()=>show(cur+1));
for(const c of['#d7261e','#ff7a00','#ffd000','#2bb24c','#1456d8','#6a1fd0','#f4f1ea','#15151a']){
 const b=button($('bar'),'',()=>{if(!lineup){const p=stage.children[0].userData.paint;p.color.copy(lin(c))}});
 b.className='sw';b.style.background=c;b.setAttribute('aria-label','Paint '+c);
}
button($('bar'),'Line them all up',showAll);

const el=R.domElement;
el.onpointerdown=e=>{drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)};
el.onpointerup=el.onpointercancel=()=>drag=null;
el.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.008;pitch=Math.min(1.4,Math.max(.03,pitch+(e.clientY-drag[1])*.005));drag=[e.clientX,e.clientY]};
el.onwheel=e=>{e.preventDefault();dist=Math.min(90,Math.max(4,dist*(1+Math.sign(e.deltaY)*.1)))};
onkeydown=e=>{if(driving)return;if(e.key==='ArrowRight')show(cur+1);if(e.key==='ArrowLeft')show(cur-1)};
onresize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
onresize();show(16);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
button($('bar'),'Drive this one',startDrive).className='go';
const clock=new T.Clock();
R.setAnimationLoop(()=>{
 const dt=Math.min(.033,clock.getDelta());if(driving)return step(dt);
 if(!drag&&!lineup&&!still)yaw+=.003;
 const d=dist*Math.max(1,1/cam.aspect**.7);
 cam.position.set(Math.sin(yaw)*Math.cos(pitch)*d,Math.sin(pitch)*d+.6,Math.cos(yaw)*Math.cos(pitch)*d);
 cam.lookAt(0,.7,0);R.render(scene,cam);
});
