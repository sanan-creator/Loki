(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  const KEYS = {
    tasks: 'loki_pwa_tasks_v1',
    routines: 'loki_pwa_routines_v1',
    settings: 'loki_pwa_settings_v1',
    deletions: 'loki_pwa_deletions_v1'
  };

  const weekdaysFa = ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
  const weekdaysEn = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const monthsFa = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  const monthsEn = ['Farvardin','Ordibehesht','Khordad','Tir','Mordad','Shahrivar','Mehr','Aban','Azar','Dey','Bahman','Esfand'];
  const daysFa = ['ش','ی','د','س','چ','پ','ج'];
  const daysEn = ['Sat','Sun','Mon','Tue','Wed','Thu','Fri'];

  const labels = {
    fa: {
      personalAssistant:'دستیار شخصی تو',
      workspace:'فضای کاری',
      dashboard:'داشبورد',
      tasks:'کارها',
      routines:'روتین‌ها',
      calendar:'تقویم شمسی',
      assistant:'Jarvis',
      settings:'تنظیمات',
      localStorage:'ذخیره‌سازی محلی فعال',
      cloudStorage:'همگام‌سازی محلی و ابری فعال',
      cloudPending:'در انتظار همگام‌سازی ابری',
      yourWorkspace:'فضای شخصی شما',
      newTask:'کار جدید',
      footer:'ساخته‌شده برای نظم بیشتر، قدم‌به‌قدم.',
      title:'عنوان',
      notes:'توضیحات',
      category:'دسته‌بندی',
      priority:'اولویت',
      date:'تاریخ (شمسی)',
      noDate:'بدون تاریخ',
      time:'ساعت',
      repeat:'تکرار',
      confirmCompletion:'برای این روتین تأیید انجام‌شدن هم داشته باش',
      cancel:'انصراف',
      save:'ذخیره',
       taskTitlePlaceholder:'مثلاً مطالعه فصل اول',
       taskNotesPlaceholder:'جزئیات بیشتر...',
       categoryPersonal:'شخصی',
       categoryStudy:'درس',
       categoryWork:'کار',
       categoryHealth:'سلامت',
       priorityLow:'کم',
       priorityNormal:'معمولی',
       priorityUrgent:'ضروری',
       routineTimeLabel:'ساعت بررسی / یادآوری',
       repeatDaily:'هر روز',
       repeatWeekly:'هفتگی (انتخاب یک یا چند روز)',
       repeatMonthly:'ماهانه',
       weekdaysLabel:'روزهای هفته',
       weekdaySat:'ش',
       weekdaySun:'ی',
       weekdayMon:'د',
       weekdayTue:'س',
       weekdayWed:'چ',
       weekdayThu:'پ',
       weekdayFri:'ج',
       monthlySchedule:'زمان‌بندی ماهانه',
       specificDay:'روز مشخص',
       firstDay:'اول هر ماه',
       lastDay:'آخر هر ماه',
       monthDayLabel:'روز ماه شمسی (۱ تا ۳۱)',
       taskDetailsTitle:'جزئیات کار',
       description:'توضیحات',
       close:'بستن',
       editTask:'ویرایش کار',
       menu:'منو',
       backToApp:'بازگشت به برنامه'
    },
    en: {
      personalAssistant:'Your personal assistant',
      workspace:'WORKSPACE',
      dashboard:'Dashboard',
      tasks:'Tasks',
      routines:'Routines',
      calendar:'Persian calendar',
      assistant:'Jarvis',
      settings:'Settings',
      localStorage:'Local storage active',
      cloudStorage:'Local + cloud sync active',
      cloudPending:'Cloud sync pending',
      yourWorkspace:'Your workspace',
      newTask:'New task',
      footer:'Built for better focus, one step at a time.',
      title:'Title',
      notes:'Notes',
      category:'Category',
      priority:'Priority',
      date:'Date',
      noDate:'No date',
      time:'Time',
      repeat:'Repeat',
      confirmCompletion:'Allow completion confirmation for this routine',
      cancel:'Cancel',
      save:'Save',
       taskTitlePlaceholder:'e.g. Read chapter one',
       taskNotesPlaceholder:'Add more details...',
       categoryPersonal:'Personal',
       categoryStudy:'Study',
       categoryWork:'Work',
       categoryHealth:'Health',
       priorityLow:'Low',
       priorityNormal:'Normal',
       priorityUrgent:'Urgent',
       routineTimeLabel:'Check / reminder time',
       repeatDaily:'Every day',
       repeatWeekly:'Weekly (choose one or more days)',
       repeatMonthly:'Monthly',
       weekdaysLabel:'Days of the week',
       weekdaySat:'Sat',
       weekdaySun:'Sun',
       weekdayMon:'Mon',
       weekdayTue:'Tue',
       weekdayWed:'Wed',
       weekdayThu:'Thu',
       weekdayFri:'Fri',
       monthlySchedule:'Monthly schedule',
       specificDay:'Specific day',
       firstDay:'First day of each month',
       lastDay:'Last day of each month',
       monthDayLabel:'Persian day of month (1–31)',
       taskDetailsTitle:'Task details',
       description:'Description',
       close:'Close',
       editTask:'Edit task',
       menu:'Menu',
       backToApp:'Back to app'
    }
  };

  const THEME_PRESETS = {
    loki: { nameFa: 'Loki', nameEn: 'Loki', descriptionFa: 'زمردی و طلایی', descriptionEn: 'Emerald and gold' },
    spider: { nameFa: 'Spider', nameEn: 'Spider', descriptionFa: 'قرمز، آبی و مشکی', descriptionEn: 'Red, blue and black' },
    cyber: { nameFa: 'Theme 1', nameEn: 'Theme 1', descriptionFa: 'بنفش و سرخابی', descriptionEn: 'Purple and magenta' },
    obsidian: { nameFa: 'Theme 2', nameEn: 'Theme 2', descriptionFa: 'مشکی و کهربایی', descriptionEn: 'Black and amber' },
    arctic: { nameFa: 'Theme 3', nameEn: 'Theme 3', descriptionFa: 'آبی یخی و سرمه‌ای', descriptionEn: 'Ice blue and navy' }
  };

  let settings = read(KEYS.settings, {
    theme: 'dark',
    themeId: 'loki',
    themeModes: {},
    language: 'fa'
  });
  if (!settings || typeof settings !== 'object' || Array.isArray(settings)) settings = { theme: 'dark', themeId: 'loki', themeModes: {}, language: 'fa' };
  if (!settings.themeModes || typeof settings.themeModes !== 'object' || Array.isArray(settings.themeModes)) settings.themeModes = {};
  // Pearl was removed previously; migrate its saved mode to Arctic.
  // Arctic (Theme 3) remains an active selectable theme.
  if (settings.themeId === 'pearl') {
    if (!['dark', 'light'].includes(settings.themeModes.arctic) && ['dark', 'light'].includes(settings.themeModes.pearl)) {
      settings.themeModes.arctic = settings.themeModes.pearl;
    }
    settings.themeId = 'arctic';
  }
  if (!settings.themeId || !THEME_PRESETS[settings.themeId]) {
    settings.themeId = 'loki';
    if (!['dark', 'light'].includes(settings.themeModes.loki) && settings.theme === 'light') {
      settings.themeModes.loki = 'light';
    }
  }
  delete settings.themeModes.pearl;
  for (const id of Object.keys(THEME_PRESETS)) {
    if (!['dark', 'light'].includes(settings.themeModes[id])) settings.themeModes[id] = (id === settings.themeId && settings.theme === 'light') ? 'light' : 'dark';
  }
  if (!['fa', 'en'].includes(settings.language)) settings.language = 'fa';
  let settingsUpdatedAt = Number(localStorage.getItem('loki_settings_updated_at_v1')) || Date.now();
  let persistedSettingsJson = JSON.stringify(settings);

  function toMillis(value, fallback = Date.now()) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  function normalizeRecords(list) {
    return (Array.isArray(list) ? list : []).filter(item =>
      item && typeof item === 'object' && String(item.title || '').trim()
    ).map(item => ({
      ...item,
      id: String(item.id ?? uid()),
      title: String(item.title || ''),
      createdAt: toMillis(item.createdAt),
      modifiedAt: toMillis(item.modifiedAt ?? item.createdAt)
    }));
  }

  let tasks = normalizeRecords(read(KEYS.tasks, []));
  let routines = normalizeRecords(read(KEYS.routines, []));
  // Tombstones make deletions sync across devices instead of resurrecting records.
  let deletions = (Array.isArray(read(KEYS.deletions, [])) ? read(KEYS.deletions, []) : []).map(item => ({
    ...item, id: String(item.id), deletedAt: Number(item.deletedAt || Date.now())
  }));

  let page = 'dashboard';
  let selectedDate = dateKey(new Date());
  let monthCursor = new Date();
  let calendarView = 'month';
  let toastTimer;

  const text = (faText, enText) =>
    settings.language === 'fa' ? faText : enText;

  function applyTheme() {
    if (!THEME_PRESETS[settings.themeId]) settings.themeId = 'loki';
    if (!settings.themeModes || typeof settings.themeModes !== 'object') settings.themeModes = {};
    const themeId = settings.themeId;
    const mode = settings.themeModes[themeId] === 'light' ? 'light' : 'dark';
    settings.themeModes[themeId] = mode;
    settings.theme = mode;
    document.body.dataset.theme = themeId;
    document.body.dataset.themeMode = mode;
    document.body.classList.toggle('light', mode === 'light');
    // Keep the PWA/browser system chrome black across all in-app themes.
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.content = '#000000';
  }

  function selectTheme(themeId) {
    if (!THEME_PRESETS[themeId]) return;
    if (!settings.themeModes || typeof settings.themeModes !== 'object') settings.themeModes = {};
    if (!settings.themeModes[themeId]) settings.themeModes[themeId] = 'dark';
    const changed = settings.themeId !== themeId;
    settings.themeId = themeId;
    applyTheme();
    persist();
    render();
    if (changed) {
      const preset = THEME_PRESETS[themeId];
      showToast(text(`تم ${preset.nameFa} فعال شد.`, `${preset.nameEn} theme activated.`));
    }
  }

  function selectThemeMode(mode) {
    if (!['dark', 'light'].includes(mode)) return;
    if (!settings.themeModes || typeof settings.themeModes !== 'object') settings.themeModes = {};
    const currentMode = settings.themeModes[settings.themeId] === 'light' ? 'light' : 'dark';
    if (currentMode === mode) return;
    settings.themeModes[settings.themeId] = mode;
    settings.theme = mode;
    applyTheme();
    persist();
    render();
  }

  function read(k, fallback) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? fallback;
    } catch {
      return fallback;
    }
  }

  // Local-first data layer: keep the synchronous localStorage path for
  // compatibility, and mirror every committed snapshot into IndexedDB.
  const LOKI_DB_NAME = 'loki-data-core';
  const LOKI_DB_VERSION = 1;
  let lokiDbPromise = null;
  let cloudSyncTimer = null;
  let cloudSyncRetryTimer = null;
  let cloudSyncRetryAttempt = 0;
  let cloudSyncRunning = false;
  let cloudSyncQueued = false;
  let cloudWorkspaceLoaded = false;
  let authTransitionId = 0;
  let cloudUnsubscribe = null;
  let lastCloudSnapshotAt = 0;
  let workspaceRevision = 0;

  function openLokiDB() {
    if (!('indexedDB' in window)) return Promise.resolve(null);
    if (lokiDbPromise) return lokiDbPromise;
    lokiDbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(LOKI_DB_NAME, LOKI_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('snapshots')) {
          db.createObjectStore('snapshots', { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
      request.onblocked = () => console.warn('Loki IndexedDB upgrade is blocked by another tab.');
    }).catch(error => {
      lokiDbPromise = null;
      console.warn('Loki IndexedDB unavailable; localStorage remains active.', error);
      return null;
    });
    return lokiDbPromise;
  }

  async function writeIndexedSnapshot() {
    const db = await openLokiDB();
    if (!db) return false;
    const snapshot = {
      id: activeWorkspaceUid || 'guest', schemaVersion: 2, savedAt: Date.now(),
      tasks, routines, settings, settingsUpdatedAt, deletions
    };
    return new Promise(resolve => {
      try {
        const tx = db.transaction('snapshots', 'readwrite');
        tx.objectStore('snapshots').put(snapshot);
        tx.oncomplete = () => resolve(true);
        tx.onerror = tx.onabort = () => resolve(false);
      } catch (error) { console.warn('Loki IndexedDB write failed.', error); resolve(false); }
    });
  }

  async function restoreIndexedSnapshot() {
    const db = await openLokiDB();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const snapshotStore = db.transaction('snapshots', 'readonly').objectStore('snapshots');
        // Once an account has been used, the old guest snapshot may contain a
        // copy of the first account's migrated data. Never restore it after
        // sign-out or on a logged-out launch.
        const legacyAllowed = !localStorage.getItem('loki_first_account_uid_v1');
        if (!legacyAllowed) return resolve(false);
        // Current snapshots are keyed by the active workspace UID (or
        // `guest`). Older builds may have written `main`, so retain that
        // legacy fallback without ever restoring it after an account was used.
        const request = snapshotStore.get('guest');
        request.onsuccess = () => {
          if (applyRestoredSnapshot(request.result)) return resolve(true);
          // Some early builds used `main`; fall back when the newer guest key
          // is absent or empty so an empty bootstrap snapshot cannot mask it.
          const legacyRequest = snapshotStore.get('main');
          legacyRequest.onsuccess = () => resolve(applyRestoredSnapshot(legacyRequest.result));
          legacyRequest.onerror = () => resolve(false);
        };
        request.onerror = () => resolve(false);

        function applyRestoredSnapshot(saved) {
          if (!saved || !Array.isArray(saved.tasks) || !Array.isArray(saved.routines)) return false;
          const localHasData = tasks.length || routines.length;
          if (localHasData || (!saved.tasks.length && !saved.routines.length)) return false;
          tasks = normalizeRecords(saved.tasks);
          routines = normalizeRecords(saved.routines);
          if (Array.isArray(saved.deletions)) deletions = saved.deletions.map(item => ({
            ...item, id: String(item.id), deletedAt: toMillis(item.deletedAt, 0)
          }));
          if (saved.settings && typeof saved.settings === 'object') settings = { ...settings, ...saved.settings };
          settingsUpdatedAt = Number(saved.settingsUpdatedAt || settingsUpdatedAt);
          persistedSettingsJson = JSON.stringify(settings);
          localStorage.setItem('loki_settings_updated_at_v1', String(settingsUpdatedAt));
          localStorage.setItem(KEYS.tasks, JSON.stringify(tasks));
          localStorage.setItem(KEYS.routines, JSON.stringify(routines));
          localStorage.setItem(KEYS.deletions, JSON.stringify(deletions));
          localStorage.setItem(KEYS.settings, JSON.stringify(settings));
          return true;
        }
      } catch (_) { resolve(false); }
    });
  }

  const WORKSPACE_PREFIX = 'loki_workspace_v1:';
  let activeWorkspaceUid = null;
  let authWorkspaceReady = false;

  function workspaceSnapshot() {
    return {
      schemaVersion: 1,
      tasks, routines, settings, settingsUpdatedAt, deletions,
      cloudReady: !activeWorkspaceUid || cloudWorkspaceLoaded,
      savedAt: Date.now()
    };
  }

  function saveWorkspaceScope(scope) {
    try {
      localStorage.setItem(WORKSPACE_PREFIX + scope, JSON.stringify(workspaceSnapshot()));
      return true;
    } catch (error) {
      console.warn('Loki workspace snapshot could not be saved.', error);
      return false;
    }
  }

  function loadWorkspaceScope(scope) {
    try {
      const raw = localStorage.getItem(WORKSPACE_PREFIX + scope);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data || !Array.isArray(data.tasks) || !Array.isArray(data.routines)) return false;
      tasks = normalizeRecords(data.tasks);
      routines = normalizeRecords(data.routines);
      deletions = Array.isArray(data.deletions) ? data.deletions.map(item => ({
        ...item, id: String(item.id), deletedAt: Number(item.deletedAt || Date.now())
      })) : [];
      if (data.settings && typeof data.settings === 'object') settings = { ...settings, ...data.settings };
      settingsUpdatedAt = Number(data.settingsUpdatedAt || settingsUpdatedAt);
      persistedSettingsJson = JSON.stringify(settings);
      cloudWorkspaceLoaded = !activeWorkspaceUid || data.cloudReady !== false;
      return true;
    } catch (error) {
      console.warn('Loki workspace snapshot is invalid.', error);
      return false;
    }
  }

  function writeBaseWorkspace() {
    localStorage.setItem(KEYS.tasks, JSON.stringify(tasks));
    localStorage.setItem(KEYS.routines, JSON.stringify(routines));
    localStorage.setItem(KEYS.settings, JSON.stringify(settings));
    localStorage.setItem(KEYS.deletions, JSON.stringify(deletions));
  }

  function persist(options = {}) {
    workspaceRevision++;
    const nextSettingsJson = JSON.stringify(settings);
    if (nextSettingsJson !== persistedSettingsJson) {
      settingsUpdatedAt = Date.now();
      persistedSettingsJson = nextSettingsJson;
      localStorage.setItem('loki_settings_updated_at_v1', String(settingsUpdatedAt));
    }
    writeBaseWorkspace();
    saveWorkspaceScope(activeWorkspaceUid || 'guest');
    writeIndexedSnapshot();
    queueCloudSync(Boolean(options.immediateCloudSync));
  }

  function queueCloudSync(immediate = false) {
    if (!cloudUser || !firebaseDbInstance) return;
    if (!cloudWorkspaceLoaded) {
      // Preserve local edits and automatically recover a workspace whose
      // initial Firestore read failed while the device was already online.
      scheduleCloudWorkspaceRetry(immediate ? 0 : 1500);
      return;
    }
    clearTimeout(cloudSyncTimer);
    cloudSyncTimer = setTimeout(() => syncLokiCloud().catch(error => {
      console.warn('Loki cloud sync deferred:', error);
      scheduleCloudSyncRetry();
    }), immediate ? 0 : 1200);
  }

  function mergeCloudWorkspace(local, remote = {}) {
    const mergedDeletions = new Map();
    [...(Array.isArray(local.deletions) ? local.deletions : []),
      ...(Array.isArray(remote.deletions) ? remote.deletions : [])].forEach(item => {
      if (!item || !item.id || !item.kind) return;
      const id = String(item.id);
      const key = `${item.kind}:${id}`;
      const normalized = { ...item, id, deletedAt: toMillis(item.deletedAt, 0) };
      const previous = mergedDeletions.get(key);
      if (!previous || normalized.deletedAt >= previous.deletedAt) mergedDeletions.set(key, normalized);
    });

    const tombstones = [...mergedDeletions.values()];
    const deletedAt = new Map(tombstones.map(item => [
      `${item.kind}:${String(item.id)}`, Number(item.deletedAt || 0)
    ]));

    const mergeRecords = (kind, localItems, remoteItems) => {
      const map = new Map();
      [...(Array.isArray(localItems) ? localItems : []),
        ...(Array.isArray(remoteItems) ? remoteItems : [])].forEach(item => {
        if (!item || item.id == null) return;
        const normalized = { ...item, id: String(item.id) };
        const tombstoneTime = deletedAt.get(`${kind}:${normalized.id}`) || 0;
        const stamp = toMillis(normalized.modifiedAt ?? normalized.createdAt, 0);
        if (tombstoneTime && tombstoneTime >= stamp) return;
        const previous = map.get(normalized.id);
        const previousStamp = previous
          ? toMillis(previous.modifiedAt ?? previous.createdAt, 0)
          : -1;
        if (!previous || stamp >= previousStamp) map.set(normalized.id, normalized);
      });
      return [...map.values()];
    };

    const localSettingsTime = Number(local.settingsUpdatedAt || 0);
    const remoteSettingsTime = Number(remote.settingsUpdatedAt || 0);
    const useRemoteSettings = remoteSettingsTime > localSettingsTime &&
      remote.settings && typeof remote.settings === 'object';

    return {
      schemaVersion: 2,
      tasks: mergeRecords('task', local.tasks, remote.tasks),
      routines: mergeRecords('routine', local.routines, remote.routines),
      settings: useRemoteSettings ? { ...local.settings, ...remote.settings } : local.settings,
      settingsUpdatedAt: useRemoteSettings ? remoteSettingsTime : localSettingsTime,
      deletions: tombstones
    };
  }

  async function syncLokiCloud() {
    if (!cloudUser || !firebaseDbInstance || !cloudWorkspaceLoaded || !activeWorkspaceUid) return;
    if (cloudSyncRunning) { cloudSyncQueued = true; return; }

    cloudSyncRunning = true;
    const syncUid = String(cloudUser.uid);
    const syncTransitionId = authTransitionId;
    const syncRevision = workspaceRevision;
    const localSnapshot = JSON.parse(JSON.stringify({
      tasks, routines, settings, settingsUpdatedAt, deletions
    }));

    try {
      const ref = firebaseDbInstance.collection('users').doc(syncUid)
        .collection('loki').doc('main');

      // A Firestore transaction prevents two devices from overwriting each
      // other's changes after both have read the same older document.
      const committed = await firebaseDbInstance.runTransaction(async transaction => {
        const snapshot = await transaction.get(ref);
        const remote = snapshot.exists ? (snapshot.data() || {}) : {};
        const merged = mergeCloudWorkspace(localSnapshot, remote);
        const updatedAt = Math.max(
          Date.now(),
          Number(remote.updatedAt || 0) + 1,
          lastCloudSnapshotAt + 1
        );
        const document = { ...merged, updatedAt };
        transaction.set(ref, document);
        return document;
      });

      // An account switch may happen while the network transaction is pending.
      // Never apply an old account's result to the newly active workspace.
      if (
        String(activeWorkspaceUid) !== syncUid ||
        !cloudUser ||
        String(cloudUser.uid) !== syncUid ||
        syncTransitionId !== authTransitionId
      ) return;

      lastCloudSnapshotAt = Math.max(lastCloudSnapshotAt, Number(committed.updatedAt || 0));

      if (cloudSyncRetryTimer) {
        clearTimeout(cloudSyncRetryTimer);
        cloudSyncRetryTimer = null;
      }
      cloudSyncRetryAttempt = 0;

      // If the user edited something while the transaction was pending, leave
      // their live state untouched and immediately queue a second merge.
      if (workspaceRevision !== syncRevision) {
        cloudSyncQueued = true;
        return;
      }

      tasks = normalizeRecords(committed.tasks);
      routines = normalizeRecords(committed.routines);
      settings = { ...settings, ...(committed.settings || {}) };
      settingsUpdatedAt = Number(committed.settingsUpdatedAt || settingsUpdatedAt);
      persistedSettingsJson = JSON.stringify(settings);
      deletions = Array.isArray(committed.deletions) ? committed.deletions.map(item => ({
        ...item, id: String(item.id), deletedAt: toMillis(item.deletedAt, 0)
      })) : [];

      writeBaseWorkspace();
      saveWorkspaceScope(syncUid);
      await writeIndexedSnapshot();
      if (page === 'settings') render();
    } finally {
      cloudSyncRunning = false;
      if (cloudSyncQueued) {
        cloudSyncQueued = false;
        queueCloudSync();
      }
    }
  }


  function listenToCloudWorkspace(uid, transitionId, ref) {
    if (cloudUnsubscribe) cloudUnsubscribe();
    cloudUnsubscribe = ref.onSnapshot(snapshot => {
      if (transitionId !== authTransitionId || String(activeWorkspaceUid) !== String(uid) || !snapshot.exists) return;
      const remoteUpdatedAt = Number((snapshot.data() || {}).updatedAt || 0);
      if (remoteUpdatedAt > lastCloudSnapshotAt) {
        lastCloudSnapshotAt = remoteUpdatedAt;
        syncLokiCloud().catch(error => {
          console.warn('Loki realtime sync deferred:', error);
          scheduleCloudSyncRetry();
        });
      }
    }, error => {
      console.warn('Loki realtime listener failed:', error);
      scheduleCloudSyncRetry();
    });
  }

  function scheduleCloudSyncRetry(delay = 2000) {
    if (!cloudUser || !firebaseDbInstance || !activeWorkspaceUid ||
        !cloudWorkspaceLoaded || cloudSyncRetryTimer) return;

    const backoff = [2000, 5000, 10000, 30000, 60000];
    const wait = Math.max(0, Number(delay) || 0);

    cloudSyncRetryTimer = setTimeout(async () => {
      cloudSyncRetryTimer = null;

      if (!cloudUser || !firebaseDbInstance || !activeWorkspaceUid || !cloudWorkspaceLoaded) {
        cloudSyncRetryAttempt = 0;
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        cloudSyncRetryAttempt = Math.min(cloudSyncRetryAttempt + 1, backoff.length - 1);
        scheduleCloudSyncRetry(backoff[cloudSyncRetryAttempt]);
        return;
      }

      try {
        await syncLokiCloud();
        cloudSyncRetryAttempt = 0;
      } catch (error) {
        console.warn('Loki cloud sync retry failed:', error);
        cloudSyncRetryAttempt = Math.min(cloudSyncRetryAttempt + 1, backoff.length - 1);
        scheduleCloudSyncRetry(backoff[cloudSyncRetryAttempt]);
      }
    }, wait);
  }

  let cloudWorkspaceRetryTimer = null;
  let cloudWorkspaceRetryAttempt = 0;

  function scheduleCloudWorkspaceRetry(delay = 1500) {
    if (!cloudUser || !activeWorkspaceUid || cloudWorkspaceLoaded || cloudWorkspaceRetryTimer) return;
    const backoff = [1500, 3000, 6000, 12000, 30000, 60000];
    const wait = Math.max(0, delay === 1500
      ? backoff[Math.min(cloudWorkspaceRetryAttempt, backoff.length - 1)]
      : delay);
    cloudWorkspaceRetryTimer = setTimeout(async () => {
      cloudWorkspaceRetryTimer = null;
      if (!cloudUser || !activeWorkspaceUid || cloudWorkspaceLoaded) {
        cloudWorkspaceRetryAttempt = 0;
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const recovered = await retryPendingCloudWorkspace();
      if (recovered) {
        cloudWorkspaceRetryAttempt = 0;
      } else {
        cloudWorkspaceRetryAttempt = Math.min(cloudWorkspaceRetryAttempt + 1, backoff.length - 1);
        scheduleCloudWorkspaceRetry(backoff[Math.min(cloudWorkspaceRetryAttempt, backoff.length - 1)]);
      }
    }, wait);
  }

  async function retryPendingCloudWorkspace() {
    if (!cloudUser || !firebaseDbInstance || !activeWorkspaceUid) return false;
    if (cloudWorkspaceLoaded) return true;
    if (cloudSyncRunning) return false;
    const uid = String(cloudUser.uid);
    const transitionId = authTransitionId;
    const ref = firebaseDbInstance.collection('users').doc(uid)
      .collection('loki').doc('main');

    // Merge the pending local snapshot transactionally before marking the
    // account workspace ready. A failed attempt leaves local data untouched.
    cloudWorkspaceLoaded = true;
    try {
      await syncLokiCloud();
      if (transitionId !== authTransitionId || String(activeWorkspaceUid) !== uid) return false;
      saveWorkspaceScope(uid);
      await writeIndexedSnapshot();
      listenToCloudWorkspace(uid, transitionId, ref);
      return true;
    } catch (error) {
      if (transitionId === authTransitionId && String(activeWorkspaceUid) === uid) {
        cloudWorkspaceLoaded = false;
        saveWorkspaceScope(uid);
      }
      console.warn('Loki cloud reconnect retry failed:', error);
      return false;
    }
  }

  function uid() {
    return crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()) + Math.random().toString(16).slice(2);
  }

  function dateKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }

  function parseKey(k) {
    if (!k) return null;
    const [y,m,d] = k.split('-').map(Number);
    return new Date(y,m-1,d,12);
  }

  const jalaliBreaks = [
    -61,9,38,199,426,686,756,818,1111,1181,
    1210,1635,2060,2097,2192,2262,2324,2394,2456,3178
  ];

  const div = (a,b) => Math.floor(a/b);
  const mod = (a,b) => a - Math.floor(a/b)*b;

  function jalaliCalendar(jy) {
    const bl = jalaliBreaks.length;

    if (jy < jalaliBreaks[0] || jy >= jalaliBreaks[bl-1]) {
      throw new RangeError('Jalali year out of supported range');
    }

    let gy = jy + 621;
    let leapJ = -14;
    let jp = jalaliBreaks[0];
    let jump = 0;

    for (let i=1; i<bl; i++) {
      const jm = jalaliBreaks[i];
      jump = jm-jp;

      if (jy < jm) break;

      leapJ += div(jump,33)*8 + div(mod(jump,33),4);
      jp = jm;
    }

    let n = jy-jp;

    leapJ += div(n,33)*8 + div(mod(n,33)+3,4);

    if (mod(jump,33)===4 && jump-n===4) leapJ++;

    const leapG = div(gy,4)-div((div(gy,100)+1)*3,4)-150;
    const march = 20+leapJ-leapG;

    if (jump-n<6) {
      n = n-jump+div(jump+4,33)*33;
    }

    let leap = mod(mod(n+1,33)-1,4);

    if (leap===-1) leap=4;

    return {leap,gy,march};
  }

  function gregorianJdn(gy,gm,gd) {
    return Math.floor(Date.UTC(gy,gm-1,gd)/86400000)+2440588;
  }

  function jalaliJdn(jy,jm,jd) {
    const c = jalaliCalendar(jy);

    return gregorianJdn(c.gy,3,c.march)
      +(jm-1)*31-div(jm,7)*(jm-7)+jd-1;
  }

  function jalaliParts(date) {
    const jdn = Math.floor(
      Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000
    )+2440588;

    const utc = new Date((jdn-2440588)*86400000);
    let gy = utc.getUTCFullYear();
    let jy = gy-621;
    let c = jalaliCalendar(jy);

    let k = jdn-gregorianJdn(gy,3,c.march);

    if (k<0) {
      jy--;
      c = jalaliCalendar(jy);
      k = jdn-gregorianJdn(gy-1,3,c.march);
    }

    let month,day;

    if (k<=185) {
      month = 1+div(k,31);
      day = mod(k,31)+1;
    } else {
      k -= 186;
      month = 7+div(k,30);
      day = mod(k,30)+1;
    }

    return {year:jy,month,day};
  }

  function jalaliKey(date) {
    const p = jalaliParts(date);

    return `${p.year}/${String(p.month).padStart(2,'0')}/${String(p.day).padStart(2,'0')}`;
  }

  function jalaliLabel(date,withDay=true) {
    const p = jalaliParts(date);

    const month = settings.language==='fa'
      ? monthsFa[p.month-1]
      : monthsEn[p.month-1];

    const day = settings.language==='fa'
      ? new Intl.NumberFormat('fa-IR').format(p.day)
      : String(p.day);

    const year = settings.language==='fa'
      ? new Intl.NumberFormat('fa-IR').format(p.year)
      : String(p.year);

    const weekday = settings.language==='fa'
      ? weekdaysFa[date.getDay()]
      : weekdaysEn[date.getDay()];

    return `${withDay?weekday+' ':''}${day} ${month} ${year}`;
  }

  function fromJalali(y,m,d) {
    if (
      !Number.isInteger(y) ||
      !Number.isInteger(m) ||
      !Number.isInteger(d) ||
      m<1 ||
      m>12 ||
      d<1 ||
      d>(m<=6?31:m<=11?30:(jalaliCalendar(y).leap===0?30:29))
    ) {
      throw new RangeError('Invalid Jalali date');
    }

    const jdn = jalaliJdn(y,m,d);
    const date = new Date((jdn-2440588)*86400000);

    return new Date(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      12
    );
  }

  function currentJalaliMonth(date) {
    const p = jalaliParts(date);
    return {y:p.year,m:p.month};
  }

  function jalaliMonthLength(y,m) {
    if (m<=6) return 31;
    if (m<=11) return 30;
    return jalaliCalendar(y).leap===0?30:29;
  }

  function shiftJalaliMonth(date,delta) {
    const p = jalaliParts(date);
    let y = p.year;
    let m = p.month+delta;

    while (m<1) {
      m+=12;
      y--;
    }

    while (m>12) {
      m-=12;
      y++;
    }

    return fromJalali(y,m,1);
  }

  function addDays(date,days) {
    const d = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      12
    );

    d.setDate(d.getDate()+days);
    return d;
  }

  function saturdayStart(date) {
    return addDays(date,-((date.getDay()+1)%7));
  }

  function displayDayNumber(date) {
    const n = jalaliParts(date).day;

    return settings.language==='fa'
      ? new Intl.NumberFormat('fa-IR').format(n)
      : String(n);
  }

  function monthName(y,m) {
    return settings.language==='fa'
      ? `${monthsFa[m-1]} ${y}`
      : `${monthsEn[m-1]} ${y}`;
  }

  function escapeHtml(s='') {
    return String(s).replace(/[&<>"']/g,c=>({
      '&':'&amp;',
      '<':'&lt;',
      '>':'&gt;',
      '"':'&quot;',
      "'":'&#39;'
    }[c]));
  }

  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;

    el.textContent = msg;
    el.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(
      () => el.classList.remove('show'),
      2500
    );
  }

  function fmtTime(t) {
    return escapeHtml(t||'—');
  }

  function catName(c) {
    return ({
      personal:text('شخصی','Personal'),
      study:text('درس','Study'),
      work:text('کار','Work'),
      health:text('سلامت','Health')
    })[c]||escapeHtml(c||'');
  }

  function priorityKey(p) {
    if (p==='high') return 'urgent'; // compatibility with tasks saved in older versions
    return ['low','normal','urgent'].includes(p) ? p : 'normal';
  }

  function priorityName(p) {
    return ({
      low:text('کم','Low'),
      normal:text('معمولی','Normal'),
      urgent:text('ضروری','Urgent'),
      high:text('ضروری','Urgent')
    })[p]||text('معمولی','Normal');
  }

  function applyLanguage() {
    document.documentElement.lang = settings.language;
    document.documentElement.dir =
      settings.language==='fa'?'rtl':'ltr';

    $$('[data-i18n]').forEach(el=>{
      const value = labels[settings.language][el.dataset.i18n];
      if (value !== undefined) el.textContent = value;
    });
    $$('[data-i18n-placeholder]').forEach(el=>{
      const value = labels[settings.language][el.dataset.i18nPlaceholder];
      if (value !== undefined) el.setAttribute('placeholder', value);
    });
    $$('[data-i18n-title]').forEach(el=>{
      const value = labels[settings.language][el.dataset.i18nTitle];
      if (value !== undefined) el.setAttribute('title', value);
    });
    $$('[data-i18n-aria-label]').forEach(el=>{
      const value = labels[settings.language][el.dataset.i18nAriaLabel];
      if (value !== undefined) el.setAttribute('aria-label', value);
    });

    $('#headerDate').textContent = jalaliLabel(new Date());
    const storageLabel = document.querySelector('.storage-state [data-i18n="localStorage"]');
    if (storageLabel) {
      const storageKey = cloudUser ? (cloudWorkspaceLoaded ? 'cloudStorage' : 'cloudPending') : 'localStorage';
      storageLabel.textContent = labels[settings.language][storageKey];
    }

    $('#pageTitle').textContent = ({
      dashboard:text('داشبورد','Dashboard'),
      tasks:text('کارها','Tasks'),
      routines:text('روتین‌های ثابت','Fixed routines'),
      calendar:text('تقویم شمسی','Persian calendar'),
      assistant:'Jarvis',
      settings:text('تنظیمات','Settings')
    })[page];

  }

  function setPage(p) {
    page = p;

    $$('.nav-item[data-page]').forEach(b=>{
      b.classList.toggle('active',b.dataset.page===p);
    });

    $('#sidebar').classList.remove('open');
    document.body.classList.remove('sidebar-open');
    $('#menuBtn').setAttribute('aria-expanded', 'false');

    applyLanguage();
    render();
  }

  
  function render() {
    applyLanguage();

    $('#taskCount').textContent =
      tasks.filter(t=>!t.done).length;

    const root = $('#page');

    root.innerHTML = ({
      dashboard: dashboardPage,
      tasks: tasksPage,
      routines: routinesPage,
      calendar: calendarPage,
      assistant: assistantPage,
      settings: settingsPage
    }[page] || dashboardPage)();
    if (page === 'assistant') initializeJarvisWorkspace().catch(error => {
      console.error('A.U.R.A JARVIS INIT ERROR:', error);
      const status = $('#jarvisStatus');
      if (status) status.textContent = text('جارویس نتوانست راه‌اندازی شود. صفحه را دوباره باز کن.','Jarvis could not initialize. Reopen this page.');
    });
  }

  function taskRow(t,card=false) {
    const taskPriority = priorityKey(t.priority);

    return `
      <div class="${card?'task-card':'task-row'} ${t.done?'done':''}" data-task-detail="${escapeHtml(t.id)}" title="${text('برای دیدن توضیحات ضربه بزنید','Tap to view task details')}">
        <input
          class="task-check"
          type="checkbox"
          data-done="${escapeHtml(t.id)}"
          ${t.done?'checked':''}
          aria-label="done"
        >

        <div class="task-main">
          <div class="task-title">${escapeHtml(t.title)}</div>

          <div class="task-meta">
            ${catName(t.category)} ·
            ${t.date
              ?jalaliLabel(parseKey(t.date),false)
              :text('بدون تاریخ','No date')}
            ${t.time?'· '+fmtTime(t.time):''}
          </div>
        </div>

        <span class="tag ${taskPriority}">
          ${priorityName(t.priority)}
        </span>

        ${card?`
          <div class="card-actions">
            <button class="mini-btn" data-edit-task="${escapeHtml(t.id)}">✎</button>
            <button class="mini-btn" data-delete-task="${escapeHtml(t.id)}">×</button>
          </div>
        `:''}
      </div>
    `;
  }

  function routineMatches(r,date) {
    if (!r.enabled) return false;

    const dow = date.getDay();
    const p = jalaliParts(date);

    if (r.repeat==='daily') return true;

    // "weekdays" is retained as a legacy value; both weekly formats now
    // support one or several selected weekdays.
    if (r.repeat==='weekdays' || r.repeat==='weekly') {
      const selected = Array.isArray(r.weekdays)
        ?r.weekdays.map(Number)
        :[];
      if (selected.length) return selected.includes(dow);
      return r.weekday!==undefined && dow===Number(r.weekday);
    }

    if (r.repeat==='monthly') {
      const mode = r.monthlyMode || 'specificDay';
      const monthLength = jalaliMonthLength(p.year,p.month);
      if (mode==='firstDay') return p.day===1;
      if (mode==='lastDay') return p.day===monthLength;
      const target = Number(r.monthDay||1);
      const policy = r.monthlyPolicy==='firstDay' ? 'firstDay' : 'lastDay';
      if (target<=monthLength) return p.day===target;
      return policy==='firstDay' ? p.day===1 : p.day===monthLength;
    }

    return false;
  }

  function routineIsCompleted(r,dateKeyValue) {
    return Array.isArray(r.completedDates) && r.completedDates.includes(dateKeyValue);
  }

  function routineRow(r,card=false,dateKeyValue=dateKey(new Date())) {
    const completed = r.confirm && routineIsCompleted(r,dateKeyValue);
    return `
      <div class="${card?'routine-card':'routine-mini'} ${completed?'routine-completed':''}" data-routine-detail="${escapeHtml(r.id)}" title="${text('برای دیدن توضیحات و مشخصات ضربه بزنید','Tap to view routine details')}">
        <div class="routine-timebox">
          ${escapeHtml(r.time||'09:00')}
        </div>

        <div class="task-main">
          <b>${escapeHtml(r.title)}</b>
          <small>
            ${catName(r.category)} ·
            ${r.confirm
              ?(completed?text('انجام‌شده','Completed'):text('نیازمند تأیید انجام','Awaiting confirmation'))
              :text('یادآوری ساده','Reminder only')}
          </small>
        </div>

        ${r.confirm?`
          <label class="routine-completion-control" title="${text('تأیید انجام روتین برای این روز','Confirm this routine for this day')}">
            <input type="checkbox" data-routine-complete="${escapeHtml(r.id)}" data-completion-date="${dateKeyValue}" ${completed?'checked':''} aria-label="${text('انجام شد','Completed')}">
            <span>${text('انجام شد','Done')}</span>
          </label>
        `:''}

        ${card?`
          <label title="${text('فعال','Enabled')}">
            <input
              class="switch"
              type="checkbox"
              data-routine-toggle="${escapeHtml(r.id)}"
              ${r.enabled?'checked':''}
            >
          </label>

          <div class="card-actions">
            <button class="mini-btn" data-edit-routine="${escapeHtml(r.id)}">✎</button>
            <button class="mini-btn" data-delete-routine="${escapeHtml(r.id)}">×</button>
          </div>
        `:''}
      </div>
    `;
  }

  function dashboardPage() {
    const today = dateKey(new Date());

    const todays = tasks.filter(
      t=>!t.done&&(!t.date||t.date===today)
    );

    const done = tasks.filter(t=>t.done).length;
    const active = routines.filter(r=>r.enabled);

    const dueR = active
      .filter(r=>routineMatches(r,new Date()))
      .sort((a,b)=>(a.time||'').localeCompare(b.time||''));

    return `
      <div class="welcome">
        <div>
          <div class="eyebrow">YOUR PERSONAL COMMAND CENTER</div>

          <h2>
            ${text(
              'سلام! آماده‌ای امروز رو بسازی؟',
              'Welcome back. Ready to make today count?'
            )}
          </h2>

          <p>
            ${text(
              'کارهای مهمت رو ببین و با یک قدم کوچک شروع کن.',
              'See what matters and start with one small step.'
            )}
          </p>
        </div>

        <div class="welcome-mark">
          ✦ ${text('نسخه اول A.U.R.A','A.U.R.A · First release')}
        </div>
      </div>

      <div class="stats">
        <div class="stat">
          <span class="stat-icon">▤</span>
          <div class="label">${text('کارهای باقی‌مانده','Open tasks')}</div>
          <strong>${tasks.filter(t=>!t.done).length}</strong>
          <div class="sub">${text('در فهرست کارها','In your task list')}</div>
        </div>

        <div class="stat">
          <span class="stat-icon">✓</span>
          <div class="label">${text('انجام‌شده','Completed')}</div>
          <strong>${done}</strong>
          <div class="sub">${text('تا این لحظه','So far')}</div>
        </div>

        <div class="stat">
          <span class="stat-icon">⟳</span>
          <div class="label">${text('روتین‌های فعال','Active routines')}</div>
          <strong>${active.length}</strong>
          <div class="sub">${text('برنامه‌های تکرارشونده','Recurring habits')}</div>
        </div>

        <div class="stat">
          <span class="stat-icon">◷</span>
          <div class="label">${text('کارهای پیش رو','Upcoming today')}</div>
          <strong>${todays.length+dueR.length}</strong>
          <div class="sub">${text('کار و روتین امروز','Tasks and routines today')}</div>
        </div>
      </div>

      <div class="content-grid">
        <section class="panel">
          <div class="panel-head">
            <h3>${text('کارهای پیش رو','Upcoming tasks')}</h3>
            <button class="text-link" data-goto="tasks">
              ${text('مشاهده همه ←','View all →')}
            </button>
          </div>

          <div class="task-list">
            ${
              todays.length
              ?todays.slice(0,5).map(t=>taskRow(t)).join('')
              :`
                <div class="empty">
                  <b>${text('فعلاً کار فوری نداری','Nothing urgent right now')}</b>
                  ${text('می‌تونی یک کار تازه اضافه کنی.','You can add a new task.')}
                </div>
              `
            }
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <h3>${text('روتین‌های امروز','Today’s routines')}</h3>
            <button class="text-link" data-goto="routines">
              ${text('مدیریت ←','Manage →')}
            </button>
          </div>

          ${
            dueR.length
            ?dueR.slice(0,5).map(r=>routineRow(r)).join('')
            :`
              <div class="empty">
                <b>${text('روتینی برای امروز نیست','No routines scheduled')}</b>
                ${text('روتین‌های ثابتت رو اضافه کن.','Add your recurring routines.')}
              </div>
            `
          }

          <div class="quick-actions">
            <button class="quick-action" data-action="task">
              <span>＋</span>${text('افزودن کار','Add task')}
            </button>

            <button class="quick-action" data-action="routine">
              <span>⟳</span>${text('روتین جدید','New routine')}
            </button>
          </div>
        </section>
      </div>
    `;
  }

  function tasksPage() {
    return `
      <div class="toolbar">
        <input
          class="search"
          id="taskSearch"
          placeholder="${text('جست‌وجو بین کارها...','Search tasks...')}"
        >

        <select class="filter-select" id="taskFilter">
          <option value="all">${text('همه کارها','All tasks')}</option>
          <option value="open">${text('باز','Open')}</option>
          <option value="done">${text('انجام‌شده','Completed')}</option>
        </select>

        <span class="spacer"></span>

        <button class="primary-btn" data-action="task">
          ＋ ${text('کار جدید','New task')}
        </button>
      </div>

      <div id="taskResults">
        ${
          tasks.length
          ?tasks.map(t=>taskRow(t,true)).join('')
          :`
            <div class="empty">
              <b>${text('هنوز کاری ثبت نشده','No tasks yet')}</b>
              ${text('اولین کارت رو اضافه کن تا شروع کنیم.','Add your first task to get started.')}
            </div>
          `
        }
      </div>
    `;
  }

  function routinesPage() {
    return `
      <div class="welcome">
        <div>
          <div class="eyebrow">REPEATABLE PLANS</div>

          <h2>
            ${text(
              'روتین‌هایی که به برنامه‌ات شکل می‌دن',
              'Build a rhythm that works'
            )}
          </h2>

          <p>
            ${text(
              'هر روتین تنظیمات و شیوه تأیید مستقل خودش رو داره.',
              'Each routine has its own schedule and completion setting.'
            )}
          </p>
        </div>

        <button class="primary-btn" data-action="routine">
          ＋ ${text('روتین جدید','New routine')}
        </button>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h3>${text('فهرست روتین‌ها','Your routines')}</h3>

          <span class="tag">
            ${routines.filter(r=>r.enabled).length}
            ${text('فعال','active')}
          </span>
        </div>

        ${
          routines.length
          ?routines.map(r=>routineRow(r,true)).join('')
          :`
            <div class="empty">
              <b>${text('هنوز روتینی نساختی','No routines created')}</b>
              ${text(
                'روتین‌هایی مثل مطالعه، ورزش یا مرور روزانه رو اضافه کن.',
                'Add routines such as reading, exercise, or daily review.'
              )}
            </div>
          `
        }
      </div>

      <p class="task-meta" style="margin-top:13px">
        ${text(
          'یادآوری‌ها از طریق زمان‌بند ابری ارسال می‌شوند؛ برای دریافت اعلان هنگام بسته‌بودن برنامه، اتصال اینترنت و مجوز اعلان باید فعال باشد.',
          'Scheduled reminders are delivered by the cloud scheduler. Internet access and browser notification permission are required while the app is closed.'
        )}
      </p>
    `;
  }


  function calendarDayNumber(date) {
    return Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
  }

  function gregorianLabel(date) {
    const locale = settings.language==='fa'?'fa-IR-u-ca-gregory':'en-US-u-ca-gregory';
    return new Intl.DateTimeFormat(locale,{
      year:'numeric',
      month:'long',
      day:'numeric',
      calendar:'gregory'
    }).format(date);
  }

  function calendarCountdownLabel(date) {
    const difference = calendarDayNumber(date)-calendarDayNumber(new Date());
    const number = new Intl.NumberFormat(settings.language==='fa'?'fa-IR':'en-US').format(Math.abs(difference));

    if (difference===0) return text('امروز','Today');
    if (difference>0) return text(`${number} روز مانده`,` ${number} days remaining`);
    return text(`${number} روز گذشته`,` ${number} days ago`);
  }


  function calendarPage() {
    const selected = parseKey(selectedDate)||new Date();
    const today = dateKey(new Date());
    const anchor = calendarView==='month'?monthCursor:selected;

    const p = jalaliParts(anchor);
    const y = p.year;
    const m = p.month;

    const title = calendarView==='month'
      ?monthName(y,m)
      :`${jalaliLabel(saturdayStart(selected),false)} — ${jalaliLabel(addDays(saturdayStart(selected),6),false)}`;

    const navButtons = `
      <div class="month-controls">
        <button data-period="-1" aria-label="Previous">‹</button>
        <button data-period="0" aria-label="Today">•</button>
        <button data-period="1" aria-label="Next">›</button>
      </div>
    `;

    const viewToggle = `
      <div class="calendar-view-toggle">
        <button
          class="${calendarView==='month'?'active':''}"
          data-calendar-view="month"
        >${text('ماهانه','Month')}</button>

        <button
          class="${calendarView==='week'?'active':''}"
          data-calendar-view="week"
        >${text('هفتگی','Week')}</button>
      </div>
    `;

    let grid = '';

    if (calendarView==='month') {
      const first = fromJalali(y,m,1);
      const len = jalaliMonthLength(y,m);
      const offset = (first.getDay()+1)%7;

      for (let i=0;i<offset;i++) {
        grid += '<div class="day muted" aria-hidden="true"></div>';
      }

      for (let d=1;d<=len;d++) {
        const dt = fromJalali(y,m,d);
        const key = dateKey(dt);
        const isToday = key===today;
        const isSelected = key===selectedDate;

        const hasTask = tasks.some(t=>t.date===key);
        const hasRoutine = routines.some(r=>routineMatches(r,dt));

        grid += `
          <button
            class="day ${isToday?'today':''} ${isSelected?'selected':''}"
            data-date="${key}"
          >
            <span class="day-num">${displayDayNumber(dt)}</span>

            <span class="day-markers">
              ${hasTask?'<i></i>':''}
              ${hasRoutine?'<i class="routine"></i>':''}
            </span>
          </button>
        `;
      }

      const trailing = (7-((offset+len)%7))%7;

      for (let i=0;i<trailing;i++) {
        grid += '<div class="day muted" aria-hidden="true"></div>';
      }

    } else {
      const start = saturdayStart(selected);

      for (let i=0;i<7;i++) {
        const dt = addDays(start,i);
        const key = dateKey(dt);
        const dayTasks = tasks.filter(t=>t.date===key);
        const dayRoutines = routines.filter(r=>routineMatches(r,dt));

        grid += `
          <button
            class="week-day ${key===today?'today':''} ${key===selectedDate?'selected':''}"
            data-date="${key}"
          >
            <span class="week-day-name">
              ${
                (settings.language==='fa'
                  ?['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه']
                  :['Sat','Sun','Mon','Tue','Wed','Thu','Fri'])[i]
              }
            </span>

            <strong>${displayDayNumber(dt)}</strong>

            <span class="week-day-count">
              ${dayTasks.length
                ?text(`${dayTasks.length} کار`,` ${dayTasks.length} tasks`)
                :''}
              ${dayRoutines.length
                ?` · ${dayRoutines.length} ${text('روتین','routines')}`
                :''}
            </span>
          </button>
        `;
      }
    }

    const dt = parseKey(selectedDate);
    const dayTasks = tasks.filter(t=>t.date===selectedDate);
    const dayRoutines = routines.filter(r=>routineMatches(r,dt||new Date()));
    const dayHeading = dt?jalaliLabel(dt):'';
    const gregorianHeading = dt?gregorianLabel(dt):'';
    const countdownHeading = dt?calendarCountdownLabel(dt):'';

    const details = `
      <div class="selected-day">
        <div class="calendar-date-summary">
          <div class="calendar-date-heading">
            <span class="calendar-summary-caption">${text('تاریخ انتخاب‌شده','SELECTED DATE')}</span>
            <h4>${dayHeading}</h4>
            <div class="calendar-gregorian-date">${gregorianHeading}</div>
          </div>
          <div class="calendar-countdown ${dt&&calendarDayNumber(dt)===calendarDayNumber(new Date())?'is-today':dt&&calendarDayNumber(dt)<calendarDayNumber(new Date())?'is-past':'is-future'}">
            <strong>${countdownHeading}</strong>
            <span>${text('تا این تاریخ','Date countdown')}</span>
          </div>
        </div>
        ${
          dayTasks.length
          ?dayTasks.map(t=>taskRow(t)).join('')
          :`
            <div class="task-meta">
              ${text('کاری برای این تاریخ ثبت نشده.','No tasks for this date.')}
            </div>
          `
        }

        ${
          dayRoutines.length
          ?`
            <div class="task-meta" style="margin:12px 0 6px">
              ${text('روتین‌های این روز','Routines for this day')}
            </div>

            ${dayRoutines.map(r=>routineRow(r,false,selectedDate)).join('')}
          `
          :''
        }

        <div style="margin-top:12px">
          <button
            class="secondary-btn"
            data-action="task"
            data-prefill-date="${selectedDate}"
          >
            ＋ ${text('افزودن کار برای این روز','Add task for this day')}
          </button>
        </div>
      </div>
    `;

    return `
      <div class="calendar-wrap">
        <div class="calendar-head">
          <div>
            <div class="eyebrow">${text('تقویم شمسی دقیق','PERSIAN CALENDAR')}</div>
            <h3>${title}</h3>
          </div>

          <div class="calendar-tools">
            ${viewToggle}
            ${navButtons}
          </div>
        </div>

        <div class="calendar-grid ${calendarView==='week'?'week-mode':''}">
          ${
            (settings.language==='fa'?daysFa:daysEn)
              .map(d=>`<div class="weekday">${d}</div>`)
              .join('')
          }
          ${grid}
        </div>
        <div class="calendar-marker-legend">
          <span><i class="task-marker"></i>${text('دارای کار','Has tasks')}</span>
          <span><i class="routine-marker"></i>${text('دارای روتین','Has routines')}</span>
        </div>

        ${details}
      </div>
    `;
  }

  function assistantPage() {
    return `
      <div class="assistant-box">
        <div class="assistant-intro">
          <div class="assistant-orb"><img src="jarvis-logo.jpg?v=22" alt="Jarvis J emblem"></div>
          <div class="eyebrow">JARVIS / A.U.R.A INTELLIGENCE</div>
          <h2>Jarvis</h2>
          <p>${text('دستیار فضای کاری A.U.R.A؛ برای گفت‌وگو، بررسی تسک‌ها و روتین‌ها، تحلیل برنامه و پیشنهاد تغییرات.','Your A.U.R.A workspace assistant for conversation, task and routine review, planning, and proposed changes.')}</p>
        </div>
        <div id="jarvisStatus" class="assistant-status" role="status">${text('در حال آماده‌سازی دستیار…','Preparing assistant…')}</div>
        <div class="chat-log" id="chatLog" aria-live="polite">
          <div class="bubble bot">${text('سلام! من Jarvis هستم، دستیار هوشمند A.U.R.A.\nمی‌توانم تسک‌ها و روتین‌ها را مدیریت کنم، کارهای جدید را برنامه‌ریزی کنم، کارهای عقب‌افتاده و تداخل‌های زمانی را پیدا کنم و وضعیت برنامه‌ات را تحلیل کنم.\nدرخواستت را بنویس تا شروع کنیم.','Hello! I’m Jarvis, A.U.R.A’s smart assistant.\nI can manage tasks and routines, plan new tasks, find overdue work and time conflicts, and analyze your schedule.\nWrite your request to get started.')}</div>
        </div>
        <div class="jarvis-prompts" id="jarvisPrompts" aria-label="${text('درخواست‌های سریع','Quick requests')}">
          <button type="button" data-jarvis-prompt="${text('تسک‌های من را نشان بده','Show my tasks')}">${text('نمایش تسک‌ها','Show tasks')}</button>
          <button type="button" data-jarvis-prompt="${text('روتین‌های من را نشان بده','Show my routines')}">${text('نمایش روتین‌ها','Show routines')}</button>
          <button type="button" data-jarvis-prompt="${text('برنامه من را تحلیل کن','Analyze my schedule')}">${text('تحلیل برنامه','Analyze schedule')}</button>
          <button type="button" data-jarvis-prompt="${text('کارهای عقب‌افتاده را پیدا کن','Find overdue tasks')}">${text('کارهای عقب‌افتاده','Overdue tasks')}</button>
        </div>
        <div id="jarvisPending" class="jarvis-pending" hidden></div>
        <form class="chat-form" id="chatForm">
          <input id="chatInput" maxlength="1500" autocomplete="off" disabled placeholder="${text('مثلاً برنامه امروز را تحلیل کن…','e.g. Analyze my schedule for today…')}">
          <button class="primary-btn" type="submit" disabled>${text('ارسال','Send')}</button>
        </form>
        <p class="assistant-privacy-note">${text('در این مرحله پردازش پایه داخل برنامه انجام می‌شود؛ اتصال API خارجی تا تأیید و پیکربندی امن جداگانه غیرفعال است.','Basic processing runs inside the app at this stage. External API access remains disabled until separately approved and securely configured.')}</p>
      </div>
    `;
  }

  let jarvisRuntimePromise = null;
  let jarvisEngineInstance = null;
  let jarvisWorkspaceIdentity = null;

  async function initializeJarvisWorkspace() {
    const workspaceIdentity = cloudUser?.uid || 'local';
    const workspaceChanged = jarvisWorkspaceIdentity !== workspaceIdentity;
    if (workspaceChanged) {
      jarvisWorkspaceIdentity = workspaceIdentity;
      jarvisRuntimePromise = null;
      jarvisEngineInstance = null;
    }
    const log = $('#chatLog');
    const form = $('#chatForm');
    if (!log || !form) return;

    if (!jarvisRuntimePromise) {
      jarvisRuntimePromise = Promise.all([
        import('./jarvis/core/engine.js'),
        import('./jarvis/core/adapter.js'),
        import('./jarvis/core/permissions.js'),
        import('./jarvis/core/memory.js')
      ]).then(([engineModule, adapterModule, permissionModule, memoryModule]) => {
        const assertActiveWorkspace = () => {
          if ((cloudUser?.uid || 'local') !== workspaceIdentity) {
            throw new Error('فضای کاری تغییر کرده است؛ درخواست را دوباره در حساب فعلی ارسال کن.');
          }
        };
        const host = {
          listTasks: async () => { assertActiveWorkspace(); return tasks.map(item => ({
            id:String(item.id), title:item.title, description:item.notes || '',
            date:item.date || '', time:item.time || '',
            priority:item.priority === 'urgent' ? 'high' : (item.priority || 'normal'),
            category:item.category || 'personal', completed:!!item.done,
            createdAt:item.createdAt, updatedAt:item.modifiedAt
          })); },
          listRoutines: async () => { assertActiveWorkspace(); return routines.map(item => ({
            ...item, id:String(item.id), title:item.title || item.name || ''
          })); },
          createTask: async input => {
            assertActiveWorkspace();
            const now = Date.now();
            const item = {
              id:uid(), title:String(input.title || '').trim(),
              notes:String(input.description || ''), category:['personal','study','work','health'].includes(input.category)?input.category:'personal',
              priority:input.priority === 'high' ? 'urgent' : (['low','normal'].includes(input.priority)?input.priority:'normal'),
              date:input.date || '', time:input.time || '', done:false, createdAt:now, modifiedAt:now
            };
            if (!item.title || item.title.length > 180) throw new Error('عنوان تسک باید بین ۱ تا ۱۸۰ نویسه باشد.');
            if (item.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(item.time)) throw new Error('ساعت تسک معتبر نیست.');
            if (item.date && Number.isNaN(new Date(item.date).getTime())) throw new Error('تاریخ تسک معتبر نیست.');
            tasks.unshift(item); persist(); render();
            return {id:item.id,title:item.title};
          },
          updateTask: async (id, patch) => {
            assertActiveWorkspace();
            const current = tasks.find(item => String(item.id) === String(id));
            if (!current) throw new Error('تسک موردنظر پیدا نشد.');
            const next = {...current};
            if (patch.title !== undefined) { const title=String(patch.title || '').trim(); if(!title || title.length>180) throw new Error('عنوان تسک باید بین ۱ تا ۱۸۰ نویسه باشد.'); next.title=title; }
            if (patch.description !== undefined) next.notes = String(patch.description || '').slice(0,1000);
            if (patch.date !== undefined) { const date=String(patch.date || ''); if(date && Number.isNaN(new Date(date).getTime())) throw new Error('تاریخ تسک معتبر نیست.'); next.date=date; }
            if (patch.time !== undefined) { const time=String(patch.time || ''); if(time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('ساعت تسک معتبر نیست.'); next.time=time; }
            if (patch.priority) { if(!['low','normal','high'].includes(patch.priority)) throw new Error('اولویت تسک معتبر نیست.'); next.priority = patch.priority === 'high' ? 'urgent' : patch.priority; }
            next.modifiedAt = Date.now();
            tasks = tasks.map(item => String(item.id) === String(id) ? next : item);
            persist(); render();
            return {id:next.id,title:next.title};
          },
          completeTask: async (id, completed = true) => {
            assertActiveWorkspace();
            const current = tasks.find(item => String(item.id) === String(id));
            if (!current) throw new Error('تسک موردنظر پیدا نشد.');
            tasks = tasks.map(item => String(item.id) === String(id) ? {...item,done:!!completed,modifiedAt:Date.now()} : item);
            persist(); render();
            return {id:String(id),completed:!!completed};
          },
          deleteTask: async id => {
            assertActiveWorkspace();
            const item = tasks.find(entry => String(entry.id) === String(id));
            if (!item) throw new Error('تسک موردنظر پیدا نشد.');
            deletions = deletions.filter(entry => !(entry.kind === 'task' && String(entry.id) === String(id)));
            deletions.push({kind:'task',id:String(id),deletedAt:Date.now()});
            tasks = tasks.filter(entry => String(entry.id) !== String(id));
            render(); persist({immediateCloudSync:true});
            return {id:String(id),title:item.title};
          },
          createRoutine: async input => {
            assertActiveWorkspace();
            const now = Date.now();
            const title = String(input.title || '').trim();
            if (input.repeat && !['daily','weekly','monthly'].includes(input.repeat)) throw new Error('نوع تکرار روتین معتبر نیست.');
            if (input.weekdays !== undefined && (!Array.isArray(input.weekdays) || input.weekdays.some(day => !Number.isInteger(Number(day)) || Number(day) < 0 || Number(day) > 6))) throw new Error('روزهای هفته معتبر نیستند.');
            const repeat = ['daily','weekly','monthly'].includes(input.repeat) ? input.repeat : 'daily';
            const weekdays = Array.isArray(input.weekdays) ? [...new Set(input.weekdays.map(Number))] : [];
            const time = input.time || '09:00';
            if (!title || title.length > 180) throw new Error('عنوان روتین باید بین ۱ تا ۱۸۰ نویسه باشد.');
            if (input.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('ساعت روتین معتبر نیست.');
            if (repeat === 'weekly' && !weekdays.length) throw new Error('برای روتین هفتگی حداقل یک روز انتخاب کن.');
            if (input.monthlyMode && !['firstDay','lastDay','specificDay'].includes(input.monthlyMode)) throw new Error('نوع تکرار ماهانه معتبر نیست.');
            if (input.monthDay !== undefined && (!Number.isInteger(Number(input.monthDay)) || Number(input.monthDay)<1 || Number(input.monthDay)>31)) throw new Error('روز ماه باید بین ۱ تا ۳۱ باشد.');
            const item = {
              id:uid(), title, notes:String(input.notes || '').trim(),
              category:['personal','study','work','health'].includes(input.category) ? input.category : 'personal',
              time, repeat, weekdays,
              weekday:weekdays[0] ?? (Number.isInteger(Number(input.weekday)) ? Number(input.weekday) : new Date().getDay()),
              monthDay:Math.min(31,Math.max(1,Number(input.monthDay)||jalaliParts(new Date()).day)),
              monthlyMode:['firstDay','lastDay','specificDay'].includes(input.monthlyMode) ? input.monthlyMode : 'specificDay',
              monthlyPolicy:input.monthlyPolicy === 'firstDay' ? 'firstDay' : 'lastDay',
              confirm:!!input.confirm, completedDates:[], enabled:true, createdAt:now, modifiedAt:now
            };
            routines.unshift(item); persist(); render();
            return {id:item.id,title:item.title,time:item.time,repeat:item.repeat,weekdays:item.weekdays};
          },
          updateRoutine: async (id, patch) => {
            assertActiveWorkspace();
            const current = routines.find(item => String(item.id) === String(id));
            if (!current) throw new Error('روتین موردنظر پیدا نشد.');
            if (patch.repeat && !['daily','weekly','monthly'].includes(patch.repeat)) throw new Error('نوع تکرار روتین معتبر نیست.');
            if (patch.weekdays !== undefined && (!Array.isArray(patch.weekdays) || patch.weekdays.some(day => !Number.isInteger(Number(day)) || Number(day) < 0 || Number(day) > 6))) throw new Error('روزهای هفته معتبر نیستند.');
            if (patch.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(patch.time)) throw new Error('ساعت روتین معتبر نیست.');
            if (patch.monthlyMode && !['firstDay','lastDay','specificDay'].includes(patch.monthlyMode)) throw new Error('نوع تکرار ماهانه معتبر نیست.');
            if (patch.monthDay !== undefined && (!Number.isInteger(Number(patch.monthDay)) || Number(patch.monthDay)<1 || Number(patch.monthDay)>31)) throw new Error('روز ماه باید بین ۱ تا ۳۱ باشد.');
            const next = {...current,...patch,modifiedAt:Date.now()};
            if (Array.isArray(patch.weekdays) && !patch.repeat) next.repeat = 'weekly';
            if (next.repeat === 'weekly') {
              next.weekdays = [...new Set((Array.isArray(patch.weekdays) ? patch.weekdays : (next.weekdays || [])).map(Number).filter(day => Number.isInteger(day) && day >= 0 && day <= 6))];
              if (!next.weekdays.length) throw new Error('برای روتین هفتگی حداقل یک روز انتخاب کن.');
              next.weekday = next.weekdays[0];
            }
            if (next.repeat !== 'weekly') next.weekdays = [];
            routines = routines.map(item => String(item.id) === String(id) ? next : item);
            persist(); render();
            return {id:next.id,title:next.title};
          },
          deleteRoutine: async id => {
            assertActiveWorkspace();
            const item = routines.find(entry => String(entry.id) === String(id));
            if (!item) throw new Error('روتین موردنظر پیدا نشد.');
            deletions = deletions.filter(entry => !(entry.kind === 'routine' && String(entry.id) === String(id)));
            deletions.push({kind:'routine',id:String(id),deletedAt:Date.now()});
            routines = routines.filter(entry => String(entry.id) !== String(id));
            render(); persist({immediateCloudSync:true});
            return {id:String(id),title:item.title};
          }
        };
        const adapter = new adapterModule.AuraHostAdapter(host);
        const permissions = new permissionModule.PermissionManager({
          confirm: async ({action,payload}) => window.confirm(text(
            'تغییر زیر در A.U.R.A انجام شود؟\n'+action+' · '+(payload?.title || ''),
            'Apply this change in A.U.R.A?\n'+action+' · '+(payload?.title || '')
          )),
          strongConfirm: async ({action,payload}) => window.confirm(text(
            'این عملیات حساس است و قابل بازگشت خودکار نیست. دوباره تأیید می‌کنی؟\n'+action+' · '+(payload?.title || ''),
            'This is a sensitive action and cannot be automatically undone. Confirm again?\n'+action+' · '+(payload?.title || '')
          ))
        });
        const memory = new memoryModule.ConversationMemory({key:'aura_jarvis_memory_v1:' + workspaceIdentity,limit:60});
        const instance = new engineModule.JarvisEngine({adapter,permissions,memory});
        if (jarvisWorkspaceIdentity === workspaceIdentity) jarvisEngineInstance = instance;
        return instance;
      }).catch(error => {
        if (jarvisWorkspaceIdentity === workspaceIdentity) jarvisRuntimePromise = null;
        throw error;
      });
    }
    const runtimePromise = jarvisRuntimePromise;
    const engine = await runtimePromise;
    if (jarvisWorkspaceIdentity !== workspaceIdentity || jarvisEngineInstance !== engine) return;
    form.querySelectorAll('input,button').forEach(control => { control.disabled = false; });
    const trimChatLog = (target = log) => {
      while (target.children.length > 60) target.firstElementChild?.remove();
    };
    const savedConversation = engine.memory.getAll();
    log.replaceChildren();
    for (const entry of savedConversation) {
      const bubble = document.createElement('div');
      bubble.className = 'bubble ' + (entry.role === 'user' ? 'user' : 'bot');
      bubble.textContent = entry.content;
      log.appendChild(bubble);
    }
    const introKey = 'aura_jarvis_intro_seen_v1:' + workspaceIdentity;
    let introSeen = false;
    try { introSeen = localStorage.getItem(introKey) === '1'; } catch {}
    if (!introSeen) {
      const intro = text(
        'سلام! من Jarvis هستم، دستیار هوشمند A.U.R.A.\nمی‌توانم تسک‌ها و روتین‌ها را مدیریت کنم، کارهای جدید را برنامه‌ریزی کنم، کارهای عقب‌افتاده و تداخل‌های زمانی را پیدا کنم و وضعیت برنامه‌ات را تحلیل کنم.\nدرخواستت را بنویس تا شروع کنیم.',
        'Hello! I’m Jarvis, A.U.R.A’s smart assistant.\nI can manage tasks and routines, plan new tasks, find overdue work and time conflicts, and analyze your schedule.\nWrite your request to get started.'
      );
      engine.memory.add('assistant', intro, {source:'welcome'});
      const welcomeBubble = document.createElement('div');
      welcomeBubble.className = 'bubble bot';
      welcomeBubble.textContent = intro;
      log.appendChild(welcomeBubble);
      try { localStorage.setItem(introKey, '1'); } catch {}
    }
    trimChatLog();
    log.scrollTop = log.scrollHeight;
    const pendingUi = $('#jarvisPending');
    pendingUi?.replaceChildren();
    if (pendingUi) pendingUi.hidden = true;
    const status = $('#jarvisStatus');
    if (status) status.textContent = text(
      cloudUser ? 'به فضای کاری حساب واردشده متصل است؛ پردازش پایه فعال است.' : 'به فضای کاری محلی این دستگاه متصل است؛ برای همگام‌سازی ابری وارد حساب شو.',
      cloudUser ? 'Connected to the signed-in workspace; basic processing is active.' : 'Connected to this device’s local workspace; sign in for cloud-synced data.'
    );

    const overdueReminderKey = 'aura_jarvis_overdue_notice_v1:' + workspaceIdentity + ':' + dateKey(new Date());
    let overdueReminderSeen = false;
    try { overdueReminderSeen = localStorage.getItem(overdueReminderKey) === '1'; } catch {}
    if (!overdueReminderSeen) {
      try {
        const report = await engine.runAnalysis();
        if (report?.data?.totals?.overdue > 0) {
          const overdueItems = report.data.overdue.slice(0,5);
          const reminder = text(
            'یادآوری امروز: ' + report.data.totals.overdue + ' تسک عقب‌افتاده داری.' + (overdueItems.length ? '\n' + overdueItems.map(item => '• ' + item.title + (item.date ? ' — ' + item.date : '')).join('\n') : ''),
            'Today’s reminder: ' + report.data.totals.overdue + ' overdue task(s).' + (overdueItems.length ? '\n' + overdueItems.map(item => '• ' + item.title + (item.date ? ' — ' + item.date : '')).join('\n') : '')
          );
          engine.memory.add('assistant', reminder, {source:'overdue-reminder'});
          const reminderBubble = document.createElement('div');
          reminderBubble.className = 'bubble bot';
          reminderBubble.textContent = reminder;
          log.appendChild(reminderBubble);
          trimChatLog(log);
          log.scrollTop = log.scrollHeight;
        }
        try { localStorage.setItem(overdueReminderKey, '1'); } catch {}
      } catch (error) {
        console.warn('Jarvis overdue reminder deferred:', error);
      }
    }

    const addBubble = (who, message) => {
      const currentLog = $('#chatLog');
      if (!currentLog) return;
      const bubble = document.createElement('div');
      bubble.className = 'bubble ' + who;
      bubble.textContent = String(message || '');
      currentLog.appendChild(bubble);
      trimChatLog(currentLog);
      currentLog.scrollTop = currentLog.scrollHeight;
    };
    if (form.dataset.jarvisBound === 'true') return;
    form.dataset.jarvisBound = 'true';
    const promptBar = $('#jarvisPrompts');
    promptBar?.addEventListener('click', event => {
      const button = event.target.closest('button[data-jarvis-prompt]');
      if (!button) return;
      const input = $('#chatInput');
      if (!input || form.querySelector('button')?.disabled) return;
      input.value = button.dataset.jarvisPrompt || '';
      form.requestSubmit();
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const input = $('#chatInput');
      const send = form.querySelector('button');
      const value = input?.value.trim();
      if (!value || !send) return;
      input.value = '';
      const requestWorkspaceIdentity = jarvisWorkspaceIdentity;
      addBubble('user',value);
      send.disabled = true;
      try {
        const activeEngine = jarvisEngineInstance || await jarvisRuntimePromise;
        const response = await activeEngine.respond(value);
        if (jarvisWorkspaceIdentity !== requestWorkspaceIdentity || jarvisEngineInstance !== activeEngine) return;
        addBubble('bot',response.text);
        const pending = $('#jarvisPending');
        if (pending) {
          pending.replaceChildren();
          pending.hidden = !response.pending;
          if (response.pending && response.confirmation) {
            const label = document.createElement('p');
            label.textContent = text('برای ادامه، ابتدا درخواست را بررسی و تأیید کن.','Review and confirm this proposed change to continue.');
            const approve = document.createElement('button');
            approve.type = 'button'; approve.className = 'primary-btn';
            approve.textContent = text('تأیید و ادامه','Confirm and continue');
            approve.addEventListener('click', async () => {
              approve.disabled = true;
              try {
                const result = await activeEngine.confirm(response.confirmation.id);
                activeEngine.memory.add('assistant',result.text,{status:'complete'});
                addBubble('bot',result.text);
                pending.hidden = true;
              } catch (error) {
                addBubble('bot',error?.message || text('عملیات انجام نشد.','The action could not be completed.'));
                approve.disabled = false;
              }
            });
            const cancel = document.createElement('button');
            cancel.type = 'button'; cancel.className = 'secondary-btn';
            cancel.textContent = text('لغو','Cancel');
            cancel.addEventListener('click', () => {
              addBubble('bot',activeEngine.cancel(response.confirmation.id).text);
              pending.hidden = true;
            });
            pending.append(label,approve,cancel);
          }
        }
      } catch (error) {
        addBubble('bot',text('خطا در پردازش درخواست: ','Could not process the request: ')+(error?.message || 'Unknown error'));
      } finally {
        send.disabled = false;
        input?.focus();
      }
    });
  }

  const DEVICE_NOTIFICATION_PREFERENCE_KEY = 'aura_device_notifications_enabled_v1';
  const DEVICE_NOTIFICATION_SYNC_PENDING_KEY = 'aura_device_notifications_sync_pending_v1';

  function deviceNotificationsEnabled() {
    const saved = localStorage.getItem(DEVICE_NOTIFICATION_PREFERENCE_KEY);
    if (saved !== null) return saved === 'true';
    // One-time compatibility with the previous account-wide setting.
    return Boolean(settings.notificationsEnabled) &&
      'Notification' in window && Notification.permission === 'granted';
  }

  function setDeviceNotificationsEnabled(enabled) {
    localStorage.setItem(DEVICE_NOTIFICATION_PREFERENCE_KEY, enabled ? 'true' : 'false');
  }

  function notificationStatusLabel() {
    if (!('Notification' in window)) {
      return text('این مرورگر اعلان را پشتیبانی نمی‌کند','Notifications unsupported');
    }

    if (
      Notification.permission==='granted' &&
      deviceNotificationsEnabled()
    ) {
      return text('فعال','Enabled');
    }

    if (Notification.permission==='denied') {
      return text('مجوز مسدود شده','Permission blocked');
    }

    return text('غیرفعال','Disabled');
  }

  const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyBXfTGg2JB6hLCy78WEC0aNOAuXMqg7CV4',
    authDomain: 'loki-2d9d9.firebaseapp.com',
    projectId: 'loki-2d9d9',
    storageBucket: 'loki-2d9d9.firebasestorage.app',
    messagingSenderId: '890801691330',
    appId: '1:890801691330:web:56ecdcbf0138cd851bb95b',
    measurementId: 'G-GGTVKG9CNP'
  };

  const FIREBASE_VAPID_KEY =
    'BByX6sNBDJicLrdhRiA8yjc4HEEPXpCgBxeyKdpac6yu3vO_PMMhs7wG-sNRrfvdUiEC4wLmP8KTBCWLg-BNe2w';

  let firebaseMessagingInstance = null;
  let firebaseAuthInstance = null;
  let firebaseDbInstance = null;
  let cloudUser = null;

  const firebaseScriptPromises = new Map();

  function loadFirebaseCompatScript(src) {
    const ready = () => {
      if (!window.firebase) return false;

      if (src.includes('firebase-app-compat')) {
        return typeof firebase.initializeApp==='function';
      }

      if (src.includes('firebase-auth-compat')) {
        return typeof firebase.auth==='function';
      }

      if (src.includes('firebase-firestore-compat')) {
        return typeof firebase.firestore==='function';
      }

      if (src.includes('firebase-messaging-compat')) {
        return typeof firebase.messaging==='function';
      }

      return false;
    };

    if (ready()) return Promise.resolve();

    if (firebaseScriptPromises.has(src)) {
      return firebaseScriptPromises.get(src);
    }

    const promise = new Promise((resolve,reject)=>{
      const existing = [...document.scripts].find(
        script=>script.src===src
      );

      if (existing) {
        existing.addEventListener('load',()=>{
          ready()
            ?resolve()
            :reject(new Error('Firebase SDK did not initialize'));
        },{once:true});

        existing.addEventListener('error',()=>{
          reject(new Error('Firebase SDK could not be loaded'));
        },{once:true});

        return;
      }

      const script = document.createElement('script');
      script.src = src;

      script.onload = () => {
        ready()
          ?resolve()
          :reject(new Error('Firebase SDK did not initialize'));
      };

      script.onerror = () => {
        reject(new Error('Firebase SDK could not be loaded'));
      };

      document.head.appendChild(script);
    });

    firebaseScriptPromises.set(src,promise);

    promise.catch(()=>{
      firebaseScriptPromises.delete(src);
    });

    return promise;
  }

  async function ensureFirebaseServices() {
    const base = 'https://www.gstatic.com/firebasejs/13.0.0/';

    await loadFirebaseCompatScript(
      base+'firebase-app-compat.js'
    );

    await loadFirebaseCompatScript(
      base+'firebase-auth-compat.js'
    );

    await loadFirebaseCompatScript(
      base+'firebase-firestore-compat.js'
    );

    if (!window.firebase) {
      throw new Error('Firebase SDK unavailable');
    }

    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }

    firebaseAuthInstance = firebase.auth();
    firebaseDbInstance = firebase.firestore();

    return {
      auth:firebaseAuthInstance,
      db:firebaseDbInstance
    };
  }

  async function pushTokenDocumentId(token) {
    if (crypto.subtle && window.TextEncoder) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
      return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
    }
    return encodeURIComponent(token).replaceAll('%', '_').slice(0, 140);
  }

  async function syncDeviceTokenRecord(enabled = true) {
    const token = localStorage.getItem('loki_fcm_token');
    if (!token) {
      localStorage.removeItem(DEVICE_NOTIFICATION_SYNC_PENDING_KEY);
      return false;
    }
    if (!cloudUser || !firebaseDbInstance) {
      localStorage.setItem(DEVICE_NOTIFICATION_SYNC_PENDING_KEY, enabled ? 'true' : 'false');
      return false;
    }
    const tokenId = await pushTokenDocumentId(token);
    try {
      await firebaseDbInstance.collection('users').doc(cloudUser.uid)
        .collection('devices').doc(tokenId).set({
          token,
          notificationsEnabled: !!enabled,
          platform: navigator.userAgent || 'unknown',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
          language: settings.language === 'en' ? 'en' : 'fa',
          updatedAt: Date.now()
        }, { merge: true });
      localStorage.setItem('loki_fcm_token_doc_id', tokenId);
      localStorage.removeItem(DEVICE_NOTIFICATION_SYNC_PENDING_KEY);
      return true;
    } catch (error) {
      localStorage.setItem(DEVICE_NOTIFICATION_SYNC_PENDING_KEY, enabled ? 'true' : 'false');
      throw error;
    }
  }

  async function registerFirebasePush(registration) {
    const base = 'https://www.gstatic.com/firebasejs/13.0.0/';

    await loadFirebaseCompatScript(
      base+'firebase-app-compat.js'
    );

    await loadFirebaseCompatScript(
      base+'firebase-messaging-compat.js'
    );

    if (!window.firebase) {
      throw new Error('Firebase SDK unavailable');
    }

    if (!firebase.apps.length) {
      firebase.initializeApp(FIREBASE_CONFIG);
    }

    firebaseMessagingInstance = firebase.messaging();

    const token = await firebaseMessagingInstance.getToken({
      vapidKey:FIREBASE_VAPID_KEY,
      serviceWorkerRegistration:registration
    });

    if (!token) {
      throw new Error('Firebase did not return a push token');
    }

    localStorage.setItem('loki_fcm_token',token);
    const deviceRecordSaved = await syncDeviceTokenRecord(true);
    if (!deviceRecordSaved) {
      throw new Error('FCM token was created but could not be associated with a signed-in Firebase account');
    }
    setDeviceNotificationsEnabled(true);

    if (!firebaseMessagingInstance.__lokiForegroundHandler) {
      firebaseMessagingInstance.onMessage(payload=>{
        const title =
          payload?.notification?.title||payload?.data?.title||'A.U.R.A';

        const body =
          payload?.notification?.body||
          payload?.data?.body||
          text(
            'پیام جدیدی دریافت شد.',
            'You received a new message.'
          );

        if (/tap to copy the url for this app/i.test(`${title} ${body}`)) return;

        if (Notification.permission==='granted') {
          const reminderKey = typeof payload?.data?.reminderKey === 'string'
            ?payload.data.reminderKey
            :'';
          const requestedUrl = typeof payload?.data?.url === 'string'
            ?payload.data.url
            :'./';

          registration.showNotification(title,{
            body,
            icon:'./icon-192.png',
            badge:'./icon-192.png',
            tag:reminderKey||'loki-fcm-foreground',
            renotify:false,
            data:{url:requestedUrl,reminderKey}
          });
        }
      });

      firebaseMessagingInstance.__lokiForegroundHandler = true;
    }

    return token;
  }

  async function enableNotifications() {
    if (!('Notification' in window)) {
      showToast(
        text(
          'مرورگر از اعلان پشتیبانی نمی‌کند.',
          'This browser does not support notifications.'
        )
      );
      return;
    }

    if (
      !('serviceWorker' in navigator) ||
      location.protocol==='file:'
    ) {
      showToast(
        text(
          'برای اعلان‌ها A.U.R.A را از HTTPS یا localhost باز کن.',
          'Open A.U.R.A over HTTPS or localhost to enable notifications.'
        )
      );
      return;
    }

    let permission = Notification.permission;

    if (permission!=='granted') {
      permission = await Notification.requestPermission();
    }

    if (permission==='granted') {
      setDeviceNotificationsEnabled(true);
      render();

      try {
        const reg = await navigator.serviceWorker.ready;

        await reg.showNotification(
          text(
            'اعلان‌های A.U.R.A فعال شد',
            'A.U.R.A notifications enabled'
          ),
          {
            body:text(
              'مجوز اعلان فعال است. در حال ثبت دستگاه برای دریافت Push از Firebase…',
              'Notification permission is enabled. Registering this device for Firebase Push…'
            ),
            icon:'./icon-192.png',
            tag:'loki-notifications-enabled'
          }
        );

        try {
          await registerFirebasePush(reg);

          showToast(
            text(
              'مجوز اعلان فعال شد و دستگاه ثبت شد؛ یادآوری‌های زمان‌بندی‌شده از طریق سرویس ابری ارسال می‌شوند.',
              'Notification permission is enabled and the device is registered; scheduled reminders are sent by the cloud service.'
            )
          );

        } catch (pushError) {
          console.error(
            'Loki Firebase Push registration:',
            pushError
          );

          showToast(
            !cloudUser
              ? text(
                  'مجوز اعلان فعال شد؛ برای ثبت دستگاه و دریافت یادآوری‌های ابری، ابتدا وارد حساب A.U.R.A شو.',
                  'Notification permission is enabled. Sign in to A.U.R.A to register this device for cloud reminders.'
                )
              : text(
                  'اعلان محلی فعال شد، اما ثبت دستگاه در Firebase کامل نشد. اتصال اینترنت و تنظیمات Firebase را بررسی می‌کنیم.',
                  'Local notifications are enabled, but Firebase device registration failed. Check the connection and Firebase configuration.'
                )
          );
        }

      } catch (error) {
        console.error(error);

        showToast(
          text(
            'اعلان‌ها فعال شدند، اما سرویس اعلان آماده نشد.',
            'Notifications are enabled, but the notification service did not become ready.'
          )
        );
      }

    } else {
      setDeviceNotificationsEnabled(false);
      render();

      showToast(
        text(
          'مجوز اعلان داده نشد؛ تنظیمات مجوز مرورگر را بررسی کن.',
          'Permission was not granted. Check browser notification settings.'
        )
      );
    }
  }

  async function initializeLokiAuth() {
    try {
      const {auth} = await ensureFirebaseServices();

      // Keep browser sessions stable across reloads. If the browser blocks
      // persistence, continue with Firebase's default behavior rather than
      // preventing authentication from initializing.
      try {
        await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
      } catch (persistenceError) {
        console.warn('Loki auth persistence could not be set to LOCAL:', persistenceError);
      }

      auth.onAuthStateChanged(async user => {
        const transitionId = ++authTransitionId;
        const nextUid = user ? String(user.uid) : null;
        if (authWorkspaceReady && nextUid === activeWorkspaceUid) {
          cloudUser = user;
          if (nextUid && !cloudWorkspaceLoaded) retryPendingCloudWorkspace();
          if (page === 'settings') render();
          return;
        }

        if (cloudSyncRetryTimer) {
          clearTimeout(cloudSyncRetryTimer);
          cloudSyncRetryTimer = null;
        }
        cloudSyncRetryAttempt = 0;
        if (cloudWorkspaceRetryTimer) {
          clearTimeout(cloudWorkspaceRetryTimer);
          cloudWorkspaceRetryTimer = null;
        }
        cloudWorkspaceRetryAttempt = 0;
        if (cloudSyncTimer) {
          clearTimeout(cloudSyncTimer);
          cloudSyncTimer = null;
        }

        // Do not snapshot the pre-auth bootstrap state as "guest" before
        // Firebase has told us which identity owns the existing browser data.
        if (authWorkspaceReady) saveWorkspaceScope(activeWorkspaceUid || 'guest');
        if (cloudUnsubscribe) {
          cloudUnsubscribe();
          cloudUnsubscribe = null;
        }
        cloudWorkspaceLoaded = false;
        cloudUser = user;
        activeWorkspaceUid = nextUid;

        if (nextUid) {
          const loadedLocal = loadWorkspaceScope(nextUid);
          cloudWorkspaceLoaded = loadedLocal && cloudWorkspaceLoaded;
          const ref = firebaseDbInstance.collection('users').doc(nextUid)
            .collection('loki').doc('main');

          // A local snapshot marked cloud-pending must be merged with Firestore
          // before it is allowed to sync; it must not be mistaken for a complete
          // account workspace after a failed/offline first read.
          if (!loadedLocal || !cloudWorkspaceLoaded) {
            try {
              const remoteSnapshot = await ref.get();
              if (transitionId !== authTransitionId) return;
              if (remoteSnapshot.exists) {
                if (!loadedLocal) {
                  const remote = remoteSnapshot.data() || {};
                  tasks = normalizeRecords(remote.tasks);
                  routines = normalizeRecords(remote.routines);
                  deletions = Array.isArray(remote.deletions) ? remote.deletions.map(item => ({
                    ...item, id: String(item.id), deletedAt: toMillis(item.deletedAt, 0)
                  })) : [];
                  if (remote.settings && typeof remote.settings === 'object') settings = { ...settings, ...remote.settings };
                  settingsUpdatedAt = Number(remote.settingsUpdatedAt || settingsUpdatedAt);
                  persistedSettingsJson = JSON.stringify(settings);
                  localStorage.setItem('loki_settings_updated_at_v1', String(settingsUpdatedAt));
                }
              } else if (!loadedLocal) {
                // Import the anonymous workspace only for the first account ever
                // used on this browser. Never copy account A's data into account B.
                const firstAccount = localStorage.getItem('loki_first_account_uid_v1');
                if (!firstAccount) {
                  // One-time migration of the original anonymous browser data
                  // into the first account only.
                  loadWorkspaceScope('guest');
                  if (!localStorage.getItem(WORKSPACE_PREFIX + 'guest')) {
                    saveWorkspaceScope('guest');
                  }
                  localStorage.setItem('loki_first_account_uid_v1', nextUid);
                } else {
                  tasks = [];
                  routines = [];
                  deletions = [];
                  settings = { theme: 'dark', themeId: 'loki', themeModes: { loki: 'dark', spider: 'dark', cyber: 'dark', obsidian: 'dark', arctic: 'dark' }, language: 'fa' };
                  settingsUpdatedAt = Date.now();
                  persistedSettingsJson = JSON.stringify(settings);
                  localStorage.setItem('loki_settings_updated_at_v1', String(settingsUpdatedAt));
                }
              }
              cloudWorkspaceLoaded = true;
            } catch (error) {
              if (transitionId !== authTransitionId) return;
              console.warn('Loki could not load the account cloud workspace.', error);
              // Preserve pending local edits. If this is the first auth load and
              // no scoped snapshot exists, quarantine the unassigned bootstrap
              // data instead of uploading it to the account.
              if (!loadedLocal) {
                if (!authWorkspaceReady) saveWorkspaceScope('legacy-unassigned');
                tasks = [];
                routines = [];
                deletions = [];
                settings = { theme: 'dark', themeId: 'loki', themeModes: { loki: 'dark', spider: 'dark', cyber: 'dark', obsidian: 'dark', arctic: 'dark' }, language: 'fa' };
                settingsUpdatedAt = Date.now();
                persistedSettingsJson = JSON.stringify(settings);
                localStorage.setItem('loki_settings_updated_at_v1', String(settingsUpdatedAt));
              }
              cloudWorkspaceLoaded = false;
              showToast(text(
                'اطلاعات ابری بارگذاری نشد؛ فضای محلی این حساب جداگانه باز شد.',
                'Cloud data could not be loaded; this account opened in an isolated local workspace.'
              ));
            }
          }

          if (transitionId !== authTransitionId) return;
          if (cloudWorkspaceLoaded && !localStorage.getItem('loki_first_account_uid_v1')) {
            localStorage.setItem('loki_first_account_uid_v1', nextUid);
          }
          writeBaseWorkspace();
          saveWorkspaceScope(nextUid);
          if (cloudWorkspaceLoaded) await writeIndexedSnapshot();
          if (cloudWorkspaceLoaded) {
            try {
              await syncLokiCloud();
              const pendingDevicePreference = localStorage.getItem(DEVICE_NOTIFICATION_SYNC_PENDING_KEY);
              if (pendingDevicePreference === 'false') {
                await syncDeviceTokenRecord(false);
              } else if (deviceNotificationsEnabled() && 'Notification' in window && Notification.permission === 'granted') {
                const registration = await navigator.serviceWorker.ready;
                await registerFirebasePush(registration);
              }
            } catch (error) {
              console.warn('Loki initial cloud sync or push association failed:', error);
            }
            listenToCloudWorkspace(nextUid, transitionId, ref);
          }
        } else {
          cloudWorkspaceLoaded = false;
          const hasUsedAccount = Boolean(localStorage.getItem('loki_first_account_uid_v1'));
          const guestLoaded = hasUsedAccount ? false : loadWorkspaceScope('guest');

          // Account data must never become the logged-out workspace. The guest
          // snapshot may be a legacy copy created during first-account migration.
          if (hasUsedAccount || !guestLoaded) {
            tasks = [];
            routines = [];
            deletions = [];
            settings = { theme: 'dark', themeId: 'loki', themeModes: { loki: 'dark', spider: 'dark', cyber: 'dark', obsidian: 'dark', arctic: 'dark' }, language: 'fa' };
            settingsUpdatedAt = Date.now();
            persistedSettingsJson = JSON.stringify(settings);
            localStorage.setItem('loki_settings_updated_at_v1', String(settingsUpdatedAt));
          }
          writeBaseWorkspace();
          await writeIndexedSnapshot();
        }

        if (transitionId !== authTransitionId) return;
        authWorkspaceReady = true;
        if (cloudUser && !cloudWorkspaceLoaded) scheduleCloudWorkspaceRetry(1500);
        applyTheme();
        render();
      });

    } catch (error) {
      console.error('LOKI AUTH INIT ERROR:',error);
      showToast(text(
        'اتصال به سرویس حساب کاربری برقرار نشد. اتصال اینترنت و تنظیمات Firebase را بررسی کن.',
        'Could not initialize account services. Check connectivity and Firebase configuration.'
      ));
    }
  }

  


  function firebaseAuthErrorMessage(error, action = 'signin') {
    const code = String(error?.code || '');
    const fa = {
      'auth/invalid-email': 'آدرس ایمیل معتبر نیست.',
      'auth/user-disabled': 'این حساب غیرفعال شده است.',
      'auth/user-not-found': 'حسابی با این ایمیل پیدا نشد.',
      'auth/wrong-password': 'رمز عبور اشتباه است.',
      'auth/invalid-credential': 'ایمیل یا رمز عبور صحیح نیست.',
      'auth/email-already-in-use': 'این ایمیل قبلاً ثبت‌نام شده است.',
      'auth/weak-password': 'رمز عبور ضعیف است؛ حداقل ۶ نویسه وارد کن.',
      'auth/too-many-requests': 'تلاش‌های ناموفق زیاد بوده؛ کمی بعد دوباره امتحان کن.',
      'auth/network-request-failed': 'ارتباط با سرور Firebase برقرار نشد؛ اتصال اینترنت و دسترسی به سرویس‌های Google را بررسی کن.',
      'auth/operation-not-allowed': 'ورود با ایمیل و رمز عبور در Firebase فعال نیست.',
      'auth/unauthorized-domain': 'دامنه فعلی در Firebase مجاز نشده است.',
      'auth/invalid-api-key': 'کلید یا تنظیمات Firebase معتبر نیست.',
      'auth/missing-email': 'برای بازیابی، ایمیل حساب را وارد کن.',
      'auth/invalid-continue-uri': 'تنظیمات لینک بازیابی در Firebase معتبر نیست.',
      'auth/expired-action-code': 'لینک بازیابی منقضی شده است.'
    };
    const en = {
      'auth/invalid-email': 'The email address is invalid.',
      'auth/user-disabled': 'This account has been disabled.',
      'auth/user-not-found': 'No account was found for this email.',
      'auth/wrong-password': 'The password is incorrect.',
      'auth/invalid-credential': 'The email or password is incorrect.',
      'auth/email-already-in-use': 'This email is already registered.',
      'auth/weak-password': 'Password is too weak; use at least 6 characters.',
      'auth/too-many-requests': 'Too many unsuccessful attempts. Try again later.',
      'auth/network-request-failed': 'Could not reach Firebase. Check internet and access to Google services.',
      'auth/operation-not-allowed': 'Email/password sign-in is not enabled in Firebase.',
      'auth/unauthorized-domain': 'This domain is not authorized in Firebase.',
      'auth/invalid-api-key': 'The Firebase API key or configuration is invalid.',
      'auth/missing-email': 'Enter the account email to reset the password.',
      'auth/invalid-continue-uri': 'The Firebase password-reset link configuration is invalid.',
      'auth/expired-action-code': 'The password-reset link has expired.'
    };
    const fallbackFa = action === 'signup' ? 'ساخت حساب انجام نشد.' : action === 'signout' ? 'خروج از حساب انجام نشد.' : action === 'reset' ? 'ارسال لینک بازیابی انجام نشد.' : 'ورود انجام نشد.';
    const fallbackEn = action === 'signup' ? 'Account creation failed.' : action === 'signout' ? 'Sign-out failed.' : action === 'reset' ? 'Could not send the password reset email.' : 'Sign-in failed.';
    const message = settings.language === 'fa' ? (fa[code] || fallbackFa) : (en[code] || fallbackEn);
    return code ? `${message} (${code})` : message;
  }
