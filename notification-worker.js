
const FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const FCM_BASE = "https://fcm.googleapis.com/v1/projects/";
const DELIVERY_WINDOW_MINUTES = 9;
const CLAIM_LEASE_MS = 3 * 60 * 1000;
let cachedAccessToken = null;
let cachedAccessTokenExpiresAt = 0;

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function pemToBytes(pem) {
  const clean = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, "");
  const binary = atob(clean);
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function getGoogleAccessToken(serviceAccount) {
  if (cachedAccessToken && Date.now() < cachedAccessTokenExpiresAt - 60000) {
    return cachedAccessToken;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(new TextEncoder().encode(JSON.stringify({
    alg: "RS256",
    typ: "JWT"
  })));

  const claims = base64Url(new TextEncoder().encode(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: FIRESTORE_SCOPE + " " + FCM_SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + 3600
  })));

  const unsigned = header + "." + claims;

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToBytes(serviceAccount.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signature = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(unsigned)
  );

  const assertion = unsigned + "." + base64Url(new Uint8Array(signature));

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded"
    },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion
    })
  });

  const payload = await response.json();

  if (!response.ok || !payload.access_token) {
    throw new Error(
      "Google OAuth failed (" + response.status + "): " +
      (payload.error_description || payload.error || "unknown error")
    );
  }

  cachedAccessToken = payload.access_token;
  cachedAccessTokenExpiresAt =
    Date.now() + Number(payload.expires_in || 3600) * 1000;

  return cachedAccessToken;
}

function decodeFirestoreValue(value) {
  if (!value || typeof value !== "object") return null;
  if ("nullValue" in value) return null;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("stringValue" in value) return value.stringValue;
  if ("timestampValue" in value) return value.timestampValue;

  if ("arrayValue" in value) {
    return (value.arrayValue.values || []).map(decodeFirestoreValue);
  }

  if ("mapValue" in value) {
    return decodeFirestoreFields(value.mapValue.fields || {});
  }

  return null;
}

function decodeFirestoreFields(fields) {
  return Object.fromEntries(
    Object.entries(fields || {}).map(([key, value]) => [
      key,
      decodeFirestoreValue(value)
    ])
  );
}

function encodeFirestoreValue(value) {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }

  if (typeof value === "boolean") {
    return { booleanValue: value };
  }

  if (typeof value === "number") {
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }

  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map(encodeFirestoreValue)
      }
    };
  }

  if (typeof value === "object") {
    return {
      mapValue: {
        fields: Object.fromEntries(
          Object.entries(value).map(([key, item]) => [
            key,
            encodeFirestoreValue(item)
          ])
        )
      }
    };
  }

  return { stringValue: String(value) };
}

function encodeFields(fields) {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [
      key,
      encodeFirestoreValue(value)
    ])
  );
}

async function firestoreRequest(env, token, path, options = {}) {
  const documentEndpoint =
    "https://firestore.googleapis.com/v1/projects/" +
    env.FIREBASE_PROJECT_ID +
    "/databases/(default)/documents";

  const url = path.startsWith(":")
    ? documentEndpoint + path
    : documentEndpoint + "/" + path;

  const response = await fetch(url, {
    ...options,
    headers: {
      authorization: "Bearer " + token,
      ...(options.body
        ? { "content-type": "application/json" }
        : {}),
      ...(options.headers || {})
    }
  });

  if (response.status === 404) return null;

  if (!response.ok) {
    const body = await response.text();

    throw new Error(
      "Firestore " + (options.method || "GET") + " " + path +
      " failed (" + response.status + "): " + body.slice(0, 500)
    );
  }

  if (response.status === 204) return {};

  return response.json();
}

async function listDocuments(env, token, collectionPath) {
  const documents = [];
  let pageToken = "";

  do {
    const suffix =
      "?pageSize=1000" +
      (pageToken
        ? "&pageToken=" + encodeURIComponent(pageToken)
        : "");

    const result = await firestoreRequest(
      env,
      token,
      collectionPath + suffix
    );

    if (result && result.documents) {
      documents.push(...result.documents);
    }

    pageToken = result && result.nextPageToken || "";
  } while (pageToken);

  return documents;
}

