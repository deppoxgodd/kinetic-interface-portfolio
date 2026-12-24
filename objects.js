import * as THREE from 'three';
import {GLTFLoader} from './assets/3d/GLTFLoader.js';
import {RoomEnvironment} from './assets/3d/RoomEnvironment.js';

const root=document.documentElement;
const desktopStage=document.getElementById('objectStage'),mobileStage=document.getElementById('mobileShowroom');
const wide=matchMedia('(min-width:1060px)'),calm=matchMedia('(prefers-reduced-motion:reduce)');
const groups={
 projects:['project-folder','project-screen'],unet:['project-folder','project-screen'],
 skills:['responsive','visual-v4','montage','motion-v4'],
 tools:['figma','tilda','ps','ai','pr','ae','blender'],
 contacts:['telegram','github']
};
const labels={figma:'Figma',tilda:'Tilda',ps:'Photoshop',ai:'Illustrator',pr:'Premiere Pro',ae:'After Effects',blender:'Blender',responsive:'Адаптивный дизайн','visual-v4':'Визуальный дизайн',montage:'Монтаж','motion-v4':'Motion',telegram:'Telegram',github:'GitHub','project-folder':'Портфолио','project-screen':'Юнет'};
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>1-(1-clamp(t,0,1))**3;
const assets=new Map(),pending=new Map(),loader=new GLTFLoader();
let renderer,scene,camera,shadow,light,W=1,H=1,raf=0,dead=false,active=[],old=[],current='',startTime=0,requestId=0,totalTris=0,targetPanel='projects',resizeWait=0,slowTime=0;
// The monitor is a real, animated canvas texture. No video or external dependency.
const catalogue=()=>window.portfolioCatalogue;
const gameCanvas=document.createElement('canvas');gameCanvas.width=624;gameCanvas.height=400;
const pixel=gameCanvas.getContext('2d',{alpha:false});
let snakeTexture=null,screenMesh=null,folderMesh=null,folderScene=null,digitsPromise=null,numberGroup=null,screenEpoch=0,lastSnake=0,snakeStep=0,foodEaten=0,fallbackTimer=0,seed=1827,snake=[],food=[11,3],direction=[1,0];
const cols=18,rows=11,cell=30,padX=42,padY=43,dirs=[[1,0],[0,1],[-1,0],[0,-1]];
const pointKey=([x,y])=>x+','+y,inside=([x,y])=>x>=0&&x<cols&&y>=0&&y<rows;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function makeFood(){let free=[];const used=new Set(snake.map(pointKey));for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(!used.has(x+','+y))free.push([x,y]);return free[Math.floor(rand()*free.length)]||[0,0]}
function routeToFood(){
 const blocked=new Set(snake.slice(1,-1).map(pointKey)),h=snake[0],queue=[{p:h,first:null}],seen=new Set([pointKey(h)]);
 for(let i=0;i<queue.length;i++){const {p,first}=queue[i];if(pointKey(p)===pointKey(food)&&first)return first;
  for(const d of dirs){const n=[p[0]+d[0],p[1]+d[1]],k=pointKey(n);if(!inside(n)||blocked.has(k)||seen.has(k))continue;seen.add(k);queue.push({p:n,first:first||n})}
 }return null
}
function escapeMove(){
 const blocked=new Set(snake.slice(1,-1).map(pointKey)),h=snake[0];let best=null,score=-1;
 for(const d of dirs){const n=[h[0]+d[0],h[1]+d[1]],k=pointKey(n);if(!inside(n)||blocked.has(k))continue;
  const seen=new Set([k]),queue=[n];for(let i=0;i<queue.length;i++){const p=queue[i];for(const d2 of dirs){const q=[p[0]+d2[0],p[1]+d2[1]],z=pointKey(q);if(!inside(q)||blocked.has(z)||seen.has(z))continue;seen.add(z);queue.push(q)}}
  if(seen.size>score){best=n;score=seen.size}
 }return best
}
function snakePaint(){
 if(!pixel)return;pixel.imageSmoothingEnabled=false;pixel.fillStyle='#10231d';pixel.fillRect(0,0,624,400);
 pixel.fillStyle='#142d24';pixel.fillRect(padX,padY,cols*cell,rows*cell);
 pixel.fillStyle='#244536';
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){pixel.fillRect(padX+i*cell,padY+j*cell,1,1)}
 pixel.font='bold 21px monospace';pixel.textBaseline='top';pixel.fillStyle='#acce95';pixel.fillText('SNAKE',padX,12);pixel.textAlign='right';pixel.fillText(String(foodEaten).padStart(3,'0'),624-padX,12);pixel.textAlign='left';
 pixel.fillStyle='#f0a768';pixel.fillRect(padX+food[0]*cell+4,padY+food[1]*cell+6,22,20);pixel.fillStyle='#a5d97b';pixel.fillRect(padX+food[0]*cell+16,padY+food[1]*cell+1,7,5);
 for(let i=snake.length-1;i>=0;i--){const [x,y]=snake[i];pixel.fillStyle=i===0?'#dcefa6':i<3?'#a7d975':'#61a857';pixel.fillRect(padX+x*cell+1,padY+y*cell+1,28,28)}
 const [hx,hy]=snake[0];pixel.fillStyle='#17321e';const ex=padX+hx*cell+(direction[0]>0?21:direction[0]<0?4:8),ey=padY+hy*cell+(direction[1]>0?21:direction[1]<0?4:8);
 pixel.fillRect(ex,ey,4,4);if(snakeTexture)snakeTexture.needsUpdate=true;
 root.dataset.snakeFrame=String(snakeStep);root.dataset.snakeScore=String(foodEaten);root.dataset.snakeLength=String(snake.length);
}
function initSnake(){snake=[[8,6],[7,6],[6,6],[6,7],[5,7],[4,7],[4,8],[3,8]];food=[11,3];direction=[1,0]}
function snakeTick(now){
 if(calm.matches||document.hidden||catalogue()?.selected()||now-lastSnake<145)return;
 lastSnake=now;snakeStep++;
 const next=routeToFood()||escapeMove();if(!next){initSnake();food=makeFood();foodEaten=0;snakePaint();return}
 direction=[next[0]-snake[0][0],next[1]-snake[0][1]];
 snake.unshift(next);
 if(pointKey(next)===pointKey(food)){foodEaten++;food=makeFood()}else snake.pop();
 if(snake.length>60){initSnake();food=makeFood()}
 snakePaint()
}
function resetSnake(){snakeStep=0;foodEaten=0;seed=1827;lastSnake=0;initSnake();snakePaint()}
resetSnake();

