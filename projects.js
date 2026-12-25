/* One source of truth for the project cards, categories, total, and monitor preview.
   Append real projects to PROJECTS; the folder total and category lists update automatically.
   caseHref can point to an existing local case section, or to a real published case URL. */
(() => {
'use strict';
const CATEGORIES=[{id:'all',label:'Все'},{id:'ux-ui',label:'UX/UI'},{id:'web',label:'Веб-дизайн'},{id:'graphic',label:'Графический дизайн'},{id:'editing',label:'Монтаж'},{id:'motion',label:'Motion'}];
const PROJECTS=[
 {id:'unet',title:'Юнет. Дары Камчатки',role:'Сайт-витрина',year:2026,categories:['ux-ui','web'],tags:['UX/UI','Веб-дизайн','Tilda'],cover:'assets/unet-cover-v5.webp',coverAlt:'Первый экран опубликованной главной Юнета: вулканы, навигация и каталог продукции',coverStyle:'screenshot',coverWidth:1440,coverHeight:900,coverKicker:'Камчатка / Сайт-витрина',coverTitle:'Юнет',screen:'assets/home.webp',caseHref:'#unet'}
];
let selected=null,filter='all',ready=false;
const get=id=>PROJECTS.find(p=>p.id===id)||null;
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a};
const shown=()=>filter==='all'?PROJECTS:PROJECTS.filter(p=>(p.categories||[p.category]).includes(filter));
function renderCards(){
 const holder=q('#projectList');if(!holder)return;
 holder.replaceChildren();const visible=shown();
 visible.forEach(p=>{
  const card=el('article','project-card');
  const title=el('a','work-caption');title.href=p.caseHref;title.dataset.openProject=p.id;
  const titleCopy=el('span');titleCopy.append(el('strong','',p.title),el('small','',p.role+', '+p.year));const arrow=el('i','detail-arrow','↗');arrow.setAttribute('aria-hidden','true');title.append(titleCopy,arrow);
  const tags=el('p','tags');p.tags.forEach(t=>tags.append(el('span','',t)));
  const screenshot=p.coverStyle==='screenshot',shell=el('div','cover-wrap'+(screenshot?' screenshot-wrap':''));
  const select=el('a','cover project-open-cover'+(screenshot?' project-screenshot':''));select.href=p.caseHref;select.dataset.openProject=p.id;select.setAttribute('aria-label','Открыть кейс '+p.title);
  const im=el('img');im.src=p.cover;im.alt=p.coverAlt;im.width=p.coverWidth||1536;im.height=p.coverHeight||1024;select.append(im);
  if(!screenshot){const wash=el('span','cover-wash'),copy=el('span','cover-copy'),bold=el('b','',p.coverTitle||p.title);bold.append(el('span','','.'));copy.append(el('small','',p.coverKicker||p.role),bold);select.append(wash,copy)}
  const open=el('a','cover-link','Открыть кейс ↗');open.href=p.caseHref;open.dataset.openProject=p.id;open.setAttribute('aria-label','Открыть кейс '+p.title);shell.append(select,open);
  const actions=el('div','project-card-actions');const preview=el('button','project-preview-action',selected===p.id?'На мониторе ✓':'Показать на мониторе');preview.type='button';preview.dataset.previewProject=p.id;preview.setAttribute('aria-label','Показать '+p.title+' на мониторе без открытия кейса');preview.setAttribute('aria-pressed',String(selected===p.id));actions.append(preview);card.append(title,tags,shell,actions);holder.append(card);
 });
 if(!visible.length){const empty=el('div','project-empty');const title=el('strong','','Пока нет проектов');const desc=el('p','','В этой категории ещё нет опубликованных работ.');const back=el('button','project-empty-back','Показать все проекты');back.type='button';back.dataset.filterProject='all';empty.append(title,desc,back);holder.append(empty)}
}
function mount(){
 const holder=q('#projectList'),controls=q('#projectFilter');if(!holder||!controls)return;
 controls.replaceChildren();CATEGORIES.forEach(c=>{const b=el('button','project-filter-button',c.label);b.type='button';b.dataset.filterProject=c.id;b.setAttribute('aria-pressed',String(c.id===filter));controls.append(b)});
 controls.hidden=false;
 controls.addEventListener('click',e=>{const b=e.target.closest('[data-filter-project]');if(b)setFilter(b.dataset.filterProject)});
 holder.addEventListener('click',e=>{
  const button=e.target.closest('[data-preview-project]'),link=e.target.closest('[data-open-project]'),filterButton=e.target.closest('[data-filter-project]');
  if(filterButton){setFilter(filterButton.dataset.filterProject);return}
  if(button){choose(button.dataset.previewProject);return}
  if(link)choose(link.dataset.openProject);
 });
 const bar=q('#previewStatus');if(bar){bar.hidden=false;q('#resetPreview').addEventListener('click',()=>choose(null))}
 PROJECTS.forEach((project,index)=>{
  const next=PROJECTS[(index+1)%PROJECTS.length];
  if(next===project||!project.caseHref.startsWith('#'))return;
  const actions=q(project.caseHref+' .case-actions');
  if(!actions)return;
  const link=el('a','under','Следующий кейс →');
  link.href=next.caseHref;
  actions.append(link);
 });
 ready=true;renderCards();refresh()
}
function refresh(){
 if(!ready)return;
 qa('[data-preview-project]').forEach(x=>{const on=x.dataset.previewProject===selected;x.setAttribute('aria-pressed',String(on));x.textContent=on?'На мониторе ✓':'Показать на мониторе'});
 qa('#projectFilter [data-filter-project]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.filterProject===filter)));
 const p=get(selected);q('#previewLabel').textContent=p?'На мониторе: '+p.title:'На мониторе: «Змейка»';
 q('#resetPreview').hidden=!p;
 document.documentElement.dataset.selectedProject=p?.id||'';
 document.documentElement.dataset.projectTotal=String(PROJECTS.length).padStart(2,'0');
 document.documentElement.dataset.projectFilter=filter;
 document.documentElement.dataset.visibleProjects=String(shown().length);
}
function choose(id){
 if(id!==null&&!get(id))return;
 selected=id;refresh();window.dispatchEvent(new CustomEvent('portfolio-project',{detail:{project:get(selected),total:PROJECTS.length}}))
}
function setFilter(id){
 if(!CATEGORIES.some(c=>c.id===id)||id===filter)return;
 filter=id;renderCards();if(selected&&!shown().some(p=>p.id===selected))choose(null);else refresh()
}
window.portfolioCatalogue={projects:PROJECTS,categories:CATEGORIES,selected:()=>get(selected),count:()=>PROJECTS.length,select:choose,reset:()=>choose(null),filter:()=>filter,setFilter};
mount();
})();