async function listDeviceDocuments(env, token) {
  const rows = await firestoreRequest(env, token, ":runQuery", {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{
          collectionId: "devices",
          allDescendants: true
        }]
      }
    })
  });

  return (Array.isArray(rows) ? rows : [])
    .map(row => row && row.document)
    .filter(document => document && document.name);
}

function documentId(document) {
  return document.name.split("/").pop();
}

function jalaliParts(local) {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181,
    1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
    2456, 3178
  ];

  const div = (a, b) => Math.floor(a / b);
  const mod = (a, b) => a - Math.floor(a / b) * b;

  const utc = new Date(Date.UTC(
    local.year,
    local.month - 1,
    local.day
  ));

  const gy = utc.getUTCFullYear();
  let jy = gy - 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jump = 0;

  for (let i = 1; i < breaks.length; i++) {
    const jm = breaks[i];
    jump = jm - jp;

    if (jy < jm) break;

    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  let n = jy - jp;

  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);

  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ++;
  }

  const leapG =
    div(gy, 4) -
    div((div(gy, 100) + 1) * 3, 4) -
    150;

  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }

  let leap = mod(mod(n + 1, 33) - 1, 4);

  if (leap === -1) leap = 4;

  const marchDate = new Date(Date.UTC(gy, 2, march));

  let dayNumber = Math.floor(
    (utc.getTime() - marchDate.getTime()) / 86400000
  );

  if (dayNumber < 0) {
    jy--;

    const prevGy = gy - 1;
    let prevLeapJ = -14;
    let prevJp = breaks[0];
    let prevJump = 0;

    for (let i = 1; i < breaks.length; i++) {
      const jm = breaks[i];
      prevJump = jm - prevJp;

      if (jy < jm) break;

      prevLeapJ +=
        div(prevJump, 33) * 8 +
        div(mod(prevJump, 33), 4);

      prevJp = jm;
    }

    const prevN = jy - prevJp;

    prevLeapJ +=
      div(prevN, 33) * 8 +
      div(mod(prevN, 33) + 3, 4);

    if (mod(prevJump, 33) === 4 && prevJump - prevN === 4) {
      prevLeapJ++;
    }

    const prevLeapG =
      div(prevGy, 4) -
      div((div(prevGy, 100) + 1) * 3, 4) -
      150;

    const prevMarch = 20 + prevLeapJ - prevLeapG;

    const prevMarchDate = new Date(Date.UTC(
      prevGy,
      2,
      prevMarch
    ));

    dayNumber = Math.floor(
      (utc.getTime() - prevMarchDate.getTime()) / 86400000
    );
  }

  if (dayNumber <= 185) {
    return {
      year: jy,
      month: 1 + div(dayNumber, 31),
      day: mod(dayNumber, 31) + 1
    };
  }

  const rest = dayNumber - 186;

  return {
    year: jy,
    month: 7 + div(rest, 30),
    day: mod(rest, 30) + 1
  };
}

function localParts(now, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23"
  }).formatToParts(now);

  const values = Object.fromEntries(
    parts.map(part => [part.type, part.value])
  );

  const weekdays = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6
  };

  return {
    date:
      values.year + "-" +
      values.month + "-" +
      values.day,

    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),

    hour: values.hour === "24" ? "00" : values.hour,
    minute: values.minute,
    weekday: weekdays[values.weekday]
  };
}

function validTimeZone(timeZone) {
  if (typeof timeZone !== "string" || !timeZone.trim()) {
    return false;
  }

  try {
    new Intl.DateTimeFormat("en", { timeZone }).format();
    return true;
  } catch {
    return false;
  }
}

function resolveFallbackTimezone(workspaceTimezone, siblingTimezones) {
  if (validTimeZone(workspaceTimezone)) {
    return workspaceTimezone;
  }

  const uniqueValidTimezones = [
    ...new Set(
      (Array.isArray(siblingTimezones) ? siblingTimezones : [])
        .filter(validTimeZone)
    )
  ];

  return uniqueValidTimezones.length === 1
    ? uniqueValidTimezones[0]
    : null;
}

function resolveDeviceTimezone(deviceTimezone, workspaceTimezone, siblingTimezones) {
  if (validTimeZone(deviceTimezone)) {
    return deviceTimezone;
  }

  return resolveFallbackTimezone(workspaceTimezone, siblingTimezones);
}

