const $=id=>document.getElementById(id);
const T=THREE, V=(x,y,z)=>new T.Vector3(x,y,z), lin=c=>new T.Color(c).convertSRGBToLinear();
const mat=(c,metalness=0,roughness=.6,o={})=>new T.MeshStandardMaterial({color:lin(c),metalness,roughness,...o});
const dark=mat('#15131a',.2,.7), rubber=mat('#0d0d10',0,.9), chrome=mat('#d8dbe2',1,.22),
 glass=mat('#141c2e',.9,.08), white=mat('#f4f1ea',.2,.4),
 lamp=mat('#fff6d0',0,.3,{emissive:lin('#ffe9a0')}), red=mat('#c01020',0,.3,{emissive:lin('#a00010')}),
 blue=mat('#1040d0',0,.3,{emissive:lin('#0830c0')});
const newPaint=c=>new T.MeshPhysicalMaterial({color:lin(c),metalness:.55,roughness:.32,clearcoat:1,clearcoatRoughness:.08});

// name, class, colour, length, width, clearance, belt, nose, tail, cabin x (rear base, rear top, front top, front base), roof, wheel radius, tyre width, extras
const CARS=`Pipit|Hatchbacks|#f2b705|3.7|1.75|.22|.92|.7|.95|-.98,-.86,.08,.46|1.52|.32|.22|
Teacake|Hatchbacks|#7fd1c4|3.0|1.56|.24|.92|.72|.95|-.97,-.9,.18,.55|1.64|.29|.2|
Bodkin RS|Hatchbacks|#d7261e|3.9|1.82|.19|.9|.66|.95|-.97,-.8,.05,.45|1.45|.34|.25|w
Marlow|Saloons|#2b4c7e|4.7|1.85|.22|.93|.72|.96|-.66,-.4,.1,.42|1.45|.34|.23|
Regent V8|Saloons|#1a1a1f|5.2|1.95|.22|.95|.76|.98|-.62,-.4,.1,.38|1.48|.36|.26|
Chancellor Limo|Saloons|#f4f1ea|6.6|1.95|.24|.95|.76|.98|-.72,-.6,.34,.52|1.5|.36|.25|
Cabbie|Saloons|#f5c400|4.8|1.86|.24|.95|.74|.98|-.68,-.46,.12,.42|1.56|.34|.23|t
Interceptor|Saloons|#e9ecf2|4.9|1.92|.22|.93|.72|.97|-.66,-.4,.1,.42|1.45|.36|.27|l
Foxglove Estate|Saloons|#3f6b4f|4.8|1.86|.22|.92|.72|.94|-.97,-.9,.08,.42|1.48|.34|.23|r
Kestrel GT|Coupés|#9e1030|4.4|1.92|.18|.86|.6|.92|-.74,-.3,.02,.4|1.3|.35|.28|w
Sable S|Coupés|#5a5f6b|4.3|1.86|.18|.86|.6|.88|-.82,-.34,-.02,.38|1.28|.34|.26|
Brute 440|Muscle|#e8591a|5.0|1.96|.24|.94|.84|.96|-.68,-.36,-.06,.18|1.36|.37|.33|ex
Rumbler|Muscle|#2e1a47|4.9|1.94|.22|.92|.8|.95|-.86,-.38,-.08,.2|1.34|.37|.32|sx
Deuce Hot Rod|Muscle|#00857c|4.1|1.6|.24|.86|.78|.82|-.8,-.68,-.3,-.14|1.34|.39|.34|e
Wren|Roadsters|#1f7a4d|3.9|1.74|.19|.82|.6|.8|-.6,-.4,-.1,.2|1.18|.32|.23|c
Cobalt Spyder|Roadsters|#1456d8|4.3|1.92|.16|.8|.52|.84|-.6,-.3,0,.36|1.14|.35|.29|c
Vesper V12|Supercars|#ff3b1f|4.5|2.04|.15|.77|.42|.86|-.66,-.18,.06,.52|1.14|.35|.33|
Halcyon X|Supercars|#c6ff1a|4.5|2.02|.14|.74|.4|.9|-.8,-.22,.04,.54|1.12|.35|.34|w
Mirage|Supercars|#b9c2d6|4.6|2.0|.15|.76|.44|.8|-.9,-.3,-.02,.48|1.13|.36|.32|
Tempest RR|Supercars|#6a1fd0|4.6|2.06|.13|.74|.4|.88|-.68,-.2,.08,.52|1.1|.36|.35|wx
Apex LM|Supercars|#0fb5d9|4.9|2.08|.11|.66|.36|.82|-.5,-.14,.12,.48|1.05|.34|.36|wx
Gravel Fox|Rally & off-road|#1b63c9|4.1|1.86|.33|1.0|.76|1.02|-.97,-.74,.06,.42|1.54|.37|.25|wsr
Mudlark|Rally & off-road|#d94f04|4.4|1.86|.32|1.0|.76|1.0|-.7,-.44,.08,.4|1.54|.37|.25|wsx
Yeoman 4x4|Rally & off-road|#56623a|4.5|1.94|.45|1.2|1.08|1.2|-.97,-.93,.2,.36|1.98|.43|.31|r
Highland SUV|Rally & off-road|#6d1f2c|4.8|1.98|.36|1.12|.92|1.12|-.95,-.82,.14,.42|1.82|.41|.3|r
Dune Rat|Rally & off-road|#ffb000|3.3|1.8|.38|.86|.66|.84|-.6,-.4,.05,.35|1.6|.42|.36|cke
Ox Pickup|Trucks & vans|#8c1c13|5.4|2.02|.44|1.18|1.0|1.18|-.18,-.14,.22,.42|1.9|.43|.31|b
Colossus|Trucks & vans|#39b54a|5.0|2.5|1.0|1.82|1.62|1.82|-.22,-.18,.2,.42|2.5|.85|.62|bx
Parcel Van|Trucks & vans|#f4f1ea|5.2|2.02|.34|1.2|.96|1.22|-.98,-.97,.42,.68|2.3|.36|.26|v
Camper|Trucks & vans|#e2725b|4.6|1.88|.3|1.12|.98|1.15|-.98,-.93,.66,.86|2.05|.34|.24|r`.split('\n').map(s=>s.split('|'));

