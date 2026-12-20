import { cleanText, makeId, resultError, resultOk } from './utils.js';

const clone = value => typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const normalizeTask = input => {
  const title = cleanText(input?.title);
  if (!title || title.length > 180) throw new TypeError('عنوان تسک باید بین ۱ تا ۱۸۰ نویسه باشد.');
  if (input.date && Number.isNaN(new Date(input.date).getTime())) throw new TypeError('تاریخ تسک معتبر نیست.');
  if (input.time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(input.time))) throw new TypeError('ساعت تسک معتبر نیست.');
  return { id: input.id || makeId(), title, description: cleanText(input.description).slice(0,1000), date: input.date || '', time: input.time || '', priority: ['low','normal','high'].includes(input.priority) ? input.priority : 'normal', category: cleanText(input.category) || 'personal', completed: !!input.completed, createdAt: input.createdAt || Date.now(), updatedAt: Date.now() };
};

export class InMemoryAuraAdapter {
  constructor({ tasks = [], routines = [] } = {}) { this.tasks = clone(tasks); this.routines = clone(routines); this.revision = 0; }
  async listTasks() { return resultOk(clone(this.tasks)); }
  async listRoutines() { return resultOk(clone(this.routines)); }
  async createTask(input) { try { const task = normalizeTask(input); this.tasks.push(task); this.revision++; return resultOk(clone(task)); } catch(e) { return resultError('VALIDATION',e.message); } }
  async updateTask(id, patch) { const i=this.tasks.findIndex(x=>x.id===id); if(i<0) return resultError('NOT_FOUND','تسک پیدا نشد.'); try { this.tasks[i]=normalizeTask({...this.tasks[i],...patch,id}); this.revision++; return resultOk(clone(this.tasks[i])); } catch(e) { return resultError('VALIDATION',e.message); } }
  async completeTask(id, completed=true) { return this.updateTask(id,{completed:!!completed}); }
  async deleteTask(id) { const i=this.tasks.findIndex(x=>x.id===id); if(i<0) return resultError('NOT_FOUND','تسک پیدا نشد.'); const [removed]=this.tasks.splice(i,1); this.revision++; return resultOk(clone(removed)); }
  async createRoutine(input) {
    const title=cleanText(input?.title);
    if(!title)return resultError('VALIDATION','عنوان روتین الزامی است.');
    if(input.repeat&&!['daily','weekly','monthly'].includes(input.repeat))return resultError('VALIDATION','نوع تکرار روتین معتبر نیست.');
    if(input.weekdays!==undefined&&(!Array.isArray(input.weekdays)||input.weekdays.some(day=>!Number.isInteger(Number(day))||Number(day)<0||Number(day)>6)))return resultError('VALIDATION','روزهای هفته معتبر نیستند.');
    const repeat=['daily','weekly','monthly'].includes(input.repeat)?input.repeat:'daily';
    const weekdays=Array.isArray(input.weekdays)?[...new Set(input.weekdays.map(Number))]:[];
    if(repeat==='weekly'&&!weekdays.length)return resultError('VALIDATION','برای روتین هفتگی حداقل یک روز انتخاب کن.');
    if(input.time&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(input.time))return resultError('VALIDATION','ساعت روتین معتبر نیست.');
    if(input.monthlyMode&&!['firstDay','lastDay','specificDay'].includes(input.monthlyMode))return resultError('VALIDATION','نوع تکرار ماهانه معتبر نیست.');
    if(input.monthDay!==undefined&&(!Number.isInteger(Number(input.monthDay))||Number(input.monthDay)<1||Number(input.monthDay)>31))return resultError('VALIDATION','روز ماه باید بین ۱ تا ۳۱ باشد.');
    const time=input.time||'09:00';
    const routine={...clone(input),id:input.id||makeId(),title,time,repeat,weekdays,weekday:weekdays[0]??Number(input.weekday??new Date().getDay()),monthDay:Math.min(31,Math.max(1,Number(input.monthDay)||1)),monthlyMode:['firstDay','lastDay','specificDay'].includes(input.monthlyMode)?input.monthlyMode:'specificDay',monthlyPolicy:input.monthlyPolicy==='firstDay'?'firstDay':'lastDay',category:cleanText(input.category)||'personal',confirm:!!input.confirm,completedDates:[],enabled:true};
    this.routines.push(routine);this.revision++;return resultOk(clone(routine));
  }
  async updateRoutine(id,patch) {
    const i=this.routines.findIndex(x=>x.id===id);
    if(i<0)return resultError('NOT_FOUND','روتین پیدا نشد.');
    if(patch.repeat&&!['daily','weekly','monthly'].includes(patch.repeat))return resultError('VALIDATION','نوع تکرار روتین معتبر نیست.');
    if(patch.time&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(patch.time))return resultError('VALIDATION','ساعت روتین معتبر نیست.');
    if(patch.monthlyMode&&!['firstDay','lastDay','specificDay'].includes(patch.monthlyMode))return resultError('VALIDATION','نوع تکرار ماهانه معتبر نیست.');
    if(patch.monthDay!==undefined&&(!Number.isInteger(Number(patch.monthDay))||Number(patch.monthDay)<1||Number(patch.monthDay)>31))return resultError('VALIDATION','روز ماه باید بین ۱ تا ۳۱ باشد.');
    if(patch.weekdays!==undefined&&(!Array.isArray(patch.weekdays)||patch.weekdays.some(day=>!Number.isInteger(Number(day))||Number(day)<0||Number(day)>6)))return resultError('VALIDATION','روزهای هفته معتبر نیستند.');
    const next={...this.routines[i],...clone(patch)};
    if(Array.isArray(patch.weekdays)&&!patch.repeat)next.repeat='weekly';
    if(next.repeat==='weekly'){
      next.weekdays=[...new Set((Array.isArray(patch.weekdays)?patch.weekdays:(next.weekdays||[])).map(Number))];
      if(!next.weekdays.length)return resultError('VALIDATION','برای روتین هفتگی حداقل یک روز انتخاب کن.');
      next.weekday=next.weekdays[0];
    }
    if(next.repeat!=='weekly')next.weekdays=[];
    this.routines[i]=next;this.revision++;return resultOk(clone(next));
  }
  async deleteRoutine(id) { const i=this.routines.findIndex(x=>x.id===id);if(i<0)return resultError('NOT_FOUND','روتین پیدا نشد.');const [r]=this.routines.splice(i,1);this.revision++;return resultOk(clone(r)); }
}

/* The production app must explicitly provide these methods. No direct access to app globals/state is attempted. */
export class AuraHostAdapter {
  constructor(host) {
    const required=['listTasks','listRoutines','createTask','updateTask','completeTask','deleteTask','createRoutine','updateRoutine','deleteRoutine'];
    if (!host || required.some(k=>typeof host[k]!=='function')) throw new TypeError('A.U.R.A bridge must implement: ' + required.join(', '));
    this.host=host;
  }
  async call(name,...args) { try { const value=await this.host[name](...args); if(value?.ok===false)return value; return resultOk(value?.ok===true && 'data' in value ? value.data : value); } catch(e) { return resultError('HOST_ERROR',e?.message||'خطا در ارتباط با A.U.R.A'); } }
  listTasks(){return this.call('listTasks');} listRoutines(){return this.call('listRoutines');}
  createTask(x){return this.call('createTask',x);} updateTask(id,x){return this.call('updateTask',id,x);} completeTask(id,x){return this.call('completeTask',id,x);} deleteTask(id){return this.call('deleteTask',id);}
  createRoutine(x){return this.call('createRoutine',x);} updateRoutine(id,x){return this.call('updateRoutine',id,x);} deleteRoutine(id){return this.call('deleteRoutine',id);}
}