function isDue(time, local, windowMinutes = DELIVERY_WINDOW_MINUTES) {
  if (
    typeof time !== "string" ||
    !/^\d{2}:\d{2}$/.test(time)
  ) {
    return false;
  }

  const pieces = time.split(":").map(Number);

  if (pieces[0] > 23 || pieces[1] > 59) {
    return false;
  }

  const target = pieces[0] * 60 + pieces[1];
  const current =
    Number(local.hour) * 60 +
    Number(local.minute);

  return current >= target &&
    current <= target + windowMinutes;
}

function taskReminderOccurrence(task, local, createdLocalDate) {
  if (!task || task.done) return null;
  const reminder = task.reminder;
  const revision = task.modifiedAt || task.createdAt || 0;
  if (!reminder || reminder.enabled !== true) {
    if (task.date !== local.date || !isDue(task.time, local)) return null;
    return { eventKey: "task:" + task.id + ":" + task.date + ":" + task.time + ":rev:" + revision + ":due" };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(task.date || ""))) return null;
  if (!/^\d{2}:\d{2}$/.test(String(task.time || ""))) return null;
  const [year, month, day] = task.date.split("-").map(Number);
  const [hour, minute] = task.time.split(":").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) return null;
  const targetDay = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  const currentDay = Math.floor(Date.UTC(local.year, local.month - 1, local.day) / 86400000);
  const targetMinute = hour * 60 + minute;
  const currentMinute = Number(local.hour) * 60 + Number(local.minute);
  if (!Number.isFinite(currentMinute) || currentDay > targetDay) return null;

  const cadence = reminder.cadence || "minutes";
  if (cadence === "daily") {
    if (!createdLocalDate || local.date < createdLocalDate || currentMinute !== targetMinute) return null;
    return { eventKey: "task:" + task.id + ":" + task.date + ":" + task.time + ":rev:" + revision + ":daily:" + local.date };
  }

  const interval = cadence === "hourly" ? 60 : cadence === "minutes" ? Number(reminder.intervalMinutes) : 0;
  if (![5, 10, 15, 30, 45, 60].includes(interval)) return null;
  const minutesUntilDue = (targetDay - currentDay) * 1440 + targetMinute - currentMinute;
  if (minutesUntilDue < 0 || minutesUntilDue > 1440) return null;
  const elapsedSinceStart = 1440 - minutesUntilDue;
  if (elapsedSinceStart % interval !== 0) return null;
  const slot = Math.floor(elapsedSinceStart / interval);
  return { eventKey: "task:" + task.id + ":" + task.date + ":" + task.time + ":rev:" + revision + ":" + cadence + ":" + interval + ":" + slot };
}

// Recover only recent missed occurrences after connectivity returns. The
// scheduler selects the newest eligible occurrence, preventing a burst of
// stale reminders while allowing a short reconnect grace period.
const CATCH_UP_WINDOW_MINUTES = 15;

function taskReminderOccurrenceWithCatchUp(task, now, timeZone, createdLocalDate) {
  for (let ageMinutes = 0; ageMinutes <= CATCH_UP_WINDOW_MINUTES; ageMinutes++) {
    const candidateTime = new Date(now.getTime() - ageMinutes * 60000);
    const candidateLocal = localParts(candidateTime, timeZone);
    const occurrence = taskReminderOccurrence(task, candidateLocal, createdLocalDate);
    if (occurrence) return { ...occurrence, ageMinutes };
  }
  return null;
}

function jalaliLeap(year) {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181,
    1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
    2456, 3178
  ];

  const div = (a, b) => Math.floor(a / b);
  const mod = (a, b) => a - Math.floor(a / b) * b;

  let leapJ = -14;
  let jp = breaks[0];
  let jump = 0;

  for (let i = 1; i < breaks.length; i++) {
    const jm = breaks[i];
    jump = jm - jp;

    if (year < jm) break;

    leapJ +=
      div(jump, 33) * 8 +
      div(mod(jump, 33), 4);

    jp = jm;
  }

  let n = year - jp;

  leapJ +=
    div(n, 33) * 8 +
    div(mod(n, 33) + 3, 4);

  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ++;
  }

  const gy = year + 621;

  const leapG =
    div(gy, 4) -
    div((div(gy, 100) + 1) * 3, 4) -
    150;

  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }

  let leap = mod(mod(n + 1, 33) - 1, 4);

  if (leap === -1) leap = 4;

  return leap;
}

