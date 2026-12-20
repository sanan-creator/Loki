import { cleanText, toEnglishDigits } from './utils.js';

const has=(s,patterns)=>patterns.some(p=>p.test(s));
export function parseIntent(message, now=new Date()) {
  const text=cleanText(toEnglishDigits(message)).toLowerCase();
  if(!text)return {type:'empty'};
  if(has(text,[/^(سلام|درود|hi|hello|hey)(?:\b|$)/])) return {type:'greeting'};
  if(has(text,[/^(کمک|راهنما|help)\b/])) return {type:'help'};
  if(has(text,[/تحلیل|وضعیت برنامه|برنامه.?م چطوره|گزارش برنامه|چه کارهایی دارم/])) return {type:'analysis'};
  if(has(text,[/روتین.?ها|فهرست روتین|نمایش روتین/])) return {type:'routine.list'};
  if(has(text,[/تقویم|برنامه امروز|برنامه فردا|کارهای این هفته/])) return {type:'calendar.read'};
  if(has(text,[/تسک.?ها|کارهای من|فهرست کار|چه تسک|چه کار/])) return {type:'task.list'};
  if(has(text,[/عقب.?افتاده|عقب افتادم|موعد گذشته/])) return {type:'analysis'};
  const routineCreate=text.match(/^(?:روتین|برنامه)\s+(?:جدید\s+)?(?:بساز|ایجاد کن|اضافه کن)\s*[:：-]?\s*(.+)$/);
  if(routineCreate)return {type:'routine.create',payload:{title:cleanText(routineCreate[1])}};
  const routineDelete=text.match(/^روتین\s+(.+?)\s+(?:را\s+)?(?:حذف کن|پاک کن)$/);
  if(routineDelete)return {type:'routine.delete',query:routineDelete[1]};
  const update=text.match(/^(?:ویرایش کن|تغییر بده|اصلاح کن)\s+(.+?)\s+(?:به|و)\s+(.+)$/);
  if(update)return {type:'task.update',query:update[1],patch:parseTaskDetails(update[2],now)};
  const complete=text.match(/(?:انجام شد|تکمیل کن|انجامش بده|complete)\s+(.+)/);
  if(complete)return {type:'task.complete',query:complete[1]};
  const remove=text.match(/(?:حذف کن|پاک کن|delete)\s+(.+)/);
  if(remove)return {type:'task.delete',query:remove[1]};
  const create=text.match(/^(?:یک\s+)?(?:تسک|کار|وظیفه)\s+(?:جدید\s+)?(?:بساز|ایجاد کن|اضافه کن)\s*[:：-]?\s*(.+)$/) || text.match(/^(?:اضافه کن|ثبت کن)\s+(.+)$/);
  if(create){const parsed=parseTaskDetails(create[1],now);return {type:'task.create',payload:parsed};}
  const natural=text.match(/^(?:یادم بنداز|یادآوری کن|باید|لازمه)\s+(.+)$/);
  if(natural)return {type:'task.create',payload:parseTaskDetails(natural[1],now)};
  return {type:'unknown',text};
}
function parseTaskDetails(raw,now){
  let title=cleanText(raw).replace(/(پس.?فردا|فردا|امروز)/g,'').replace(/(اولویت بالا|مهم)/g,'').trim();
  let date='';
  if(/فردا/.test(raw)){const d=new Date(now);d.setDate(d.getDate()+1);date=d.toISOString().slice(0,10);}
  else if(/پس.?فردا/.test(raw)){const d=new Date(now);d.setDate(d.getDate()+2);date=d.toISOString().slice(0,10);}
  else if(/امروز/.test(raw))date=now.toISOString().slice(0,10);
  const time=raw.match(/(?:ساعت\s*)?(\d{1,2}):(\d{2})/);
  const priority=/اولویت بالا|مهم/.test(raw)?'high':'normal';
  title=title.replace(/(?:ساعت\s*)?\d{1,2}:\d{2}/,'').replace(/[,،؛;]+$/,'').trim();
  return {title,date,time:time?`${String(Number(time[1])).padStart(2,'0')}:${time[2]}`:'',priority,category:'personal'};
}
