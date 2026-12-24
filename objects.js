import * as THREE from 'three';
import {FontLoader} from './assets/3d/FontLoader.js';
import {TextGeometry} from './assets/3d/TextGeometry.js';

const stage=document.getElementById('objectStage'), mobile=document.getElementById('mobileShowroom');
const wide=matchMedia('(min-width:1060px)'), calm=matchMedia('(prefers-reduced-motion:reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const order=['figma','tilda','ps','ux','ai','pr','ae','blender'];
const items=[];
let renderer,scene,camera,shadow,light,W=1,H=1,selected='',entered=0,raf=0,disposed=false,font;
const root=document.documentElement;
const ease=(t)=>1-Math.pow(1-clamp(t,0,1),3);
const mat=(color,metalness=.1,roughness=.29)=>new THREE.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:.6,clearcoatRoughness:.23,envMapIntensity:.66});

function round(x,y,w,h,r){
 const s=new THREE.Shape();s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s;
}
function ellipse(x,y,rx,ry){const s=new THREE.Shape();s.absellipse(x,y,rx,ry,0,2*Math.PI,false);return s}
function extrude(shape,material,depth=.16,bevel=.024,z=0){
 const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,steps:1,curveSegments:18});
 const m=new THREE.Mesh(g,material);m.position.z=z;m.castShadow=true;m.receiveShadow=true;return m
}
function poly(points){const s=new THREE.Shape();s.moveTo(...points[0]);points.slice(1).forEach(p=>s.lineTo(...p));s.closePath();return s}
function line(points,radius,material){const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z=0])=>new THREE.Vector3(x,y,z)));const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,24,radius,9,false),material);mesh.castShadow=true;return mesh}
function glyph(text,color,maxWidth,depth=.09,bevel=.012){
 const g=new TextGeometry(text,{font,size:.52,depth,curveSegments:9,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3});
 g.computeBoundingBox();const b=g.boundingBox;g.translate(-(b.max.x+b.min.x)/2,-(b.max.y+b.min.y)/2,-(b.min.z+b.max.z)/2);
 const m=new THREE.Mesh(g,mat(color,.14,.23));m.castShadow=true;m.receiveShadow=true;
 const scale=Math.min(1,maxWidth/(b.max.x-b.min.x));m.scale.setScalar(scale);return m
}

