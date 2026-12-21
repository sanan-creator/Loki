import test from 'node:test';
import assert from 'node:assert/strict';
import { InMemoryAuraAdapter, AuraHostAdapter } from '../core/adapter.js';
import { PermissionManager } from '../core/permissions.js';
import { analyzeWorkspace } from '../core/analysis.js';
import { parseIntent } from '../core/intents.js';
import { JarvisEngine } from '../core/engine.js';
import { ConversationMemory } from '../core/memory.js';

const fixed=()=>new Date('2026-12-20T12:00:00');
test('creates and lists a task',async()=>{const a=new InMemoryAuraAdapter();const r=await a.createTask({title:'مطالعه'});assert.equal(r.ok,true);assert.equal((await a.listTasks()).data.length,1);});
test('rejects empty task title',async()=>{const a=new InMemoryAuraAdapter();const r=await a.createTask({title:' '});assert.equal(r.ok,false);assert.equal(r.error.code,'VALIDATION');});
test('analysis detects overdue and same-time conflicts',()=>{const a=analyzeWorkspace([{id:'1',title:'الف',date:'2026-12-19',time:'10:00'},{id:'2',title:'ب',date:'2026-12-20',time:'11:00'},{id:'3',title:'پ',date:'2026-12-20',time:'11:00'}],[],fixed());assert.equal(a.totals.overdue,1);assert.equal(a.conflicts.length,1);});
test('parses Persian create-task intent and Persian digits',()=>{const x=parseIntent('یک تسک جدید بساز: مطالعه فردا ساعت ۱۸:۳۰',fixed());assert.equal(x.type,'task.create');assert.match(x.payload.title,/مطالعه/);assert.equal(x.payload.time,'18:30');});
test('mutations require explicit approval',async()=>{const a=new InMemoryAuraAdapter();const p=new PermissionManager({confirm:async()=>false});const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});const proposal=await e.respond('تسک جدید بساز: تست');assert.equal(proposal.pending,true);const done=await e.confirm(proposal.confirmation.id);assert.match(done.text,/تأیید/);assert.equal((await a.listTasks()).data.length,0);});
test('approved task creation is executed once',async()=>{const a=new InMemoryAuraAdapter();const p=new PermissionManager({confirm:async()=>true});const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});const proposal=await e.respond('تسک جدید بساز: تست');const done=await e.confirm(proposal.confirmation.id);assert.match(done.text,/موفقیت/);assert.equal((await a.listTasks()).data.length,1);assert.match((await e.confirm(proposal.confirmation.id)).text,/منقضی/);});
test('host adapter validates bridge contract',()=>{assert.throws(()=>new AuraHostAdapter({}),/must implement/);});
test('host adapter wraps host errors',async()=>{const names=['listTasks','listRoutines','createTask','updateTask','completeTask','deleteTask','createRoutine','updateRoutine','deleteRoutine'];const host=Object.fromEntries(names.map(n=>[n,async()=>{throw new Error('offline')} ]));const a=new AuraHostAdapter(host);const r=await a.listTasks();assert.equal(r.ok,false);assert.equal(r.error.code,'HOST_ERROR');});
test('parses routine creation and task update commands',()=>{assert.equal(parseIntent('روتین جدید بساز: مطالعه روزانه',fixed()).type,'routine.create');assert.equal(parseIntent('ویرایش کن مطالعه به مطالعه فردا ساعت ۱۹:۰۰',fixed()).type,'task.update');});
test('approved routine creation works',async()=>{const a=new InMemoryAuraAdapter();const p=new PermissionManager({confirm:async()=>true});const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});const proposal=await e.respond('روتین جدید بساز: مطالعه روزانه');assert.equal(proposal.pending,true);const done=await e.confirm(proposal.confirmation.id);assert.match(done.text,/روتین ساخته شد/);assert.equal((await a.listRoutines()).data.length,1);});

