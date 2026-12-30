import type {Progress} from './progress';

export type NoteConflict={id:string;local:string;remote:string};

export function reconcile(local:Progress,remote:Progress,base?:Progress){
 const merged:Progress={...remote,read:{...remote.read},notes:{...remote.notes},
  answers:{...remote.answers},materials:{...remote.materials},pendingErrors:{...remote.pendingErrors},
  reviews:{...remote.reviews},positions:{...remote.positions}};
 const conflicts:NoteConflict[]=[];
 function combine<T>(target:Record<string,T>,left:Record<string,T>,right:Record<string,T>,old?:Record<string,T>){
  for(const id of new Set([...Object.keys(left),...Object.keys(right),...Object.keys(old??{})])){
   if(old&&JSON.stringify(left[id])===JSON.stringify(old[id]))continue;
   if(left[id]!==undefined)target[id]=left[id];
   else if(old)delete target[id];
  }
 }
 merged.simulado={...remote.simulado};
 combine(merged.simulado,local.simulado??{},remote.simulado??{},base?.simulado);
 combine(merged.read,local.read,remote.read,base?.read);
 combine(merged.answers,local.answers,remote.answers,base?.answers);
 combine(merged.materials,local.materials,remote.materials,base?.materials);
 combine(merged.pendingErrors!,local.pendingErrors??{},remote.pendingErrors??{},base?.pendingErrors);
 combine(merged.reviews!,local.reviews??{},remote.reviews??{},base?.reviews);
 combine(merged.positions!,local.positions??{},remote.positions??{},base?.positions);
 if(local.lastLesson!==base?.lastLesson)merged.lastLesson=local.lastLesson;
 for(const id of new Set([...Object.keys(local.notes),...Object.keys(remote.notes),...Object.keys(base?.notes??{})])){
  const left=local.notes[id]??'',right=remote.notes[id]??'',original=base?.notes[id]??'';
  if(left===right||left===original)continue;
  if(right!==original)conflicts.push({id,local:left,remote:right});
  else merged.notes[id]=left;
 }
 return {merged,conflicts};
}
