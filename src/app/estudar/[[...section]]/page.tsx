import {Portal} from '@/components/portal';
import {groqConfigured} from '@/lib/groq';
import {getIdentity} from '@/lib/server/session';
import {redirect} from 'next/navigation';
import { getSection, type SectionParams } from '@/app/section-metadata';

export async function generateMetadata({ params }: SectionParams) {
  const { title } = await getSection(params);
  return { title: title };
}

export default async function Study({params,searchParams}:{params:Promise<{section?:string[]}>;searchParams:Promise<{aula?:string}>}){const user=await getIdentity();if(!user)redirect('/');if(user.role==='admin')redirect('/admin');const {id}=await getSection(params);const {aula}=await searchParams;return <Portal section={id} user={user} initialLesson={aula} iaDisponivel={groqConfigured()}/>;}