function jalaliMonthLength(year, month) {
  if (month <= 6) return 31;
  if (month <= 11) return 30;

  return jalaliLeap(year) === 0 ? 30 : 29;
}

function routineMatches(routine, local) {
  if (!routine.enabled || !routine.time) return false;

  if (routine.repeat === "daily") return true;

  if (
    routine.repeat === "weekdays" ||
    routine.repeat === "weekly"
  ) {
    const selected = Array.isArray(routine.weekdays)
      ? routine.weekdays.map(Number)
      : [];

    if (selected.length) {
      return selected.includes(local.weekday);
    }

    return routine.weekday !== undefined &&
      Number(routine.weekday) === local.weekday;
  }

  if (routine.repeat === "monthly") {
    try {
      const p = jalaliParts(local);
      const mode = routine.monthlyMode || "specificDay";
      const monthLength = jalaliMonthLength(p.year, p.month);

      if (mode === "firstDay") return p.day === 1;
      if (mode === "lastDay") return p.day === monthLength;

      const target = Number(routine.monthDay || 1);

      const policy =
        routine.monthlyPolicy === "firstDay"
          ? "firstDay"
          : "lastDay";

      if (target <= monthLength) {
        return p.day === target;
      }

      return policy === "firstDay"
        ? p.day === 1
        : p.day === monthLength;
    } catch {
      return false;
    }
  }

  return false;
}

async function getDeliveryMarker(env, token, path) {
  return firestoreRequest(env, token, path);
}

async function claimDelivery(
  env,
  token,
  userId,
  eventKey,
  title,
  body,
  deviceId
) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(deviceId + ":" + eventKey)
  );

  const markerId = [...new Uint8Array(digest)]
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");

  const path =
    "users/" + encodeURIComponent(userId) +
    "/notificationDeliveries/" + markerId;

  const name =
    "projects/" + env.FIREBASE_PROJECT_ID +
    "/databases/(default)/documents/" + path;

  const claimId = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  const fields = encodeFields({
    eventKey,
    deviceId,
    title,
    body,
    status: "sending",
    createdAt,
    claimId
  });

  try {
    await firestoreRequest(env, token, ":commit", {
      method: "POST",
      body: JSON.stringify({
        writes: [{
          update: { name, fields },
          currentDocument: { exists: false }
        }]
      })
    });

    return {
      path,
      claimed: true,
      claimId
    };
  } catch (error) {
    if (
      !/ALREADY_EXISTS|already exists|FAILED_PRECONDITION|Precondition failed|409/
        .test(error.message)
    ) {
      throw error;
    }
  }

  // Reclaim stale delivery markers safely.
  const existing = await getDeliveryMarker(env, token, path);

  if (!existing || !existing.fields) {
    return {
      path,
      claimed: false,
      claimId: null
    };
  }

  const values = decodeFirestoreFields(existing.fields);
  const age = Date.now() - Date.parse(values.createdAt || "");
  const staleAfterMs = CLAIM_LEASE_MS;

  if (
    values.status !== "sending" ||
    !Number.isFinite(age) ||
    age < staleAfterMs ||
    !existing.updateTime
  ) {
    return {
      path,
      claimed: false,
      claimId: null
    };
  }

  const reclaimUrl =
    "https://firestore.googleapis.com/v1/projects/" +
    env.FIREBASE_PROJECT_ID +
    "/databases/(default)/documents/" + path +
    "?updateMask.fieldPaths=status" +
    "&updateMask.fieldPaths=createdAt" +
    "&updateMask.fieldPaths=claimId" +
    "&currentDocument.updateTime=" +
    encodeURIComponent(existing.updateTime);

  const reclaim = await fetch(reclaimUrl, {
    method: "PATCH",
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      fields: {
        status: { stringValue: "sending" },
        createdAt: { stringValue: createdAt },
        claimId: { stringValue: claimId }
      }
    })
  });

  if (reclaim.ok) {
    return {
      path,
      claimed: true,
      claimId
    };
  }

  if (
    reclaim.status === 409 ||
    reclaim.status === 400 ||
    reclaim.status === 412
  ) {
    return {
      path,
      claimed: false,
      claimId: null
    };
  }

  const details = await reclaim.text();

  throw new Error(
    "Could not reclaim stale reminder marker (" +
    reclaim.status + "): " + details.slice(0, 300)
  );
}

