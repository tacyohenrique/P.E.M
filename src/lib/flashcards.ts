export type Review={start:number,due:number,step:number};
export const reviewDay=(now=new Date())=>Date.parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(now))/86400000;
export const cardKey=(card:string[])=>JSON.stringify(card.slice(0,2));
export function schedule(previous:Review|undefined,remembered:boolean,today:number):Review{
 if(!previous||!remembered)return {start:today,due:today+1,step:0};
 if(previous.due>today)return previous;
 const step=Math.min(previous.step+1,2);
 const due=previous.step===2?today+30:Math.max(today+1,previous.start+[1,7,30][step]);
 return {start:previous.start,due,step};
}
export function parseReviews(value:unknown){
 const reviews:Record<string,Review>={};
 if(!value||typeof value!=='object')return reviews;
 for(const [key,item] of Object.entries(value)){
  if(key.length<500&&item&&Number.isSafeInteger(item.start)&&Number.isSafeInteger(item.due)&&[0,1,2].includes(item.step)&&item.due>item.start)
   reviews[key]={start:item.start,due:item.due,step:item.step};
 }
 return reviews;
}
