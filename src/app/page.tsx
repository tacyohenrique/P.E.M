import {redirect} from 'next/navigation';
import {Login} from '@/components/login';
import {configured,getIdentity} from '@/lib/server/session';
import {admin} from '@/lib/server/security';
import {turmaConfigured} from '@/lib/server/turma';
export const metadata={title:"Entrar"};
export default async function Page({searchParams}:{searchParams:Promise<{area?:string}>}){
 const area=(await searchParams).area==='admin'?'admin':'student';
 if(await admin())redirect('/admin');
 // Quem já entrou como aluno vai direto para o portal, a não ser que esteja pedindo a administração.
 if(area==='student'){const user=await getIdentity();if(user&&user.role!=='admin')redirect('/estudar');}
 return <Login turma={turmaConfigured()} pessoal={configured()} initialArea={area}/>;
}
