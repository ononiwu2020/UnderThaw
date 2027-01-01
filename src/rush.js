import * as T from "./vendor/three.module.min.js";
import {EffectComposer} from "./vendor/jsm/postprocessing/EffectComposer.js";
import {RenderPass} from "./vendor/jsm/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "./vendor/jsm/postprocessing/OutputPass.js";
import {RoundedBoxGeometry as RB} from "./vendor/jsm/geometries/RoundedBoxGeometry.js";
import {GLTFLoader} from "./vendor/jsm/loaders/GLTFLoader.js";
import {GLB,TEX} from "./models.js";
import {startFallbackRace} from "./fallback-race.js";
const $=id=>document.getElementById(id), R=(a,b)=>a+Math.random()*(b-a);
const OPTS={truck:["red","yellow","green","purple"],blade:["Wedge","Wide","Spikes"],wheels:["Standard","Monster"],extra:["None","Flag","Spoiler","Beacon"],nitro:["#38b6ff","#ff7a18","#ff3df0"]};
let rig={truck:"red",blade:"Wedge",wheels:"Standard",extra:"Beacon",nitro:"#38b6ff"};
try{Object.assign(rig,JSON.parse(localStorage.getItem("underthaw_rig")))}catch{}
const M={},BEND={value:new T.Vector2()},LOOK={},lane=i=>(i-2)*2.8,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function bend(m,frost){m.onBeforeCompile=q=>{q.uniforms.uBend=BEND;q.vertexShader="uniform vec2 uBend;\n"+q.vertexShader.replace("#include <project_vertex>","#include <project_vertex>\nmvPosition.xy+=uBend*mvPosition.z*mvPosition.z;gl_Position=projectionMatrix*mvPosition;");if(frost)q.fragmentShader=q.fragmentShader.replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.87,1.),smoothstep(.45,.85,dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.))));")};m.customProgramCacheKey=()=>"b"+!!frost;return m}
const C={},mat=(c,o={})=>C[c+JSON.stringify(o)]||=(o.fog===false?m=>m:bend)(new T.MeshStandardMaterial({color:c,roughness:.7,...o}));
const glow=(c,i=2.5)=>mat(c,{emissive:c,emissiveIntensity:i}), snow=mat("#eef5ff"), dark=mat("#171d27"), chrome=mat("#dbe6f2",{metalness:.9,roughness:.22}), wood=mat("#7a4a2e");
function add(g,geo,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=true;g.add(o);return o}
const box=(w,h,d,r=.12)=>new RB(w,h,d,3,r), cone=(r,h,s=9)=>new T.ConeGeometry(r,h,s), cyl=(r,h,s=16)=>new T.CylinderGeometry(r,r,h,s), ball=(r,d=2)=>new T.IcosahedronGeometry(r,d), H=Math.PI/2;
function vehicle(c){const g=new T.Group(),m=M["vehicle-truck-"+c.truck].clone(),wheels=[];m.rotation.y=Math.PI;m.scale.setScalar(1.15);
  m.traverse(o=>{if(o.name.startsWith("wheel")){wheels.push(o);if(c.wheels==="Monster")o.scale.setScalar(1.45)}});
  if(c.wheels==="Monster")m.getObjectByName("body").position.y+=.25;
  const b=new T.Box3().setFromObject(m),h=b.max.y-b.min.y;m.position.y=-b.min.y;g.add(m);
  add(g,new T.CylinderGeometry(.6,.6,c.blade==="Wide"?3.2:2.4,24,1,true,-.9,1.8),mat("#ffc53d",{metalness:.6,roughness:.3,side:T.DoubleSide}),0,.6,b.min.z-.7,0,0,H);
  if(c.blade==="Spikes")for(let i=-2;i<=2;i++)add(g,cone(.13,.6),chrome,i*.45,.55,b.min.z-.35,-H);
  if(c.extra==="Flag"){add(g,cyl(.04,1.5),chrome,.6,h+.4,1);add(g,box(.05,.45,.75,.02),glow(c.nitro,1),.6,h+1,1.4)}
  if(c.extra==="Spoiler"){add(g,box(2.3,.1,.55,.04),dark,0,h+.15,b.max.z-.3);for(const x of[-.6,.6])add(g,box(.1,.5,.15,.03),chrome,x,h-.15,b.max.z-.3)}
  if(c.extra==="Beacon")add(g,ball(.18),glow("#ff9d1f",4),0,h+.12,0);
  const flames=new T.Group;for(const x of[-.5,.5])add(flames,cone(.22,1.8),glow(c.nitro,6),x,.65,b.max.z+.8,H);flames.visible=false;g.add(flames);
  g.userData={wheels,flames};return g}