async function releaseDelivery(env, token, path, claimId) {
  try {
    const existing = await getDeliveryMarker(env, token, path);

    if (
      !existing ||
      decodeFirestoreFields(existing.fields || {}).claimId !== claimId ||
      !existing.updateTime
    ) {
      return;
    }

    const url =
      "https://firestore.googleapis.com/v1/projects/" +
      env.FIREBASE_PROJECT_ID +
      "/databases/(default)/documents/" + path +
      "?currentDocument.updateTime=" +
      encodeURIComponent(existing.updateTime);

    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        authorization: "Bearer " + token
      }
    });

    if (!response.ok && response.status !== 404) {
      console.warn(
        "Could not release failed reminder claim:",
        response.status
      );
    }
  } catch (error) {
    console.warn("Could not release failed reminder claim:", error);
  }
}

async function markDeliverySent(env, token, path, claimId) {
  const existing = await getDeliveryMarker(env, token, path);

  if (
    !existing ||
    decodeFirestoreFields(existing.fields || {}).claimId !== claimId ||
    !existing.updateTime
  ) {
    return false;
  }

  const url =
    "https://firestore.googleapis.com/v1/projects/" +
    env.FIREBASE_PROJECT_ID +
    "/databases/(default)/documents/" + path +
    "?updateMask.fieldPaths=status" +
    "&currentDocument.updateTime=" +
    encodeURIComponent(existing.updateTime);

  const response = await fetch(url, {
    method: "PATCH",
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json"
    },
    body: JSON.stringify({
      fields: {
        status: { stringValue: "sent" }
      }
    })
  });

  if (!response.ok) {
    console.warn(
      "Could not mark reminder as sent:",
      response.status
    );

    return false;
  }

  return true;
}

// Custom Error type: TypeScript recognizes fcmCode on this class.
class FcmSendError extends Error {
  constructor(message, fcmCode) {
    super(message);
    this.name = "FcmSendError";
    this.fcmCode = fcmCode || null;
  }
}

async function sendPush(
  env,
  accessToken,
  device,
  title,
  body,
  eventKey
) {
  const response = await fetch(
    FCM_BASE + env.FIREBASE_PROJECT_ID + "/messages:send",
    {
      method: "POST",
      headers: {
        authorization: "Bearer " + accessToken,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        message: {
          token: device.token,
          data: {
            title: String(title).slice(0, 100),
            body: String(body).slice(0, 500),
            url: "./",
            reminderKey: eventKey
          },
          webpush: {
            headers: {
              TTL: "600"
            }
          }
        }
      })
    }
  );

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    const details =
      result && result.error && result.error.details || [];

    const fcm = details.find(
      item =>
        item["@type"] &&
        item["@type"].includes("FcmError")
    );

    throw new FcmSendError(
      "FCM send failed (" + response.status + "): " +
      (result.error && result.error.message || "unknown error"),
      fcm && fcm.errorCode
    );
  }

  return result;
}

async function sendOnce(
  env,
  accessToken,
  userId,
  deviceId,
  device,
  eventKey,
  title,
  body
) {
  const claim = await claimDelivery(
    env,
    accessToken,
    userId,
    eventKey,
    title,
    body,
    deviceId
  );

  if (!claim.claimed) return "duplicate";

  try {
    await sendPush(
      env,
      accessToken,
      device,
      title,
      body,
      eventKey
    );

    await markDeliverySent(
      env,
      accessToken,
      claim.path,
      claim.claimId
    );

    return "sent";
  } catch (error) {
    await releaseDelivery(
      env,
      accessToken,
      claim.path,
      claim.claimId
    );

    if (error.fcmCode === "UNREGISTERED") {
      await firestoreRequest(
        env,
        accessToken,
        "users/" + encodeURIComponent(userId) +
        "/devices/" + encodeURIComponent(deviceId) +
        "?updateMask.fieldPaths=notificationsEnabled",
        {
          method: "PATCH",
          body: JSON.stringify({
            fields: {
              notificationsEnabled: {
                booleanValue: false
              }
            }
          })
        }
      ).catch(() => {});
    }

    throw error;
  }
}