// name, colour, wheelbase, wheel radius, tyre width, style
const BIKES=`Hornet 600|#ffcc00|1.42|.32|.18|sport
Viper 1000R|#d7261e|1.45|.32|.2|sport
Brawler|#222831|1.45|.32|.19|naked
Ton-Up 500|#1f6f5c|1.42|.33|.14|cafe
Ironside|#5b0f18|1.7|.34|.23|cruiser
Long Tom|#7a2ed0|2.1|.34|.22|chop
Nomad Bagger|#103f7a|1.7|.34|.21|tour
Scrambler 250|#e8591a|1.45|.36|.13|dirt
Enduro 450|#38b000|1.5|.38|.14|dirt
Biscuit 50|#8ecae6|1.25|.22|.13|scoot`.split('\n').map(s=>s.split('|'));

function add(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
const box=(g,m,w,h,d,x,y,z)=>add(g,new T.BoxGeometry(w,h,d),m,x,y,z);
function tube(g,m,a,b,r){const p=V(...a),q=V(...b),d=q.clone().sub(p),o=add(g,new T.CylinderGeometry(r,r,d.length(),10),m);o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}
const poly=pts=>new T.Shape(pts.map(p=>new T.Vector2(...p)));
function slab(g,m,shape,width,bev,squeeze){
 const depth=width-2*bev, geo=new T.ExtrudeGeometry(Array.isArray(shape)?poly(shape):shape,{depth,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:10});
 geo.translate(0,0,-depth/2);
 if(squeeze){const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)*squeeze(p.getX(i),p.getY(i)));geo.computeVertexNormals()}
 return add(g,geo,m)
}
function wheel(g,r,w,x,z){
 const o=new T.Group();o.position.set(x,r,z);g.add(o);
 o.rotation.order='YXZ';(g.userData.wheels=g.userData.wheels||[]).push(o);
 const tyre=new T.LatheGeometry([[.64,-.5],[.9,-.5],[1,-.32],[1,.32],[.9,.5],[.64,.5]].map(([a,b])=>new T.Vector2(a*r,b*w)),30);
 tyre.rotateX(Math.PI/2);add(o,tyre,rubber);
 const disc=(rad,len,m)=>add(o,new T.CylinderGeometry(rad,rad,len,24),m).rotation.x=Math.PI/2;
 disc(r*.65,w*.6,dark);disc(r*.17,w*.95,chrome);
 for(const s of[-1,1])add(o,new T.TorusGeometry(r*.62,r*.05,8,30),chrome,0,0,s*w*.43);
 for(let k=0;k<5;k++)box(o,chrome,r*1.22,r*.1,w*.82,0,0,0).rotation.z=k*Math.PI/5;
}

