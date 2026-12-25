// Keep the V3 presentation styles and anchor navigation local to the case.
(()=>{
 const panel=document.getElementById('unet');
 const host=document.getElementById('unet-defense');
 const root=host.attachShadow({mode:'open'});
 function update(){
  if(panel.hidden){root.querySelector('video')?.pause();return}
  if(root.childElementCount)return;
  root.append(document.getElementById('defense-template').content.cloneNode(true));
  root.querySelectorAll('a[href^="#"]').forEach(link=>link.onclick=e=>{
   e.preventDefault();
   root.querySelector(link.hash)?.scrollIntoView({block:'start'});
  });

const v=root.querySelector('video'),b=root.querySelector('button');
b.onclick=()=>{if(v.paused){v.muted=false;v.play();v.scrollIntoView({block:'center'})}else v.pause()};
v.onplay=()=>b.textContent='Ⅱ　Пауза';v.onpause=()=>b.textContent='▶︎　Продолжить';v.onended=()=>b.textContent='▶︎　Смотреть ещё раз';

 }
 new MutationObserver(update).observe(panel,{attributes:true,attributeFilter:['hidden']});
 update();
})();