async function processUser(
  env,
  accessToken,
  userId,
  deviceDocuments,
  now,
  stats
) {
  const userPath = "users/" + encodeURIComponent(userId);

  const workspaceDocument = await firestoreRequest(
    env,
    accessToken,
    userPath + "/loki/main"
  );

  if (!workspaceDocument || !workspaceDocument.fields) {
    stats.usersWithoutWorkspace++;
    return;
  }

  const workspace = decodeFirestoreFields(
    workspaceDocument.fields
  );

  const tasks = Array.isArray(workspace.tasks)
    ? workspace.tasks
    : [];

  const routines = Array.isArray(workspace.routines)
    ? workspace.routines
    : [];

  // Prefer workspace timezone. Otherwise use a sibling timezone
  // only when all valid sibling devices agree.
  const siblingDevices = deviceDocuments.map(
    document => decodeFirestoreFields(document.fields || {})
  );

  const siblingTimezones = siblingDevices.map(device => device.timezone);
  const validSiblingTimezones = siblingTimezones.filter(validTimeZone);

  const uniqueSiblingTimezones = [
    ...new Set(validSiblingTimezones)
  ];

  stats.devicesWithValidTimezone =
    (stats.devicesWithValidTimezone || 0) +
    validSiblingTimezones.length;

  if (uniqueSiblingTimezones.length === 1) {
    stats.usersWithValidSiblingTimezone =
      (stats.usersWithValidSiblingTimezone || 0) + 1;
  }

  const fallbackTimezone = resolveFallbackTimezone(
    workspace.timezone,
    siblingTimezones
  );

  for (const deviceDocument of deviceDocuments) {
    const deviceId = documentId(deviceDocument);

    const device = decodeFirestoreFields(
      deviceDocument.fields || {}
    );

    if (!device.notificationsEnabled) {
      stats.skippedDevices++;
      stats.skippedDisabled++;
      continue;
    }

    if (
      typeof device.token !== "string" ||
      !device.token.trim()
    ) {
      stats.skippedDevices++;
      stats.skippedMissingToken++;
      continue;
    }

    const ownTimezone = validTimeZone(device.timezone)
      ? device.timezone
      : null;

    const effectiveTimezone = resolveDeviceTimezone(
      device.timezone,
      workspace.timezone,
      siblingTimezones
    );

    if (!effectiveTimezone) {
      stats.skippedDevices++;

      if (!device.timezone) {
        stats.skippedMissingTimezone++;
      } else {
        stats.skippedInvalidTimezone++;
      }

      continue;
    }

    if (!ownTimezone) {
      stats.timezoneFallbackDevices++;
    }

    const local = localParts(now, effectiveTimezone);
    const fa = device.language !== "en";

    const taskTitle = fa
      ? "یادآوری کار در A.U.R.A"
      : "A.U.R.A task reminder";

    const routineTitle = fa
      ? "یادآوری روتین در A.U.R.A"
      : "A.U.R.A routine reminder";

    for (const task of tasks) {
      if (!task || task.done) continue;
      const createdAt = task.createdAt ? new Date(task.createdAt) : now;
      const createdLocalDate = Number.isNaN(createdAt.getTime()) ? local.date : localParts(createdAt, effectiveTimezone).date;
      stats.tasksChecked++;
      const occurrence = taskReminderOccurrenceWithCatchUp(
        task, now, effectiveTimezone, createdLocalDate
      );
      if (!occurrence) {
        stats.taskOccurrencesNotEligible++;
        continue;
      }
      stats.taskOccurrencesFound++;

      try {
        const result = await sendOnce(
          env,
          accessToken,
          userId,
          deviceId,
          device,
          occurrence.eventKey,
          taskTitle,
          String(task.title || "A.U.R.A")
        );

        if (result === "sent") {
          stats.sent++;
        } else {
          stats.duplicates++;
        }
      } catch (error) {
        stats.errors++;

        console.error(
          "Task reminder failed for user " + userId + ":",
          error.message
        );
      }
    }

    for (const routine of routines) {
      if (
        !routineMatches(routine, local) ||
        !isDue(routine.time, local)
      ) {
        continue;
      }

      // Do not alert again if this routine was already confirmed today.
      if (
        routine.confirm &&
        Array.isArray(routine.completedDates) &&
        routine.completedDates.includes(local.date)
      ) {
        continue;
      }

      const eventKey =
        "routine:" + routine.id + ":" +
        local.date + ":" + routine.time + ":rev:" +
        (routine.modifiedAt || routine.createdAt || 0);

      try {
        const result = await sendOnce(
          env,
          accessToken,
          userId,
          deviceId,
          device,
          eventKey,
          routineTitle,
          String(routine.title || "A.U.R.A")
        );

        if (result === "sent") {
          stats.sent++;
        } else {
          stats.duplicates++;
        }
      } catch (error) {
        stats.errors++;

        console.error(
          "Routine reminder failed for user " + userId + ":",
          error.message
        );
      }
    }
  }
}