function snakeMap(){if(!snakeTexture){snakeTexture=new THREE.CanvasTexture(gameCanvas);snakeTexture.colorSpace=THREE.SRGBColorSpace;snakeTexture.flipY=false;snakeTexture.generateMipmaps=true;snakeTexture.minFilter=THREE.LinearMipmapLinearFilter;snakeTexture.magFilter=THREE.NearestFilter}return snakeTexture}
let textures=new Map();
function projectTexture(url){
 if(!textures.has(url))textures.set(url,new THREE.TextureLoader().loadAsync(new URL(url,document.baseURI).href).then(t=>{t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.anisotropy=4;return t}));
 return textures.get(url);
}
function setScreenTexture(map){if(!screenMesh)return;screenMesh.material.map=map;screenMesh.material.needsUpdate=true;if(calm.matches&&renderer&&!dead&&!raf)draw(performance.now())}
async function syncProjectMonitor(){
 const id=++screenEpoch,p=catalogue()?.selected();
 if(!p){resetSnake();root.dataset.monitorMode='snake';root.dataset.monitorScreen='';setScreenTexture(snakeMap());return}
 // Keep the last complete screen visible during decode, then switch without a blank frame.
 try{const map=await projectTexture(p.screen);if(id!==screenEpoch||catalogue()?.selected()?.id!==p.id)return;setScreenTexture(map);root.dataset.monitorMode='project';root.dataset.monitorScreen=p.screen}catch(e){if(id===screenEpoch){setScreenTexture(snakeMap());root.dataset.monitorMode='snake';root.dataset.monitorScreen=''}}
}
async function syncProjectTotal(){
 if(!folderMesh||!folderScene)return;
 const total=String(catalogue()?.count()??0).padStart(2,'0');root.dataset.folderCount=total;
 if(total==='01'){folderMesh.visible=true;if(numberGroup)numberGroup.visible=false;delete root.dataset.dynamicFolderMesh;return}
 // The exact current 01 stays untouched. For any other count, use real Blender-authored
 // glyph mesh assets, with the original material and original anchor, instead of a static texture.
 const template=folderMesh;
 if(!digitsPromise)digitsPromise=loader.loadAsync(new URL('./assets/models/project-digits.glb',import.meta.url).href);
 try{const atlas=await digitsPromise;if(String(catalogue()?.count()??0).padStart(2,'0')!==total)return;
 if(numberGroup)numberGroup.removeFromParent();numberGroup=new THREE.Group();
 const digits=[...total].map(ch=>{let src=null;atlas.scene.traverse(o=>{if(o.isMesh&&o.name==='digit-'+ch)src=o});if(!src)throw Error('Missing digit '+ch);const m=new THREE.Mesh(src.geometry,template.material);m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,sz=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());return {m,sz,center}});
 const gap=.055,whole=digits.reduce((v,d)=>v+d.sz.x,0)+gap*(digits.length-1);
 let x=-whole/2;
 for(const {m,sz,center} of digits){m.position.set(x+sz.x/2-center.x,-center.y,-center.z);m.castShadow=true;m.receiveShadow=true;numberGroup.add(m);x+=sz.x+gap}
 template.geometry.computeBoundingBox();const orig=template.geometry.boundingBox,origWidth=orig.max.x-orig.min.x;
 numberGroup.position.copy(template.position);numberGroup.scale.setScalar(Math.min(1,Math.max(origWidth*.99,.88)/whole));folderScene.add(numberGroup);template.visible=false;root.dataset.dynamicFolderMesh=total;if(calm.matches&&renderer&&!dead&&!raf)draw(performance.now());
 }catch(e){console.warn('Project counter mesh:',e.message)}
}
window.addEventListener('portfolio-project',()=>{if(dead){fallbackPanel(root.dataset.panel||'projects');return}syncProjectTotal();syncProjectMonitor()});

