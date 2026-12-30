import {lessons,questions,cards} from '@/lib/content';
export const dynamic='force-static';
export function GET(){
 return Response.json({lessons:lessons.map(({id,subject,title,text})=>({id,subject,title,text})),questions,cards});
}
