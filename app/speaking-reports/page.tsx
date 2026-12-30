import {requireChatGPTUser} from '@/app/chatgpt-auth';
import {isTeacherUser} from '@/lib/server';
import Reports from './reports';
import './reports.css';
export const dynamic='force-dynamic';
export const metadata={title:'Speaking reports · English Room',robots:{index:false,follow:false}};
export default async function TeacherReports(){
 const user=await requireChatGPTUser('/speaking-reports');
 if(!isTeacherUser(user))return <main className="voice-inbox" lang="ru"><article><h1>Только для преподавателя</h1><p>Войдите с учётной записью преподавателя English Room.</p><a href="/login?return_to=%2Fspeaking-reports">Сменить аккаунт</a><a href="/">К урокам</a></article></main>;
 return <Reports/>;
}
