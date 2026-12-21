import { cleanText, toEnglishDigits } from './utils.js';

const has=(s,patterns)=>patterns.some(p=>p.test(s));
const localDate = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

export function parseIntent(message, now=new Date()) {
  const raw=cleanText(toEnglishDigits(message)).replace(/^(?:لطفا|لطفاً|لطفاٌ|خواهش می.?کنم)\s*[,،:]?\s*/,'').replace(/^(?:یه|یک)\s+(?=(?:تسک|روتین|کار|وظیفه)\s)/,'').replace(/\s*(?:لطفا|لطفاً)[.!؟?]*$/,'').replace(/[.!؟?]+$/,'').trim();
  const text=raw.toLowerCase();
  if(!text)return {type:'empty'};
  if(has(text,[/^(?:سلام|درود)(?:[\s،,!?.]|$)/,/^(?:hi|hello|hey)(?:\b|$)/i])) return {type:'greeting'};
  if(has(text,[/^(?:کمک|راهنما)(?:[\s،,!?.]|$)/,/^help(?:\b|$)/i])) return {type:'help'};

  if(has(text,[/^(?:تحلیل|وضعیت برنامه|برنامه.?م چطوره|گزارش برنامه|چه کارهایی دارم|برنامه.?م رو بررسی)/,/^برنامه.*(?:تحلیل|بررسی کن)/,/^(?:یه\s*)?گزارش.*(?:برنامه|کارها)/])) return {type:'analysis'};
  if(has(text,[/^(?:روتین.?ها(?:ی من|یم)?(?: را| رو)?(?: نشان بده| نمایش بده)?|فهرست روتین|نمایش روتین|چه روتین)/])) return {type:'routine.list'};
  if(has(text,[/^(?:تقویم|برنامه امروز|برنامه فردا|کارهای این هفته|تسک.?های امروز|کارهای امروز)/])) {
    const range=/پس.?فردا/.test(text)?'dayAfter':/فردا/.test(text)?'tomorrow':/این هفته/.test(text)?'week':/امروز/.test(text)?'today':'all';
    return {type:'calendar.read',range};
  }
  if(has(text,[/^(?:تسک.?ها(?:ی من|یم)?(?: را| رو)?(?: نشان بده| نمایش بده)?|کارهای من|فهرست کار|چه تسک|چه کارهایی ثبت|لیست کار)/])) return {type:'task.list'};
  if(has(text,[/^(?:عقب.?افتاده|عقب افتادم|موعد گذشته|دیر شده|کارهای عقب.?افتاده|تسک.?های عقب.?افتاده)/])) return {type:'analysis'};

  const routineCreate = raw.match(/^(?:روتین\s+)(.+?)\s+(?:رو|را)\s+(?:بساز|ایجاد کن|اضافه کن|ثبت کن)$/i)
    || raw.match(/^(?:(?:یه|یک)\s+)?(?:روتین|برنامه)\s+(?:جدید\s+)?(?:(?:برام|برای من)\s+)?(?:بساز|ایجاد کن|اضافه کن)\s*[:：-]?\s*(.+)$/i)
    || raw.match(/^(?:برام|برای من)\s+(?:(?:یه|یک)\s+)?(?:روتین|برنامه)\s+(?:جدید\s+)?(?:بساز|ایجاد کن|اضافه کن)\s*[:：-]?\s*(.+)$/i);
  if(routineCreate){
    const payload=parseRoutineDetails(routineCreate[1]);
    if(!payload.title) return {type:'clarify',reply:'عنوان روتین را متوجه نشدم. لطفاً نام فعالیت را هم بنویس.'};
    if(payload.repeat==='weekly'&&!payload.weekdays.length) return {type:'clarify',reply:'برای روتین هفتگی، روزهای هفته را هم مشخص کن؛ مثلاً شنبه و دوشنبه.'};
    return {type:'routine.create',payload};
  }
  const routineUpdate=/^(?:روتین|برنامه)\s+/i.test(raw)?parseRoutineUpdate(raw):null;
  if(routineUpdate){
    if(routineUpdate.patch.repeat==='weekly'&&!routineUpdate.patch.weekdays?.length)
      return {type:'clarify',reply:'روتین را هفتگی می‌کنم؛ اما روزهای هفته را هم مشخص کن، مثلاً شنبه و یکشنبه.'};
    return {type:'routine.update',query:routineUpdate.query,patch:routineUpdate.patch};
  }
  const routineDelete=raw.match(/^روتین\s+(.+?)\s+(?:(?:را|رو)\s+)?(?:حذف کن|پاک کن)$/i);
  if(routineDelete)return {type:'routine.delete',query:routineDelete[1]};

  const priorityUpdate=raw.match(/^اولویت\s+(?:تسک\s+)?(.+?)\s+(?:رو|را)\s+(بالا|زیاد|ضروری|مهم|معمولی|عادی|کم|پایین)\s*(?:کن|ببر|تنظیم کن)$/i);
  if(priorityUpdate){
    const priority=/بالا|زیاد|ضروری|مهم/.test(priorityUpdate[2])?'high':/کم|پایین/.test(priorityUpdate[2])?'low':'normal';
    return {type:'task.update',query:priorityUpdate[1],patch:{priority}};
  }
  const taskTimeUpdate=raw.match(/^تسک\s+(.+?)\s+(?:رو|را)\s+(?:به\s+)?(?:ساعت\s*)?(\d{1,2})[:٫](\d{2})\s*(?:کن|تغییر بده|تنظیم کن)$/i);
  if(taskTimeUpdate){
    const hour=Number(taskTimeUpdate[2]),minute=Number(taskTimeUpdate[3]);
    if(hour>23||minute>59)return {type:'clarify',reply:'ساعت واردشده معتبر نیست؛ زمان را به شکل ۱۸:۳۰ بنویس.'};
    return {type:'task.update',query:taskTimeUpdate[1],patch:{time:String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0')}};
  }
  const taskDateUpdate=raw.match(/^تسک\s+(.+?)\s+(?:رو|را)\s+(?:برای\s+)?(امروز|فردا|پس.?فردا)(?:\s+ساعت\s*(\d{1,2})[:٫](\d{2}))?\s*(?:تنظیم کن|ببر|تغییر بده)$/i);
  if(taskDateUpdate){
    const d=new Date(now);
    if(/پس.?فردا/.test(taskDateUpdate[2]))d.setDate(d.getDate()+2);
    else if(/فردا/.test(taskDateUpdate[2]))d.setDate(d.getDate()+1);
    const patch={date:localDate(d)};
    if(taskDateUpdate[3]!==undefined){
      const hour=Number(taskDateUpdate[3]),minute=Number(taskDateUpdate[4]);
      if(hour>23||minute>59)return {type:'clarify',reply:'ساعت واردشده معتبر نیست؛ زمان را به شکل ۱۸:۳۰ بنویس.'};
      patch.time=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
    }
    return {type:'task.update',query:taskDateUpdate[1],patch};
  }

  const update=raw.match(/^(?:ویرایش کن|تغییر بده|اصلاح کن)\s+(.+?)\s+(?:به|و)\s+(.+)$/i);
  if(update)return {type:'task.update',query:update[1],patch:parseTaskDetails(update[2],now)};

  const complete=raw.match(/^(?:تکمیل کن|انجامش بده|علامت بزن|انجام شد)\s+(.+)$/i)
    || raw.match(/^(?:تسک\s+)?(.+?)\s+(?:را|رو)\s*(?:تکمیل کن|انجام بده|علامت بزن)$/i);
  if(complete)return {type:'task.complete',query:complete[1].replace(/\s+(?:را)?\s*$/, '')};
  const remove=raw.match(/^(?:حذف کن|پاک کن|حذف)\s+(.+)$/i)
    || raw.match(/^(?:تسک\s+)?(.+?)\s+(?:را|رو)\s*(?:حذف کن|پاک کن)$/i);
  if(remove)return {type:'task.delete',query:remove[1].replace(/\s+(?:را)?\s*$/, '')};

  const create=raw.match(/^(?:تسک|کار|وظیفه)\s+(.+?)\s+(?:رو|را)\s+(?:بساز|ایجاد کن|اضافه کن|ثبت کن)$/i)
    || raw.match(/^(?:(?:برای من|برام)\s+)?(?:یه\s+|یک\s+)?(?:تسک|کار|وظیفه)\s+(?:جدید\s+)?(?:(?:برای من|برام)\s+)?(?:بساز|ایجاد کن|اضافه کن|ثبت کن)\s*[:：-]?\s*(.+)$/i)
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

function parseRoutineUpdate(raw){
  const patterns=[
    /^(?:روتین\s+)?(.+?)\s+(?:رو|را)\s+(?:به\s+)?(روزانه|هر\s*روز|هفتگی|هر\s*هفته|ماهانه|هر\s*ماه)\s+(?:تغییر\s+بده|تغییر\s+کن|کن|بکن)(.*)$/i,
    /^(?:روتین\s+)?(.+?)\s+(روزانه|هر\s*روز|هفتگی|هر\s*هفته|ماهانه|هر\s*ماه)\s+کن(.*)$/i,
    /^(?:روتین\s+)?(.+?)\s+(?:رو|را)\s+تغییر\s+بده\s+به\s+(روزانه|هر\s*روز|هفتگی|هر\s*هفته|ماهانه|هر\s*ماه)(.*)$/i,
    /^(?:روتین\s+)?(.+?)\s+(?:رو|را)\s+(?:فقط\s+)?(?:روزهای?\s+)?(شنبه|یکشنبه|يکشنبه|دوشنبه|سه.?شنبه|چهارشنبه|پنجشنبه|جمعه)(?:\s*(?:و|،|,)\s*(شنبه|یکشنبه|يکشنبه|دوشنبه|سه.?شنبه|چهارشنبه|پنجشنبه|جمعه))*(?:\s+کن|تنظیم کن|قرار بده)$/i,
    /^(?:روتین\s+)?(.+?)\s+(?:رو|را)?\s*(?:ساعت\s*)?(\d{1,2})(?:[:٫](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|ق\.?ظ|ب\.?ظ)?\s+(?:کن|تغییر بده|تنظیم کن)$/i
  ];
  let match=null,patternIndex=-1;
  for(let i=0;i<patterns.length;i++){match=raw.match(patterns[i]);if(match){patternIndex=i;break;}}
  if(!match)return null;
  let query=match[1].replace(/^روتین\s+/i,'').replace(/\s+(?:رو|را)$/,'').replace(/[،,؛;]+$/,'').trim();
  if(!query)return null;
  const patch={};
  let daySource=raw;
  if(patternIndex<=2){
    const cadence=match[2].replace(/\s/g,'');
    patch.repeat=/هفتگی|هرهفته/i.test(cadence)?'weekly':/ماهانه|هرماه/i.test(cadence)?'monthly':'daily';
  } else if(patternIndex===3){
    patch.repeat='weekly';
  }
  const names=[
    [/یکشنبه|يکشنبه|sunday/i,0],[/دوشنبه|monday/i,1],[/سه.?شنبه|tuesday/i,2],
    [/چهارشنبه|wednesday/i,3],[/پنجشنبه|thursday/i,4],[/جمعه|friday/i,5],
    [/(?:^|[\s،,و])شنبه(?:$|[\s،,و])|saturday/i,6]
  ];
  const weekdays=[...new Set(names.filter(([re])=>re.test(daySource)).map(([,day])=>day))];
  if(patch.repeat==='weekly'||patternIndex===3)patch.weekdays=weekdays;
  if(patch.repeat==='monthly'){
    if(/اول هر ماه|ابتدای هر ماه/.test(daySource))patch.monthlyMode='firstDay';
    else if(/آخر هر ماه|پایان هر ماه/.test(daySource))patch.monthlyMode='lastDay';
    else {
      const d=daySource.match(/روز\s*(\d{1,2})/);
      if(d){patch.monthlyMode='specificDay';patch.monthDay=Math.min(31,Math.max(1,Number(d[1])));}
    }
  }
  if(patternIndex===4){
    let hour=Number(match[2]),minute=Number(match[3]||0);
    const meridiem=(match[4]||'').toLowerCase().replace(/\s/g,'');
    if(hour>23||minute>59||(meridiem&&hour>12))return null;
    if(/^(pm|p\.m\.|ب\.?ظ)$/.test(meridiem)&&hour<12)hour+=12;
    if(/^(am|a\.m\.|ق\.?ظ)$/.test(meridiem)&&hour===12)hour=0;
    patch.time=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
  } else {
    const time=daySource.match(/(?:ساعت\s*)?(\d{1,2})(?:[:٫](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|ق\.?ظ|ب\.?ظ)?/i);
    if(time&&(time[2]!==undefined||time[3])){
      let hour=Number(time[1]),minute=Number(time[2]||0);
      const meridiem=(time[3]||'').toLowerCase().replace(/\s/g,'');
      if(hour>23||minute>59||(meridiem&&hour>12))return null;
      if(/^(pm|p\.m\.|ب\.?ظ)$/.test(meridiem)&&hour<12)hour+=12;
      if(/^(am|a\.m\.|ق\.?ظ)$/.test(meridiem)&&hour===12)hour=0;
      patch.time=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
    }
  }
  return Object.keys(patch).length?{query,patch}:null;
}

function parseRoutineDetails(raw){
  const source=cleanText(toEnglishDigits(raw));
  let title=source;
  const timeMatch=source.match(/(?:ساعت\s*)?(\d{1,2})(?:[:٫](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.|ق\.?ظ|ب\.?ظ)?/i);
  let time='09:00';
  if(timeMatch && (timeMatch[2]!==undefined || timeMatch[3])){
    let hour=Number(timeMatch[1]), minute=Number(timeMatch[2]||0);
    const meridiem=(timeMatch[3]||'').toLowerCase().replace(/\s/g,'');
    if(minute>59 || hour>23 || (!meridiem && hour>23)) return {title:'',time,repeat:'daily',weekdays:[]};
    if(/^(pm|p\.m\.|ب\.?ظ)$/.test(meridiem)){if(hour<12)hour+=12;}
    else if(/^(am|a\.m\.|ق\.?ظ)$/.test(meridiem)){if(hour===12)hour=0;}
    else if(meridiem && hour>12)return {title:'',time,repeat:'daily',weekdays:[]};
    time=`${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
    title=title.replace(timeMatch[0],' ');
  }
  const weekdayNames=[
    [/یکشنبه|يکشنبه|sunday/,'0'],[/دوشنبه|monday/,'1'],[/سه.?شنبه|tuesday/,'2'],
    [/چهارشنبه|wednesday/,'3'],[/پنجشنبه|thursday/,'4'],[/جمعه|friday/,'5'],[/(?:^|[\s،,])شنبه(?:$|[\s،,])|saturday/,'6']
  ];
  const weekdays=weekdayNames.filter(([re])=>re.test(source.toLowerCase())).map(([,day])=>Number(day));
  let repeat='daily', monthlyMode='specificDay', monthDay=1;
  if(/اول هر ماه|ابتدای هر ماه/.test(source)) {repeat='monthly';monthlyMode='firstDay';}
  else if(/آخر هر ماه|پایان هر ماه/.test(source)) {repeat='monthly';monthlyMode='lastDay';}
  else if(/روز\s*(\d{1,2})\s*(?:ام\s*)?هر ماه/.test(source)){repeat='monthly';monthDay=Number(source.match(/روز\s*(\d{1,2})\s*(?:ام\s*)?هر ماه/)[1]);}
  else if(weekdays.length || /هر هفته|هفتگی/.test(source)) repeat='weekly';
  title=title
    .replace(/هر\s*روز|هرروز|روزانه|daily|every day|هر هفته|هفتگی|weekly|هر ماه|ماهانه|monthly|اول هر ماه|ابتدای هر ماه|آخر هر ماه|پایان هر ماه/gi,' ')
    .replace(/روز\s*\d{1,2}\s*(?:ام\s*)?هر ماه/gi,' ')
    .replace(/یکشنبه|يکشنبه|دوشنبه|سه.?شنبه|چهارشنبه|پنجشنبه|جمعه|شنبه|sunday|monday|tuesday|wednesday|thursday|friday|saturday/gi,' ')
    .replace(/(?:ساعت\s*)?\d{1,2}(?:[:٫]\d{2})?\s*(?:am|pm|a\.m\.|p\.m\.|ق\.?ظ|ب\.?ظ)?/gi,' ')
    .replace(/^(?:برای|به)\s+/,'').replace(/[،,؛;]+$/,'').trim();
  let category='personal';
  if(/ورزش|تمرین|باشگاه|سلامت/.test(title))category='health';
  else if(/درس|مطالعه|دانشگاه|امتحان/.test(title))category='study';
  else if(/کار|پروژه|جلسه|شغل/.test(title))category='work';
  return {title,time,repeat,weekdays,weekday:weekdays[0]??new Date().getDay(),monthDay,monthlyMode,monthlyPolicy:'lastDay',category,confirm:false};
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
