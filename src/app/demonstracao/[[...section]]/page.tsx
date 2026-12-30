import {Portal} from '@/components/portal';
import {groqConfigured} from '@/lib/groq';
import {iaVisitanteDisponivel} from '@/lib/server/ia-visitante';
import {demoIdentity} from '@/lib/identity';
import { getSection, type SectionParams } from '@/app/section-metadata';

export async function generateMetadata({ params }: SectionParams) {
  const { title } = await getSection(params);
  return { title: title + ' — Demonstração' };
}

export default async function Demo({params,searchParams}:{params:Promise<{section?:string[]}>;searchParams:Promise<{aula?:string}>}){const {id}=await getSection(params);const {aula}=await searchParams;return <Portal section={id} user={demoIdentity} initialLesson={aula} iaDisponivel={groqConfigured()} visitanteIa={iaVisitanteDisponivel()}/>;}