async function runScheduler(env) {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    throw new Error(
      "Missing FIREBASE_SERVICE_ACCOUNT_JSON secret"
    );
  }

  if (!env.FIREBASE_PROJECT_ID) {
    throw new Error(
      "Missing FIREBASE_PROJECT_ID variable"
    );
  }

  const serviceAccount = JSON.parse(
    env.FIREBASE_SERVICE_ACCOUNT_JSON
  );

  if (
    serviceAccount.project_id !== env.FIREBASE_PROJECT_ID
  ) {
    throw new Error(
      "Service account project_id does not match FIREBASE_PROJECT_ID"
    );
  }

  const accessToken = await getGoogleAccessToken(
    serviceAccount
  );

  const allDevices = await listDeviceDocuments(
    env,
    accessToken
  );

  const usersById = new Map();

  const stats = {
    users: 0,
    devices: allDevices.length,
    enabledDevices: 0,
    sent: 0,
    duplicates: 0,
    skippedDevices: 0,
    skippedDisabled: 0,
    skippedInvalidPath: 0,
    skippedMissingToken: 0,
    skippedMissingTimezone: 0,
    skippedInvalidTimezone: 0,
    timezoneFallbackDevices: 0,
    devicesWithValidTimezone: 0,
    usersWithValidSiblingTimezone: 0,
    usersWithoutWorkspace: 0,
    tasksChecked: 0,
    taskOccurrencesFound: 0,
    taskOccurrencesNotEligible: 0,
    errors: 0
  };

  for (const deviceDocument of allDevices) {
    const parts = deviceDocument.name.split("/");
    const documentsIndex = parts.indexOf("documents");
    const userIndex = documentsIndex + 1;

    if (
      documentsIndex < 0 ||
      parts[userIndex] !== "users" ||
      !parts[userIndex + 1] ||
      parts[userIndex + 2] !== "devices" ||
      !parts[userIndex + 3]
    ) {
      stats.skippedDevices++;
      stats.skippedInvalidPath++;
      continue;
    }

    const device = decodeFirestoreFields(
      deviceDocument.fields || {}
    );

    // Keep every device for same-account timezone fallback.
    // Disabled devices are still skipped before delivery.
    if (device.notificationsEnabled === true) {
      stats.enabledDevices++;
    }

    const userId = parts[userIndex + 1];

    if (!usersById.has(userId)) {
      usersById.set(userId, []);
    }

    usersById.get(userId).push(deviceDocument);
  }

  stats.users = usersById.size;

  const now = new Date();

  for (const [userId, deviceDocuments] of usersById) {
    try {
      await processUser(
        env,
        accessToken,
        userId,
        deviceDocuments,
        now,
        stats
      );
    } catch (error) {
      stats.errors++;

      console.error(
        "Scheduler failed for user " + userId + ":",
        error.message
      );
    }
  }

  console.log(
    "A.U.R.A notification scheduler finished",
    JSON.stringify(stats)
  );

  return stats;
}

export default {
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(runScheduler(env));
  },

  async fetch(request, env) {
    const url = new URL(request.url);

    if (
      url.pathname === "/health" &&
      request.method === "GET"
    ) {
      return Response.json({
        service: "A.U.R.A notification scheduler",
        status: "online",
        cron: "every minute"
      });
    }

    return new Response("Not found", { status: 404 });
  }
};
