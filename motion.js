(() => {
'use strict';
const q=(s,r=document)=>r.querySelector(s), qa=(s,r=document)=>[...r.querySelectorAll(s)];
qa('[data-ico]').forEach(row=>{const img=document.createElement('img');img.className='toolico';img.alt='';img.setAttribute('aria-hidden','true');img.src='assets/icons/'+row.dataset.ico+'.svg';row.prepend(img)});
let current='';const keys={projects:1,skills:1,tools:1,contacts:1,unet:1};
function show(opts={}){const target=Object.hasOwn(keys,location.hash.slice(1))?location.hash.slice(1):'projects';if(target===current)return;const old=current;current=target;document.documentElement.dataset.panel=target;if(target==='projects'&&old)window.portfolioCatalogue?.reset();else if(target==='unet'&&!window.portfolioCatalogue?.selected())window.portfolioCatalogue?.select('unet');document.body.classList.toggle('case-state',target==='unet');qa('.panel').forEach(p=>{p.hidden=p.id!==target;p.classList.remove('enter');if(p.id===target&&old)p.classList.add('enter')});qa('[data-tab]').forEach(a=>{if(a.dataset.tab===(target==='unet'?'projects':target))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});document.documentElement.dataset.panel=target;if(old){if(scrollY>q('.nav').offsetTop||target==='unet'||old==='unet')window.scrollTo(0,0);if(opts.focus)q('#content').focus({preventScroll:true});window.dispatchEvent(new CustomEvent('portfolio-panel',{detail:{target,old}}))}}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;const id=a.hash.slice(1);if(!Object.hasOwn(keys,id))return;e.preventDefault();if(id!==current){history.pushState(null,'','#'+id);show({focus:e.detail===0})}else if(id==='projects'){window.portfolioCatalogue?.reset();window.scrollTo(0,0)}});
window.addEventListener('popstate',()=>show());window.addEventListener('hashchange',()=>show());
show();
})();
