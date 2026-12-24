/* One source of truth for the project cards, total and preview screen.
   To add a real project, append another entry; the folder total and monitor update automatically.
   caseHref can point to an existing local case section, or to a real published case URL. */
(() => {
'use strict';
const PROJECTS=[
 {id:'unet',title:'Юнет. Дары Камчатки',role:'Сайт-витрина',year:2026,tags:['UX/UI','веб-дизайн','Tilda'],cover:'assets/drinks.webp',coverAlt:'Бутылки напитков Юнета на камчатском мху',coverKicker:'Камчатка / Сайт-витрина',coverTitle:'Юнет',screen:'assets/home.webp',caseHref:'#unet'}
];
let selected=null,ready=false;
const get=id=>PROJECTS.find(p=>p.id===id)||null;
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a};
function mount(){
 const holder=q('#projectList');if(!holder)return;
 holder.replaceChildren();
 PROJECTS.forEach((p)=>{
  const card=el('article','project-card');
  const title=el('a','work-caption');title.href=p.caseHref;title.dataset.openProject=p.id;
  const titleCopy=el('span');titleCopy.append(el('strong','',p.title),el('small','',p.role+', '+p.year));const arrow=el('i','detail-arrow','↗');arrow.setAttribute('aria-hidden','true');title.append(titleCopy,arrow);
  const tags=el('p','tags');p.tags.forEach((t,i)=>{if(i)tags.append(' ',el('span','','·'),' ');tags.append(t)});
  const shell=el('div','cover-wrap');
  const select=el('button','cover project-preview');select.type='button';select.dataset.previewProject=p.id;select.setAttribute('aria-label','Показать '+p.title+' на мониторе');select.setAttribute('aria-pressed','false');
  const im=el('img');im.src=p.cover;im.alt=p.coverAlt;im.width=1536;im.height=1024;
  const wash=el('span','cover-wash'),copy=el('span','cover-copy');
  const bold=el('b','',p.coverTitle);bold.append(el('span','','.'));copy.append(el('small','',p.coverKicker),bold);
  select.append(im,wash,copy);
  const open=el('a','cover-link','Открыть кейс ↗');open.href=p.caseHref;open.dataset.openProject=p.id;open.setAttribute('aria-label','Открыть кейс '+p.title);shell.append(select,open);
  card.append(title,tags,shell);holder.append(card);
 });
 const bar=q('#previewStatus');if(bar){bar.hidden=false;const reset=q('#resetPreview');reset.addEventListener('click',()=>choose(null))}
 holder.addEventListener('click',e=>{
  const button=e.target.closest('[data-preview-project]'),link=e.target.closest('[data-open-project]');
  if(button){choose(button.dataset.previewProject);return}
  if(link)choose(link.dataset.openProject);
 });
 ready=true;refresh()
}
function refresh(){
 if(!ready)return;
 qa('[data-preview-project]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.previewProject===selected)));
 const p=get(selected);q('#previewLabel').textContent=p?'На мониторе: '+p.title:'На мониторе: «Змейка» · выбери проект';
 q('#resetPreview').hidden=!p;
 document.documentElement.dataset.selectedProject=p?.id||'';
 document.documentElement.dataset.projectTotal=String(PROJECTS.length).padStart(2,'0');
}
function choose(id){
 if(id!==null&&!get(id))return;
 selected=id;refresh();window.dispatchEvent(new CustomEvent('portfolio-project',{detail:{project:get(selected),total:PROJECTS.length}}))
}
window.portfolioCatalogue={projects:PROJECTS,selected:()=>get(selected),count:()=>PROJECTS.length,select:choose,reset:()=>choose(null)};
mount();
})();