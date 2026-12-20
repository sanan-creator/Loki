import { cleanText, toEnglishDigits } from './utils.js';

const has=(s,patterns)=>patterns.some(p=>p.test(s));
const localDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

export function parseIntent(message, now=new Date()) {
  const raw=cleanText(toEnglishDigits(message));
  const text=raw.toLowerCase();
  if(!text)return {type:'empty'};
  if(has(text,[/^(سلام|درود|hi|hello|hey)(?:\b|$)/])) return {type:'greeting'};
  if(has(text,[/^(کمک|راهنما|help)(?:\b|$)/])) return {type:'help'};

  if(has(text,[/تحلیل|وضعیت برنامه|برنامه.?م چطوره|گزارش برنامه|چه کارهایی دارم|برنامه.?م رو بررسی/])) return {type:'analysis'};
  if(has(text,[/روتین.?ها|فهرست روتین|نمایش روتین|چه روتین/])) return {type:'routine.list'};
  if(has(text,[/تقویم|برنامه امروز|برنامه فردا|کارهای این هفته|تسک.?های امروز|کارهای امروز/])) return {type:'calendar.read'};
  if(has(text,[/تسک.?ها|کارهای من|فهرست کار|چه تسک|چه کارهایی ثبت|لیست کار/])) return {type:'task.list'};
  if(has(text,[/عقب.?افتاده|عقب افتادم|موعد گذشته|دیر شده/])) return {type:'analysis'};

  const routineCreate=raw.match(/^(?:روتین|برنامه)\s+(?:جدید\s+)?(?:بساز|ایجاد کن|اضافه کن)\s*[:：-]?\s*(.+)$/i);
  if(routineCreate)return {type:'routine.create',payload:{title:cleanText(routineCreate[1])}};
  const routineDelete=raw.match(/^روتین\s+(.+?)\s+(?:را\s+)?(?:حذف کن|پاک کن)$/i);
  if(routineDelete)return {type:'routine.delete',query:routineDelete[1]};

  const update=raw.match(/^(?:ویرایش کن|تغییر بده|اصلاح کن)\s+(.+?)\s+(?:به|و)\s+(.+)$/i);
  if(update)return {type:'task.update',query:update[1],patch:parseTaskDetails(update[2],now)};

  const complete=raw.match(/^(?:تکمیل کن|انجامش بده|علامت بزن|انجام شد)\s+(.+)$/i);
  if(complete)return {type:'task.complete',query:complete[1].replace(/\s+(?:را)?\s*$/, '')};
  const remove=raw.match(/^(?:حذف کن|پاک کن|حذف)\s+(.+)$/i);
  if(remove)return {type:'task.delete',query:remove[1].replace(/\s+(?:را)?\s*$/, '')};

  const create=raw.match(/^(?:یک\s+)?(?:تسک|کار|وظیفه)\s+(?:جدید\s+)?(?:بساز|ایجاد کن|اضافه کن|ثبت کن)\s*[:：-]?\s*(.+)$/i)
    || raw.match(/^(?:اضافه کن|ثبت کن|ایجاد کن)\s+(.+)$/i)
    || raw.match(/^(?:یادم بنداز|یادآوری کن|باید|لازمه)\s+(.+)$/i)
    || raw.match(/^(?:برای\s+)?(.+?)\s+(?:را\s+)?(?:برنامه.?ریزی کن|ثبت کن|اضافه کن)(?:\s+ساعت\s*\d{1,2}[:٫]\d{2})?$/i);
  if(create){
    const detailsSource=/(?:برنامه.?ریزی کن|به عنوان تسک ثبت کن)/i.test(raw)?raw:create[1];
    const payload=parseTaskDetails(detailsSource,now);
    if(!payload.title)return {type:'clarify',reply:'عنوان تسک را متوجه نشدم. لطفاً نام کاری را که باید ثبت شود واضح‌تر بنویس.'};
    return {type:'task.create',payload};
  }
  return {type:'unknown',text:raw};
}

function parseTaskDetails(raw,now){
  const source=cleanText(toEnglishDigits(raw));
  let title=source;
  let date='';
  if(/پس.?فردا/.test(source)){const d=new Date(now);d.setDate(d.getDate()+2);date=localDate(d);}
  else if(/فردا/.test(source)){const d=new Date(now);d.setDate(d.getDate()+1);date=localDate(d);}
  else if(/امروز/.test(source))date=localDate(now);
  const time=source.match(/(?:ساعت\s*)?(\d{1,2})[:٫](\d{2})/);
  const priority=/اولویت بالا|مهم|ضروری/.test(source)?'high':'normal';
  let category='personal';
  if(/درس|مطالعه|دانشگاه|امتحان|تمرین درسی/.test(source))category='study';
  else if(/ورزش|تمرین|باشگاه|سلامت|پزشک/.test(source))category='health';
  else if(/کار|پروژه|جلسه|شغل/.test(source))category='work';
  title=title
    .replace(/پس.?فردا|فردا|امروز/g,'').replace(/^برای\s+/,'')
    .replace(/اولویت بالا|مهم|ضروری/g,'')
    .replace(/(?:ساعت\s*)?\d{1,2}[:٫]\d{2}/,'')
    .replace(/برنامه.?ریزی کن|به عنوان تسک ثبت کن|ثبت کن|اضافه کن/g,'')
    .replace(/\s+را$/,'')
    .replace(/(?:برای|در)\s*$/,'')
    .replace(/[,،؛;]+$/,'')
    .trim();
  return {title,date,time:time?String(Number(time[1])).padStart(2,'0')+`:${time[2]}`:'',priority,category};
}