function makeShadowTexture(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,1,32,32,31);g.addColorStop(0,'rgba(61,70,53,.13)');g.addColorStop(.45,'rgba(61,70,53,.065)');g.addColorStop(1,'rgba(61,70,53,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex}
let soft;
function modelFor(key){
 if(assets.has(key))return Promise.resolve(assets.get(key));
 if(pending.has(key))return pending.get(key);
 const promise=loader.loadAsync(new URL('./assets/models/'+key+'.glb',import.meta.url).href).then(g=>{
  const model=g.scene,body=new THREE.Group(),holder=new THREE.Group();
  model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;const m=o.material;if(m){const metal=m.metalness||0;m.envMapIntensity=metal>.32?.53:.23;if(m.roughness<.30)m.roughness=.30;if(m.isMeshPhysicalMaterial){m.clearcoat=metal>.32?Math.min(m.clearcoat,.25):Math.min(m.clearcoat,.09);m.clearcoatRoughness=.38;m.specularIntensity=metal>.32?.8:.26}if(m.name==='UNET screenshot'&&m.map){o.material=new THREE.MeshBasicMaterial({map:m.map,toneMapped:false})}}totalTris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});
  const bounds=new THREE.Box3().setFromObject(model),sz=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3()),norm=1.6/Math.max(sz.x,sz.y);
  model.scale.multiplyScalar(norm);model.position.sub(center.multiplyScalar(norm));
    if(key==='project-screen'){model.traverse(o=>{if(o.isMesh&&o.name.replaceAll('_',' ').startsWith('Actual UNET screenshot'))screenMesh=o});if(screenMesh){screenMesh.material=new THREE.MeshBasicMaterial({map:snakeMap(),toneMapped:false});syncProjectMonitor()}}
  if(key==='project-folder'){model.traverse(o=>{if(o.isMesh&&o.name.replaceAll('_',' ').startsWith('Project number'))folderMesh=o});folderScene=model;syncProjectTotal()}
  body.add(model);holder.add(body);holder.visible=false;scene.add(holder);
  const localShadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:soft,transparent:true,opacity:.75,depthWrite:false,alphaTest:.001}));localShadow.position.z=-57;localShadow.visible=false;scene.add(localShadow);
  const item={key,label:labels[key],holder,body,shadow:localShadow,phase:[...key].reduce((x,y)=>x+y.charCodeAt(0),0)*.087,tilt:(key==='project-screen'?.16:key==='responsive'?.13:.22)};
  assets.set(key,item);root.dataset.meshes=String(assets.size);root.dataset.triangles=String(Math.round(totalTris));return item
 }).catch(e=>{pending.delete(key);throw e});
 pending.set(key,promise);return promise;
}
function stageSize(count){
 const target=wide.matches?desktopStage:mobileStage;
 if(renderer.domElement.parentElement!==target)target.appendChild(renderer.domElement);
 const height=wide.matches?null:count>=6?'clamp(150px,43vw,216px)':count>=4?'clamp(142px,38vw,180px)':'clamp(100px,28vw,150px)';
 if(height)mobileStage.style.setProperty('--showroom-height',height);
 const w=target.clientWidth,h=target.clientHeight;
 if(w&&h){W=w;H=h;renderer.setSize(W,H,false);camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.updateProjectionMatrix();shadow.scale.set(W,H,1);light.shadow.camera.left=-W/2-110;light.shadow.camera.right=W/2+110;light.shadow.camera.top=H/2+110;light.shadow.camera.bottom=-H/2-110;light.shadow.camera.updateProjectionMatrix()}
}
function layout(index,count,key){
 if(!wide.matches){
  const maxCols=count<=2?count:count===4?2:count===5?3:4,cols=Math.min(maxCols,count),rows=Math.ceil(count/cols),row=Math.floor(index/cols),col=index%cols,rowCount=Math.min(cols,count-row*cols);
  const cellW=W/maxCols,cellH=H/rows,scale=clamp(Math.min(cellW/2.0,cellH/1.94),31,count<=2?67:54);
  return {x:(W-rowCount*cellW)/2+(col+.5)*cellW,y:cellH*(row+.49),scale,side:index%2===0?-1:1,rot:index%2===0?-.16:.18}
 }
 const box=document.querySelector('.page').getBoundingClientRect(),l=Math.ceil(count/2),r=count-l,side=index<l?-1:1,rank=index<l?index:index-l,n=index<l?l:r;
 const margin=side<0?box.left:W-box.right,center=side<0?margin*.53:W-margin*.53;
 const baseY=n===1?H*.44:null,area=clamp(H*.69,320,650),top=H*.49-area/2;
 const y=n===1?baseY:n===2?H*.49+(rank-.5)*Math.min(260,H*.34):top+area*(rank/(n-1));
 const scale=clamp(margin*(count<=2?.38:count<=5?.31:.265),44,count<=2?125:count<=5?103:88);
 const zig=n>1?([-.10,.105,-.07,.05][rank%4])*margin*side:0;
 return{x:center+zig,y:clamp(y,scale*.88+24,H-scale*.88-22),scale,side,rot:side*.16+([-.08,.09,.04,-.04][rank%4])};
}
function syncVisible(item,entry,mode,t,now){
 const p=layout(entry.index,entry.count,item.key),final=mode==='stable',f=calm.matches?1:final?1:ease(t);
 const f2=calm.matches?0:final?1:mode==='in'?f:1-f;
 let progress=mode==='out'?1-f:mode==='in'?f:1;
 if(calm.matches&&mode==='out')progress=0;
 const show=progress>.005;item.holder.visible=show;item.shadow.visible=show;if(!show)return;
 const time=calm.matches?0:now*.00115+item.phase,osc=calm.matches?0:Math.sin(time),float=calm.matches?0:Math.sin(time*.82+item.phase);
 const xtravel=wide.matches?(mode==='in'?1-f:mode==='out'?f:0)*p.side*p.scale*.78:0;
 const ytravel=wide.matches?(mode==='in'?(1-f)*p.scale*1.03:mode==='out'?-f*p.scale*.68:0):(mode==='in'?(1-f)*H*.19:mode==='out'?-f*H*.20:0);
 const s=mode==='in'?mix(.36,1,progress):mode==='out'?mix(.30,1,progress):1;
 item.holder.position.set(p.x-W/2+xtravel+(wide.matches?osc*4:0),H/2-p.y-ytravel+float*(wide.matches?5:3),0);
 item.holder.scale.setScalar(Math.max(.001,p.scale*s*(mode==='out'?progress:1)));
 const spin=mode==='in'?(1-f)*p.side*2.15:mode==='out'?f*p.side*1.55:0;
 item.body.rotation.set(-.16+osc*.10+(mode==='in'?(1-f)*-.75:mode==='out'?f*.62:0),p.rot+float*.16+spin,p.rot*.46+osc*.045);
 item.shadow.position.set(item.holder.position.x+p.scale*.10,item.holder.position.y-p.scale*.14,-64);item.shadow.scale.set(p.scale*2.55*s,p.scale*2.15*s,1);item.shadow.material.opacity=.50*progress;
}
function draw(now){raf=0;if(!renderer||dead)return;
 const progress=calm.matches?1:clamp((now-startTime)/920,0,1);
 const incomingSet=new Set(active.map(a=>a.item)),oldSet=new Set(old.map(a=>a.item));
 for(const item of assets.values())if(!incomingSet.has(item)&&!oldSet.has(item)){item.holder.visible=false;item.shadow.visible=false}
 old.forEach((v)=>{if(!incomingSet.has(v.item))syncVisible(v.item,v,'out',progress,now)});
 active.forEach((v)=>syncVisible(v.item,v,progress<1&&!oldSet.has(v.item)?'in':'stable',progress,now));
 if(progress>=1){for(const v of old)if(!incomingSet.has(v.item)){v.item.holder.visible=false;v.item.shadow.visible=false}old=[]}
 if(active.some(v=>v.item.key==='project-screen')||old.some(v=>v.item.key==='project-screen'))snakeTick(now);renderer.render(scene,camera);
 root.dataset.activeModels=active.map(v=>v.item.key).join(',');root.dataset.outgoingModels=old.map(v=>v.item.key).join(',');
 if(!calm.matches&&!document.hidden)raf=requestAnimationFrame(draw);
}
async function setPanel(panel,animate=true){
 if(!renderer||dead)return;targetPanel=panel;const id=++requestId;
 const keys=groups[panel]||groups.projects,identity=keys.join('|');
 if(identity===current){stageSize(keys.length);if(!raf)draw(performance.now());return}
 const items=await Promise.all(keys.map(modelFor)).catch(()=>null);
 if(!items){if(!active.length)fail();return}if(id!==requestId||dead)return;
 old=animate?active:[];active=items.map((item,index)=>({item,index,count:items.length}));current=identity;stageSize(items.length);startTime=performance.now()-(animate?0:1000);
 if(raf)cancelAnimationFrame(raf);raf=0;draw(performance.now());
}
function fallbackPanel(panel){
 const key=panel==='unet'?'projects':panel in groups?panel:'projects';
 clearInterval(fallbackTimer);fallbackTimer=0;
 if(key==='projects'){
  const wrap=document.createElement('div');wrap.className='fallback-project-scene';wrap.setAttribute('aria-hidden','true');
  const folder=document.createElement('div');folder.className='fallback-folder';const n=document.createElement('b');n.textContent=String(catalogue()?.count()??0).padStart(2,'0');root.dataset.folderCount=n.textContent;folder.append(n);
  const mon=document.createElement('div');mon.className='fallback-monitor';
  const p=catalogue()?.selected();
  if(p){const img=new Image();img.src=p.screen;img.alt='';mon.append(img);root.dataset.monitorMode='project';root.dataset.monitorScreen=p.screen}
  else{resetSnake();mon.append(gameCanvas);root.dataset.monitorMode='snake';root.dataset.monitorScreen='';fallbackTimer=setInterval(()=>snakeTick(performance.now()),110)}
  wrap.append(folder,mon);mobileStage.style.setProperty('--showroom-height','118px');mobileStage.replaceChildren(wrap);return;
 }
 const i=new Image();i.alt='';i.setAttribute('aria-hidden','true');i.src=new URL('./assets/models/fallback-'+key+(key==='skills'?'-v4':'')+'.webp',import.meta.url).href;i.className='static-models';mobileStage.style.setProperty('--showroom-height',key==='tools'||key==='skills'?'180px':'118px');mobileStage.replaceChildren(i)
}