const P={};
function make(k){const g=new T.Group();
  if(M[k])g.add(M[k].clone());
  if(k==="truck"){const m=M["vehicle-truck-yellow"].clone();m.traverse(o=>{if(o.isMesh)o.material=LOOK.frost});m.scale.setScalar(1.1);m.position.y=-new T.Box3().setFromObject(m).min.y;g.add(m)}
  if(k==="ramp"){const m=M["track-bump"].clone();m.scale.set(1,1.1,1.2);g.add(m);add(g,box(2.4,.06,.3,.02),glow("#38b6ff",4),0,.1,1.7)}
  if(k==="pine"){add(g,cyl(.22,1),wood,0,.5);for(let i=0;i<4;i++){const r=1.45-i*.27,y=1.3+i*.65;add(g,cone(r,1.2),mat("#14564a",{flatShading:true}),0,y);add(g,cone(r*.62,.55),snow,0,y+.4)}}
  if(k==="rock"){add(g,ball(1.05,0),mat("#5d6b82",{flatShading:true}),0,.6);add(g,ball(.7,1),snow,0,1.35).scale.y=.4}
  if(k==="log"){add(g,cyl(.4,2.6),wood,0,.4,0,0,0,H);add(g,box(2.4,.15,.45,.07),snow,0,.8)}
  if(k==="yeti"){const f=mat("#e8f1ff",{flatShading:true});add(g,ball(1),f,0,1.1);add(g,ball(.65),f,0,2.35);add(g,box(.75,.55,.15),mat("#53688c"),0,2.25,.55);for(const s of[-1,1]){add(g,ball(.1),glow("#ff2030",5),s*.2,2.35,.66);add(g,cone(.14,.65),dark,s*.45,2.95,0,0,0,-s*.5);add(g,ball(.42,1),f,s*1.1,1.1,.3)}}
  if(k==="gift"){add(g,box(1,1,1),mat("#e5343f",{roughness:.3}),0,.8);for(const r of[0,H])add(g,box(1.05,1.05,.18,.03),glow("#ffc53d",1.2),0,.8,0,0,r);add(g,new T.TorusKnotGeometry(.18,.06,40,8),glow("#ffc53d",1.5),0,1.45)}
  if(k==="lamp"){add(g,cyl(.08,3),dark,0,1.5);add(g,ball(.25),glow("#ffb347",5),0,3.1);add(g,cone(.4,.3),snow,0,3.4)}
  if(k==="gate"){for(const s of[-1,1])add(g,box(.5,6,.5),chrome,s*8,3);add(g,box(16.5,1,.4),glow("#ffc53d",1.8),0,6)}
  if(k==="cabin"){add(g,box(7,4,4),wood,0,2);add(g,cone(5.8,3,4),snow,0,5.5,0,0,H/2);for(const s of[-2,2])add(g,box(1.3,1.3,.1),glow("#ffc46b",3),s,2,2.05);add(g,box(1.3,2.3,.1),dark,0,1.15,2.05)}
  return g}
