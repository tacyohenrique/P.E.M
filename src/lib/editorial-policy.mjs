/** Metadados editoriais públicos. A prova detalhada fica no acervo privado. */
/** @typedef {'link'|'download'|'tutor'} EditorialUse */
/** @typedef {{approved:boolean,evidence:string|null}} Permission */
/** @typedef {{id:string,folder:string,title:string,kind:string,pedagogicalReviewed:boolean,permissions:Record<EditorialUse,Permission>,href?:string}} EditorialResource */
/** @param {EditorialResource|undefined} source @param {EditorialUse} use */
export function allowsEditorialUse(source,use){
 const decision=source?.permissions?.[use];
 return decision?.approved===true&&typeof decision.evidence==='string'&&decision.evidence.trim().length>0
  &&(use!=='tutor'||source?.pedagogicalReviewed===true);
}
/** @param {EditorialResource[]} resources */
export function publicEditorialResources(resources){
 return resources.map(source=>{
  const href=allowsEditorialUse(source,'link')&&typeof source.href==='string'&&
   /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view$/.test(source.href)?source.href:undefined;
  return {id:source.id,folder:source.folder,title:source.title,kind:source.kind,href};
 });
}