test('AI task proposal still requires confirmation before mutation',async()=>{
 const a=new InMemoryAuraAdapter();
 const p=new PermissionManager({confirm:async()=>true});
 const ai={interpret:async()=>({kind:'task.create',reply:'',query:'',payload:{title:'مرور فیزیک',description:'',date:'',time:'',priority:'normal',category:'study'},patch:{title:'',date:'',time:'',priority:''}})};
 const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}},ai});
 const proposal=await e.respond('برای فردا فیزیک را برنامه‌ریزی کن');
 assert.equal(proposal.pending,true);
 assert.equal((await a.listTasks()).data.length,0);
 const done=await e.confirm(proposal.confirmation.id);
 assert.match(done.text,/موفقیت/);
 assert.equal((await a.listTasks()).data.length,1);
});
test('AI general chat is answered without workspace mutation',async()=>{
 const a=new InMemoryAuraAdapter();
 const ai={interpret:async()=>({kind:'chat',reply:'سلام، در خدمتم.'})};
 const e=new JarvisEngine({adapter:a,permissions:new PermissionManager(),clock:fixed,memory:{add(){},recent(){return []}},ai});
 const r=await e.respond('سلام جارویس');
 assert.equal(r.text,'سلام، در خدمتم.');
 assert.equal((await a.listTasks()).data.length,0);
});
test('AI outage falls back to deterministic parser and is disclosed',async()=>{
 const a=new InMemoryAuraAdapter();
 const ai={interpret:async()=>{throw new Error('offline');}};
 const e=new JarvisEngine({adapter:a,permissions:new PermissionManager({confirm:async()=>true}),clock:fixed,memory:{add(){},recent(){return []}},ai});
 const r=await e.respond('تسک جدید بساز: تست');
 assert.equal(r.aiFallback,true);
 assert.match(r.text,/اتصال به هوش مصنوعی برقرار نشد/);
 assert.equal(r.pending,true);
});

test('offline parser understands everyday Persian task requests',()=>{
 const a=parseIntent('برای فردا فیزیک را برنامه ریزی کن ساعت ۱۸:۳۰',fixed());
 assert.equal(a.type,'task.create');
 assert.equal(a.payload.date,'2026-12-21');
 assert.equal(a.payload.time,'18:30');
 assert.match(a.payload.title,/فیزیک/);
});
test('offline parser uses local calendar date rather than UTC date',()=>{
 const now=new Date(2026,11,20,23,30);
 const a=parseIntent('برای فردا مطالعه را ثبت کن',now);
 assert.equal(a.payload.date,'2026-12-21');
});
test('offline parser recognizes study and health categories',()=>{
 assert.equal(parseIntent('تسک جدید بساز: مطالعه زیست فردا',fixed()).payload.category,'study');
 assert.equal(parseIntent('ثبت کن تمرین باشگاه امروز',fixed()).payload.category,'health');
});
test('unknown requests receive clear free-mode capabilities',async()=>{
 const a=new InMemoryAuraAdapter();
 const e=new JarvisEngine({adapter:a,clock:fixed,memory:{add(){},recent(){return []}}});
 const r=await e.respond('یک سوال نامرتبط');
 assert.match(r.text,/حالت رایگان و داخلی/);
});


test('parses natural Persian daily routine request with 9am and health category',()=>{
 const x=parseIntent('یه روتین برام بساز ورزش کردن هرروز ساعت 9am',fixed());
 assert.equal(x.type,'routine.create');
 assert.equal(x.payload.title,'ورزش کردن');
 assert.equal(x.payload.time,'09:00');
 assert.equal(x.payload.repeat,'daily');
 assert.equal(x.payload.category,'health');
});
test('parses Persian weekly routine weekdays and 12-hour afternoon time',()=>{
 const x=parseIntent('یه روتین بساز مطالعه هر هفته شنبه و دوشنبه ساعت 7pm',fixed());
 assert.equal(x.type,'routine.create');
 assert.equal(x.payload.time,'19:00');
 assert.equal(x.payload.repeat,'weekly');
 assert.deepEqual(x.payload.weekdays,[1,6]);
});
test('routine creation preserves schedule through approval and adapter',async()=>{
 const a=new InMemoryAuraAdapter();
 const p=new PermissionManager({confirm:async()=>true});
 const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('یه روتین برام بساز ورزش کردن هرروز ساعت 9am');
 assert.equal(proposal.pending,true);
 assert.equal(proposal.confirmation.payload.time,'09:00');
 assert.equal(proposal.confirmation.payload.repeat,'daily');
 const done=await e.confirm(proposal.confirmation.id);
 assert.match(done.text,/روتین ساخته شد/);
 const saved=(await a.listRoutines()).data[0];
 assert.equal(saved.title,'ورزش کردن');
 assert.equal(saved.time,'09:00');
 assert.equal(saved.repeat,'daily');
 assert.equal(saved.category,'health');
});
test('weekly routine without selected weekdays asks for clarification',()=>{
 const x=parseIntent('یه روتین بساز مطالعه هر هفته ساعت 7pm',fixed());
 assert.equal(x.type,'clarify');
});