function fail(){if(dead)return;dead=true;root.classList.add('webgl-unavailable');desktopStage.removeAttribute('data-renderer');if(raf)cancelAnimationFrame(raf);raf=0;if(renderer){renderer.dispose();renderer.domElement.remove()}fallbackPanel(root.dataset.panel||'projects');window.addEventListener('portfolio-panel',e=>fallbackPanel(e.detail.target))}
async function start(){
 try{
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setClearColor(0xffffff,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=.96;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();fail()},{once:true});
 desktopStage.dataset.renderer='blender-gltf-webgl';scene=new THREE.Scene();camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,3500);camera.position.set(0,0,1600);camera.lookAt(0,0,0);
 const pm=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pm.fromScene(room,.025).texture;room.dispose();pm.dispose();
 soft=makeShadowTexture();
 scene.add(new THREE.HemisphereLight('#fcfdff','#9ba3a0',.85));
 light=new THREE.DirectionalLight('#fff5e3',1.68);light.position.set(-285,365,1250);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.normalBias=.28;light.shadow.bias=-.00015;light.shadow.camera.near=10;light.shadow.camera.far=2400;scene.add(light);
 const fill=new THREE.DirectionalLight('#d7e7ff',.68);fill.position.set(500,-240,860);scene.add(fill);
 shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({opacity:.08}));shadow.position.z=-67;shadow.receiveShadow=true;scene.add(shadow);
 window.addEventListener('portfolio-panel',e=>setPanel(e.detail.target,true));
 const refresh=()=>{clearTimeout(resizeWait);resizeWait=setTimeout(()=>{if(active.length){stageSize(active.length);if(raf)cancelAnimationFrame(raf);draw(performance.now())}},100)};
 wide.addEventListener('change',refresh);window.addEventListener('resize',refresh,{passive:true});
 calm.addEventListener('change',()=>{if(raf)cancelAnimationFrame(raf);raf=0;startTime=performance.now()-1000;draw(performance.now())});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!raf&&!dead)draw(performance.now())});
 await setPanel(root.dataset.panel||'projects',true);
 // Warm only the other groups after the initial view is painted; one continuous canvas.
 const warm=()=>Object.keys(labels).filter(k=>!assets.has(k)).reduce((p,k)=>p.then(()=>modelFor(k).catch(()=>null)),Promise.resolve());
 if('requestIdleCallback' in window)requestIdleCallback(warm,{timeout:1600});else setTimeout(warm,100);
 }catch(e){console.warn('Blender gallery unavailable:',e.message);fail()}
}
start();