import {areas,electiveDone} from './logic.js?v=8';

export function progressGroups(state,catalog){
 const groups=new Map(Object.entries(areas).map(([key,title])=>[key,{key,title,total:0,done:0,missingEcts:0}]));
 for(const course of catalog){
  const group=groups.get(course.area)||groups.get('unknown');
  group.total+=course.ects;
  group.done+=course.type==='elective'?electiveDone(course,state):state.progress[course.id]?.status==='completed'?course.ects:0;
  if(course.ects===0)group.missingEcts++;
 }
 return [...groups.values()];
}

export function semesterProgress(state,catalog){
 const semesters=new Map();
 for(const course of catalog){
  const {order,title}=course.term;
  if(!semesters.has(order))semesters.set(order,{order,title,total:0,done:0,missingEcts:0});
  const semester=semesters.get(order);
  const done=course.type==='elective'?electiveDone(course,state):state.progress[course.id]?.status==='completed'?course.ects:0;
  semester.total+=course.ects;
  semester.done+=done;
  if(course.ects===0)semester.missingEcts++;
 }
 return [...semesters.values()].sort((a,b)=>a.order-b.order);
}

export function progressStatus({done,total,missingEcts}){
 if(missingEcts)return 'Angaben offen';
 if(!total||!done)return 'Offen';
 if(done>=total)return 'Abgeschlossen';
 return done/total>=0.8?'Fast geschafft':'In Arbeit';
}
