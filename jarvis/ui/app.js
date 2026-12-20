import { JarvisEngine } from '../core/engine.js';
import { InMemoryAuraAdapter } from '../core/adapter.js';
import { PermissionManager } from '../core/permissions.js';
import { OpenAIJarvisClient } from '../core/openai-client.js';

const sampleTasks=[
 {id:'sample-1',title:'مطالعه درس',date:new Date().toISOString().slice(0,10),time:'18:00',priority:'high',completed:false},
 {id:'sample-2',title:'مرور برنامه هفتگی',date:'2020-01-01',time:'10:00',priority:'normal',completed:false},
 {id:'sample-3',title:'تمرین پروژه',date:'',time:'',priority:'normal',completed:true}
];
const adapter=new InMemoryAuraAdapter({tasks:sampleTasks,routines:[{id:'routine-1',title:'مطالعه روزانه'},{id:'routine-2',title:'مرور برنامه'}]});
const permissions=new PermissionManager({confirm:async()=>window.confirm('آیا انجام این تغییر را تأیید می‌کنی؟'),strongConfirm:async()=>window.confirm('این عملیات حساس است. آیا مطمئنی؟')});
const config=window.AURA_JARVIS_CONFIG||{};
let ai=null;
if(config.apiUrl&&typeof config.getIdToken==='function'){
  ai=new OpenAIJarvisClient({endpoint:config.apiUrl,getIdToken:config.getIdToken});
}
const engine=new JarvisEngine({adapter,permissions,ai});
const chat=document.querySelector('#chat'),form=document.querySelector('#composer'),input=document.querySelector('#prompt'),pending=document.querySelector('#pending');
const shareContext=document.querySelector('#share-context'),status=document.querySelector('#ai-status');
if(ai){
  status.textContent='اتصال API تنظیم شده است. پیام‌ها برای پردازش به OpenAI ارسال می‌شوند.';
  shareContext.disabled=false;
  shareContext.addEventListener('change',()=>{ai.shareContext=shareContext.checked;});
}else{
  status.textContent='API هنوز به این نسخه آزمایشی متصل نشده است؛ فعلاً حالت پایه فعال است.';
  shareContext.disabled=true;
}
function bubble(text,role='bot'){const el=document.createElement('div');el.className='message '+role;el.textContent=text;chat.append(el);chat.scrollTop=chat.scrollHeight;}
function showConfirmation(item){pending.replaceChildren();pending.hidden=false;const label=document.createElement('div');label.textContent=item.text;pending.append(label);const yes=document.createElement('button');yes.textContent='تأیید و اجرا';yes.addEventListener('click',async()=>{const result=await engine.confirm(item.confirmation.id);bubble(result.text);pending.hidden=true;});const no=document.createElement('button');no.textContent='لغو';no.className='secondary';no.addEventListener('click',()=>{bubble(engine.cancel(item.confirmation.id).text);pending.hidden=true;});pending.append(yes,no);}
form.addEventListener('submit',async e=>{e.preventDefault();const text=input.value.trim();if(!text)return;input.value='';bubble(text,'user');const send=form.querySelector('button');send.disabled=true;try{const response=await engine.respond(text);bubble(response.text);if(response.pending)showConfirmation(response);}catch(error){bubble('خطا در پردازش درخواست: '+(error?.message||'خطای نامشخص'));}finally{send.disabled=false;input.focus();}});
