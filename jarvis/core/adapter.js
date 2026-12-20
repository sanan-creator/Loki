import { cleanText, makeId, resultError, resultOk } from './utils.js';

const clone = value => typeof structuredClone === 'function' ? structuredClone(value) : JSON.parse(JSON.stringify(value));
const normalizeTask = input => {
  const title = cleanText(input?.title);
  if (!title || title.length > 180) throw new TypeError('عنوان تسک باید بین ۱ تا ۱۸۰ نویسه باشد.');
  if (input.date && Number.isNaN(new Date(input.date).getTime())) throw new TypeError('تاریخ تسک معتبر نیست.');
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
  async createRoutine(input) { const title=cleanText(input?.title); if(!title) return resultError('VALIDATION','عنوان روتین الزامی است.'); const routine={...clone(input),id:input.id||makeId(),title}; this.routines.push(routine); this.revision++; return resultOk(clone(routine)); }
  async updateRoutine(id,patch) { const i=this.routines.findIndex(x=>x.id===id); if(i<0)return resultError('NOT_FOUND','روتین پیدا نشد.'); this.routines[i]={...this.routines[i],...clone(patch)};this.revision++;return resultOk(clone(this.routines[i])); }
  async deleteRoutine(id) { const i=this.routines.findIndex(x=>x.id===id);if(i<0)return resultError('NOT_FOUND','روتین پیدا نشد.');const [r]=this.routines.splice(i,1);this.revision++;return resultOk(clone(r)); }
}

/* The production app must explicitly provide these methods. No direct access to app globals/state is attempted. */
export class AuraHostAdapter {
  constructor(host) {
    const required=['listTasks','listRoutines','createTask','updateTask','completeTask','deleteTask','createRoutine','updateRoutine','deleteRoutine'];
    if (!host || required.some(k=>typeof host[k]!=='function')) throw new TypeError("A.U.R.A bridge must implement: ${required.join(', ')}");
    this.host=host;
  }
  async call(name,...args) { try { const value=await this.host[name](...args); if(value?.ok===false)return value; return resultOk(value?.ok===true && 'data' in value ? value.data : value); } catch(e) { return resultError('HOST_ERROR',e?.message||'خطا در ارتباط با A.U.R.A'); } }
  listTasks(){return this.call('listTasks');} listRoutines(){return this.call('listRoutines');}
  createTask(x){return this.call('createTask',x);} updateTask(id,x){return this.call('updateTask',id,x);} completeTask(id,x){return this.call('completeTask',id,x);} deleteTask(id){return this.call('deleteTask',id);}
  createRoutine(x){return this.call('createRoutine',x);} updateRoutine(id,x){return this.call('updateRoutine',id,x);} deleteRoutine(id){return this.call('deleteRoutine',id);}
}
