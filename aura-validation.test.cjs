const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const root = path.resolve(__dirname);
const read = name => fs.readFileSync(path.join(root, name), 'utf8');

function loadWorker() {
  const source = read('notification-worker.js')
    .replace(/export default\s*\{[\s\S]*$/, '');
  const context = {
    Intl, Date, Math, Number, Array, Object, String, Set, Map, JSON,
    TextEncoder, TextDecoder, Uint8Array, URL, Response, Request,
    crypto: webcrypto, console, fetch: global.fetch, btoa, atob
  };
  vm.createContext(context);
  vm.runInContext(
    source + '\n;globalThis.__test = {' +
    'validTimeZone, resolveFallbackTimezone, resolveDeviceTimezone, isDue, jalaliParts,' +
    'jalaliMonthLength, routineMatches, routineReminderOccurrenceWithCatchUp, ROUTINE_CATCH_UP_WINDOW_MINUTES, taskReminderOccurrence, FcmSendError, sendPush, claimDelivery,' +
    'DELIVERY_WINDOW_MINUTES, CLAIM_LEASE_MS, taskReminderOccurrenceWithCatchUp, CATCH_UP_WINDOW_MINUTES,' +
    'setFetch: fn => { globalThis.fetch = fn; }};',
    context,
    { filename: 'notification-worker.js' }
  );
  return context.__test;
}

function loadAppCalendar() {
  const source = read('app.js');
  const start = source.indexOf('  const jalaliBreaks = [');
  const end = source.indexOf('  function shiftJalaliMonth(date,delta)', start);
  assert.ok(start >= 0 && end > start, 'App Jalali calendar functions must exist');
  const context = { Date, Math, Number, Array, Object, String, RangeError };
  vm.createContext(context);
  vm.runInContext(
    source.slice(start, end) +
    '\n;globalThis.__test = {jalaliParts, jalaliMonthLength};',
    context,
    { filename: 'app-calendar.js' }
  );
  return context.__test;
}

const worker = loadWorker();

test('JavaScript and release configuration are aligned to app v55 and stylesheet v53', () => {
  for (const file of ['app.js', 'sw.js', 'notification-worker.js']) {
    assert.ok(fs.statSync(path.join(root, file)).size > 1000, `${file} exists`);
  }
  for (const file of ['manifest.webmanifest', 'firebase.json', 'firestore.indexes.json']) {
    assert.doesNotThrow(() => JSON.parse(read(file)), `${file} is valid JSON`);
  }
  const index = read('index.html');
  const sw = read('sw.js');
  assert.match(index, /styles\.css\?v=53/);
  assert.match(index, /app\.js\?v=55/);
  assert.match(sw, /aura-cache-release-v55/);
  assert.match(sw, /\.\/styles\.css\?v=53/);
  assert.match(sw, /\.\/app\.js\?v=55/);
});

test('all five required themes and monthly modes remain available', () => {
  const app = read('app.js');
  const index = read('index.html');
  const css = read('styles.css');
  for (const theme of ['loki', 'spider', 'cyber', 'obsidian', 'arctic']) {
    assert.ok(app.includes(theme), `theme ${theme} is present`);
  }
  for (const mode of ['specificDay', 'firstDay', 'lastDay']) {
    assert.ok(index.includes(`value="${mode}"`), `monthly mode ${mode} is present`);
  }
  assert.ok(!index.includes('routineMonthlyPolicy'), 'removed monthly policy control stays absent');
  assert.match(app, /routineMonthlyMode/);
  assert.match(app, /Array\.from\(\{length:21\},\(_,i\)=>1390\+i\)/);
  assert.match(app, /document\.documentElement\.dir/);
  for (const color of ['#28101d', '#111a2a', '#e63950', '#2f72d9', '#080c16']) {
    assert.ok(css.includes(color), `Spider palette includes ${color}`);
  }
  assert.ok(!css.includes('#fff0f2') && !css.includes('#ffe5e9'), 'Spider palette contains no pink surfaces');
});

test('timezone validation rejects missing values instead of accepting host default', () => {
  assert.equal(worker.validTimeZone('Asia/Tehran'), true);
  assert.equal(worker.validTimeZone('UTC'), true);
  assert.equal(worker.validTimeZone(undefined), false);
  assert.equal(worker.validTimeZone(null), false);
  assert.equal(worker.validTimeZone(''), false);
  assert.equal(worker.validTimeZone('Not/A_Real_Zone'), false);
});

test('timezone fallback uses workspace first and only one agreed valid sibling zone', () => {
  assert.equal(
    worker.resolveFallbackTimezone('Europe/London', ['Asia/Tehran', 'Europe/London']),
    'Europe/London'
  );
  assert.equal(
    worker.resolveFallbackTimezone(undefined, [undefined, 'Asia/Tehran', null]),
    'Asia/Tehran'
  );
  assert.equal(
    worker.resolveFallbackTimezone(undefined, ['Asia/Tehran', 'Europe/London']),
    null
  );
  assert.equal(worker.resolveFallbackTimezone(undefined, [undefined, null, '']), null);
  assert.equal(worker.resolveDeviceTimezone('Asia/Tokyo', 'Europe/London', ['Europe/London']), 'Asia/Tokyo');
  assert.equal(worker.resolveDeviceTimezone(undefined, 'Europe/London', ['Asia/Tokyo']), 'Europe/London');
  assert.equal(worker.resolveDeviceTimezone(undefined, undefined, [undefined, 'Asia/Tehran']), 'Asia/Tehran');
  assert.equal(worker.resolveDeviceTimezone(undefined, undefined, ['Asia/Tehran', 'Europe/London']), null);
});

test('delivery lease expires before the nine-minute one-time due window closes', () => {
  assert.equal(worker.DELIVERY_WINDOW_MINUTES, 9);
  assert.ok(worker.CLAIM_LEASE_MS < worker.DELIVERY_WINDOW_MINUTES * 60 * 1000);
  assert.equal(worker.CLAIM_LEASE_MS, 3 * 60 * 1000);
  assert.equal(worker.isDue('09:00', { hour: '09', minute: '00' }), true);
  assert.equal(worker.isDue('09:00', { hour: '09', minute: '09' }), true);
  assert.equal(worker.isDue('09:00', { hour: '09', minute: '10' }), false);
  assert.equal(worker.isDue('24:00', { hour: '09', minute: '00' }), false);
});

test('weekly and monthly recurrence modes match their selected dates', () => {
  const start = Date.UTC(2026, 2, 1);
  let firstDay = null;
  let lastDay = null;
  for (let t = start; t < Date.UTC(2026, 3, 20); t += 86400000) {
    const date = new Date(t);
    const local = {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate()
    };
    const p = worker.jalaliParts(local);
    if (p.year === 1405 && p.month === 1 && p.day === 1) firstDay = local;
    if (p.year === 1404 && p.month === 12 &&
        p.day === worker.jalaliMonthLength(p.year, p.month)) lastDay = local;
  }
  assert.ok(firstDay, 'test date for first day of Jalali month found');
  assert.ok(lastDay, 'test date for last day of Jalali month found');
  const firstLocal = { ...firstDay, weekday: 0, hour: '09', minute: '00' };
  const lastLocal = { ...lastDay, weekday: 0, hour: '09', minute: '00' };
  assert.equal(worker.routineMatches({ enabled: true, time: '09:00', repeat: 'monthly', monthlyMode: 'firstDay' }, firstLocal), true);
  assert.equal(worker.routineMatches({ enabled: true, time: '09:00', repeat: 'monthly', monthlyMode: 'lastDay' }, lastLocal), true);
  assert.equal(worker.routineMatches({ enabled: true, time: '09:00', repeat: 'weekly', weekdays: [0, 3] }, firstLocal), true);
  assert.equal(worker.routineMatches({ enabled: true, time: '09:00', repeat: 'weekly', weekdays: [3] }, firstLocal), false);
  assert.equal(worker.routineMatches({ enabled: true, time: '09:00', repeat: 'daily' }, firstLocal), true);
  const esfandLength = worker.jalaliMonthLength(1404, 12);
  const esfandLast = { year: 2026, month: 3, day: 20, weekday: 5, hour: '09', minute: '00' };
  assert.equal(esfandLength, 29);
  assert.equal(worker.routineMatches({ enabled: true, time: '09:00', repeat: 'monthly', monthDay: 31 }, esfandLast), true, 'legacy missing-day policy defaults to the last day');
});

test('routine catch-up delivers recent daily, weekly, and Jalali monthly occurrences once', () => {
  const now = new Date('2026-12-10T05:42:00Z'); // 09:12 in Asia/Tehran
  const localDate = '2026-12-10';
  const base = {
    id: 'routine-catch-up',
    enabled: true,
    time: '09:00',
    modifiedAt: 789
  };

  const daily = worker.routineReminderOccurrenceWithCatchUp(
    { ...base, repeat: 'daily' }, now, 'Asia/Tehran'
  );
  assert.ok(daily);
  assert.equal(daily.ageMinutes, 12);
  assert.match(daily.eventKey, /^routine:routine-catch-up:2026-12-10:09:00:rev:789$/);
  assert.equal(daily.local.date, localDate);

  const weekly = worker.routineReminderOccurrenceWithCatchUp(
    { ...base, repeat: 'weekly', weekdays: [4] }, now, 'Asia/Tehran'
  );
  assert.ok(weekly);
  assert.equal(weekly.eventKey, daily.eventKey);

  const wrongWeekday = worker.routineReminderOccurrenceWithCatchUp(
    { ...base, repeat: 'weekly', weekdays: [1] }, now, 'Asia/Tehran'
  );
  assert.equal(wrongWeekday, null);

  const jalali = worker.jalaliParts({ year: 2026, month: 12, day: 10 });
  const monthly = worker.routineReminderOccurrenceWithCatchUp(
    { ...base, repeat: 'monthly', monthlyMode: 'specificDay', monthDay: jalali.day },
    now, 'Asia/Tehran'
  );
  assert.ok(monthly);
  assert.equal(monthly.eventKey, daily.eventKey);

  const completed = worker.routineReminderOccurrenceWithCatchUp(
    { ...base, repeat: 'daily', confirm: true, completedDates: [localDate] },
    now, 'Asia/Tehran'
  );
  assert.equal(completed, null);

  const delayedButRecoverable = worker.routineReminderOccurrenceWithCatchUp(
    { ...base, repeat: 'daily' },
    new Date('2026-12-10T05:58:00Z'), // 09:28, 28 minutes after 09:00
    'Asia/Tehran'
  );
  assert.ok(delayedButRecoverable);
  assert.equal(delayedButRecoverable.ageMinutes, 28);

  const tooLate = worker.routineReminderOccurrenceWithCatchUp(
    { ...base, repeat: 'daily' },
    new Date('2026-12-10T06:31:00Z'), // 10:01, 61 minutes after 09:00
    'Asia/Tehran'
  );
  assert.equal(tooLate, null);
  assert.equal(worker.ROUTINE_CATCH_UP_WINDOW_MINUTES, 30);
});

test('Worker Jalali conversion matches the application calendar across 2000–2035', () => {
  const app = loadAppCalendar();
  for (let t = Date.UTC(2000, 0, 1); t < Date.UTC(2036, 0, 1); t += 86400000) {
    const date = new Date(t);
    const local = {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate()
    };
    assert.deepEqual(
      { ...worker.jalaliParts(local) },
      { ...app.jalaliParts(date) },
      `calendar parity at ${date.toISOString().slice(0, 10)}`
    );
  }
  for (let year = 1300; year <= 1500; year++) {
    for (let month = 1; month <= 12; month++) {
      assert.equal(
        worker.jalaliMonthLength(year, month),
        app.jalaliMonthLength(year, month),
        `month length parity at ${year}/${month}`
      );
    }
  }
});


test('Firestore FAILED_PRECONDITION is surfaced instead of treated as a duplicate', async () => {
  worker.setFetch(async () => new Response(JSON.stringify({
    error: { status:'FAILED_PRECONDITION', message:'Unexpected precondition failure' }
  }), { status:400, headers:{'content-type':'application/json'} }));
  await assert.rejects(
    worker.claimDelivery({FIREBASE_PROJECT_ID:'loki-2d9d9'},'access','test',
      'task:precondition:2026-12-11:09:00','Reminder','Body','device-1'),
    /Firestore POST :commit failed \(400\)/
  );
  worker.setFetch(global.fetch);
});

test('stale delivery claims can be reclaimed with Firestore update-time protection', async () => {
  let patchUrl = '';
  worker.setFetch(async (url, options = {}) => {
    if (String(url).includes(':commit')) {
      return new Response(JSON.stringify({ error: { status: 'ALREADY_EXISTS' } }), {
        status: 409, headers: { 'content-type': 'application/json' }
      });
    }
    if ((options.method || 'GET') === 'GET') {
      return new Response(JSON.stringify({
        name: 'projects/loki-2d9d9/databases/(default)/documents/users/test/notificationDeliveries/marker',
        updateTime: '2026-12-07T10:00:00.000000Z',
        fields: {
          status: { stringValue: 'sending' },
          createdAt: { stringValue: new Date(Date.now() - 4 * 60 * 1000).toISOString() }
        }
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (options.method === 'PATCH') {
      patchUrl = String(url);
      return new Response('{}', { status: 200 });
    }
    throw new Error(`Unexpected mocked request: ${options.method} ${url}`);
  });

  const claim = await worker.claimDelivery(
    { FIREBASE_PROJECT_ID: 'loki-2d9d9' }, 'access', 'test',
    'task:1:2026-12-07:09:00', 'Reminder', 'Body', 'device-1'
  );
  assert.equal(claim.claimed, true);
  assert.ok(claim.claimId);
  assert.match(patchUrl, /currentDocument\.updateTime=/);
  assert.match(patchUrl, /updateMask\.fieldPaths=status/);

  worker.setFetch(async (url, options = {}) => {
    if (String(url).includes(':commit')) {
      return new Response(JSON.stringify({ error: { status: 'ALREADY_EXISTS' } }), { status: 409 });
    }
    return new Response(JSON.stringify({
      updateTime: '2026-12-07T10:00:00.000000Z',
      fields: {
        status: { stringValue: 'sending' },
        createdAt: { stringValue: new Date(Date.now() - 60 * 1000).toISOString() }
      }
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  });
  const freshClaim = await worker.claimDelivery(
    { FIREBASE_PROJECT_ID: 'loki-2d9d9' }, 'access', 'test',
    'task:2:2026-12-07:09:00', 'Reminder', 'Body', 'device-1'
  );
  assert.equal(freshClaim.claimed, false);
  worker.setFetch(global.fetch);
});

test('FCM send maps provider errors and emits a data-only reminder payload', async () => {
  worker.setFetch(async () => new Response(JSON.stringify({
    error: {
      message: 'Requested entity was not found.',
      details: [{ '@type': 'type.googleapis.com/google.firebase.fcm.v1.FcmError', errorCode: 'UNREGISTERED' }]
    }
  }), { status: 404, headers: { 'content-type': 'application/json' } }));
  await assert.rejects(
    worker.sendPush({ FIREBASE_PROJECT_ID: 'loki-2d9d9' }, 'access', { token: 'invalid-token' }, 'Title', 'Body', 'task:1'),
    error => error.constructor.name === 'FcmSendError' && error.fcmCode === 'UNREGISTERED'
  );

  let sentBody;
  worker.setFetch(async (_url, options) => {
    sentBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ name: 'projects/loki-2d9d9/messages/123' }), {
      status: 200, headers: { 'content-type': 'application/json' }
    });
  });
  const result = await worker.sendPush(
    { FIREBASE_PROJECT_ID: 'loki-2d9d9' }, 'access', { token: 'valid-token' },
    'A.U.R.A reminder', 'Task body', 'task:123:2026-12-07:09:00'
  );
  assert.equal(result.name, 'projects/loki-2d9d9/messages/123');
  assert.equal(sentBody.message.data.title, 'A.U.R.A reminder');
  assert.equal(sentBody.message.data.body, 'Task body');
  assert.equal(sentBody.message.data.reminderKey, 'task:123:2026-12-07:09:00');
  assert.equal(sentBody.message.notification, undefined, 'FCM uses a data-only message for the Service Worker display handler');
  assert.equal(sentBody.message.webpush.headers.TTL, '600');
  worker.setFetch(global.fetch);
});

test('foreground notifications preserve per-reminder tags and click data', () => {
  const app = read('app.js');
  assert.match(app, /tag:reminderKey\|\|'loki-fcm-foreground'/);
  assert.match(app, /data:\{url:requestedUrl,reminderKey\}/);
  assert.match(app, /renotify:false/);
});


test('task alerts are one-time even when legacy repeating fields exist', () => {
  const task = { id:'t-1', date:'2026-12-10', time:'09:00', modifiedAt:123, done:false,
    reminder:{enabled:true,cadence:'minutes',intervalMinutes:5} };
  const at = (date,hour,minute) => ({date,year:+date.slice(0,4),month:+date.slice(5,7),day:+date.slice(8,10),hour:String(hour).padStart(2,'0'),minute:String(minute).padStart(2,'0')});
  const first = worker.taskReminderOccurrence(task,at('2026-12-10',9,0));
  const later = worker.taskReminderOccurrence(task,at('2026-12-10',9,5));
  assert.ok(first); assert.ok(later);
  assert.equal(first.eventKey,later.eventKey);
  assert.match(first.eventKey,/:rev:123:due$/);
  assert.equal(worker.taskReminderOccurrence({...task,done:true},at('2026-12-10',9,0)),null);
  assert.equal(worker.taskReminderOccurrence({...task,date:''},at('2026-12-10',9,0)),null);
  assert.equal(worker.taskReminderOccurrence({...task,reminder:{enabled:false,cadence:'daily'}},at('2026-12-10',9,0)).eventKey,first.eventKey);
});

test('Jarvis has no prepared suggestions and requires explicit confirmation before task creation', () => {
  const app=read('app.js'), index=read('index.html');
  assert.doesNotMatch(app,/data-prompt|class="suggestions"/);
  assert.match(app,/jarvisPendingAction/);
  assert.match(app,/تأیید/);
  assert.match(app,/لغو/);
  assert.doesNotMatch(app,/tasks\.unshift\(\{[\s\S]{0,80}parsed\.title/);
  assert.doesNotMatch(app,/text\('ساخت روتین','Create routine'\)/);
  assert.doesNotMatch(index,/id="quickAdd"/);
  assert.doesNotMatch(index,/taskReminderEnabled|taskReminderOptions|taskReminderFrequency/);
  assert.doesNotMatch(app,/taskReminderEnable|reminderEnabled|taskReminderFrequency/);
});

test('offline foreground reminder scheduler is completely absent', () => {
  const source=read('app.js');
  assert.doesNotMatch(source,/offlineTaskReminderOccurrence|rememberOfflineReminder|showOfflineTaskReminder|OFFLINE_REMINDER_SEEN_KEY/);
  assert.doesNotMatch(source,/setInterval\([\s\S]{0,300}navigator\.onLine/);
});

test('worker catches up a missed one-time task alert within the bounded window', () => {
  const task={id:'catch-up',date:'2026-12-10',time:'09:00',modifiedAt:456,done:false,
    reminder:{enabled:true,cadence:'daily'}};
  const now=new Date('2026-12-10T05:42:00Z'); // 09:12 in Asia/Tehran
  const occurrence=worker.taskReminderOccurrenceWithCatchUp(task,now,'Asia/Tehran');
  assert.ok(occurrence);
  assert.equal(occurrence.ageMinutes,3);
  assert.match(occurrence.eventKey,/:rev:456:due$/);
  assert.equal(worker.CATCH_UP_WINDOW_MINUTES,15);
  const stale=worker.taskReminderOccurrenceWithCatchUp(task,new Date('2026-12-10T06:00:00Z'),'Asia/Tehran');
  assert.equal(stale,null);
});

test('tasks without repeating reminders retain their original one-time due alert', () => {
  const task = {id:'legacy-task',date:'2026-12-10',time:'09:00',done:false};
  const local = {date:'2026-12-10',year:2026,month:12,day:10,hour:'09',minute:'02'};
  const occurrence = worker.taskReminderOccurrence(task,local);
  assert.equal(occurrence.eventKey,'task:legacy-task:2026-12-10:09:00:rev:0:due');
  assert.equal(worker.taskReminderOccurrence(task,{...local,minute:'10'}),null);
});


test('editing a task changes its reminder occurrence identity', () => {
  const base = {id:'revision-task',date:'2026-12-10',time:'09:00',done:false,reminder:{enabled:true,cadence:'minutes',intervalMinutes:10}};
  const local = {date:'2026-12-10',year:2026,month:12,day:10,hour:'09',minute:'00'};
  const first = worker.taskReminderOccurrence({...base,modifiedAt:100},local);
  const edited = worker.taskReminderOccurrence({...base,modifiedAt:200},local);
  assert.notEqual(first.eventKey,edited.eventKey);
});

test('task no-date toggle clears the date and turning it off restores today', () => {
  const app=read('app.js'), index=read('index.html');
  assert.match(index,/id="noDateToggle"/);
  assert.match(app,/\$\('#noDateToggle'\)\.checked = !initialTaskDate/);
  assert.match(app,/if \(noDate\) \{/);
  assert.match(app,/\$\('#itemDate'\)\.value = ''/);
  assert.match(app,/const today = dateKey\(new Date\(\)\)/);
  assert.match(app,/setJalaliDatePicker\(today\)/);
  assert.doesNotMatch(app,/clearJalaliDate|jalali-date-clear-row/);
});

test('English UI localizes every static task and routine form control', () => {
  const app = read('app.js');
  const index = read('index.html');
  const enStart = app.indexOf('    en: {');
  const enEnd = app.indexOf('\n    }\n  };', enStart);
  const enLabels = app.slice(enStart, enEnd);
  const requiredKeys = ["taskTitlePlaceholder","taskNotesPlaceholder","categoryPersonal","categoryStudy","categoryWork","categoryHealth","priorityLow","priorityNormal","priorityUrgent","routineTimeLabel","repeatDaily","repeatWeekly","repeatMonthly","weekdaysLabel","weekdaySat","weekdaySun","weekdayMon","weekdayTue","weekdayWed","weekdayThu","weekdayFri","monthlySchedule","specificDay","firstDay","lastDay","monthDayLabel","taskDetailsTitle","description","close","editTask"];
  for (const key of requiredKeys) {
    assert.match(enLabels, new RegExp(key + ":'[^']+'"), 'English label exists: ' + key);
    assert.ok(index.includes('data-i18n="' + key + '"') ||
      index.includes('data-i18n-placeholder="' + key + '"'), 'HTML is wired to ' + key);
  }
  assert.match(app, /data-i18n-placeholder/);
  assert.match(app, /data-i18n-aria-label/);
});

test('release workflow validates app v55 and stylesheet v53 assets', () => {
  const workflow = read('.github/workflows/aura-notification-validation.yml');
  assert.ok(workflow.includes('app.js?v=55'));
  assert.ok(workflow.includes('styles.css?v=53'));
  assert.doesNotMatch(workflow, /v=49/);
  const index = read('index.html');
  const sw = read('sw.js');
  const app = read('app.js');
  assert.match(index, /app\.js\?v=55/);
  assert.match(sw, /aura-cache-release-v55/);
  assert.match(sw, /\.\/app\.js\?v=55/);
  assert.match(app, /serviceWorker\.register\('\.\/sw\.js\?v=55',\s*\{\s*updateViaCache:\s*'none'\s*\}\)/);
});


test('routine catch-up rejects disabled or malformed routines and preserves stable occurrence identity', () => {
  const now = new Date('2026-12-10T05:42:00Z');
  const base = { id: 'routine-validation', enabled: true, time: '09:00', repeat: 'daily', modifiedAt: 321 };
  assert.equal(worker.routineReminderOccurrenceWithCatchUp(
    { ...base, enabled: false }, now, 'Asia/Tehran'
  ), null);
  assert.equal(worker.routineReminderOccurrenceWithCatchUp(
    { ...base, time: '25:90' }, now, 'Asia/Tehran'
  ), null);
  const first = worker.routineReminderOccurrenceWithCatchUp(
    base, now, 'Asia/Tehran'
  );
  const again = worker.routineReminderOccurrenceWithCatchUp(
    base, now, 'Asia/Tehran'
  );
  assert.ok(first);
  assert.equal(first.eventKey, again.eventKey);
  assert.equal(first.local.weekday, 4);
});

test('monthly routine modes cover first, last, and specific Jalali days including short months', () => {
  const start = Date.UTC(2026, 2, 1);
  let dates = [];
  for (let t = start; t < Date.UTC(2026, 3, 25); t += 86400000) {
    const d = new Date(t);
    const local = {
      year: d.getUTCFullYear(), month: d.getUTCMonth() + 1,
      day: d.getUTCDate(), weekday: d.getUTCDay(),
      hour: '09', minute: '00'
    };
    const p = worker.jalaliParts(local);
    if (p.year === 1405 && p.month === 1) dates.push({local,p});
  }
  assert.ok(dates.length >= 31);
  const first = dates.find(x => x.p.day === 1).local;
  const last = dates.find(x => x.p.day === 31).local;
  assert.equal(worker.routineMatches(
    { enabled:true,time:'09:00',repeat:'monthly',monthlyMode:'firstDay' }, first
  ), true);
  assert.equal(worker.routineMatches(
    { enabled:true,time:'09:00',repeat:'monthly',monthlyMode:'lastDay' }, last
  ), true);
  assert.equal(worker.routineMatches(
    { enabled:true,time:'09:00',repeat:'monthly',monthlyMode:'specificDay',monthDay:15 }, 
    dates.find(x => x.p.day === 15).local
  ), true);
});

test('task and routine cards escape untrusted identifiers and display fields', () => {
  const app = read('app.js');
  assert.match(app, /data-task-detail="\$\{escapeHtml\(t\.id\)\}"/);
  assert.match(app, /data-done="\$\{escapeHtml\(t\.id\)\}"/);
  assert.match(app, /data-edit-task="\$\{escapeHtml\(t\.id\)\}"/);
  assert.match(app, /data-delete-task="\$\{escapeHtml\(t\.id\)\}"/);
  assert.match(app, /data-routine-detail="\$\{escapeHtml\(r\.id\)\}"/);
  assert.match(app, /data-routine-complete="\$\{escapeHtml\(r\.id\)\}"/);
  assert.match(app, /data-edit-routine="\$\{escapeHtml\(r\.id\)\}"/);
  assert.match(app, /data-delete-routine="\$\{escapeHtml\(r\.id\)\}"/);
  assert.match(app, /data-routine-toggle="\$\{escapeHtml\(r\.id\)\}"/);
  assert.match(app, /<span class="tag \$\{taskPriority\}">/);
  assert.match(app, /function fmtTime\(t\)\s*\{\s*return escapeHtml\(t\|\|'—'\);/);
});

test('loaded cloud workspaces retry failed syncs and flush pending edits after reconnect', () => {
  const app = read('app.js');
  assert.match(app, /let cloudSyncRetryTimer = null/);
  assert.match(app, /let cloudSyncRetryAttempt = 0/);
  assert.match(app, /function scheduleCloudSyncRetry\(delay = 2000\)/);
  assert.match(app, /!cloudWorkspaceLoaded \|\| cloudSyncRetryTimer/);
  assert.match(app, /await syncLokiCloud\(\);[\s\S]{0,180}cloudSyncRetryAttempt = 0/);
  assert.match(app, /Loki cloud sync retry failed:[\s\S]{0,180}scheduleCloudSyncRetry\(backoff\[cloudSyncRetryAttempt\]\)/);
  assert.match(app, /Loki realtime sync deferred:[\s\S]{0,140}scheduleCloudSyncRetry\(\)/);
  assert.match(app, /else if \(cloudUser && firebaseDbInstance\) queueCloudSync\(\)/);
  assert.match(app, /clearTimeout\(cloudSyncRetryTimer\)/);
});

test('cloud-pending workspaces retry automatically without overwriting local edits', () => {
  const app = read('app.js');
  assert.match(app, /function scheduleCloudWorkspaceRetry\(delay = 1500\)/);
  assert.match(app, /if \(!cloudWorkspaceLoaded\) \{[\s\S]{0,260}scheduleCloudWorkspaceRetry/);
  assert.match(app, /if \(cloudUser && !cloudWorkspaceLoaded\) scheduleCloudWorkspaceRetry\(1500\)/);
  assert.match(app, /cloudWorkspaceRetryAttempt/);
  assert.match(app, /await syncLokiCloud\(\);[\s\S]{0,180}listenToCloudWorkspace\(uid, transitionId, ref\)/);
  assert.match(app, /cloudWorkspaceLoaded = false;[\s\S]{0,100}saveWorkspaceScope\(uid\)/);
  assert.match(app, /if \(cloudUser && !cloudWorkspaceLoaded\) scheduleCloudWorkspaceRetry\(0\)/);
});
