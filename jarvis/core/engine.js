import { PermissionManager } from './permissions.js';
import { parseIntent } from './intents.js';
import { analyzeWorkspace } from './analysis.js';
import { ConversationMemory } from './memory.js';
import { cleanText, makeId } from './utils.js';

export class JarvisEngine {
  constructor({ adapter, permissions = new PermissionManager(), memory = new ConversationMemory(), clock = () => new Date() } = {}) {
    if(!adapter) throw new TypeError('An A.U.R.A adapter is required');
    this.adapter=adapter;this.permissions=permissions;this.memory=memory;this.clock=clock;this.pending=new Map();
  }
  async respond(message) {
    const input=cleanText(message);
    if(!input)return {text:'پیامت خالی است. بگو چه کمکی از دستم برمی‌آید؟'};
    this.memory.add('user',input);
    const intent=parseIntent(input,this.clock());
    let response;
    switch(intent.type){
      case 'greeting': response={text:'سلام! من جارویس A.U.R.A هستم. می‌توانم تسک‌ها و روتین‌هایت را بررسی کنم، برنامه‌ات را تحلیل کنم و با تأیید تو تغییرات انجام بدهم.'};break;
      case 'help': response={text:'می‌توانی بگویی «تسک‌هایم را نشان بده»، «برنامه‌ام را تحلیل کن»، «یک تسک جدید بساز: مطالعه فردا ساعت ۱۸:۰۰» یا «انجام شد مطالعه». قبل از هر تغییری، تأیید می‌گیرم.'};break;
      case 'task.list': response=await this.listTasks();break;
      case 'routine.list': response=await this.listRoutines();break;
      case 'calendar.read': response=await this.readCalendar();break;
      case 'routine.create': response=await this.propose('routine.create',intent.payload,`این روتین ساخته شود؟ «${intent.payload.title}»`);break;
      case 'routine.delete': response=await this.proposeRoutineDelete(intent.query);break;
      case 'task.update': response=await this.proposeTaskUpdate(intent.query,intent.patch);break;
      case 'analysis': response=await this.runAnalysis();break;
      case 'task.create': response=await this.propose('task.create',intent.payload,`این تسک ساخته شود؟ «${intent.payload.title}»`);break;
      case 'task.complete': response=await this.proposeByQuery('task.complete',intent.query);break;
      case 'task.delete': response=await this.proposeByQuery('task.delete',intent.query);break;
      default: response={text:'متوجه درخواستت نشدم. می‌توانم تسک‌ها و روتین‌ها را فهرست کنم، برنامه را تحلیل کنم یا با تأیید تو تسک بسازم و تکمیل یا حذف کنم.'};
    }
    this.memory.add('assistant',response.text||'درخواست پردازش شد.',{intent:intent.type,status:response.pending?'pending':'complete'});
    return response;
  }
  async listTasks(){const r=await this.adapter.listTasks();if(!r.ok)return {text:`دریافت تسک‌ها ناموفق بود: ${r.error.message}`};const open=r.data.filter(x=>!x.completed&&!x.done);return {text:open.length?`${open.length} تسک باز داری:\n${open.slice(0,30).map((x,i)=>`${i+1}. ${x.title}${x.date?` — ${x.date}`:''}${x.time?` ساعت ${x.time}`:''}`).join('\n')}`:'در حال حاضر تسک بازی نداری.',data:open};}
  async listRoutines(){const r=await this.adapter.listRoutines();if(!r.ok)return {text:`دریافت روتین‌ها ناموفق بود: ${r.error.message}`};return {text:r.data.length?` ${r.data.length} روتین ثبت شده است:\n${r.data.slice(0,30).map((x,i)=>`${i+1}. ${x.title||x.name||'روتین بدون عنوان'}`).join('\n')}`:'هنوز روتینی ثبت نشده.',data:r.data};}
  async readCalendar(){const r=await this.adapter.listTasks();if(!r.ok)return {text:'دریافت تقویم ناموفق بود.'};const active=r.data.filter(x=>!x.completed&&!x.done&&x.date);return {text:active.length?`تسک‌های زمان‌بندی‌شده:\n${active.slice(0,40).map(x=>`• ${x.date}${x.time?`، ${x.time}`:''} — ${x.title}`).join('\n')}`:'تسک زمان‌بندی‌شده‌ای ثبت نشده.',data:active};}
  async runAnalysis(){const [t,r]=await Promise.all([this.adapter.listTasks(),this.adapter.listRoutines()]);if(!t.ok||!r.ok)return {text:'برای تحلیل، دریافت اطلاعات A.U.R.A با خطا روبه‌رو شد.'};const a=analyzeWorkspace(t.data,r.data,this.clock());return {text:`گزارش برنامه:\n• تسک‌های باز: ${a.totals.open}\n• تکمیل‌شده: ${a.totals.completed}\n• عقب‌افتاده: ${a.totals.overdue}\n• مربوط به امروز: ${a.totals.today}\n• روتین‌ها: ${a.totals.routines}\n\nپیشنهادها:\n${a.suggestions.map(x=>'• '+x).join('\n')}`,data:a};}
  async proposeTaskUpdate(query,patch){const r=await this.adapter.listTasks();if(!r.ok)return {text:'دریافت تسک‌ها ناموفق بود.'};const q=cleanText(query).toLowerCase();const matches=r.data.filter(t=>cleanText(t.title).toLowerCase().includes(q)||q.includes(cleanText(t.title).toLowerCase()));if(matches.length!==1)return {text:matches.length?'چند تسک مشابه پیدا شد؛ عنوان دقیق‌تری بگو.':'تسک موردنظر پیدا نشد.'};const task=matches[0];return this.propose('task.update',{id:task.id,title:task.title,patch:{title:patch.title||task.title,date:patch.date||task.date,time:patch.time||task.time,priority:patch.priority||task.priority}},`تغییر اطلاعات تسک «${task.title}» را تأیید می‌کنی؟`);}
  async proposeRoutineDelete(query){const r=await this.adapter.listRoutines();if(!r.ok)return {text:'دریافت روتین‌ها ناموفق بود.'};const q=cleanText(query).toLowerCase();const matches=r.data.filter(x=>cleanText(x.title||x.name).toLowerCase().includes(q));if(matches.length!==1)return {text:matches.length?'چند روتین مشابه پیدا شد؛ عنوان دقیق‌تری بگو.':'روتین موردنظر پیدا نشد.'};const item=matches[0];return this.propose('routine.delete',{id:item.id,title:item.title||item.name},`حذف روتین «${item.title||item.name}» را تأیید می‌کنی؟`);}
  async proposeByQuery(action,query){const r=await this.adapter.listTasks();if(!r.ok)return {text:'دریافت تسک‌ها ناموفق بود.'};const q=cleanText(query).toLowerCase();const matches=r.data.filter(t=>cleanText(t.title).toLowerCase().includes(q)||q.includes(cleanText(t.title).toLowerCase()));if(matches.length!==1)return {text:matches.length?`چند تسک مشابه پیدا شد: ${matches.map(x=>x.title).join('، ')}. لطفاً عنوان دقیق‌تری بگو.`:'تسک موردنظر پیدا نشد.'};const task=matches[0];return action==='task.complete'?this.propose(action,{id:task.id,title:task.title,completed:true},`تسک «${task.title}» تکمیل شود؟`):this.propose(action,{id:task.id,title:task.title},`حذف تسک «${task.title}» را تأیید می‌کنی؟`);}
  async propose(action,payload,text){const id=makeId();this.pending.set(id,{action,payload,createdAt:this.clock().toISOstring()});return {text,pending:true,confirmation:{id,action,payload,policy:this.permissions.policy(action)}};}
  async confirm(id){const item=this.pending.get(id);if(!item)return {text:'این درخواست منقضی شده یا قبلاً پردازش شده است.'};this.pending.delete(id);const auth=await this.permissions.authorize(item.action,item.payload);if(!auth.allowed)return {text:'عملیات انجام نشد؛ تأیید لازم صادر نشد.'};let r;
    switch(item.action){case'task.create':r=await this.adapter.createTask(item.payload);break;case'task.complete':r=await this.adapter.completeTask(item.payload.id,true);break;case'task.delete':r=await this.adapter.deleteTask(item.payload.id);break;case'task.update':r=await this.adapter.updateTask(item.payload.id,item.payload.patch);break;case'routine.create':r=await this.adapter.createRoutine(item.payload);break;case'routine.delete':r=await this.adapter.deleteRoutine(item.payload.id);break;default:return {text:'این عملیات پشتیبانی نمی‌شود.'};}
    return r.ok?{text:item.action==='task.create'?'تسک با موفقیت ساخته شد.':item.action==='task.complete'?'تسک تکمیل شد.':item.action==='task.delete'?'تسک حذف شد.':item.action==='task.update'?'تسک ویرایش شد.':item.action==='routine.create'?'روتین ساخته شد.':'روتین حذف شد.',data:r.data}:{text:`عملیات ناموفق بود: ${r.error.message}`};
  }
  cancel(id){const existed=this.pending.delete(id);return {text:existed?'درخواست لغو شد.':'درخواست فعالی برای لغو پیدا نشد.'};}
}