const prop=k=>(P[k]||=make(k)).clone();
function tex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const SKY=[["#3d3a86","#ff9d6c",0],["#2e6fd0","#bfe4ff",0],["#030824","#173c66",1],["#02161f","#1d665f",1]];
export function initRush(sound){
  const mobile = matchMedia("(pointer: coarse)").matches;
  const css=document.createElement("style");css.textContent=`
#rush{position:fixed;inset:0;z-index:999;display:none;font:700 16px system-ui;color:#fff;touch-action:none;user-select:none}
.gl{position:absolute;inset:0;width:100%!important;height:100%!important}
#rh{position:absolute;top:max(14px,env(safe-area-inset-top));left:16px;right:16px;display:flex;justify-content:space-between;text-shadow:0 2px 8px #000}
#rl{font-size:28px;color:#ff5d6c}#rr{font-size:28px;font-style:italic;text-align:right}#rm{width:160px;height:10px;border-radius:9px;background:#0007}#rm i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#1f6bff,#6ff3ff)}
#rp{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);width:min(92vw,460px);background:#0b1730d9;backdrop-filter:blur(12px);border:1px solid #ffffff30;border-radius:20px;padding:16px;text-align:center;max-height:55vh;overflow:auto}
#rush button{font:inherit;color:#fff;background:#ffffff1f;border:1px solid #ffffff55;border-radius:12px;padding:10px 14px;margin:4px;cursor:pointer}
#rush button.on{background:#ffc53d;color:#161b24}
#rt{position:absolute;bottom:22px;left:14px;right:14px;display:flex;justify-content:space-between}#rt button{width:96px;height:64px}#rt{z-index:2}
#rs{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .2s;background:repeating-conic-gradient(#fff5 0 .3deg,#0000 .3deg 5deg);-webkit-mask:radial-gradient(#0000 35%,#000 80%);mask:radial-gradient(#0000 35%,#000 80%)}
#rg{position:absolute;top:22px;left:32%;right:32%;height:6px;background:#fff5;border-radius:6px}#rg i{position:absolute;top:-4px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#ff7a18}#rg i.me{background:#38b6ff;box-shadow:0 0 10px #38b6ff}
#rc{position:absolute;top:22%;width:100%;text-align:center;font-size:52px;font-style:italic;text-shadow:0 3px 14px #000;pointer-events:none}
#rv{position:absolute;bottom:26px;width:100%;text-align:center;font-size:40px;font-style:italic;text-shadow:0 2px 10px #000;pointer-events:none}
#screen-title{background:none!important}#screen-title:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#060d22f2,#060d22aa 32%,#0000 58%)}
#screen-title>:not(.title-rail):not(.gl){display:none!important}
#screen-title .title-rail{position:relative;z-index:1;background:none;border:0;box-shadow:none;max-height:100%;overflow-y:auto;justify-content:safe center}
#screen-title .wordmark{font-size:clamp(46px,7vw,92px);font-style:italic;line-height:1;margin-bottom:14px;text-shadow:0 4px 0 #1b4f86,0 0 40px #4db8ff88}
.title-menu .menu-btn,.title-menu .rbtn{font:700 15px system-ui;color:#fff;width:100%;margin:0;padding:8px 14px;min-height:0;text-align:left;cursor:pointer;background:#ffffff14;backdrop-filter:blur(8px);border:1px solid #ffffff33;border-radius:12px}
.title-menu .menu-btn.primary{background:linear-gradient(90deg,#ff8a2a,#ffc53d);color:#1a1206}
.title-menu{gap:6px}.title-menu .rbtn:hover{background:#4db8ff55}
@media(max-height:820px){#screen-title .wordmark{font-size:52px}#screen-title .wordmark-sub,#screen-title .title-eyebrow,#screen-title .title-rule{display:none}}`;document.head.append(css);
  const el=document.createElement("div");el.id="rush";el.innerHTML=`<div id="rh"><div><div id="rl"></div><div id="rm"><i></i></div></div><div id="rr"></div></div><div id="rs"></div><div id="rg"></div><div id="rc"></div><div id="rv"></div><button id="r-exit">Menu</button><div id="rt"><button id="rj">Jump</button><button id="rb">Nitro</button></div><div id="rp"></div>`;document.body.append(el);
  const title=$("screen-title");let env,ren,fx,cam,scene,car,sky,sun,hemi,road,flakes,spray,flames,mode,objs=[],s,keys={},px=null,last=0,size="",pendingMode=null;
  try{ren=new T.WebGLRenderer({antialias:true,powerPreference:"high-performance"})}catch{}
  if(ren){ren.setPixelRatio(Math.min(devicePixelRatio,mobile?1.15:1.5));ren.shadowMap.enabled=true;ren.shadowMap.type=mobile?T.PCFShadowMap:T.PCFSoftShadowMap;ren.toneMapping=T.NeutralToneMapping;ren.domElement.className="gl";
    scene=new T.Scene();cam=new T.PerspectiveCamera(62,1,.1,600);if(!mobile){fx=new EffectComposer(ren);fx.addPass(new RenderPass(scene,cam));fx.addPass(new UnrealBloomPass(new T.Vector2(256,256),.55,.5,.92));fx.addPass(new OutputPass())}}
  const dot=tex(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"#fff");g.addColorStop(1,"#fff0");x.fillStyle=g;x.fillRect(0,0,64,64)});
  const track=tex(256,512,x=>{x.fillStyle="#a9c3e0";x.fillRect(0,0,256,512);for(let i=0;i<2600;i++){x.fillStyle=i%2?"#ffffff66":"#6f93bd33";x.fillRect(R(0,256),R(0,512),R(1,4),R(1,9))}x.fillStyle="#54749f55";for(const a of[62,174])for(let y=0;y<512;y+=16)x.fillRect(a,y,22,10);x.fillStyle="#ff8a2a";for(const a of[0,249])x.fillRect(a,0,7,256)});
  track.wrapS=track.wrapT=T.RepeatWrapping;track.repeat.set(1,20);
  function points(n,z,o){const g=new T.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([R(-30,30),R(0,18),R(-z,8)],i*3);g.setAttribute("position",new T.BufferAttribute(a,3));const p=new T.Points(g,new T.PointsMaterial({map:dot,transparent:true,depthWrite:false,size:o}));p.frustumCulled=false;scene.add(p);return p}
  function world(){scene.clear();objs=[];BEND.value.set(0,0);
    sky=new T.Mesh(new T.SphereGeometry(300,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{a:{value:new T.Color},b:{value:new T.Color},au:{value:0},t:{value:0}},
      vertexShader:`varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 a,b;uniform float au,t;varying vec3 v;void main(){vec3 c=mix(b,a,pow(max(v.y,0.),.5));float d=max(dot(v,normalize(vec3(.3,.13,-1.))),0.);c+=vec3(1.,.6,.25)*(pow(d,900.)*4.+pow(d,14.)*.4)*(1.-au);float w=.25+sin(v.x*8.+t*.4+sin(v.x*21.-t*.6))*.06;c+=vec3(.05,.9,.55)*au*exp(-pow((v.y-w)*10.,2.))*(.6+.4*sin(v.x*55.+t));c+=au*step(.998,fract(sin(dot(floor(v*230.),vec3(12.9,78.2,37.7)))*43758.5))*step(.08,v.y);gl_FragColor=vec4(c,1.);}`}));
    scene.add(sky);scene.fog=new T.Fog("#000",45,175);
    hemi=new T.HemisphereLight("#cfe4ff","#4a5f8f",1.3);sun=new T.DirectionalLight("#ffd29a",2.4);sun.position.set(-12,18,6);sun.castShadow=true;sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);sun.shadow.bias=-.001;sun.shadow.normalBias=.05;Object.assign(sun.shadow.camera,{left:-22,right:22,top:30,bottom:-30});scene.add(hemi,sun);
    const flat=(w,m,y)=>{const o=add(scene,new T.PlaneGeometry(w,400,24,160),m,0,y,-150,-H);o.castShadow=false;o.receiveShadow=true;return o};
    flat(500,snow,-.02);road=flat(15,bend(new T.MeshStandardMaterial({map:track,roughness:.55})),.01);
    for(const x of[-8.4,8.4])add(scene,new T.CylinderGeometry(.9,.9,400,12,160),snow,x,-.35,-150,H);
    for(let i=0;i<22;i++){const x=-210+i*20+R(-8,8),h=R(22,55),z=R(-235,-200);add(scene,cone(h*.8,h,6),mat("#34507f",{flatShading:true,fog:false}),x,h/2-2,z);add(scene,cone(h*.27,h*.34,6),mat("#e4efff",{flatShading:true,fog:false}),x,h*.83-1.9,z+.5)}
    car=vehicle(rig);scene.add(car);
    flakes=points(900,90,.16);spray=points(220,1,.42);
    for(let z=10;z>-180;z-=10)scenery(z);palette(0,1);const fill=new T.DirectionalLight("#b9d4ff",1.2);fill.position.set(10,7,-12);const e=new T.Scene;e.add(sky.clone());env?.dispose();const pm=new T.PMREMGenerator(ren);env=pm.fromScene(e,0,1,500);pm.dispose();scene.environment=env.texture;scene.environmentIntensity=.8;scene.add(fill)}
  function palette(i,k){const[a,b,n]=SKY[i],u=sky.material.uniforms;u.a.value.lerp(new T.Color(a),k);u.b.value.lerp(new T.Color(b),k);u.au.value+=(n-u.au.value)*k;scene.fog.color.copy(u.b.value);sun.intensity=2.4-u.au.value*1.6}
  function put(k,x,z){const m=prop(k);m.position.set(x,0,z);scene.add(m);const o={k,m};objs.push(o);return o}
  function scenery(z){for(const d of[-1,1]){const o=put(Math.random()<.1?"decoration-tents":"decoration-forest",d*14.2,z);o.m.rotation.y=Math.floor(R(0,4))*H;put("decoration-forest",d*R(24,27),z)}if(Math.random()<.4)put("lamp",Math.random()<.5?-8.6:8.6,z)}
  function row(d){s.gap=clamp(s.gap+Math.floor(R(-1,2)),0,4);const cells=[],hard=Math.min(.7,.36+d/8000);
    for(let i=0;i<5;i++){let k;if(i!==s.gap&&Math.random()<hard)k=["rock","log","truck"][Math.floor(R(0,3))];else if(Math.random()<.07)k="ramp";if(k){cells[i]=k;put(k,lane(i),s.d-d).solid=k!=="ramp"}}
    if(!cells[s.gap]&&Math.random()<.2)put("gift",lane(s.gap),s.d-d);s.rows.push({d,cells})}
  function course(){const far=Math.max(s.d,...s.rivals.map(r=>r.d))+170;while(s.next<Math.min(far,s.goal-90)){row(s.next);s.next+=Math.max(16,25-s.d/700)}}
  const panel=h=>{$("rp").innerHTML=h;$("rp").style.display=h?"block":"none"};
  function menu(){mode="menu";world();s={t:0,d:0}}
  function start(m){mode=m;world();$("rt").style.display="flex";$("r-exit").style.display="block";s={run:true,d:0,t:0,x:0,y:0,vy:0,hp:3,boost:.5,inv:0,slow:0,shake:0,gap:2,next:55,rows:[],count:3.5,msg:0,turn:0,c:0,h:0,cT:0,hT:0,goal:m==="race"?2000:5000,rivals:[]};
    if(m==="race")["Blizz","Sleet","Frost"].forEach((n,i)=>{const g=vehicle({truck:OPTS.truck.filter(c=>c!==rig.truck)[i],blade:"Wedge",extra:"None",nitro:"#ff7a18"});scene.add(g);s.rivals.push({n,g,d:6+i*5,v:32+i*1.7,lane:[0,4,1][i],x:lane([0,4,1][i]),stun:0,boost:0,bump:0})});
    $("rc").textContent=$("rv").innerHTML=$("rg").innerHTML="";$("rs").style.opacity=0;course();rivals(0);panel("")}
  const say=m=>{$("rc").textContent=m;s.msg=1};
  function rivals(dt){for(const r of s.rivals){r.stun-=dt;r.boost-=dt;r.bump-=dt;
      const w=s.rows.find(w=>w.d>r.d+1),blocked=i=>w.cells[i]&&w.cells[i]!=="ramp";
      if(dt&&w&&w.d-r.d<30&&r.seen!==w){r.seen=w;if(blocked(r.lane)&&Math.random()>.09)r.lane=[0,1,2,3,4].filter(i=>!blocked(i)).sort((a,b)=>Math.abs(a-r.lane)-Math.abs(b-r.lane))[0]}
      if(Math.random()<dt*.12)r.boost=1.4;
      const was=r.d;r.d+=dt*(r.v+Math.min(20,r.d/170))*(r.stun>0?.4:r.boost>0?1.3:1)*(1+clamp((s.d-r.d)/500,-.1,.16));
      if(w&&was<w.d&&r.d>=w.d&&blocked(Math.round(r.x/2.8)+2)){r.stun=1.2;r.boost=0}
      const dx=clamp(lane(r.lane)-r.x,-13*dt,13*dt);r.x+=dx;const z=s.d-r.d,u=r.g.userData;
      r.g.position.set(r.x,0,Math.max(-160,z));r.g.visible=z<9;r.g.rotation.set(0,r.stun>0?r.stun*11:dt?-dx/dt*.02:0,0);u.flames.visible=r.boost>0;u.wheels.forEach(o=>o.rotation.x+=dt*r.v/2)}}
  function garage(){mode="garage";world();s={t:0,d:0};const draw=()=>panel(`<div>Build your ride</div>`+Object.entries(OPTS).map(([k,v])=>`<div>${v.map(o=>`<button data-k="${k}" data-v="${o}" class="${rig[k]===o?"on":""}" ${k==="nitro"?`style="background:${o};width:40px;height:36px;border:3px solid ${rig[k]===o?"#fff":"#0000"}" aria-label="nitro colour ${o}"`:""}>${k==="nitro"?"":o}</button>`).join("")}</div>`).join("")+`<button data-go="x">Done</button>`);s.draw=draw;draw()}
  function open(m){if(!M.ready){pendingMode=m;const b=document.querySelector('.rbtn[data-mode="'+m+'"]');if(b)b.textContent="Loading?";return}window.__rushActive=true;sound.unlock();sound.playClick();el.style.display="block";el.prepend(ren.domElement);m==="garage"?garage():start(m);$("rh").style.display=$("rt").style.display=m==="garage"?"none":"flex";$("r-exit").style.display=m==="garage"?"none":"block"}
  const close=()=>{el.style.display="none";window.__rushActive=false;keys={};px=null;sound.updateBrush(0);menu()};
  const end=(h,p)=>{s.run=false;s.shake=0;keys={};px=null;$("rt").style.display="none";$("r-exit").style.display="none";sound.updateBrush(0);panel(`<h2>${h}</h2><p>${p}</p><button class="on" data-go="${mode}">Play again</button><button data-go="x">Menu</button>`)};
  const jump=()=>{if(s.run&&s.y===0){s.vy=11;sound.playClick()}};
  function scroll(v,dt){track.offset.y=(track.offset.y+v*dt/20)%1;
    if((s.side=(s.side||0)-v*dt)<0){s.side+=10;scenery(-175)}
    for(const o of objs)o.m.position.z+=v*dt;
    objs=objs.filter(o=>{const keep=o.m.position.z<18;if(!keep)scene.remove(o.m);return keep});
    car.userData.wheels.forEach(o=>o.rotation.x+=dt*v/2);
    let a=flakes.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-dt*2.5,z=a.getZ(i)+v*dt*.6;a.setXYZ(i,a.getX(i),y<0?18:y,z>9?-90:z)}a.needsUpdate=true;
    a=spray.geometry.attributes.position;for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);if(z>6||y<0||z<1){x=car.position.x+(i%2?1:-1)*R(.8,1.3);y=R(.1,.5);z=R(1,2)}else{x+=(x-car.position.x)*dt*1.6;y+=dt*R(-1,2.2);z+=dt*v*R(.15,.45)}a.setXYZ(i,x,y,z)}a.needsUpdate=true}
  function step(dt){if(s.count>0){s.count-=dt;$("rc").textContent=s.count>.5?Math.ceil(s.count-.5):"GO!";s.msg=.6;return}
    s.t+=dt;s.inv-=dt;s.slow-=dt;s.shake=Math.max(0,s.shake-dt*2);if((s.msg-=dt)<0)$("rc").textContent="";
    if((s.turn-=dt)<0){s.turn=R(3,6);s.cT=R(-.0011,.0011);s.hT=R(-.0004,.0003)}s.c+=(s.cT-s.c)*dt*.7;s.h+=(s.hT-s.h)*dt*.7;BEND.value.set(s.c,s.h);
    const u=car.userData,boosting=!!(keys.ShiftLeft||keys.KeyW||keys.boost)&&s.boost>0;if(boosting&&!u.flames.visible)sound.playTurboRam();u.flames.visible=boosting;$("rs").style.opacity=boosting?1:0;
    s.boost=clamp(s.boost+dt*(boosting?-.35:.02),0,1);const gain=(n,m)=>{s.boost=Math.min(1,s.boost+n);say(m)};
    const v=(28+Math.min(24,s.d/150))*(boosting?1.45:1)*(s.slow>0?.5:1);s.d+=v*dt;sound.updateBrush(s.y?0:.4,boosting);
    const dir=(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0);
    if(dir){s.x+=dir*15*dt;px=null}else if(px!==null)s.x+=clamp(px*7-s.x,-15*dt,15*dt);
    s.x=clamp(s.x,-6.5,6.5);const air=s.y>0;s.vy-=30*dt;s.y=Math.max(0,s.y+s.vy*dt);if(!s.y){s.vy=0;if(s.roll){s.roll=0;gain(.3,"Barrel roll!")}}
    if(s.roll)s.roll+=dt;car.position.set(s.x,s.y,0);car.rotation.set(s.vy*.012,-dir*.18,s.roll?Math.min(1,(s.roll-1)/.75)*6.283:dir*.05);car.visible=s.inv<0||Math.sin(s.t*30)>0;
    course();
    if(!s.finish&&s.d>s.goal-160){s.finish=1;const run=mode==="run";put(run?"cabin":"track-finish",0,s.d-s.goal-(run?6:0)).m.scale.setScalar(run?1:1.15)}
    scroll(v,dt);rivals(dt);
    for(const o of objs){const p=o.m.position,near=Math.abs(p.x-s.x);if(o.k==="gift")o.m.rotation.y+=dt*2;
      if(o.solid&&!o.hit&&!o.passed&&p.z>1.8){o.passed=1;if(near<2.9)gain(.08,"Near miss")}
      if(!o.hit&&Math.abs(p.z)<1.8&&near<1.9){
        if(o.k==="ramp"){if(!air){o.hit=1;s.vy=12.5;s.roll=1;sound.playClick()}}
        else if(o.k==="gift"){o.hit=1;o.m.visible=false;gain(1,"Nitro full!");sound.playGift(3)}
        else if(o.solid&&s.y<(o.k==="log"?.7:1.7)&&s.inv<0){o.hit=1;s.hp--;s.inv=1.3;s.slow=.9;s.shake=.9;sound.playDamage()}}}
    for(const r of s.rivals)if(r.bump<0&&s.y<1&&Math.abs(r.d-s.d)<3&&Math.abs(r.x-s.x)<2){r.bump=.9;s.shake=.6;const k=Math.sign(s.x-r.x)||1;
      if(boosting){r.stun=2.2;gain(.35,"Takedown!");sound.playShatter()}else{s.x+=k*1.3;r.x-=k*1.3;sound.playClick()}}
    const all=[{n:"You",d:s.d},...s.rivals].sort((a,b)=>b.d-a.d),place=all.findIndex(r=>r.n==="You")+1;
    $("rl").textContent="♥".repeat(Math.max(0,s.hp));$("rm").firstChild.style.width=s.boost*100+"%";$("rv").innerHTML=`${Math.round(v*4.5)}<small> km/h</small>`;
    $("rr").innerHTML=mode==="race"?`${place}<small>/4</small>`:`${Math.floor(s.d)} m`;
    $("rg").innerHTML=mode==="race"?all.map(r=>`<i class="${r.n==="You"?"me":""}" style="left:${Math.min(100,r.d/s.goal*100)}%"></i>`).join(""):"";$("rg").style.display=mode==="race"?"block":"none";
    if(s.hp<=0||s.d>=s.goal){$("rc").textContent="";$("rs").style.opacity=0;
      if(s.hp<=0)end("Wiped out",`You got ${Math.floor(s.d)} m.`);
      else if(mode==="race")end(place===1?"You won the race":`You finished ${place} of 4`,all.map((r,i)=>`${i+1}. ${r.n}`).join("<br>")+`<br>Your time ${s.t.toFixed(1)} s`);
      else end("You found the end","Nobody said there was one. The cabin light was on for you.")}}
  function loop(now){requestAnimationFrame(loop);
    if(document.hidden||matchMedia("(orientation: portrait)").matches){last=now;return}
    if(mobile&&now-last<1000/30)return;
    const dt=Math.min(.05,(now-last)/1000);last=now;
    const playing=el.style.display==="block",shown=!title.classList.contains("hidden");if(!playing&&!shown)return;
    if(!playing){window.__freeRide=false;if(ren.domElement.parentNode!==title)title.prepend(ren.domElement)}
    const box2=ren.domElement.parentNode,w=box2.clientWidth,h=box2.clientHeight;if(!w||!h)return;
    if(size!==w+"x"+h){size=w+"x"+h;ren.setSize(w,h,false);if(fx)fx.setSize(w,h)}
    cam.aspect=w/h;cam.clearViewOffset();sky.material.uniforms.t.value=now/1000;
    if(mode==="race"||mode==="run"){if(s.run)step(dt);const shake=s.run?s.shake:0;cam.fov+=((car.userData.flames.visible?86:66)-cam.fov)*dt*5;cam.position.set(s.x*.65+R(-1,1)*shake*.3,3.9+s.y*.4+R(-1,1)*shake*.3,w<h?11:7.6);cam.lookAt(s.x*.75,1.3,-9)}
    else{scroll(9,dt);cam.fov=45;
      if(mode==="menu"){const a=.75+Math.sin(now/5000)*.35;cam.position.set(Math.sin(a)*9,3,-Math.cos(a)*9);cam.lookAt(0,1.2,0);w>h?cam.setViewOffset(w,h,-w*.2,0,w,h):cam.setViewOffset(w,h,0,-h*.25,w,h)}
      else{car.rotation.y+=dt*.6;cam.position.set(0,4,w<h?13:9.5);cam.lookAt(0,-.8,0)}}
    cam.updateProjectionMatrix();if(fx)fx.render();else ren.render(scene,cam)}
  el.addEventListener("click",e=>{const d=e.target.closest("button")?.dataset||{};
    if(d.go)d.go==="x"?close():start(d.go);
    if(d.k){rig[d.k]=d.v;try{localStorage.setItem("underthaw_rig",JSON.stringify(rig))}catch{}const y=car.rotation.y,draw=s.draw;world();s={t:0,d:0,draw};car.rotation.y=y;draw()}});
  $("r-exit").onclick=close;
  $("rj").onpointerdown=jump;$("rb").onpointerdown=e=>{keys.boost=1;e.currentTarget.setPointerCapture(e.pointerId)};addEventListener("pointerup",()=>keys.boost=0);
  for(const event of ["pointerdown","pointermove"])el.addEventListener(event,e=>{if(e.target.tagName==="CANVAS")px=e.clientX/innerWidth*2-1});
  addEventListener("pointercancel",()=>keys.boost=0);
  for(const type of["keydown","keyup"])addEventListener(type,e=>{if(el.style.display!=="block")return;if(e.code==="Escape"&&type==="keydown"){close();return}if(!s?.run)return;e.stopImmediatePropagation();e.preventDefault();keys[e.code]=type==="keydown";
    if(type==="keydown"){if(e.code==="Space"||e.code==="ArrowUp")jump();if(e.code==="Escape")close()}},true);
  const nav=document.querySelector(".title-menu"),first=$("btn-play").nextElementSibling;
  for(const[m,label]of[["race","Race"],["run","Long Run"],["garage","Build your ride"],["free","Free ride"]]){
    if(!ren&&m==="garage")continue;const b=document.createElement("button");b.className="rbtn";b.dataset.mode=m;b.textContent=label;nav.insertBefore(b,first);
    b.onclick=()=>{if(!ren&&(m==="race"||m==="run"))return startFallbackRace(sound,m);if(m!=="free")return open(m);$("btn-play").click();window.__freeRide=true}}
  $("btn-play").addEventListener("click",()=>window.__freeRide=false);
  if(ren){const map=new T.TextureLoader().load(TEX);map.flipY=false;map.colorSpace=T.SRGBColorSpace;
    LOOK.paint=bend(new T.MeshStandardMaterial({map,roughness:.35,metalness:.15}));LOOK.frost=bend(new T.MeshStandardMaterial({map,roughness:.8}),true);
    const loader=new GLTFLoader;Promise.all(Object.entries(GLB).map(([n,b])=>loader.parseAsync(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer,"").then(g=>{g.scene.traverse(o=>{if(o.isMesh){o.material=n.startsWith("vehicle")?LOOK.paint:LOOK.frost;o.castShadow=o.receiveShadow=true;o.frustumCulled=false}});M[n]=g.scene}))).then(()=>{M.ready=1;menu();requestAnimationFrame(loop);if(pendingMode){const m=pendingMode;pendingMode=null;open(m)}}).catch(()=>{ren=null;document.querySelectorAll(".rbtn[data-mode]").forEach(b=>{b.textContent=({race:"Race",run:"Long Run",free:"Free ride",garage:"Build your ride"})[b.dataset.mode];if(b.dataset.mode==="garage")b.remove()});if(pendingMode==="race"||pendingMode==="run")startFallbackRace(sound,pendingMode);pendingMode=null})}
}
