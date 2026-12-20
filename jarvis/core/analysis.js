import { cleanText } from './utils.js';

const dateOf = x => { if(!x?.date)return null; const m=String(x.date).match(/^(\d{4})-(\d{2})-(\d{2})$/); const d=m?new Date(Number(m[1]),Number(m[2])-1,Number(m[3])):new Date(x.date); return Number.isNaN(d.getTime()) ? null : d; };
const minutes = value => { if(!value)return null; const m=String(value).match(/^(\d{1,2}):(\d{2})$/); return m ? Number(m[1])*60+Number(m[2]) : null; };
export function analyzeWorkspace(tasks=[], routines=[], now=new Date()) {
  const open=tasks.filter(t=>!t.completed && !t.done);
  const overdue=open.filter(t=>{const d=dateOf(t);return d && d<new Date(now.getFullYear(),now.getMonth(),now.getDate());});
  const today=open.filter(t=>{const d=dateOf(t);return d && d.toDateString()===now.toDateString();});
  const undated=open.filter(t=>!t.date);
  const high=open.filter(t=>['high','urgent','زیاد','بالا'].includes(String(t.priority).toLowerCase()));
  const byDay=new Map();
  for(const t of open){const d=dateOf(t);if(!d)continue;const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;byDay.set(key,[...(byDay.get(key)||[]),t]);}
  const conflicts=[];
  for(const [day,items] of byDay){
    const sorted=items.map(t=>({...t,_m:minutes(t.time)})).filter(t=>t._m!==null).sort((a,b)=>a._m-b._m);
    for(let i=1;i<sorted.length;i++) if(sorted[i]._m===sorted[i-1]._m) conflicts.push({date:day,items:[sorted[i-1],sorted[i]],reason:'دو تسک در یک ساعت ثبت شده‌اند.'});
  }
  const suggestions=[];
  if(overdue.length)suggestions.push(`${overdue.length} تسک عقب‌افتاده داری؛ بهتر است ابتدا آن‌ها را مرور کنی.`);
  if(high.length)suggestions.push(`${high.length} تسک با اولویت بالا وجود دارد.`);
  if(conflicts.length)suggestions.push(`${conflicts.length} مورد تداخل زمانی پیدا شد.`);
  if(undated.length)suggestions.push(`${undated.length} تسک بدون تاریخ ثبت شده است.`);
  if(!suggestions.length)suggestions.push('در داده‌های فعلی مورد فوری یا تداخل آشکاری پیدا نشد.');
  return { totals:{tasks:tasks.length,open:open.length,completed:tasks.length-open.length,routines:routines.length,overdue:overdue.length,today:today.length,highPriority:high.length,undated:undated.length}, overdue:overdue.map(cleanTask), today:today.map(cleanTask), conflicts:conflicts.map(c=>({date:c.date,ids:c.items.map(x=>x.id),titles:c.items.map(x=>x.title),reason:c.reason})), suggestions };
}
function cleanTask(t){return {id:t.id,title:cleanText(t.title),date:t.date||'',time:t.time||'',priority:t.priority||'normal'};}