function adobe(kind){
 const map={ps:['#09233d','#1b77a8','#40bfff','Ps'],ai:['#3b1e06','#ae5b12','#ffad45','Ai'],pr:['#161235','#6553ad','#bdb0ff','Pr'],ae:['#24183e','#7562b6','#c7b9ff','Ae']};
 const [face,edge,fg,label]=map[kind],o=new THREE.Group();
 // Distinct front and side materials create a light-receiving, rounded physical app tile.
 const core=extrude(round(-.54,-.54,1.08,1.08,.22),[mat(face,.1,.25),mat(edge,.35,.28)],.22,.04,-.11);
 o.add(core);const faceMat=mat(face,.05,.40);faceMat.clearcoat=.20;faceMat.envMapIntensity=.42;const facePlate=extrude(round(-.493,-.493,.986,.986,.19),faceMat,.025,.016,.147);o.add(facePlate);
 const word=glyph(label,fg,.77,.11,.015);word.position.z=.246;o.add(word);
 return o;
}
function figma(){
 const o=new THREE.Group(),r=.25, left=-.29, right=.27;
 function semi(cx,cy,leftRound,rightRound){const x=cx-r,y=cy-r,s=new THREE.Shape();
 s.moveTo(leftRound?cx:x,y);if(rightRound){s.lineTo(cx,y);s.absarc(cx,cy,r,-Math.PI/2,Math.PI/2,false)}else{s.lineTo(x+2*r,y);s.lineTo(x+2*r,y+2*r)}
 if(leftRound){s.lineTo(cx,y+2*r);s.absarc(cx,cy,r,Math.PI/2,3*Math.PI/2,false)}else{s.lineTo(x,y+2*r);s.lineTo(x,y)}s.closePath();return s}
 // Free-standing Figma mark made of five extruded, softly bevelled pieces.
 const d=.16,b=.016;
 o.add(extrude(semi(left,.51,true,false),mat('#f24e1e',.05,.27),d,b,-d/2));
 o.add(extrude(semi(right-.02,.51,false,true),mat('#ff7262',.05,.27),d,b,-d/2));
 o.add(extrude(semi(left,0,true,false),mat('#a259ff',.04,.27),d,b,-d/2));
 o.add(extrude(ellipse(right-.02,0,r,r),mat('#1abcfe',.06,.25),d,b,-d/2));
 const last=new THREE.Shape();last.moveTo(left,-.76);last.absarc(left,-.51,r,-Math.PI/2,-3*Math.PI/2,true);last.lineTo(left+r,-.26);last.lineTo(left+r,-.51);last.absarc(left,-.51,r,0,-Math.PI/2,true);last.closePath();
 o.add(extrude(last,mat('#0acf83',.07,.26),d,b,-d/2));
 return o;
}
function tilda(){
 const o=new THREE.Group();o.add(extrude(ellipse(0,0,.60,.60),[mat('#f3ece0',.18,.25),mat('#ab9478',.55,.29)],.20,.04,-.1));
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.493,.016,9,64),mat('#51493e',.23,.25));rim.position.z=.153;o.add(rim);
 const ink=mat('#392e27',.25,.25);
 o.add(line([[-.36,.18,.18],[-.26,.12,.19],[-.13,.14,.19],[.03,.185,.19],[.19,.25,.18],[.34,.27,.18]],.036,ink));
 o.add(line([[-.055,.16,.19],[-.075,.03,.19],[-.03,-.12,.19],[-.025,-.32,.19]],.037,ink));return o
}
function blender(){
 const o=new THREE.Group(),orange=mat('#ef842f',.1,.25);
 const body=new THREE.Shape();body.moveTo(-.70,-.16);body.lineTo(-.24,.15);body.lineTo(-.68,.15);body.lineTo(-.59,.29);body.lineTo(-.03,.29);body.lineTo(-.34,.58);body.lineTo(-.14,.60);body.lineTo(.47,.14);body.bezierCurveTo(.84,-.14,.66,-.48,.29,-.58);body.bezierCurveTo(-.17,-.70,-.48,-.46,-.42,-.22);body.lineTo(-.63,-.31);body.closePath();
 const hole=new THREE.Path();hole.absellipse(.14,-.16,.27,.20,0,Math.PI*2,true);body.holes.push(hole);
 o.add(extrude(body,orange,.20,.030,-.10));
 o.add(extrude(ellipse(.14,-.16,.255,.19),mat('#f5f4e8',.05,.29),.23,.02,-.10));
 o.add(extrude(ellipse(.14,-.16,.165,.118),mat('#1c72a4',.16,.22),.09,.018,.13));return o
}
function ux(){
 const o=new THREE.Group();
 // Standalone dimensional lettering instead of a generic square app icon.
 const word=glyph('UX/UI','#426a45',1.45,.17,.025);word.scale.multiplyScalar(1.14);o.add(word);return o
}
const factories={figma,tilda,ps:()=>adobe('ps'),ai:()=>adobe('ai'),pr:()=>adobe('pr'),ae:()=>adobe('ae'),ux,blender};
function makeItem(kind,index){
 const o=new THREE.Group(),model=factories[kind]();o.add(model);
 const b=new THREE.Box3().setFromObject(model),sz=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());model.position.sub(center);model.scale.multiplyScalar(1.5/Math.max(sz.x,sz.y)); // normalize silhouettes before per-viewport scale
 // Recenter after normalization.
 const c=new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());model.position.sub(c);
 const holder=new THREE.Group();holder.add(o);scene.add(holder);
 return {holder,o,kind,index,phase:index*.83,lean:[-.27,.34,-.16,.16,.25,-.28,.19,-.32][index],currentVisible:false}
}
function prepareEnv(){
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=512;const cx=canvas.getContext('2d');
 const grad=cx.createLinearGradient(0,0,0,512);grad.addColorStop(0,'#e1e9ed');grad.addColorStop(.38,'#b1b8c0');grad.addColorStop(.72,'#707a7d');grad.addColorStop(1,'#b4b1a9');cx.fillStyle=grad;cx.fillRect(0,0,1024,512);
 cx.fillStyle='#fffef6';cx.fillRect(92,78,130,220);cx.fillRect(695,42,225,96);cx.fillStyle='#cbe9ff';cx.fillRect(452,130,70,240);
 const tx=new THREE.CanvasTexture(canvas);tx.mapping=THREE.EquirectangularReflectionMapping;tx.colorSpace=THREE.SRGBColorSpace;
 const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(tx).texture;tx.dispose();pm.dispose()
}
function place(){
 const target=wide.matches?stage:mobile;
 if(renderer.domElement.parentElement!==target)target.appendChild(renderer.domElement);
 const width=target.clientWidth,height=target.clientHeight;
 if(width&&height){W=width;H=height;renderer.setSize(W,H,false);camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.updateProjectionMatrix();shadow.scale.set(W,H,1);light.shadow.camera.left=-W/2-160;light.shadow.camera.right=W/2+160;light.shadow.camera.top=H/2+160;light.shadow.camera.bottom=-H/2-160;light.shadow.camera.updateProjectionMatrix()}
}
function layout(item){const i=item.index,row=i%4,left=i<4, desktop=wide.matches;
 if(!desktop){const c=i%4,r=Math.floor(i/4),scale=clamp(Math.min(W/9,H/4.55),31,56);return {x:(c+.5)*W/4,y:(r+.5)*H/2,scale}}
 const col=document.querySelector('.page').getBoundingClientRect(),margin=left?col.left:W-col.right;
 const verticalPad=clamp(H*.145,62,143),usable=Math.max(175,H-2*verticalPad);
 const side=left?-1:1,base=left?margin*.56:W-margin*.56,stagger=[-.12,.11,-.06,.05][row]*margin*side;
 return {x:base+stagger,y:verticalPad+usable*(row/3),scale:clamp(margin*.253,43,83)}
}
function draw(now){raf=0;if(!renderer||disposed)return;const duration=now-entered,keep=selected==='tools',display=wide.matches||keep;
 if(!display){stage.hidden=true;return}stage.hidden=false;
 let live=keep;items.forEach(item=>{
 const {holder,o,index,phase,lean}=item,p=layout(item),delay=(index%4)*56+Math.floor(index/4)*34,t=clamp((duration-delay)/970,0,1),k=calm.matches?1:ease(t);
 const fleeting=!keep&&!calm.matches&&selected!=='initial'&&duration<1800+delay;
 const visible=keep||fleeting;holder.visible=visible;live||=fleeting;
 if(!visible){return}
 const float=calm.matches?0:Math.sin(now*.00145+phase),move=calm.matches?0:Math.sin(now*.00103+phase);
 const travel=wide.matches?(index<4?-1:1)*Math.pow(1-k,2)*(p.scale*1.35):0;
 let factor=keep?1:duration>1050?clamp((1850+delay-duration)/800,0,1):1;
 factor*=Math.max(.001,k);
 holder.position.set(p.x-W/2+travel+(wide.matches?float*5:0),H/2-p.y+(1-k)*p.scale*1.25+(calm.matches?0:move*7),0);
 holder.scale.setScalar(p.scale*factor);
 o.rotation.set(-.12+float*.115+(1-k)*-1.10,lean+move*.12+(1-k)*(index<4?-2.8:2.8),lean*.58+float*.045+(1-k)*.65);
 });
 renderer.render(scene,camera);
 if(live&&!calm.matches&&!document.hidden)raf=requestAnimationFrame(draw);
}
function activate(target,animation=true){
 if(!renderer||disposed)return;selected=target;entered=performance.now()-(animation?0:1800);
 if(raf)cancelAnimationFrame(raf);raf=0;place();draw(performance.now());
}
function fail(){root.classList.add('webgl-unavailable');stage.removeAttribute('data-renderer');if(renderer){renderer.dispose();renderer.domElement.remove()}disposed=true}
async function start(){
 try{
  renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0xffffff,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.98;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();fail()},{once:true});
  stage.dataset.renderer='three-webgl';
  scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,3500);camera.position.set(0,0,1600);camera.lookAt(0,0,0);
  prepareEnv();
  scene.add(new THREE.HemisphereLight('#fcfdff','#838578',1.18));
  light=new THREE.DirectionalLight('#fff5e3',2.0);light.position.set(-285,365,1250);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.25;light.shadow.bias=-.0002;light.shadow.camera.near=10;light.shadow.camera.far=2400;scene.add(light);
  const fill=new THREE.DirectionalLight('#d5e5ff',.85);fill.position.set(550,-180,720);scene.add(fill);
  shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({opacity:.095}));shadow.position.z=-44;shadow.receiveShadow=true;scene.add(shadow);
  font=await new FontLoader().loadAsync(new URL('./assets/3d/helvetiker_bold.typeface.json',import.meta.url).href);
  order.forEach((kind,i)=>items.push(makeItem(kind,i)));
  root.dataset.meshes=String(items.length);root.dataset.triangles=String(items.reduce((sum,z)=>{z.o.traverse(obj=>{if(obj.isMesh)sum+=(obj.geometry.index?.count||obj.geometry.attributes.position.count)/3});return sum},0));
  const initial=root.dataset.panel||'projects';activate(initial==='tools'?'tools':'initial',false);
  window.addEventListener('portfolio-panel',e=>activate(e.detail.target,true));
  window.addEventListener('resize',()=>activate(root.dataset.panel==='tools'?'tools':'initial',false),{passive:true});
  wide.addEventListener('change',()=>activate(root.dataset.panel==='tools'?'tools':'initial',false));
  calm.addEventListener('change',()=>activate(root.dataset.panel==='tools'?'tools':'initial',false));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&selected==='tools')activate('tools',false)});
 }catch(e){console.warn('3D gallery unavailable:',e.message);fail()}
}
start();