function accountSettingsCard() {
  if (cloudUser) {
    return `
      <div class="setting-card">
        <div class="eyebrow">A.U.R.A ACCOUNT</div>

        <h3>${text('حساب کاربری A.U.R.A','A.U.R.A account')}</h3>

        <p>
          ${text('حساب شما متصل است.','Your account is connected.')}
        </p>

        <div class="setting-row">
          <span>${text('ایمیل حساب','Account email')}</span>
          <span class="tag">${escapeHtml(cloudUser.email||'')}</span>
        </div>

        <div class="setting-row">
          <button class="secondary-btn" id="lokiSignOut">
            ${text('خروج از حساب','Sign out')}
          </button>
        </div>
      </div>
    `;
  }

  const savedEmail = localStorage.getItem('loki_saved_auth_email_v1') || '';

  return `
    <div class="setting-card">
      <div class="eyebrow">A.U.R.A ACCOUNT</div>

      <h3>${text('حساب کاربری A.U.R.A','A.U.R.A account')}</h3>

      <p>
        ${text(
          'برای اتصال اطلاعات به فضای ابری، حساب بساز یا وارد شو.',
          'Create an account or sign in to connect your data to the cloud.'
        )}
      </p>

      <form id="lokiAuthForm">
        <label>${text('ایمیل','Email')}</label>

        <input
          id="lokiAuthEmail"
          type="email"
          required
          autocomplete="email"
          value="${escapeHtml(savedEmail)}"
          placeholder="name@example.com"
        >

        <label>${text('رمز عبور','Password')}</label>

        <div class="setting-row">
          <input
            id="lokiAuthPassword"
            type="password"
            required
            minlength="6"
            autocomplete="current-password"
            placeholder="${text('حداقل ۶ کاراکتر','At least 6 characters')}"
            style="flex:1;min-width:0"
          >

          <button
            class="secondary-btn"
            type="button"
            id="lokiTogglePassword"
          >
            ${text('نمایش','Show')}
          </button>
        </div>

        <div class="setting-row">
          <button
            class="secondary-btn"
            type="button"
            id="lokiPasswordReset"
          >
            ${text('فراموشی رمز عبور','Forgot password')}
          </button>
        </div>

        <div class="setting-row">
          <button
            class="primary-btn"
            type="submit"
            id="lokiSignIn"
          >
            ${text('ورود','Sign in')}
          </button>

          <button
            class="secondary-btn"
            type="button"
            id="lokiSignUp"
          >
            ${text('ساخت حساب','Create account')}
          </button>
        </div>
      </form>
    </div>
  `;
}

  function settingsPage() {
    return `
      <div class="settings-grid">
        ${accountSettingsCard()}

        <div class="setting-card">
          <div class="eyebrow">APPEARANCE</div>

          <h3>${text('ظاهر برنامه','Appearance')}</h3>

          <p>
            ${text(
              'تم برنامه رو مطابق سلیقه‌ات انتخاب کن.',
              'Choose the theme that suits you.'
            )}
          </p>

          <div class="theme-grid" role="group" aria-label="${text('انتخاب تم','Choose a theme')}">
            ${Object.entries(THEME_PRESETS).map(([id, preset]) => `
              <button type="button" class="theme-option theme-${id} ${settings.themeId === id ? 'selected' : ''}"
                data-theme-choice="${id}" aria-pressed="${settings.themeId === id}">
                <span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i></span>
                <span class="theme-option-copy"><strong>${settings.language === 'fa' ? preset.nameFa : preset.nameEn}</strong>
                <small>${settings.language === 'fa' ? preset.descriptionFa : preset.descriptionEn}</small></span>
                <span class="theme-check" aria-hidden="true">${settings.themeId === id ? '✓' : ''}</span>
              </button>
            `).join('')}
          </div>
          <div class="theme-mode-row">
            <span>${text('حالت نمایش این تم','Appearance mode for this theme')}</span>
            <div class="theme-mode-switch" role="group" aria-label="${text('حالت روشن یا تاریک','Light or dark mode')}">
              <button type="button" data-theme-mode="dark" class="${settings.themeModes[settings.themeId] !== 'light' ? 'active' : ''}" aria-pressed="${settings.themeModes[settings.themeId] !== 'light'}">◐ ${text('دارک','Dark')}</button>
              <button type="button" data-theme-mode="light" class="${settings.themeModes[settings.themeId] === 'light' ? 'active' : ''}" aria-pressed="${settings.themeModes[settings.themeId] === 'light'}">☼ ${text('لایت','Light')}</button>
            </div>
          </div>
          <p class="theme-sync-note">${text('حالت روشن و تاریک هر تم جداگانه ذخیره می‌شود؛ تغییر آن فقط روی حساب خودت اثر دارد.','Each theme remembers its own light/dark mode. Your choice affects only your account.')}</p>
        </div>

        <div class="setting-card">
          <div class="eyebrow">LANGUAGE</div>

          <h3>${text('زبان','Language')}</h3>

          <p>
            ${text(
              'رابط کاربری فارسی و انگلیسی.',
              'Persian and English interface.'
            )}
          </p>

          <div class="setting-row">
            <span>${text('زبان فعلی','Current language')}</span>

            <button class="secondary-btn" id="settingLanguage">
              ${settings.language==='fa'?'فارسی':'English'}
            </button>
          </div>
        </div>

        <div class="setting-card">
          <div class="eyebrow">REMINDERS</div>

          <h3>${text('اعلان‌ها و یادآوری‌ها','Notifications & reminders')}</h3>

          <p>
            ${text(
              'اعلان‌ها از طریق زمان‌بند ابری A.U.R.A ارسال می‌شوند؛ برای دریافت یادآوری هنگام بسته‌بودن برنامه، اتصال اینترنت و مجوز اعلان مرورگر باید فعال باشد.',
              'A.U.R.A sends scheduled reminders through its cloud scheduler. Internet access and browser notification permission are required for delivery while the app is closed.'
            )}
          </p>

          <div class="setting-row">
            <span>${text('وضعیت اعلان‌ها','Notification status')}</span>

            <span class="tag" id="notificationStatus">
              ${notificationStatusLabel()}
            </span>
          </div>

          <div class="setting-row">
            <span>${text('یادآوری‌ها','Reminders')}</span>

            <button class="secondary-btn" id="enableNotifications">
              ${deviceNotificationsEnabled()
                ?text('خاموش کردن','Turn off')
                :text('فعال‌سازی اعلان‌ها','Enable notifications')}
            </button>
          </div>

        </div>

        <div class="setting-card">
          <div class="eyebrow">INSTALLATION</div>

          <h3>${text('نصب A.U.R.A','Install A.U.R.A')}</h3>

          <p>
            ${text(
              'از منوی مرورگر گزینه Install app یا Add to Home Screen را انتخاب کن. برای نصب، برنامه باید روی HTTPS یا localhost اجرا شود.',
              'Use Install app or Add to Home Screen in your browser. Installation requires HTTPS or localhost.'
            )}
          </p>

          <div class="setting-row">
            <span>${text('وضعیت برنامه','App status')}</span>
            <span class="tag">${text('نسخه وب پیش‌رونده','PWA')}</span>
          </div>
        </div>
      </div>
    `;
  }

  function setupJalaliDatePicker() {
    const original = $('#itemDate');

    if (!original || $('#jalaliDatePicker')) return;

    original.classList.add('hidden');

    const wrap = document.createElement('div');
    wrap.id = 'jalaliDatePicker';
    wrap.className = 'jalali-date-picker';

    wrap.innerHTML = `
      <select id="jalaliYear" aria-label="${text('سال شمسی','Persian year')}"></select>
      <select id="jalaliMonth" aria-label="${text('ماه شمسی','Persian month')}"></select>
      <select id="jalaliDay" aria-label="${text('روز','Day')}"></select>
    `;

    original.insertAdjacentElement('afterend',wrap);

    const year = $('#jalaliYear');
    const month = $('#jalaliMonth');
    const day = $('#jalaliDay');

    const years = Array.from({length:21},(_,i)=>1390+i);

    year.innerHTML =
      `<option value="">${text('سال','Year')}</option>`+
      years.map(y=>`
        <option value="${y}">
          ${settings.language==='fa'
            ?new Intl.NumberFormat('fa-IR').format(y)
            :y}
        </option>
      `).join('');

    month.innerHTML =
      `<option value="">${text('ماه','Month')}</option>`+
      monthsFa.map((m,i)=>`
        <option value="${i+1}">
          ${settings.language==='fa'?m:monthsEn[i]}
        </option>
      `).join('');

    day.innerHTML =
      `<option value="">${text('روز','Day')}</option>`;

    const refreshDays = (selected='') => {
      const y = Number(year.value);
      const m = Number(month.value);
      const max = y&&m?jalaliMonthLength(y,m):31;

      day.innerHTML =
        `<option value="">${text('روز','Day')}</option>`+
        Array.from({length:max},(_,i)=>i+1)
          .map(d=>`
            <option value="${d}">
              ${settings.language==='fa'
                ?new Intl.NumberFormat('fa-IR').format(d)
                :d}
            </option>
          `).join('');

      if (selected&&Number(selected)<=max) {
        day.value = String(selected);
      }
    };

    year.addEventListener('change',()=>{
      refreshDays();
      syncHidden();
    });

    month.addEventListener('change',()=>{
      refreshDays();
      syncHidden();
    });

    day.addEventListener('change',syncHidden);

    function syncHidden() {
      if (year.value&&month.value&&day.value) {
        try {
          original.value = dateKey(
            fromJalali(
              Number(year.value),
              Number(month.value),
              Number(day.value)
            )
          );
        } catch {
          original.value = '';
        }
      } else {
        original.value = '';
      }
    }

    wrap._setDate = value => {
      if (!value) {
        year.value = '';
        month.value = '';
        refreshDays();
        original.value = '';
        return;
      }

      const p = jalaliParts(parseKey(value));

      if (!years.includes(p.year)) {
        const opt = document.createElement('option');
        opt.value = p.year;
        opt.textContent = p.year;
        year.add(opt);
      }

      year.value = String(p.year);
      month.value = String(p.month);

      refreshDays(p.day);
      syncHidden();
    };

    wrap._sync = syncHidden;

    const style = document.createElement('style');

    style.textContent = `
      .jalali-date-picker{
        display:flex;
        gap:8px;
        align-items:center;
        flex-wrap:wrap;
        margin-top:7px
      }

      .jalali-date-picker select{
        min-width:82px;
        flex:1;
        background:var(--field-bg,rgba(255,255,255,.05));
        color:inherit;
        border:1px solid var(--border,rgba(255,255,255,.12));
        border-radius:10px;
        padding:10px;
        font:inherit
      }

      .jalali-date-picker option{
        background:#10271d;
        color:#fff
      }

      #itemDate.hidden{
        display:none!important
      }
    `;

    document.head.appendChild(style);
  }

  function setJalaliDatePicker(value) {
    setupJalaliDatePicker();
    $('#jalaliDatePicker')._setDate(value||'');
  }

  function openTaskDetails(id) {
    const item = tasks.find(t=>String(t.id)===String(id));
    if (!item) return;

    const priority = priorityKey(item.priority);
    $('#taskDetailTitle').textContent = item.title || text('بدون عنوان','Untitled');
    $('#taskDetailDescriptionLabel').textContent = text('توضیحات','Description');
    $('#taskDetailCloseLabel').textContent = text('بستن','Close');
    $('#taskDetailEdit').textContent = text('ویرایش کار','Edit task');
    $('#taskDetailCategory').textContent = catName(item.category);
    $('#taskDetailPriority').textContent = priorityName(priority);
    $('#taskDetailPriority').className = `tag ${priority}`;
    $('#taskDetailDate').textContent = item.date
      ? jalaliLabel(parseKey(item.date),false)
      : text('بدون تاریخ','No date');
    $('#taskDetailTime').textContent = item.time
      ? fmtTime(item.time)
      : text('بدون ساعت','No time');
    $('#taskDetailNotes').textContent = (item.notes||'').trim()
      || text('برای این کار توضیحی ثبت نشده است.','No description has been added for this task.');
    $('#taskDetailEdit').dataset.editTask = item.id;
    delete $('#taskDetailEdit').dataset.editRoutine;
    $('#taskDetailDialog').showModal();
  }

  function openRoutineDetails(id) {
    const item = routines.find(r=>String(r.id)===String(id));
    if (!item) return;
    const repeatLabels = {
      daily:text('هر روز','Every day'),
      weekdays:text('روزهای انتخابی هفته','Selected weekdays'),
      weekly:text('هر هفته','Weekly'),
      monthly:text('ماهانه','Monthly')
    };
    const dayNames = [
      text('یکشنبه','Sunday'),text('دوشنبه','Monday'),text('سه‌شنبه','Tuesday'),
      text('چهارشنبه','Wednesday'),text('پنجشنبه','Thursday'),text('جمعه','Friday'),text('شنبه','Saturday')
    ];
    const detailWeekdays = Array.isArray(item.weekdays)&&item.weekdays.length
      ?item.weekdays
      :(item.weekday!==undefined?[item.weekday]:[]);
    const days = detailWeekdays.map(Number).sort((a,b)=>a-b).map(d=>dayNames[d]).join('، ');
    $('#taskDetailTitle').textContent = item.title || text('بدون عنوان','Untitled');
    $('#taskDetailDescriptionLabel').textContent = text('توضیحات','Description');
    $('#taskDetailCloseLabel').textContent = text('بستن','Close');
    $('#taskDetailEdit').textContent = text('ویرایش روتین','Edit routine');
    $('#taskDetailCategory').textContent = catName(item.category);
    $('#taskDetailPriority').textContent = item.enabled ? text('فعال','Enabled') : text('غیرفعال','Disabled');
    $('#taskDetailPriority').className = `tag ${item.enabled?'normal':'urgent'}`;
    const recurrenceDetail = item.repeat==='monthly'
      ? item.monthlyMode==='firstDay'
        ?` · ${text('اول هر ماه','First day of each month')}`
        : item.monthlyMode==='lastDay'
          ?` · ${text('آخر هر ماه','Last day of each month')}`
          :` · ${text('روز','Day')} ${item.monthDay||1}`
      :(item.repeat==='weekly'||item.repeat==='weekdays')&&days
        ?' · '+days
        :'';
    $('#taskDetailDate').textContent = `${text('تکرار','Repeat')}: ${repeatLabels[item.repeat]||repeatLabels.daily}${recurrenceDetail}`;
    $('#taskDetailTime').textContent = `${text('ساعت بررسی','Check time')}: ${fmtTime(item.time||'09:00')}`;
    const extra = item.confirm
      ? text('نیازمند تأیید انجام','Completion confirmation enabled')
      : text('یادآوری ساده، بدون تأیید','Reminder only, no confirmation');
    $('#taskDetailNotes').textContent = `${(item.notes||'').trim()||text('برای این روتین توضیحی ثبت نشده است.','No description has been added for this routine.')}

${text('شیوه یادآوری','Reminder mode')}: ${extra}`;
    $('#taskDetailEdit').dataset.editRoutine = item.id;
    delete $('#taskDetailEdit').dataset.editTask;
    $('#taskDetailDialog').showModal();
  }

  function syncMonthlyModeFields() {
    const modeField = $('#routineMonthlyMode');
    if (!modeField) return;
    const mode = modeField.value;
    const specific = mode === 'specificDay';
    const dayField = $('#routineMonthDayField');
    if (dayField) dayField.classList.toggle('hidden', !specific);
    const dayInput = $('#routineMonthDay');
    if (dayInput && mode === 'firstDay') dayInput.value = 1;
    if (dayInput && mode === 'lastDay') dayInput.value = 31;
  }

  function openModal(kind,id=null,prefill=null) {
    const isRoutine = kind==='routine';

    const item = id
      ?(isRoutine?routines:tasks).find(x=>String(x.id)===String(id))
      :null;

    $('#itemForm').dataset.kind = kind;
    $('#itemId').value = item?.id||'';

    $('#modalTitle').textContent = item
      ?text('ویرایش مورد','Edit item')
      :isRoutine
        ?text('روتین جدید','New routine')
        :text('کار جدید','New task');

    $('#modalEyebrow').textContent =
      isRoutine?'A.U.R.A / ROUTINE':'A.U.R.A / TASK';

    $('#itemTitle').value = item?.title||'';
    $('#itemNotes').value = item?.notes||'';
    $('#itemCategory').value = item?.category||'personal';
    $('#itemPriority').value = priorityKey(item?.priority||'normal');

    const initialTaskDate = item ? (item.date || '') : (prefill || dateKey(new Date()));
    $('#itemDate').value = initialTaskDate;
    $('#noDateToggle').checked = !initialTaskDate;
    setJalaliDatePicker(initialTaskDate);
    $('#jalaliDatePicker').classList.toggle('hidden', !initialTaskDate);

    $('#itemTime').value = item?.time||'';

    $('#taskFields').classList.toggle('hidden',isRoutine);
    $('#priorityField').classList.toggle('hidden',isRoutine);
    $('#routineFields').classList.toggle('hidden',!isRoutine);

    $('#routineRepeat').value = item?.repeat==='weekdays'?'weekly':(item?.repeat||'daily');
    $('#routineTime').value = item?.time||'09:00';
    $('#routineConfirm').checked = !!item?.confirm;
    $('#routineMonthDay').value = item?.monthDay||jalaliParts(new Date()).day;
    const monthlyModeField = $('#routineMonthlyMode');
    if (monthlyModeField) {
      monthlyModeField.value = ['firstDay','lastDay'].includes(item?.monthlyMode) ? item.monthlyMode : 'specificDay';
      syncMonthlyModeFields();
    }

    const legacyWeekdays = Array.isArray(item?.weekdays)
      ?item.weekdays
      :(item?.repeat==='weekly' && item?.weekday!==undefined?[item.weekday]:[]);
    $$('#weekdayPicks input').forEach(c=>{
      c.checked = legacyWeekdays.map(Number).includes(Number(c.value));
    });

    $('#weeklyFields').classList.toggle(
      'hidden',
      $('#routineRepeat').value!=='weekly'
    );
    $('#monthlyFields').classList.toggle(
      'hidden',
      $('#routineRepeat').value!=='monthly'
    );

    $('#itemDialog').showModal();

    setTimeout(()=>$('#itemTitle').focus(),50);
  }

  function closeModal() {
    $('#itemDialog').close();
  }

  function saveItem(e) {
    e.preventDefault();

    const kind = $('#itemForm').dataset.kind;
    const id = $('#itemId').value;
    const title = $('#itemTitle').value.trim();

    if (!title) return;

    if (kind==='task') {
      $('#jalaliDatePicker')?._sync?.();

      const obj = {
        id:id||uid(),
        title,
        notes:$('#itemNotes').value,
        category:$('#itemCategory').value,
        priority:$('#itemPriority').value,
        date:$('#itemDate').value,
        time:$('#itemTime').value,
        done:id
          ?(tasks.find(t=>String(t.id)===String(id))?.done||false)
          :false,
        createdAt:id ? (tasks.find(t=>String(t.id)===String(id))?.createdAt || Date.now()) : Date.now(),
        modifiedAt:Date.now()
      };

      if (id) {
        tasks = tasks.map(t=>String(t.id)===String(id)?obj:t);
      } else {
        tasks.unshift(obj);
      }

    } else {
      const obj = {
        id:id||uid(),
        title,
        notes:$('#itemNotes').value,
        category:$('#itemCategory').value,
        time:$('#routineTime').value||'09:00',
        repeat:$('#routineRepeat').value,
        weekdays:$$('#weekdayPicks input:checked')
          .map(c=>Number(c.value)),
        // Keep legacy weekday as a fallback for records created by older versions.
        weekday:$$('#weekdayPicks input:checked').length
          ?Number($$('#weekdayPicks input:checked')[0].value)
          :(id?(routines.find(r=>String(r.id)===String(id))?.weekday ?? new Date().getDay()):new Date().getDay()),
        monthDay:$('#routineRepeat').value==='monthly'
          ?(($('#routineMonthlyMode')?.value||'specificDay')==='firstDay' ? 1 : ($('#routineMonthlyMode')?.value||'specificDay')==='lastDay' ? 31 : Number($('#routineMonthDay')?.value||1))
          :(id?(routines.find(r=>String(r.id)===String(id))?.monthDay ?? jalaliParts(new Date()).day):jalaliParts(new Date()).day),
        monthlyMode:$('#routineRepeat').value==='monthly' ? ($('#routineMonthlyMode')?.value||'specificDay') : (id?(routines.find(r=>String(r.id)===String(id))?.monthlyMode||'specificDay'):'specificDay'),
        // Keep any legacy fallback preference unchanged when editing an existing routine.
        monthlyPolicy:id?(routines.find(r=>String(r.id)===String(id))?.monthlyPolicy||'lastDay'):'lastDay',
        confirm:$('#routineConfirm').checked,
        completedDates:id
          ?(routines.find(r=>String(r.id)===String(id))?.completedDates||[])
          :[],
        enabled:id
          ?(routines.find(r=>String(r.id)===String(id))?.enabled??true)
          :true,
        createdAt:id ? (routines.find(r=>String(r.id)===String(id))?.createdAt || Date.now()) : Date.now(),
        modifiedAt:Date.now()
      };

      if (obj.repeat==='weekly'&&!obj.weekdays.length) {
        showToast(
          text(
            'حداقل یک روز هفته انتخاب کن.',
            'Choose at least one weekday.'
          )
        );
        return;
      }
      if (obj.repeat==='monthly'&&(!Number.isInteger(obj.monthDay)||obj.monthDay<1||obj.monthDay>31)) {
        showToast(
          text(
            'روز ماه باید عددی بین ۱ تا ۳۱ باشد.',
            'Choose a day from 1 to 31.'
          )
        );
        return;
      }

      if (id) {
        routines = routines.map(r=>String(r.id)===String(id)?obj:r);
      } else {
        routines.unshift(obj);
      }
    }

    persist();
    closeModal();
    render();

    showToast(
      text('با موفقیت ذخیره شد.','Saved successfully.')
    );
  }

  function deleteItem(kind,id) {
    if (!confirm(text(
      'از حذف این مورد مطمئنی؟',
      'Are you sure you want to delete this item?'
    ))) return;

    id = String(id);
    const deletedAt = Date.now();
    deletions = deletions.filter(item => !(item.kind===kind && String(item.id)===id));
    deletions.push({ kind, id, deletedAt });
    if (kind==='task') {
      tasks = tasks.filter(t=>String(t.id)!==id);
    } else {
      routines = routines.filter(r=>String(r.id)!==id);
    }

    // Render the removal immediately and bypass the normal cloud-sync debounce.
    render();
    persist({ immediateCloudSync: true });

    showToast(text('حذف شد.','Deleted.'));
  }

  function toggleDone(id,done) {
    id = String(id);
    tasks = tasks.map(t=>String(t.id)===id?{...t,done,modifiedAt:Date.now()}:t);
    persist();
    render();
  }

  function filterTasks() {
    const q = $('#taskSearch')?.value.toLowerCase()||'';
    const f = $('#taskFilter')?.value||'all';

    const list = tasks.filter(t=>
      (t.title+' '+(t.notes||'')).toLowerCase().includes(q)&&
      (
        f==='all'||
        (f==='done'?t.done:!t.done)
      )
    );

    $('#taskResults').innerHTML = list.length
      ?list.map(t=>taskRow(t,true)).join('')
      :`
        <div class="empty">
          ${text('موردی پیدا نشد.','No matching tasks.')}
        </div>
      `;
  }

  function parseNatural(input) {
    const normalizedInput = input.replace(/[۰-۹٠-٩]/g, digit => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06F0 && code <= 0x06F9 ? code - 0x06F0 : code - 0x0660);
    });
    const lower = normalizedInput.toLowerCase();

    if (/کارهای باز|کارها.*نشون|show.*tasks|open tasks/.test(lower)) {
      return {type:'list'};
    }

    if (/روتین|routine/.test(lower)) {
      return {type:'routine'};
    }

    let date = new Date();

    if (/پس.?فردا|day after tomorrow/.test(lower)) {
      date.setDate(date.getDate()+2);
    } else if (/فردا|tomorrow/.test(lower)) {
      date.setDate(date.getDate()+1);
    }

    let time = '';

    const tm = lower.match(
      /(?:ساعت\s*|at\s*)?(\d{1,2})(?::(\d{2}))?\s*(?:صبح|عصر|شب|am|pm)?/
    );

    if (
      tm&&
      /ساعت|\bat\s*\d|am|pm|صبح|عصر|شب/.test(lower)
    ) {
      let h = Number(tm[1]);

      if (/عصر|شب|pm/.test(lower)&&h<12) {
        h += 12;
      }

      time =
        String(h%24).padStart(2,'0')+
        ':'+
        String(Number(tm[2]||0)).padStart(2,'0');
    }

    let title = input.replace(
      /پس.?فردا|فردا|day after tomorrow|tomorrow|ساعت\s*[0-9۰-۹٠-٩]{1,2}(?::[0-9۰-۹٠-٩]{2})?\s*(صبح|عصر|شب)?|\bat\s*[0-9۰-۹٠-٩]{1,2}(?::[0-9۰-۹٠-٩]{2})?\s*(am|pm)?/gi,
      ''
    ).trim();

    title = title.replace(
      /^(لطفا|لطفاً|یک کار|یه کار|ثبت کن|ثبت کار|برای|کار|یادآوری کن)\s*/,
      ''
    ).trim();

    title = title.replace(/^(برای|که|را)\s*/,'').trim();

    return {
      type:'task',
      title,
      date:dateKey(date),
      time
    };
  }

  document.addEventListener('click',e=>{
    const nav = e.target.closest('[data-page]');

    if (nav) {
      setPage(nav.dataset.page);
      return;
    }

    const go = e.target.closest('[data-goto]');

    if (go) {
      setPage(go.dataset.goto);
      return;
    }

    const action = e.target.closest('[data-action]');

    if (action) {
      openModal(
        action.dataset.action,
        null,
        action.dataset.prefillDate||null
      );
      return;
    }

    const done = e.target.closest('[data-done]');

    if (done) {
      toggleDone(done.dataset.done,done.checked);
      return;
    }

    const edit = e.target.closest('[data-edit-task]');

    if (edit) {
      if ($('#taskDetailDialog').open) $('#taskDetailDialog').close();
      openModal('task',edit.dataset.editTask);
      return;
    }

    const del = e.target.closest('[data-delete-task]');

    if (del) {
      deleteItem('task',del.dataset.deleteTask);
      return;
    }

    const er = e.target.closest('[data-edit-routine]');

    if (er) {
      if ($('#taskDetailDialog').open) $('#taskDetailDialog').close();
      openModal('routine',er.dataset.editRoutine);
      return;
    }

    const dr = e.target.closest('[data-delete-routine]');

    if (dr) {
      deleteItem('routine',dr.dataset.deleteRoutine);
      return;
    }

    const routineDetails = e.target.closest('[data-routine-detail]');
    if (routineDetails && !e.target.closest('button,input,label')) {
      openRoutineDetails(routineDetails.dataset.routineDetail);
      return;
    }

    const taskDetails = e.target.closest('[data-task-detail]');
    if (taskDetails) {
      openTaskDetails(taskDetails.dataset.taskDetail);
      return;
    }

    const closeTaskDetails = e.target.closest('[data-close-task-details]');
    if (closeTaskDetails) {
      $('#taskDetailDialog').close();
      return;
    }

    const date = e.target.closest('[data-date]');

    if (date) {
      selectedDate = date.dataset.date;

      const chosen = parseKey(selectedDate);

      if (chosen) monthCursor = chosen;

      render();
      return;
    }

    const view = e.target.closest('[data-calendar-view]');

    if (view) {
      calendarView = view.dataset.calendarView;
      render();
      return;
    }

    const period = e.target.closest('[data-period]');

    if (period) {
      const delta = Number(period.dataset.period);

      if (delta===0) {
        selectedDate = dateKey(new Date());
        monthCursor = new Date();

      } else if (calendarView==='month') {
        monthCursor = shiftJalaliMonth(monthCursor,delta);

      } else {
        const selected = parseKey(selectedDate)||new Date();

        selectedDate = dateKey(
          addDays(selected,delta*7)
        );

        monthCursor = parseKey(selectedDate);
      }

      render();
      return;
    }

  });

  document.addEventListener('change',e=>{
    if (e.target.matches('[data-routine-complete]')) {
      const routineId = String(e.target.dataset.routineComplete);
      const completionDate = String(e.target.dataset.completionDate || dateKey(new Date()));
      routines = routines.map(r => {
        if (String(r.id) !== routineId) return r;
        const completedDates = Array.isArray(r.completedDates) ? [...r.completedDates] : [];
        const nextDates = e.target.checked
          ? [...new Set([...completedDates, completionDate])]
          : completedDates.filter(day => day !== completionDate);
        return { ...r, completedDates: nextDates, modifiedAt: Date.now() };
      });
      persist();
      render();
      showToast(e.target.checked
        ? text('انجام روتین ثبت شد.','Routine completion saved.')
        : text('تأیید انجام روتین برداشته شد.','Routine completion unchecked.'));
      return;
    }

    if (e.target.matches('[data-routine-toggle]')) {
      const routineId = String(e.target.dataset.routineToggle);
      routines = routines.map(r=>
        String(r.id)===routineId
          ?{...r,enabled:e.target.checked,modifiedAt:Date.now()}
          :r
      );

      persist();
      render();
    }

    if (e.target.id==='taskFilter') {
      filterTasks();
    }

    if (e.target.id==='routineRepeat') {
      $('#weeklyFields').classList.toggle('hidden',e.target.value!=='weekly');
      $('#monthlyFields').classList.toggle('hidden',e.target.value!=='monthly');
    }
    if (e.target.id==='routineMonthlyMode') syncMonthlyModeFields();
  });

  document.addEventListener('input',e=>{
    if (e.target.id==='taskSearch') {
      filterTasks();
    }
  });

  $('#closeModal').addEventListener('click',closeModal);
  $('#cancelModal').addEventListener('click',closeModal);
  $('#itemForm').addEventListener('submit',saveItem);
  $('#noDateToggle').addEventListener('change', event => {
    const noDate = event.target.checked;
    if (noDate) {
      $('#itemDate').value = '';
      $('#jalaliDatePicker').classList.add('hidden');
    } else {
      const today = dateKey(new Date());
      setJalaliDatePicker(today);
      $('#jalaliDatePicker').classList.remove('hidden');
    }
  });

  const sidebar = $('#sidebar');
  const menuButton = $('#menuBtn');
  const closeSidebar = () => {
    sidebar.classList.remove('open');
    document.body.classList.remove('sidebar-open');
    menuButton.setAttribute('aria-expanded', 'false');
  };
  $('#menuBtn').addEventListener('click',()=>{
    const isOpen = sidebar.classList.toggle('open');
    document.body.classList.toggle('sidebar-open', isOpen);
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });
  $('#sidebarBack').addEventListener('click', closeSidebar);
  document.addEventListener('click', event => {
    if (sidebar.classList.contains('open') &&
        !sidebar.contains(event.target) && !menuButton.contains(event.target)) {
      closeSidebar();
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && sidebar.classList.contains('open')) closeSidebar();
  });

  $('#themeBtn').addEventListener('click',()=>{
    const currentMode = settings.themeModes && settings.themeModes[settings.themeId] === 'light' ? 'light' : 'dark';
    selectThemeMode(currentMode === 'dark' ? 'light' : 'dark');
  });

  // Keep delegated listeners registered once; #page content is re-rendered.
  $('#page').addEventListener('input', e => {
    if (e.target.id === 'lokiAuthEmail') {
      const email = e.target.value.trim();

      if (email) {
        localStorage.setItem('loki_saved_auth_email_v1', email);
      } else {
        localStorage.removeItem('loki_saved_auth_email_v1');
      }
    }
  });

  $('#page').addEventListener('click', e => {
    const toggle = e.target.closest('#lokiTogglePassword');
    if (!toggle) return;

    const password = $('#lokiAuthPassword');
    if (!password) return;

    const showing = password.type === 'password';
    password.type = showing ? 'text' : 'password';
    toggle.textContent = showing
      ? text('مخفی','Hide')
      : text('نمایش','Show');
  });

  // This handler owns the settings and account actions that use await.
  $('#page').addEventListener('click', async e => {
    const clickedElement = e.target instanceof Element ? e.target : null;
    const themeChoice = clickedElement?.closest('button[data-theme-choice]');
    if (themeChoice && $('#page').contains(themeChoice)) {
      selectTheme(themeChoice.dataset.themeChoice);
      return;
    }
    const themeMode = clickedElement?.closest('.theme-mode-switch button[data-theme-mode]');
    if (themeMode && $('#page').contains(themeMode)) {
      selectThemeMode(themeMode.dataset.themeMode);
      return;
    }

    if (e.target.id==='settingLanguage') {
      settings.language =
        settings.language==='fa'?'en':'fa';

      persist();
      render();
    }

    if (e.target.id==='enableNotifications') {
      if (deviceNotificationsEnabled()) {
        setDeviceNotificationsEnabled(false);
        syncDeviceTokenRecord(false).catch(error => console.warn('Loki could not update device notification preference:', error));
        render();

        showToast(
          text('اعلان‌ها خاموش شدند.','Notifications disabled.')
        );

      } else {
        enableNotifications();
      }
    }


    if (e.target.id==='lokiPasswordReset') {
      const email = $('#lokiAuthEmail')?.value.trim();
      if (!email) {
        showToast(text('ابتدا ایمیل حساب را وارد کن.','Enter your account email first.'));
        $('#lokiAuthEmail')?.focus();
        return;
      }
      try {
        await ensureFirebaseServices();
        await firebaseAuthInstance.sendPasswordResetEmail(email);
        showToast(text('لینک بازیابی رمز عبور برای ایمیل ارسال شد.','Password reset email sent.'));
      } catch (error) {
        console.error('LOKI PASSWORD RESET ERROR:', error);
        showToast(firebaseAuthErrorMessage(error, 'reset'));
      }
      return;
    }

    if (e.target.id==='lokiSignUp') {
      const email = $('#lokiAuthEmail')?.value.trim();
      const password = $('#lokiAuthPassword')?.value;

      if (!email||!password) {
        showToast(
          text(
            'ایمیل و رمز عبور را وارد کن.',
            'Enter your email and password.'
          )
        );

        return;
      }

      try {
        localStorage.setItem('loki_saved_auth_email_v1', email);
        await ensureFirebaseServices();

        await firebaseAuthInstance
          .createUserWithEmailAndPassword(email,password);

        showToast(
          text(
            'حساب A.U.R.A با موفقیت ساخته شد.',
            'A.U.R.A account created successfully.'
          )
        );

      } catch (error) {
        console.error('LOKI SIGN UP ERROR:',error);

        showToast(firebaseAuthErrorMessage(error, 'signup'));
      }
    }

    if (e.target.id==='lokiSignOut') {
      try {
        await syncDeviceTokenRecord(false).catch(error => console.warn('Loki could not disable this device token before sign-out:', error));
        await firebaseAuthInstance.signOut();

        showToast(
          text('از حساب خارج شدی.','Signed out successfully.')
        );

      } catch (error) {
        console.error('LOKI SIGN OUT ERROR:',error);

        showToast(firebaseAuthErrorMessage(error, 'signout'));
      }
    }
  });

  $('#page').addEventListener('submit',async e=>{
    if (e.target.id==='lokiAuthForm') {
      e.preventDefault();

      const email = $('#lokiAuthEmail').value.trim();
      const password = $('#lokiAuthPassword').value;

      try {
        localStorage.setItem('loki_saved_auth_email_v1', email);
        await ensureFirebaseServices();

        await firebaseAuthInstance
          .signInWithEmailAndPassword(email,password);

        // FIX: Use the actual toast function.
        showToast(
          text(
            'با موفقیت وارد حساب شدی.',
            'Signed in successfully.'
          )
        );

      } catch (error) {
        console.error('LOKI SIGN IN ERROR:',error);

        // FIX: Use the actual toast function.
        showToast(firebaseAuthErrorMessage(error, 'signin'));
      }
    }
  });

  applyTheme();

  applyLanguage();
  render();

  // Restore IndexedDB before writing a fresh snapshot or starting cloud sync.
  // Starting both operations concurrently could overwrite the only good local
  // snapshot with an empty localStorage state during first launch.
  (async () => {
    const restored = await restoreIndexedSnapshot();
    if (restored) {
      applyTheme();
      applyLanguage();
      render();
    } else {
      await writeIndexedSnapshot();
    }
    await initializeLokiAuth();
  })().catch(error => console.error('LOKI DATA CORE INIT ERROR:', error));

  window.addEventListener('online', () => {
    if (cloudUser && !cloudWorkspaceLoaded) scheduleCloudWorkspaceRetry(0);
    else if (cloudUser && firebaseDbInstance) queueCloudSync();
    if (!cloudUser || !firebaseDbInstance) return;

    const pendingPreference = localStorage.getItem(DEVICE_NOTIFICATION_SYNC_PENDING_KEY);
    if (pendingPreference === 'false') {
      syncDeviceTokenRecord(false).catch(error => console.warn('A.U.R.A could not sync the disabled notification preference:', error));
      return;
    }

    if (
      'Notification' in window &&
      Notification.permission === 'granted' &&
      deviceNotificationsEnabled()
    ) {
      navigator.serviceWorker.ready
        .then(registration => registerFirebasePush(registration))
        .catch(error => console.warn('A.U.R.A could not retry device push registration:', error));
    }
  });

  if (
    'serviceWorker' in navigator &&
    location.protocol!=='file:'
  ) {
    navigator.serviceWorker.register('./sw.js?v=53')
      .then(reg=>{
        console.log('LOKI SW REGISTERED:',reg.scope);
      })
      .catch(err=>{
        console.error('LOKI SW ERROR:',err);
      });
  }

  // Reminder scheduling is handled by the Cloudflare Worker while online.

  // Firebase Push can receive server-sent messages in the background.
  // Scheduled task delivery still needs a trusted server scheduler.

  
})()