function car(s){
 const g=new T.Group(), paint=newPaint(s[2]), ex=s[13]||'';
 const [L,W,c,belt,nose,tail]=s.slice(3,9).map(Number), [roof,r,tw]=s.slice(10,13).map(Number);
 const h=L/2, [a,b,cc,d]=s[9].split(',').map(f=>f*h), xw=h-r-.4, ra=r+.14;
 const base=[[-h,tail],[a,belt],[d,belt],[h,nose]];
 const at=x=>{let i=1;while(i<3&&x>base[i][0])i++;const[x0,y0]=base[i-1],[x1,y1]=base[i];return y0+(y1-y0)*(x-x0)/(x1-x0||1)};
 const req=x=>Math.max(0,...[-xw,xw].map(w=>{const q=(ra+.08)**2-(x-w)**2;return q>0?r+Math.sqrt(q):0}));
 const top=[...base.map(p=>p[0]),...[-xw,xw].flatMap(w=>[-1,-.7,0,.7,1].map(k=>w+k*ra))].filter(x=>x>=-h&&x<=h).sort((p,q)=>p-q).map(x=>[x,Math.max(at(x),req(x))]);
 const body=poly([[-h,c],...top,[h,c]]), a0=Math.asin(Math.max(-1,(c-r)/ra));
 for(const w of[xw,-xw]){body.lineTo(w+ra*Math.cos(a0),c);body.absarc(w,r,ra,a0,Math.PI-a0,false)}
 const taper=x=>1-.13*(x/h)**4, sq=(x,y)=>taper(x)*(1-.24*Math.max(0,(y-belt)/(roof-belt)));
 slab(g,paint,body,W,.09,taper);
 box(g,dark,2*xw+.3,Math.max(.1,belt-c-.2),W-2*tw-.14,0,(belt+c)/2-.05,0);
 const mid=(b+cc)/2, len=cc-b;
 if(ex.includes('c')){
  slab(g,glass,[[d,belt],[d-.35,roof],[d-.42,roof],[d-.1,belt]],W*.82,.01);
  for(const z of[-.38,.38])box(g,dark,.2,.5,.42,d-1.1,belt+.2,z);
 }else{
  slab(g,glass,[[a,belt],[b,roof],[cc,roof],[d,belt]],W*.9,.05,sq);
  slab(g,paint,[[b-.02,roof-.02],[cc+.02,roof-.02],[cc-.04,roof+.06],[b+.04,roof+.06]],W*.9,.03,sq);
  slab(g,paint,[[mid-.06,belt],[mid-.06,roof],[mid+.06,roof],[mid+.06,belt]],W*.9+.02,.02,sq);
  if(ex.includes('v'))slab(g,paint,[[a,belt],[b,roof],[b+len*.7,roof],[b+len*.7,belt]],W*.9+.03,.05,sq);
 }
 if(ex.includes('k'))for(const z of[-W*.36,W*.36]){tube(g,chrome,[a,belt,z],[b,roof,z],.05);tube(g,chrome,[b,roof,z],[cc,roof,z],.05);tube(g,chrome,[cc,roof,z],[d,belt,z],.05);for(const x of[b,cc])tube(g,chrome,[x,roof,z],[x,roof,0],.05)}
 if(ex.includes('b')){box(g,dark,a+h-.25,.04,W*.72,(a-h)/2,belt+.1,0);for(const z of[-1,1])box(g,paint,a+h-.15,.16,.1,(a-h)/2,belt+.14,z*W*.38)}
 if(ex.includes('w')){box(g,paint,.34,.05,W*.92,-h+.22,tail+.42,0);for(const z of[-1,1])box(g,dark,.09,.34,.06,-h+.25,tail+.24,z*W*.28)}
 if(ex.includes('s'))box(g,dark,.45,.12,.55,(d+h)/2,at((d+h)/2)+.12,0);
 if(ex.includes('e')){const x=d+.55,y=at(x)+.18;box(g,chrome,.55,.24,.45,x,y,0);box(g,dark,.3,.1,.52,x+.06,y+.17,0)}
 if(ex.includes('x')){
  for(let i=1;i<top.length;i++){const[x0,y0]=top[i-1],[x1,y1]=top[i];for(const z of[-.17,.17])box(g,white,Math.hypot(x1-x0,y1-y0)+.01,.02,.15,(x0+x1)/2,(y0+y1)/2+.095,z).rotation.z=Math.atan2(y1-y0,x1-x0)}
  if(!ex.includes('b'))for(const z of[-.17,.17])box(g,white,len-.1,.02,.15,mid,roof+.095,z);
 }
 if(ex.includes('l'))for(const[m,z]of[[red,-.27],[blue,.27]])box(g,m,.26,.14,.5,mid,roof+.16,z);
 if(ex.includes('t'))box(g,lamp,.3,.2,.7,mid,roof+.18,0);
 if(ex.includes('r')){for(const z of[-W*.3,W*.3])tube(g,dark,[b,roof+.16,z],[cc,roof+.16,z],.035);for(const f of[.15,.5,.85])box(g,dark,.07,.12,W*.66,b+len*f,roof+.12,0)}
 for(const z of[-1,1]){
  box(g,lamp,.1,.11,.34,h+.05,nose-.12,z*W*.28);
  box(g,red,.1,.11,.42,-h-.05,tail-.14,z*W*.27);
  if(!ex.includes('c'))box(g,paint,.16,.11,.22,d-.08,belt+.19,z*W*.5);
  tube(g,chrome,[-h+.25,c+.06,z*W*.24],[-h-.15,c+.06,z*W*.24],.06);
  for(const x of[-xw,xw])wheel(g,r,tw,x,z*(W/2-tw*.35));
 }
 box(g,dark,.08,.16,W*.3,h+.055,nose-.17,0);
 for(const x of[-h+.06,h-.06])box(g,dark,.34,.11,W*.8,x,c+.01,0);
 if(xw>ra)box(g,dark,2*(xw-ra),.1,W*.99,0,c,0);
 Object.assign(g.userData,{paint,len:L,wid:W,r});return g
}

