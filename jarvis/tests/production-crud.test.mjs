import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIntent } from '../core/intents.js';
import { JarvisEngine } from '../core/engine.js';
import { InMemoryAuraAdapter } from '../core/adapter.js';
import { PermissionManager } from '../core/permissions.js';
import { ConversationMemory } from '../core/memory.js';

const fixedNow = () => new Date('2026-12-21T08:00:00.000Z');

test('colloquial Persian task creation with برام is recognized', () => {
  const intent = parseIntent('یه تسک برام بساز مطالعه فیزیک برای فردا ساعت ۱۸:۰۰', fixedNow());
  assert.equal(intent.type, 'task.create');
  assert.match(intent.payload.title, /مطالعه فیزیک/);
  assert.equal(intent.payload.time, '18:00');
  assert.ok(intent.payload.date);
});

test('colloquial Persian routine creation is recognized', () => {
  const intent = parseIntent('یه روتین برام بساز ورزش هر روز ساعت ۰۹:۰۰', fixedNow());
  assert.equal(intent.type, 'routine.create');
  assert.match(intent.payload.title, /ورزش/);
  assert.equal(intent.payload.repeat, 'daily');
  assert.equal(intent.payload.time, '09:00');
});

test('weekly routine edit preserves explicitly selected Saturday and Sunday', () => {
  const intent = parseIntent('روتین ورزش رو به هفتگی تغییر بده و فقط روزهای شنبه و یکشنبه', fixedNow());
  assert.equal(intent.type, 'routine.update');
  assert.equal(intent.query, 'ورزش');
  assert.equal(intent.patch.repeat, 'weekly');
  assert.deepEqual(intent.patch.weekdays, [0, 6]);
});

test('task and routine create, update, complete and delete execute only after confirmation', async () => {
  const adapter = new InMemoryAuraAdapter();
  const permissions = new PermissionManager({
    confirm: async () => true,
    strongConfirm: async () => true
  });
  const engine = new JarvisEngine({ adapter, permissions, memory: new ConversationMemory({key:'test-jarvis-crud'}) });

  let response = await engine.respond('یه تسک برام بساز مطالعه فیزیک برای فردا ساعت ۱۸:۰۰');
  assert.equal(response.pending, true);
  let result = await engine.confirm(response.confirmation.id);
  assert.match(result.text, /با موفقیت ساخته شد/);
  let tasks = (await adapter.listTasks()).data;
  assert.equal(tasks.length, 1);
  const taskId = tasks[0].id;

  response = await engine.respond('اولویت تسک مطالعه فیزیک رو بالا ببر');
  assert.equal(response.pending, true);
  await engine.confirm(response.confirmation.id);
  tasks = (await adapter.listTasks()).data;
  assert.equal(tasks[0].priority, 'high');

  response = await engine.respond('تسک مطالعه فیزیک رو تکمیل کن');
  assert.equal(response.pending, true);
  await engine.confirm(response.confirmation.id);
  tasks = (await adapter.listTasks()).data;
  assert.equal(tasks[0].completed, true);

  response = await engine.respond('یه روتین برام بساز ورزش هر روز ساعت ۰۹:۰۰');
  assert.equal(response.pending, true);
  await engine.confirm(response.confirmation.id);
  let routines = (await adapter.listRoutines()).data;
  assert.equal(routines.length, 1);

  response = await engine.respond('روتین ورزش رو به هفتگی تغییر بده و فقط روزهای شنبه و یکشنبه');
  assert.equal(response.pending, true);
  await engine.confirm(response.confirmation.id);
  routines = (await adapter.listRoutines()).data;
  assert.equal(routines[0].repeat, 'weekly');
  assert.deepEqual(routines[0].weekdays, [0, 6]);

  response = await engine.respond('روتین ورزش رو حذف کن');
  assert.equal(response.pending, true);
  await engine.confirm(response.confirmation.id);
  assert.equal((await adapter.listRoutines()).data.length, 0);

  response = await engine.respond('تسک مطالعه فیزیک رو حذف کن');
  assert.equal(response.pending, true);
  await engine.confirm(response.confirmation.id);
  assert.equal((await adapter.listTasks()).data.length, 0);
  assert.ok(taskId);
});
