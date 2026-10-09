import {courses} from './curriculum.js?v=7';
import {completedIDs,electiveDone,eligible,totals} from './logic.js?v=8';

const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const number=value=>new Intl.NumberFormat('de-AT',{maximumFractionDigits:1}).format(value);
const labels={planned:'Offen',completed:'Erledigt'};
const progressFor=(course,state)=>course.type==='elective'
 ?{status:electiveDone(course,state)>=course.ects?'completed':'planned'}
 :state.progress[course.id]?.status==='completed'?state.progress[course.id]:{...state.progress[course.id],status:'planned'};

function semesters(){
 return [...new Set(courses.map(course=>course.term.order))].sort((a,b)=>a-b)
  .map(order=>({order,items:courses.filter(course=>course.term.order===order)}));
}

function doneEcts(items,state){
 return items.reduce((sum,course)=>sum+(course.type==='elective'
  ?electiveDone(course,state)
  :progressFor(course,state).status==='completed'?course.ects:0),0);
}

function overview(state){
 return `<section class="semester-overview" aria-label="Alle Semester"><div class="semester-overview-head"><h2>Alle Semester</h2><span>Erledigte Lehrveranstaltungen sind grün markiert</span></div><div class="semester-grid">${semesters().map(({order,items})=>{
  const total=items.reduce((sum,course)=>sum+course.ects,0),done=doneEcts(items,state);
  return `<button class="semester-tile" data-term="${order}" aria-label="${esc(items[0].term.title)}, ${number(done)} von ${number(total)} ECTS erledigt. Zur Semesterliste"><span class="semester-tile-head"><strong>${esc(items[0].term.title)}</strong><small>${number(done)} / ${number(total)} ECTS</small></span><span class="semester-track" aria-hidden="true">${items.map(course=>`<span class="semester-segment ${progressFor(course,state).status==='completed'?'is-done':''}" style="--weight:${Math.max(course.ects,0.1)}"></span>`).join('')}</span><span class="semester-course-grid">${items.map(course=>{
   const siblings=items.filter(item=>item.type===course.type&&item.module===course.module);
   const label=course.type==='elective'?'WW':`${course.type.toUpperCase()} ${course.module}${siblings.length>1?' '+(siblings.indexOf(course)+1):''}`;
   return `<span class="semester-course ${progressFor(course,state).status==='completed'?'is-done':''}" title="${esc(course.title)} · ${number(course.ects)} ECTS">${esc(label)}</span>`;
  }).join('')}</span></button>`;
 }).join('')}</div></section>`;
}

export function studyPlan(state,filters){
 const t=totals(state);
 return `<span class="eyebrow">${esc(state.curriculum?.name||'Curriculum 2016')}</span><h1>Dein Studienplan</h1><div class="plan-overview"><div><strong>${number(t.done)} / ${number(t.total)} ECTS</strong><span>${number(Math.max(0,t.total-t.done))} ECTS offen</span></div><progress value="${t.done}" max="${t.total||1}" aria-label="Gesamter Studienfortschritt"></progress></div>${overview(state)}<div class="plan-filters"><input id="search" type="search" placeholder="Lehrveranstaltung oder Modul suchen" aria-label="Lehrveranstaltung suchen" value="${esc(filters.search)}"><select id="status" aria-label="Status"><option value="">Alle Status</option>${Object.entries(labels).map(([key,value])=>`<option value="${key}" ${filters.status===key?'selected':''}>${value}</option>`).join('')}</select><select id="type" aria-label="Lehrform"><option value="">Alle Lehrformen</option>${[...new Set(courses.map(course=>course.type))].map(key=>`<option value="${esc(key)}" ${filters.type===key?'selected':''}>${esc(key.toUpperCase())}</option>`).join('')}</select><select id="prereq" aria-label="Voraussetzungen">${[['','Alle Voraussetzungen'],['none','Keine Voraussetzung'],['steop','Nur StEOP'],['eligible','Jetzt belegbar']].map(([key,value])=>`<option value="${key}" ${filters.prereq===key?'selected':''}>${value}</option>`).join('')}</select></div><div id="course-list">${courseList(state,filters)}</div>`;
}

function planRow(course,state){
 const progress=progressFor(course,state),done=progress.status==='completed',elective=course.type==='elective';
 const subtitle=course.moduleTitle!==course.title.replace(/^(VO|VU|UE|UK|LP|SE|PS)\s+/i,'')?course.moduleTitle:'';
 return `<div class="plan-course ${done?'is-done':''}">${elective?'<span class="plan-check-placeholder" aria-hidden="true"></span>':`<input class="plan-check" type="checkbox" data-complete="${esc(course.id)}" aria-label="${esc(course.title)} als ${done?'offen':'erledigt'} markieren" ${done?'checked':''}>`}<span class="plan-module">${esc(course.module)}</span><div class="plan-course-name"><strong>${esc(course.title)}</strong>${subtitle?`<small>${esc(subtitle)}</small>`:''}</div><span class="plan-ects">${number(course.ects)} <small>ECTS</small></span><button class="plan-details" data-course="${esc(course.id)}" aria-label="${elective?'Wahlfächer verwalten':'Details zu '+esc(course.title)}" title="${elective?'Wahlfächer verwalten':'Details, Note und Notizen'}">Details</button></div>`;
}

export function courseList(state,filters){
 const completed=completedIDs(state);
 const filtered=courses.filter(course=>(course.title+' '+course.moduleTitle+' '+course.module).toLowerCase().includes(filters.search.toLowerCase())
  &&(!filters.status||progressFor(course,state).status===filters.status)
  &&(!filters.type||course.type===filters.type)
  &&(!filters.prereq||(filters.prereq==='none'&&!course.requires.length)
   ||(filters.prereq==='steop'&&course.requires.length===1&&course.requires[0]==='StEOP')
   ||(filters.prereq==='eligible'&&progressFor(course,state).status!=='completed'&&eligible(course,completed))));
 return semesters().map(({order,items})=>{
  const shown=filtered.filter(course=>course.term.order===order);
  if(!shown.length)return '';
  const total=items.reduce((sum,course)=>sum+course.ects,0),done=doneEcts(items,state);
  return `<section class="plan-term" id="term-${order}" aria-label="${esc(items[0].term.title)}"><div class="plan-term-head"><div><h2>${esc(items[0].term.title)}</h2><small>${shown.length}${shown.length===items.length?'':' von '+items.length} Lehrveranstaltungen</small></div><div class="plan-term-progress"><strong>${number(done)} / ${number(total)} ECTS</strong><progress value="${done}" max="${total||1}" aria-label="Fortschritt ${esc(items[0].term.title)}"></progress></div></div><div class="plan-term-body">${shown.map(course=>planRow(course,state)).join('')}</div></section>`;
 }).join('')||'<p class="empty">Keine passenden Lehrveranstaltungen gefunden.</p>';
}

export function mountStudyPlan(app,onToggle,onJump){
 app.querySelector('#course-list').addEventListener('change',event=>{
  const checkbox=event.target.closest('.plan-check');
  if(checkbox)onToggle(checkbox.dataset.complete,checkbox.checked);
 });
 app.querySelector('.semester-grid').addEventListener('click',event=>{
  const tile=event.target.closest('[data-term]');
  if(tile)onJump(tile.dataset.term);
 });
}
