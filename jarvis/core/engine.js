import { PermissionManager } from './permissions.js';
import { parseIntent } from './intents.js';
import { analyzeWorkspace } from './analysis.js';
import { ConversationMemory } from './memory.js';
import { cleanText, makeId } from './utils.js';

export class JarvisEngine {
  constructor({ adapter, permissions = new PermissionManager(), memory = new ConversationMemory(), clock = () => new Date(), ai = null } = {}) {
    if(!adapter) throw new TypeError('An A.U.R.A adapter is required');
    this.adapter=adapter;this.permissions=permissions;this.memory=memory;this.clock=clock;this.ai=ai;this.pending=new Map();this.lastTarget=null;
  }
  async respond(message) {
    const input=cleanText(message);
    if(!input)return {text:'پیامت خالی است. بگو چه کمکی از دستم برمی‌آید؟'};
    this.memory.add('user',input);
    let intent;
    let aiFallback = false;
    if (this.ai) {
      try {
        const [taskResult, routineResult] = await Promise.all([this.adapter.listTasks(), this.adapter.listRoutines()]);
        const workspace = {
          tasks: taskResult.ok ? taskResult.data.slice(0,30).map(x => ({title:x.title,date:x.date||'',time:x.time||'',priority:x.priority||'normal',completed:!!(x.completed||x.done)})) : [],
          routines: routineResult.ok ? routineResult.data.slice(0,20).map(x => ({title:x.title||x.name||''})) : []
        };
        const decision = await this.ai.interpret({
          message: input,
          history: this.memory.recent(8),
          workspace,
          now: this.clock().toISOString(),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        });
        intent = this.intentFromAI(decision);
      } catch (error) {
        aiFallback = true;
        intent = this.resolveFollowUp(input) || parseIntent(input,this.clock());
      }
    } else {
      intent = this.resolveFollowUp(input) || parseIntent(input,this.clock());
    }
    let response;
    switch(intent.type){
      case 'chat': response={text:intent.reply||'در خدمتم. بگو چه کاری می‌توانم انجام بدهم.'};break;
      case 'clarify': response={text:intent.reply||'برای اینکه درست انجام بدهم، کمی بیشتر توضیح می‌دهی؟'};break;
      case 'unknown': response={text:'در حالت رایگان و داخلی، می‌توانم تسک‌ها و روتین‌ها را بخوانم، برنامه را تحلیل کنم، تداخل‌ها و کارهای عقب‌افتاده را پیدا کنم و با تأیید تو تغییرات انجام بدهم. برای شروع می‌توانی بنویسی:\n• تسک‌هایم را نشان بده\n• برنامه‌ام را تحلیل کن\n• برای فردا مطالعه فیزیک را ساعت ۱۸:۰۰ ثبت کن\n• تسک مطالعه را تکمیل کن\nاگر منظورت کار دیگری است، آن را با جزئیات بیشتری توضیح بده.'};break;
      case 'greeting': response={text:'سلام! من Jarvis، دستیار هوشمند A.U.R.A هستم. می‌توانم تسک‌ها و روتین‌ها را مدیریت کنم، کارهای جدید را برنامه‌ریزی کنم، کارهای عقب‌افتاده و تداخل‌های زمانی را پیدا کنم و وضعیت برنامه‌ات را تحلیل کنم. بگو از کجا شروع کنیم.'};break;
      case 'help': response={text:'می‌توانم تسک‌ها و روتین‌ها را مدیریت کنم، کارهای جدید ثبت کنم، کارهای عقب‌افتاده و تداخل‌های زمانی را پیدا کنم و برنامه‌ات را تحلیل کنم. مثلاً بگو: «تسک‌هایم را نشان بده»، «برنامه‌ام را تحلیل کن» یا «برای فردا مطالعه فیزیک را ساعت ۱۸:۰۰ ثبت کن». قبل از هر تغییری تأیید می‌گیرم.'};break;
      case 'task.list': response=await this.listTasks();break;
      case 'routine.list': response=await this.listRoutines();break;
      case 'calendar.read': response=await this.readCalendar(intent.range);break;
      case 'routine.create': response=await this.propose('routine.create',intent.payload,`این روتین ساخته شود؟\nعنوان: «${intent.payload.title}»\nزمان: ${intent.payload.time||'09:00'}\nتکرار: ${intent.payload.repeat==='weekly'?'هفتگی':intent.payload.repeat==='monthly'?'ماهانه':'هر روز'}${intent.payload.weekdays?.length?'\nروزها: '+intent.payload.weekdays.join('، '):''}`);break;
      case 'routine.delete': response=await this.proposeRoutineDelete(intent.query);break;
      case 'routine.update': response=await this.proposeRoutineUpdate(intent.query,intent.patch);break;
      case 'task.update': response=await this.proposeTaskUpdate(intent.query,intent.patch,intent.targetId);break;
      case 'analysis': response=await this.runAnalysis();break;
      case 'task.create': response=await this.propose('task.create',intent.payload,`این تسک ساخته شود؟ «${intent.payload.title}»`);break;
      case 'task.complete': response=await this.proposeByQuery('task.complete',intent.query);break;
      case 'task.delete': response=await this.proposeByQuery('task.delete',intent.query);break;
      default: response={text:'متوجه درخواستت نشدم. می‌توانم تسک‌ها و روتین‌ها را فهرست کنم، برنامه را تحلیل کنم یا با تأیید تو تسک بسازم و تکمیل یا حذف کنم.'};
    }
    if (aiFallback) { response.text='اتصال به هوش مصنوعی برقرار نشد؛ فعلاً از حالت پایه استفاده می‌کنم.\n'+(response.text||''); response.aiFallback=true; }
    this.memory.add('assistant',response.text||'درخواست پردازش شد.',{intent:intent.type,status:response.pending?'pending':'complete'});
    return response;
  }
  resolveFollowUp(input) {
    // Only resolve an explicit reference to the most recently confirmed task.
    // Never infer a target from chat text or across workspace instances.
    if(!this.lastTarget || this.lastTarget.kind!=='task')return null;
    const m=input.match(/^(?:اون|همون|همان|این)(?:\s+تسک)?\s+(?:رو|را)\s+(?:برای\s+)?(امروز|فردا|پس.?فردا)(?:\s+ساعت\s*([۰-۹0-9]{1,2})[:٫]([۰-۹0-9]{2}))?\s*(?:تنظیم کن|ببر|تغییر بده|کن)$/);
    if(!m)return null;
    const parsed=parseIntent('تسک '+this.lastTarget.title+' رو برای '+m[1]+(m[2]?' ساعت '+m[2]+':'+m[3]:'')+' تنظیم کن',this.clock());
    if(parsed.type!=='task.update')return parsed;
    return {...parsed, targetId:this.lastTarget.id};
  }
  intentFromAI(value) {
    const allowed = new Set(['chat','clarify','task.list','routine.list','calendar.read','analysis','task.create','task.complete','task.delete','task.update','routine.create','routine.delete','routine.update']);
    if (!value || !allowed.has(value.kind)) throw new TypeError('Invalid Jarvis AI decision');
    const payload = value.payload || {};
    const patch = value.patch || {};
    const query = cleanText(value.query || '');
    switch (value.kind) {
      case 'chat': return { type:'chat', reply:cleanText(value.reply || '') };
      case 'clarify': return { type:'clarify', reply:cleanText(value.reply || '') };
      case 'task.list': return { type:'task.list' };
      case 'routine.list': return { type:'routine.list' };
      case 'calendar.read': return { type:'calendar.read' };
      case 'analysis': return { type:'analysis' };
      case 'task.create': return { type:'task.create', payload:{ title:cleanText(payload.title), description:cleanText(payload.description), date:cleanText(payload.date), time:cleanText(payload.time), priority:['low','normal','high'].includes(payload.priority)?payload.priority:'normal', category:cleanText(payload.category)||'personal' } };
      case 'routine.create': return { type:'routine.create', payload:{ title:cleanText(payload.title), category:cleanText(payload.category)||'personal', time:/^([01]\d|2[0-3]):[0-5]\d$/.test(payload.time)?payload.time:'09:00', repeat:['daily','weekly','monthly'].includes(payload.repeat)?payload.repeat:'daily', weekdays:Array.isArray(payload.weekdays)?payload.weekdays.map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=6):[], weekday:Number.isInteger(Number(payload.weekday))?Number(payload.weekday):this.clock().getDay(), monthDay:Number.isInteger(Number(payload.monthDay))?Math.min(31,Math.max(1,Number(payload.monthDay))):1, monthlyMode:['firstDay','lastDay','specificDay'].includes(payload.monthlyMode)?payload.monthlyMode:'specificDay', monthlyPolicy:payload.monthlyPolicy==='firstDay'?'firstDay':'lastDay', confirm:!!payload.confirm } };
      case 'task.complete':
      case 'task.delete':
      case 'routine.delete':
        if (!query) return { type:'clarify', reply:cleanText(value.reply)||'عنوان موردنظر را مشخص کن.' };
        return { type:value.kind, query };
      case 'routine.update': {
        if (!query) return { type:'clarify', reply:cleanText(value.reply)||'عنوان روتین موردنظر را مشخص کن.' };
        const weekdays=Array.isArray(patch.weekdays)?[...new Set(patch.weekdays.map(Number).filter(x=>Number.isInteger(x)&&x>=0&&x<=6))]:undefined;
        const repeat=['daily','weekly','monthly'].includes(patch.repeat)?patch.repeat:(weekdays?'weekly':'');
        const monthlyMode=['firstDay','lastDay','specificDay'].includes(patch.monthlyMode)?patch.monthlyMode:'';
        return {type:'routine.update',query,patch:{...(repeat?{repeat}:{}),...(weekdays?{weekdays}:{}),...(patch.time?{time:cleanText(patch.time)}:{}),...(monthlyMode?{monthlyMode}:{}),...(patch.monthDay!==undefined?{monthDay:Number(patch.monthDay)}:{})}};
      }
      case 'task.update':
        if (!query) return { type:'clarify', reply:cleanText(value.reply)||'عنوان تسک موردنظر را مشخص کن.' };
        return { type:'task.update', query, patch:{ title:cleanText(patch.title), date:cleanText(patch.date), time:cleanText(patch.time), priority:['low','normal','high'].includes(patch.priority)?patch.priority:'' } };
      default: throw new TypeError('Unsupported Jarvis AI decision');
    }
  }
  async listTasks(){const r=await this.adapter.listTasks();if(!r.ok)return {text:`دریافت تسک‌ها ناموفق بود: ${r.error.message}`};const open=r.data.filter(x=>!x.completed&&!x.done);return {text:open.length?`${open.length} تسک باز داری:\n${open.slice(0,30).map((x,i)=>`${i+1}. ${x.title}${x.date?` — ${x.date}`:''}${x.time?` ساعت ${x.time}`:''}`).join('\n')}`:'در حال حاضر تسک بازی نداری.',data:open};}
  async listRoutines(){const r=await this.adapter.listRoutines();if(!r.ok)return {text:`دریافت روتین‌ها ناموفق بود: ${r.error.message}`};return {text:r.data.length?` ${r.data.length} روتین ثبت شده است:\n${r.data.slice(0,30).map((x,i)=>`${i+1}. ${x.title||x.name||'روتین بدون عنوان'}`).join('\n')}`:'هنوز روتینی ثبت نشده.',data:r.data};}
  async readCalendar(range='all'){
    const r=await this.adapter.listTasks();if(!r.ok)return {text:'دریافت تقویم ناموفق بود.'};
    const now=this.clock(),start=new Date(now.getFullYear(),now.getMonth(),now.getDate()),end=new Date(start);
    if(range==='tomorrow'){start.setDate(start.getDate()+1);end.setDate(end.getDate()+2);}
    else if(range==='dayAfter'){start.setDate(start.getDate()+2);end.setDate(end.getDate()+3);}
    else if(range==='today')end.setDate(end.getDate()+1);
    else if(range==='week'){start.setDate(start.getDate()-((start.getDay()+1)%7));end.setTime(start.getTime());end.setDate(end.getDate()+7);}
    const dateKey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const active=r.data.filter(x=>!x.completed&&!x.done&&x.date&&(range==='all'||(x.date>=dateKey(start)&&x.date<dateKey(end)))).sort((a,b)=>(a.date+' '+(a.time||'')).localeCompare(b.date+' '+(b.time||'')));
    return {text:active.length?'تسک‌های زمان‌بندی‌شده:\n'+active.slice(0,40).map(x=>'• '+x.date+(x.time?'، '+x.time:'')+' — '+x.title).join('\n'):'در این بازه تسک زمان‌بندی‌شده‌ای ثبت نشده.',data:active};
  }
  async runAnalysis(){
    const [t,r]=await Promise.all([this.adapter.listTasks(),this.adapter.listRoutines()]);
    if(!t.ok||!r.ok)return {text:'برای تحلیل، دریافت اطلاعات A.U.R.A با خطا روبه‌رو شد.'};
    const a=analyzeWorkspace(t.data,r.data,this.clock());
    const describe=x=>'• '+x.title+(x.date?' — '+x.date:'')+(x.time?' ساعت '+x.time:'');
    const sections=['گزارش برنامه:', '• تسک‌های باز: '+a.totals.open,'• تکمیل‌شده: '+a.totals.completed,'• عقب‌افتاده: '+a.totals.overdue,'• مربوط به امروز: '+a.totals.today,'• روتین‌ها: '+a.totals.routines];
    if(a.overdue.length)sections.push('\nکارهای عقب‌افتاده:',...a.overdue.slice(0,15).map(describe));
    if(a.today.length)sections.push('\nبرنامه امروز:',...a.today.slice(0,15).map(describe));
    if(a.conflicts.length)sections.push('\nتداخل‌های هم‌زمان:',...a.conflicts.slice(0,15).map(c=>'• '+c.date+' — '+c.titles.join(' و ')));
    sections.push('\nپیشنهادها:',...a.suggestions.map(x=>'• '+x));
    return {text:sections.join('\n'),data:a};
  }
  async proposeTaskUpdate(query,patch,targetId){const r=await this.adapter.listTasks();if(!r.ok)return {text:'دریافت تسک‌ها ناموفق بود.'};const q=cleanText(query).toLowerCase();const matches=r.data.filter(t=>targetId!==undefined?t.id===targetId:(q&&(cleanText(t.title).toLowerCase().includes(q)||q.includes(cleanText(t.title).toLowerCase()))));if(matches.length!==1)return {text:matches.length?'چند تسک مشابه پیدا شد؛ عنوان دقیق‌تری بگو.':'تسک موردنظر پیدا نشد.'};const task=matches[0];return this.propose('task.update',{id:task.id,title:task.title,patch:{title:patch.title||task.title,date:patch.date||task.date,time:patch.time||task.time,priority:patch.priority||task.priority}},`تغییر اطلاعات تسک «${task.title}» را تأیید می‌کنی؟`);}
  async proposeRoutineUpdate(query,patch){
    const r=await this.adapter.listRoutines();
    if(!r.ok)return {text:'دریافت روتین‌ها ناموفق بود.'};
    const q=cleanText(query).toLowerCase();
    if(!q)return {text:'نام روتینی را که می‌خواهی ویرایش کنی مشخص کن.'};
    const matches=r.data.filter(x=>cleanText(x.title||x.name).toLowerCase().includes(q)||q.includes(cleanText(x.title||x.name).toLowerCase()));
    if(matches.length!==1)return {text:matches.length?'چند روتین مشابه پیدا شد؛ نام دقیق‌تری بگو.':'روتین موردنظر پیدا نشد.'};
    const item=matches[0],next={...patch};
    const repeat=next.repeat||(Array.isArray(next.weekdays)?'weekly':item.repeat||'daily');
    if(Array.isArray(next.weekdays)&&!next.repeat)next.repeat='weekly';
    const weekdays=Array.isArray(next.weekdays)?next.weekdays:item.weekdays||[];
    if(repeat==='weekly'&&!weekdays.length)return {text:'برای روتین هفتگی، روزهای هفته را هم مشخص کن.'};
    if(repeat!=='weekly'&&next.repeat)next.weekdays=[];
    if(next.repeat==='daily')next.weekdays=[];
    const dayNames=['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
    let schedule=repeat==='weekly'?'هفتگی، روزهای '+weekdays.map(d=>dayNames[d]).join(' و '):repeat==='monthly'?'ماهانه':'هر روز';
    if(repeat==='monthly'){
      const mode=next.monthlyMode||item.monthlyMode||'specificDay';
      schedule+=mode==='firstDay'?'، ابتدای ماه':mode==='lastDay'?'، انتهای ماه':'، روز '+(next.monthDay||item.monthDay||1)+' ماه';
    }
    const payload={id:item.id,title:item.title||item.name,patch:next};
    const changes=[];
    if(next.repeat)changes.push('تکرار: '+schedule);else if(next.weekdays)changes.push('روزها: '+weekdays.map(d=>dayNames[d]).join(' و '));
    if(next.time)changes.push('ساعت: '+next.time);
    if(next.monthlyMode&&!next.repeat)changes.push('زمان‌بندی ماهانه: '+schedule);
    const description=changes.length?changes.join('، '):'تنظیمات روتین';
    return this.propose('routine.update',payload,'ویرایش روتین «'+payload.title+'» ('+description+') را تأیید می‌کنی؟');
  }
  async proposeRoutineDelete(query){const r=await this.adapter.listRoutines();if(!r.ok)return {text:'دریافت روتین‌ها ناموفق بود.'};const q=cleanText(query).toLowerCase();const matches=r.data.filter(x=>cleanText(x.title||x.name).toLowerCase().includes(q));if(matches.length!==1)return {text:matches.length?'چند روتین مشابه پیدا شد؛ عنوان دقیق‌تری بگو.':'روتین موردنظر پیدا نشد.'};const item=matches[0];return this.propose('routine.delete',{id:item.id,title:item.title||item.name},`حذف روتین «${item.title||item.name}» را تأیید می‌کنی؟`);}
  async proposeByQuery(action,query){const r=await this.adapter.listTasks();if(!r.ok)return {text:'دریافت تسک‌ها ناموفق بود.'};const q=cleanText(query).toLowerCase();const matches=r.data.filter(t=>cleanText(t.title).toLowerCase().includes(q)||q.includes(cleanText(t.title).toLowerCase()));if(matches.length!==1)return {text:matches.length?`چند تسک مشابه پیدا شد: ${matches.map(x=>x.title).join('، ')}. لطفاً عنوان دقیق‌تری بگو.`:'تسک موردنظر پیدا نشد.'};const task=matches[0];return action==='task.complete'?this.propose(action,{id:task.id,title:task.title,completed:true},`تسک «${task.title}» تکمیل شود؟`):this.propose(action,{id:task.id,title:task.title},`حذف تسک «${task.title}» را تأیید می‌کنی؟`);}
  async propose(action,payload,text){
    const now=this.clock().getTime(),ttl=10*60*1000;
    for(const [key,item] of this.pending){
      const created=new Date(item.createdAt).getTime();
      if(!Number.isFinite(created)||now-created>ttl)this.pending.delete(key);
    }
    while(this.pending.size>=20)this.pending.delete(this.pending.keys().next().value);
    const id=makeId();
    this.pending.set(id,{action,payload,createdAt:this.clock().toISOString()});
    return {text,pending:true,confirmation:{id,action,payload,policy:this.permissions.policy(action)}};
  }
  async confirm(id){const item=this.pending.get(id);if(!item)return {text:'این درخواست منقضی شده یا قبلاً پردازش شده است.'};this.pending.delete(id);const created=new Date(item.createdAt).getTime();if(!Number.isFinite(created)||this.clock().getTime()-created>10*60*1000)return {text:'مهلت تأیید این درخواست تمام شده است؛ لطفاً درخواست را دوباره ثبت کن.'};const auth=await this.permissions.authorize(item.action,item.payload);if(!auth.allowed)return {text:'عملیات انجام نشد؛ تأیید لازم صادر نشد.'};let r;
    switch(item.action){case'task.create':r=await this.adapter.createTask(item.payload);break;case'task.complete':r=await this.adapter.completeTask(item.payload.id,true);break;case'task.delete':r=await this.adapter.deleteTask(item.payload.id);break;case'task.update':r=await this.adapter.updateTask(item.payload.id,item.payload.patch);break;case'routine.create':r=await this.adapter.createRoutine(item.payload);break;case'routine.delete':r=await this.adapter.deleteRoutine(item.payload.id);break;case'routine.update':r=await this.adapter.updateRoutine(item.payload.id,item.payload.patch);break;default:return {text:'این عملیات پشتیبانی نمی‌شود.'};}
    if(r.ok && item.action.startsWith('task.') && item.payload.id!==undefined){this.lastTarget=item.action==='task.delete'?null:{kind:'task',id:item.payload.id,title:item.payload.title};}
    return r.ok?{text:item.action==='task.create'?'تسک با موفقیت ساخته شد.':item.action==='task.complete'?'تسک تکمیل شد.':item.action==='task.delete'?'تسک حذف شد.':item.action==='task.update'?'تسک ویرایش شد.':item.action==='routine.create'?'روتین ساخته شد.':item.action==='routine.update'?'روتین ویرایش شد.':'روتین حذف شد.',data:r.data}:{text:`عملیات ناموفق بود: ${r.error.message}`};
  }
  cancel(id){const existed=this.pending.delete(id);return {text:existed?'درخواست لغو شد.':'درخواست فعالی برای لغو پیدا نشد.'};}
}