test('does not confuse Monday with Saturday in weekly routines',()=>{
 const x=parseIntent('روتین بساز مطالعه دوشنبه هر هفته ساعت 8am',fixed());
 assert.equal(x.type,'routine.create');
 assert.deepEqual(x.payload.weekdays,[1]);
});


test('parses weekly routine update with Saturday and Sunday',()=>{
 const x=parseIntent('روتین ورزش رو به هفتگی تغییر بده و فقط روزهای شنبه و یکشنبه',fixed());
 assert.equal(x.type,'routine.update');
 assert.equal(x.query,'ورزش');
 assert.equal(x.patch.repeat,'weekly');
 assert.deepEqual(x.patch.weekdays,[0,6]);
});
test('routine update requires weekdays for weekly cadence',()=>{
 const x=parseIntent('روتین مطالعه را به هفتگی تغییر بده',fixed());
 assert.equal(x.type,'clarify');
});
test('routine update proposal and confirmation persist new weekly days',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createRoutine({title:'ورزش',repeat:'daily',time:'09:00'});
 const p=new PermissionManager({confirm:async()=>true});
 const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('روتین ورزش رو به هفتگی تغییر بده و فقط روزهای شنبه و یکشنبه');
 assert.equal(proposal.pending,true);
 assert.deepEqual(proposal.confirmation.payload.patch.weekdays,[0,6]);
 const done=await e.confirm(proposal.confirmation.id);
 assert.match(done.text,/روتین ویرایش شد/);
 const saved=(await a.listRoutines()).data[0];
 assert.equal(saved.repeat,'weekly');
 assert.deepEqual(saved.weekdays,[0,6]);
});


test('parses routine weekday-only edit as weekly schedule',()=>{
 const x=parseIntent('روتین ورزش رو فقط شنبه و یکشنبه کن',fixed());
 assert.equal(x.type,'routine.update');
 assert.equal(x.query,'ورزش');
 assert.equal(x.patch.repeat,'weekly');
 assert.deepEqual(x.patch.weekdays,[0,6]);
});
test('parses routine time-only edit with am/pm',()=>{
 const x=parseIntent('روتین ورزش رو ساعت 10am کن',fixed());
 assert.equal(x.type,'routine.update');
 assert.equal(x.query,'ورزش');
 assert.equal(x.patch.time,'10:00');
 assert.equal(x.patch.repeat,undefined);
});
test('parses routine time-only edit with Persian afternoon marker',()=>{
 const x=parseIntent('روتین مطالعه را ساعت ۷:۳۰ ب.ظ تنظیم کن',fixed());
 assert.equal(x.type,'routine.update');
 assert.equal(x.patch.time,'19:30');
});
test('routine edit proposal shows preserved cadence for time-only change',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createRoutine({title:'ورزش',repeat:'weekly',weekdays:[0,6],time:'09:00'});
 const p=new PermissionManager({confirm:async()=>true});
 const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('روتین ورزش رو ساعت 10am کن');
 assert.match(proposal.text,/ساعت: 10:00/);
 assert.match(proposal.text,/تأیید/);
 const done=await e.confirm(proposal.confirmation.id);
 assert.match(done.text,/روتین ویرایش شد/);
 const saved=(await a.listRoutines()).data[0];
 assert.equal(saved.repeat,'weekly');
 assert.deepEqual(saved.weekdays,[0,6]);
 assert.equal(saved.time,'10:00');
});