function bike(s){
 const g=new T.Group(), paint=newPaint(s[1]), style=s[5], [wb,r,tw]=s.slice(2,5).map(Number), f=wb/2;
 const [hy,rake,sy,rise]={sport:[1,.3,.82,.02],naked:[1.02,.3,.82,.12],cafe:[.98,.3,.82,0],cruiser:[1,.45,.68,.3],chop:[1.1,.8,.6,.45],tour:[1.08,.36,.76,.2],dirt:[1.18,.32,.98,.14],scoot:[.98,.22,.76,.15]}[style];
 const hx=Math.max(.3,f-rake);
 wheel(g,r,tw,-f,0);wheel(g,r,tw,f,0);
 for(const z of[-.12,.12]){tube(g,chrome,[f,r,z],[hx,hy,z*.8],.035);tube(g,dark,[-f,r,z],[-.1,r+.1,z],.04)}
 tube(g,dark,[hx,hy,0],[hx-.08,hy+rise,0],.035);
 tube(g,dark,[hx-.08,hy+rise,-.36],[hx-.08,hy+rise,.36],.025);
 for(const z of[-.33,.33])tube(g,rubber,[hx-.08,hy+rise,z-.07],[hx-.08,hy+rise,z+.07],.042);
 add(g,new T.SphereGeometry(.1,16,12),lamp,hx+.14,hy-.08,0);
 slab(g,dark,[[-f+.18,sy],[-.1,sy-.02],[-.14,sy+.07],[-f+.22,sy+.09]],.24,.03);
 if(style==='scoot'){
  slab(g,paint,[[-f-.15,r+.15],[-f,sy],[0,sy],[.06,r]],.42,.05);
  box(g,dark,hx+.1,.08,.34,(hx+.1)/2,r,0);
  slab(g,paint,[[hx+.05,r],[hx+.25,r+.2],[hx+.06,hy],[hx-.06,hy]],.42,.04);
 }else{
  tube(g,dark,[-.1,r+.1,0],[hx,hy-.12,0],.055);tube(g,dark,[-.1,r+.1,0],[-f+.15,sy-.06,0],.04);
  box(g,dark,.44,.32,.28,.06,r+.12,0);
  for(const x of[-.02,.18])tube(g,chrome,[x,r+.2,0],[x*2,r+.44,0],.1);
  slab(g,paint,[[-.15,sy],[-.04,sy+.18],[hx-.12,hy],[hx-.03,hy-.1],[.1,sy-.12]],.34,.07);
  slab(g,paint,[[-f-.08,sy+.14],[-f+.22,sy+.09],[-f+.26,sy-.05]],.22,.04);
  for(const z of[.19,style==='cruiser'||style==='tour'?-.19:.24])tube(g,chrome,[.2,r,z],[-f,r+(style==='dirt'?.4:.02),z],.055);
 }
 if(style==='sport'||style==='tour'){
  slab(g,paint,[[-.05,r-.1],[.34,r-.1],[hx+.24,hy-.18],[hx+.12,hy+.05],[hx-.02,hy-.12],[-.05,r+.24]],.42,.05);
  slab(g,glass,[[hx+.12,hy+.08],[hx,hy+.26],[hx-.04,hy+.25],[hx+.05,hy+.07]],.3,.01);
 }
 if(style==='tour')for(const z of[-.3,.3])slab(g,paint,[[-f-.2,sy-.35],[-f+.3,sy-.35],[-f+.3,sy],[-f-.2,sy]],.2,.05).position.z=z;
 if(style==='dirt')box(g,paint,.6,.05,.2,f-.1,r*2+.14,0).rotation.z=.12;
 else add(g,new T.TorusGeometry(r+.06,.035,8,20,Math.PI*.55),paint,f,r,0).rotation.z=Math.PI*.22;
 g.userData={paint,len:wb+1};return g
}

const ALL=[...CARS.map(s=>({n:s[0],cls:s[1],make:()=>car(s)})),...BIKES.map(s=>({n:s[0],cls:'Motorcycles',make:()=>bike(s)}))];