test('switching a weekly routine to daily clears its selected weekdays',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createRoutine({title:'ورزش',repeat:'weekly',weekdays:[0,6],time:'09:00'});
 const p=new PermissionManager({confirm:async()=>true});
 const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('روتین ورزش رو روزانه کن');
 assert.equal(proposal.pending,true);
 const done=await e.confirm(proposal.confirmation.id);
 assert.match(done.text,/روتین ویرایش شد/);
 const saved=(await a.listRoutines()).data[0];
 assert.equal(saved.repeat,'daily');
 assert.deepEqual(saved.weekdays,[]);
});

test('ambiguous routine names never create a pending mutation',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createRoutine({title:'ورزش صبحگاهی',repeat:'daily'});
 await a.createRoutine({title:'ورزش عصرگاهی',repeat:'daily'});
 const e=new JarvisEngine({adapter:a,permissions:new PermissionManager(),clock:fixed,memory:{add(){},recent(){return []}}});
 const result=await e.respond('روتین ورزش رو به هفتگی تغییر بده و فقط روزهای شنبه');
 assert.equal(result.pending,undefined);
 assert.match(result.text,/چند روتین مشابه/);
 assert.equal((await a.listRoutines()).data.every(x=>x.repeat==='daily'),true);
});

test('routine deletion requires strong confirmation and preserves data when declined',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createRoutine({title:'ورزش',repeat:'daily'});
 let normalCalls=0,strongCalls=0;
 const p=new PermissionManager({
  confirm:async()=>{normalCalls++;return true;},
  strongConfirm:async()=>{strongCalls++;return false;}
 });
 const e=new JarvisEngine({adapter:a,permissions:p,clock:fixed,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('روتین ورزش را حذف کن');
 assert.equal(proposal.pending,true);
 assert.equal(proposal.confirmation.policy,'strong-confirm');
 const result=await e.confirm(proposal.confirmation.id);
 assert.match(result.text,/تأیید لازم/);
 assert.equal(normalCalls,0);
 assert.equal(strongCalls,1);
 assert.equal((await a.listRoutines()).data.length,1);
});

test('weekly routine update rejects an empty or invalid weekday selection',async()=>{
 const a=new InMemoryAuraAdapter();
 const created=await a.createRoutine({title:'مطالعه',repeat:'daily'});
 const result=await a.updateRoutine(created.data.id,{repeat:'weekly',weekdays:[-1,7,'bad']});
 assert.equal(result.ok,false);
 assert.equal(result.error.code,'VALIDATION');
 assert.equal((await a.listRoutines()).data[0].repeat,'daily');
});

test('unknown permission policies are denied by default',async()=>{
 let normalCalls=0,strongCalls=0;
 const p=new PermissionManager({
  confirm:async()=>{normalCalls++;return true;},
  strongConfirm:async()=>{strongCalls++;return true;}
 });
 const result=await p.authorize('workspace.export',{});
 assert.equal(result.allowed,false);
 assert.equal(result.policy,'deny');
 assert.equal(normalCalls,0);
 assert.equal(strongCalls,0);
});


test('Jarvis chat messages retain natural height in a long scrolling conversation',async()=>{
 const {readFile}=await import('node:fs/promises');
 const css=await readFile(new URL('../../styles.css',import.meta.url),'utf8');
 const rules=css.split('body[data-theme][data-theme-mode] .bubble{').slice(1)
  .map(block=>block.slice(0,block.indexOf('}')));
 const rule=rules.find(item=>item.includes('flex:0 0 auto'));
 assert.ok(rule,'a non-shrinking Jarvis bubble rule must exist');
 assert.ok(rule.includes('flex-shrink:0'));
 assert.ok(rule.includes('overflow:visible'));
});

test('rejects invalid task times instead of persisting them',async()=>{
 const a=new InMemoryAuraAdapter();
 const created=await a.createTask({title:'تست',time:'25:90'});
 assert.equal(created.ok,false);
 assert.equal(created.error.code,'VALIDATION');
});
test('rejects invalid monthly routine edits',async()=>{
 const a=new InMemoryAuraAdapter();
 const created=await a.createRoutine({title:'مطالعه',repeat:'monthly'});
 const result=await a.updateRoutine(created.data.id,{monthlyMode:'random'});
 assert.equal(result.ok,false);
 assert.equal(result.error.code,'VALIDATION');
});
test('pending confirmations expire after ten minutes',async()=>{
 const a=new InMemoryAuraAdapter();
 let current=new Date('2026-12-20T12:00:00');
 const e=new JarvisEngine({adapter:a,permissions:new PermissionManager({confirm:async()=>true}),clock:()=>current,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('تسک جدید بساز: تست');
 current=new Date(current.getTime()+11*60*1000);
 const result=await e.confirm(proposal.confirmation.id);
 assert.match(result.text,/مهلت تأیید/);
 assert.equal((await a.listTasks()).data.length,0);
});
test('analysis reports the local calendar date without UTC day rollover',()=>{
 const now=new Date(2026,11,20,12,0,0);
 const a=analyzeWorkspace([{id:'1',title:'الف',date:'2026-12-20',time:'10:00'},{id:'2',title:'ب',date:'2026-12-20',time:'10:00'}],[],now);
 assert.equal(a.conflicts[0].date, '2026-12-20');
});

test('rejects invalid routine creation times instead of silently changing them',async()=>{
 const a=new InMemoryAuraAdapter();
 const result=await a.createRoutine({title:'ورزش',time:'27:00'});
 assert.equal(result.ok,false);
 assert.equal(result.error.code,'VALIDATION');
});

test('understands natural Persian task completion and deletion phrasing',()=>{
 const complete=parseIntent('تسک مطالعه رو تکمیل کن',fixed());
 const remove=parseIntent('تسک مطالعه را حذف کن',fixed());
 assert.equal(complete.type,'task.complete');
 assert.equal(complete.query,'مطالعه');
 assert.equal(remove.type,'task.delete');
 assert.equal(remove.query,'مطالعه');
});
test('understands colloquial routine deletion phrasing',()=>{
 const result=parseIntent('روتین ورزش رو حذف کن',fixed());
 assert.equal(result.type,'routine.delete');
 assert.equal(result.query,'ورزش');
});

test('AI routine creation preserves a valid explicit time',()=>{
 const e=new JarvisEngine({adapter:new InMemoryAuraAdapter(),clock:fixed});
 const intent=e.intentFromAI({kind:'routine.create',payload:{title:'ورزش',time:'18:30',repeat:'daily'}});
 assert.equal(intent.payload.time,'18:30');
});
test('AI weekday-only routine edit is normalized to a weekly schedule',()=>{
 const e=new JarvisEngine({adapter:new InMemoryAuraAdapter(),clock:fixed});
 const intent=e.intentFromAI({kind:'routine.update',query:'ورزش',patch:{weekdays:[0,6]}});
 assert.equal(intent.patch.repeat,'weekly');
 assert.deepEqual(intent.patch.weekdays,[0,6]);
});
test('routine creation confirmation uses real line breaks',async()=>{
 const e=new JarvisEngine({adapter:new InMemoryAuraAdapter(),clock:fixed,memory:{add(){},recent(){return []}}});
 const result=await e.respond('روتین جدید بساز: مطالعه روزانه');
 const newline=String.fromCharCode(10),literalSlashN=String.fromCharCode(92)+'n';
 assert.ok(result.text.includes(newline));
 assert.equal(result.text.includes(literalSlashN),false);
});
test('AI fallback message uses a real line break',async()=>{
 const e=new JarvisEngine({adapter:new InMemoryAuraAdapter(),clock:fixed,memory:{add(){},recent(){return []}},ai:{interpret:async()=>{throw new Error('offline');}}});
 const result=await e.respond('سلام جارویس');
 assert.equal(result.aiFallback,true);
 const newline=String.fromCharCode(10),literalSlashN=String.fromCharCode(92)+'n';
 assert.ok(result.text.includes(newline));
 assert.equal(result.text.includes(literalSlashN),false);
});
test('weekday-only adapter update changes a daily routine to weekly',async()=>{
 const a=new InMemoryAuraAdapter();
 const created=await a.createRoutine({title:'ورزش',repeat:'daily'});
 const updated=await a.updateRoutine(created.data.id,{weekdays:[0,6]});
 assert.equal(updated.ok,true);
 assert.equal(updated.data.repeat,'weekly');
 assert.deepEqual(updated.data.weekdays,[0,6]);
});
test('host application guards Jarvis operations against account switching',async()=>{
 const {readFile}=await import('node:fs/promises');
 const app=await readFile(new URL('../../app.js',import.meta.url),'utf8');
 assert.match(app,/const assertActiveWorkspace = \(\) =>/);
 assert.match(app,/jarvisWorkspaceIdentity !== requestWorkspaceIdentity/);
 assert.match(app,/const activeEngine = jarvisEngineInstance \|\| await jarvisRuntimePromise/);
 assert.ok(app.includes('const trimChatLog = (target = log) =>'));
 assert.ok(app.includes('trimChatLog(currentLog)'));
});
test('conversation memory preserves multiline assistant responses',()=>{
 const storage={value:null,getItem(){return this.value;},setItem(_key,value){this.value=value;}};
 const memory=new ConversationMemory({storage,key:'test',limit:20});
 memory.add('assistant','گزارش برنامه:\n• تسک‌های باز: ۲\n• عقب‌افتاده: ۱');
 assert.equal(memory.getAll()[0].content,'گزارش برنامه:\n• تسک‌های باز: ۲\n• عقب‌افتاده: ۱');
 const restored=new ConversationMemory({storage,key:'test',limit:20});
 assert.equal(restored.getAll()[0].content,'گزارش برنامه:\n• تسک‌های باز: ۲\n• عقب‌افتاده: ۱');
});
test('recognizes Persian greetings followed by a name or short phrase',()=>{
 assert.equal(parseIntent('سلام جارویس',fixed()).type,'greeting');
 assert.equal(parseIntent('درود، خوبی؟',fixed()).type,'greeting');
});
test('recognizes Persian help requests with follow-up words',()=>{
 assert.equal(parseIntent('کمک کن',fixed()).type,'help');
 assert.equal(parseIntent('راهنما لطفاً',fixed()).type,'help');
});
test('parses natural Persian task priority edits',()=>{
 const result=parseIntent('اولویت تسک مطالعه رو بالا ببر',fixed());
 assert.equal(result.type,'task.update');
 assert.equal(result.query,'مطالعه');
 assert.equal(result.patch.priority,'high');
});
test('parses natural Persian task time and date edits',()=>{
 const time=parseIntent('تسک مطالعه رو ساعت ۱۸:۳۰ کن',fixed());
 const date=parseIntent('تسک مطالعه رو برای فردا ساعت ۱۹:۰۰ تنظیم کن',fixed());
 assert.equal(time.type,'task.update');
 assert.equal(date.type,'task.update');
 assert.equal(time.patch.time,'18:30');
 assert.equal(date.patch.date,'2026-12-21');
 assert.equal(date.patch.time,'19:00');
});
test('rejects invalid time in a natural task edit before proposing a change',()=>{
 const result=parseIntent('تسک مطالعه رو ساعت 27:80 کن',fixed());
 assert.equal(result.type,'clarify');
});
test('approved task priority edit preserves the rest of the task',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createTask({title:'مطالعه',date:'2026-12-21',time:'18:00',priority:'normal',category:'study'});
 const e=new JarvisEngine({adapter:a,permissions:new PermissionManager({confirm:async()=>true}),clock:fixed,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('اولویت تسک مطالعه رو بالا ببر');
 assert.equal(proposal.pending,true);
 const result=await e.confirm(proposal.confirmation.id);
 assert.match(result.text,/تسک ویرایش شد/);
 const saved=(await a.listTasks()).data[0];
 assert.equal(saved.priority,'high');
 assert.equal(saved.date,'2026-12-21');
 assert.equal(saved.time,'18:00');
 assert.equal(saved.category,'study');
});
test('approved natural task date and time edit preserves task metadata',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createTask({title:'مطالعه',date:'2026-12-20',time:'10:00',priority:'high',category:'study'});
 const e=new JarvisEngine({adapter:a,permissions:new PermissionManager({confirm:async()=>true}),clock:fixed,memory:{add(){},recent(){return []}}});
 const proposal=await e.respond('تسک مطالعه رو برای فردا ساعت ۱۹:۰۰ تنظیم کن');
 assert.equal(proposal.pending,true);
 const result=await e.confirm(proposal.confirmation.id);
 assert.match(result.text,/تسک ویرایش شد/);
 const saved=(await a.listTasks()).data[0];
 assert.equal(saved.date,'2026-12-21');
 assert.equal(saved.time,'19:00');
 assert.equal(saved.priority,'high');
 assert.equal(saved.category,'study');
});


test('calendar queries filter today and tomorrow without changing data',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createTask({title:'امروز',date:'2026-12-20',time:'09:00'});
 await a.createTask({title:'فردا',date:'2026-12-21',time:'10:00'});
 const e=new JarvisEngine({adapter:a,clock:fixed,memory:{add(){},recent(){return []}}});
 const today=await e.respond('برنامه امروز را نشان بده');
 const tomorrow=await e.respond('برنامه فردا را نشان بده');
 assert.deepEqual(today.data.map(x=>x.title),['امروز']);
 assert.deepEqual(tomorrow.data.map(x=>x.title),['فردا']);
 assert.equal((await a.listTasks()).data.length,2);
});
test('workspace report includes overdue task names and time conflicts',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createTask({title:'عقب افتاده',date:'2026-12-19',time:'08:00'});
 await a.createTask({title:'کار اول',date:'2026-12-20',time:'10:00'});
 await a.createTask({title:'کار دوم',date:'2026-12-20',time:'10:00'});
 const e=new JarvisEngine({adapter:a,clock:fixed,memory:{add(){},recent(){return []}}});
 const report=await e.respond('برنامه‌ام را تحلیل کن');
 assert.match(report.text,/عقب افتاده/);
 assert.match(report.text,/کار اول/);
 assert.match(report.text,/کار دوم/);
 assert.match(report.text,/تداخل/);
});


test('explicit task follow-up targets only the last confirmed task',async()=>{
 const a=new InMemoryAuraAdapter();
 await a.createTask({title:'مطالعه',date:'2026-12-20',time:'10:00'});
 await a.createTask({title:'ورزش',date:'2026-12-20',time:'11:00'});
 const e=new JarvisEngine({adapter:a,permissions:new PermissionManager({confirm:async()=>true}),clock:fixed,memory:{add(){},recent(){return []}}});
 const p=await e.respond('اولویت تسک مطالعه رو بالا ببر');
 await e.confirm(p.confirmation.id);
 const follow=await e.respond('اون رو برای فردا ساعت ۱۸:۳۰ تنظیم کن');
 assert.equal(follow.pending,true);
 await e.confirm(follow.confirmation.id);
 const tasks=(await a.listTasks()).data;
 assert.equal(tasks[0].date,'2026-12-21');
 assert.equal(tasks[0].time,'18:30');
 assert.equal(tasks[1].date,'2026-12-20');
});
test('ambiguous follow-up without confirmed target never mutates',async()=>{
 const a=new InMemoryAuraAdapter();
 const e=new JarvisEngine({adapter:a,clock:fixed,memory:{add(){},recent(){return []}}});
 const r=await e.respond('اون رو برای فردا تنظیم کن');
 assert.notEqual(r.pending,true);
});
