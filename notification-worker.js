const FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore";
const FCM_SCOPE = "https://www.googleapis.com/auth/firebase.messaging";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const FCM_BASE = "https://fcm.googleapis.com/v1/projects/";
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
  if (cachedAccessToken && Date.now() < cachedAccessTokenExpiresAt - 60000) return cachedAccessToken;
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" })));
  const claims = base64Url(new TextEncoder().encode(JSON.stringify({
    iss: serviceAccount.client_email,
    scope: FIRESTORE_SCOPE + " " + FCM_SCOPE,
    aud: TOKEN_URL, iat: now, exp: now + 3600
  })));
  const unsigned = header + "." + claims;
  const key = await crypto.subtle.importKey("pkcs8", pemToBytes(serviceAccount.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const assertion = unsigned + "." + base64Url(new Uint8Array(signature));
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion
    })
  });
  const payload = await response.json();
  if (!response.ok || !payload.access_token) {
    throw new Error("Google OAuth failed (" + response.status + "): " + (payload.error_description || payload.error || "unknown error"));
  }
  cachedAccessToken = payload.access_token;
  cachedAccessTokenExpiresAt = Date.now() + Number(payload.expires_in || 3600) * 1000;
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
  if ("arrayValue" in value) return (value.arrayValue.values || []).map(decodeFirestoreValue);
  if ("mapValue" in value) return decodeFirestoreFields(value.mapValue.fields || {});
  return null;
}
function decodeFirestoreFields(fields) {
  return Object.fromEntries(Object.entries(fields || {}).map(([key, value]) => [key, decodeFirestoreValue(value)]));
}
function encodeFirestoreValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeFirestoreValue) } };
  if (typeof value === "object") return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encodeFirestoreValue(item)])) } };
  return { stringValue: String(value) };
}
function encodeFields(fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, encodeFirestoreValue(value)]));
}
async function firestoreRequest(env, token, path, options = {}) {
  const documentEndpoint = "https://firestore.googleapis.com/v1/projects/" + env.FIREBASE_PROJECT_ID +
    "/databases/(default)/documents";
  const url = path.startsWith(":") ? documentEndpoint + path : documentEndpoint + "/" + path;
  const response = await fetch(url, {
    ...options,
    headers: {
      authorization: "Bearer " + token,
      ...(options.body ? { "content-type": "application/json" } : {}),
      ...(options.headers || {})
    }
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    const body = await response.text();
    throw new Error("Firestore " + (options.method || "GET") + " " + path +
      " failed (" + response.status + "): " + body.slice(0, 500));
  }
  if (response.status === 204) return {};
  return response.json();
}
async function listDocuments(env, token, collectionPath) {
  const documents = [];
  let pageToken = "";
  do {
    const suffix = "?pageSize=1000" + (pageToken ? "&pageToken=" + encodeURIComponent(pageToken) : "");
    const result = await firestoreRequest(env, token, collectionPath + suffix);
    if (result && result.documents) documents.push(...result.documents);
    pageToken = result && result.nextPageToken || "";
  } while (pageToken);
  return documents;
}
async function listDeviceDocuments(env, token) {
  const rows = await firestoreRequest(env, token, ":runQuery", {
    method: "POST",
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: "devices", allDescendants: true }]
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
  const breaks = [-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
  const div = (a,b) => Math.floor(a/b);
  const mod = (a,b) => a - Math.floor(a/b)*b;
  const utc = new Date(Date.UTC(local.year, local.month-1, local.day));
  const gy = utc.getUTCFullYear();
  let jy = gy - 621;
  let leapJ = -14, jp = breaks[0], jump = 0;
  for (let i=1; i<breaks.length; i++) {
    const jm = breaks[i]; jump = jm-jp;
    if (jy < jm) break;
    leapJ += div(jump,33)*8 + div(mod(jump,33),4); jp = jm;
  }
  let n = jy-jp;
  leapJ += div(n,33)*8 + div(mod(n,33)+3,4);
  if (mod(jump,33)===4 && jump-n===4) leapJ++;
  const leapG = div(gy,4)-div((div(gy,100)+1)*3,4)-150;
  const march = 20+leapJ-leapG;
  if (jump-n<6) n = n-jump+div(jump+4,33)*33;
  let leap = mod(mod(n+1,33)-1,4);
  if (leap===-1) leap=4;
  const marchDate = new Date(Date.UTC(gy,2,march));
  let dayNumber = Math.floor((utc.getTime()-marchDate.getTime())/86400000);
  if (dayNumber<0) {
    jy--;
    const prevGy = gy-1;
    let prevLeapJ=-14, prevJp=breaks[0], prevJump=0;
    for (let i=1; i<breaks.length; i++) {
      const jm=breaks[i]; prevJump=jm-prevJp;
      if (jy<jm) break;
      prevLeapJ += div(prevJump,33)*8 + div(mod(prevJump,33),4); prevJp=jm;
    }
    const prevN=jy-prevJp;
    prevLeapJ += div(prevN,33)*8 + div(mod(prevN,33)+3,4);
    if (mod(prevJump,33)===4 && prevJump-prevN===4) prevLeapJ++;
    const prevLeapG=div(prevGy,4)-div((div(prevGy,100)+1)*3,4)-150;
    const prevMarch=20+prevLeapJ-prevLeapG;
    const prevMarchDate=new Date(Date.UTC(prevGy,2,prevMarch));
    dayNumber=Math.floor((utc.getTime()-prevMarchDate.getTime())/86400000);
  }
  if (dayNumber<=185) return {year:jy,month:1+div(dayNumber,31),day:mod(dayNumber,31)+1};
  const rest=dayNumber-186;
  return {year:jy,month:7+div(rest,30),day:mod(rest,30)+1};
}
function localParts(now, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year:"numeric", month:"2-digit", day:"2-digit",
    hour:"2-digit", minute:"2-digit", weekday:"short", hourCycle:"h23"
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const weekdays = {Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6};
  return {
    date: values.year + "-" + values.month + "-" + values.day,
    year:Number(values.year), month:Number(values.month), day:Number(values.day),
    hour:values.hour==="24" ? "00" : values.hour,
    minute:values.minute, weekday:weekdays[values.weekday]
  };
}
function validTimeZone(timeZone) {
  try { new Intl.DateTimeFormat("en", {timeZone}).format(); return true; }
  catch { return false; }
}
function isDue(time, local, windowMinutes=9) {
  if (typeof time!=="string" || !/^\d{2}:\d{2}$/.test(time)) return false;
  const pieces=time.split(":").map(Number);
  if (pieces[0]>23 || pieces[1]>59) return false;
  const target=pieces[0]*60+pieces[1];
  const current=Number(local.hour)*60+Number(local.minute);
  return current>=target && current<=target+windowMinutes;
}
function routineMatches(routine, local) {
  if (!routine.enabled || !routine.time) return false;
  if (routine.repeat==="daily") return true;
  if (routine.repeat==="weekdays") return Array.isArray(routine.weekdays) && routine.weekdays.map(Number).includes(local.weekday);
  if (routine.repeat==="weekly") return Number(routine.weekday)===local.weekday;
  if (routine.repeat==="monthly") {
    try { return jalaliParts(local).day===Number(routine.monthDay||1); }
    catch { return false; }
  }
  return false;
}
async function getDeliveryMarker(env,token,path) {
  return firestoreRequest(env,token,path);
}
async function claimDelivery(env, token, userId, eventKey, title, body, deviceId) {
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(deviceId+":"+eventKey));
  const markerId=[...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,"0")).join("");
  const path="users/"+encodeURIComponent(userId)+"/notificationDeliveries/"+markerId;
  const name="projects/"+env.FIREBASE_PROJECT_ID+"/databases/(default)/documents/"+path;
  const claimId=crypto.randomUUID();
  const createdAt=new Date().toISOString();
  const fields=encodeFields({eventKey,deviceId,title,body,status:"sending",createdAt,claimId});
  try {
    await firestoreRequest(env,token,":commit",{
      method:"POST",
      body:JSON.stringify({writes:[{update:{name,fields},currentDocument:{exists:false}}]})
    });
    return {path,claimed:true,claimId};
  } catch (error) {
    if (!/ALREADY_EXISTS|already exists|FAILED_PRECONDITION|Precondition failed|409/.test(error.message)) throw error;
  }

  // A worker may be terminated after claiming a delivery but before recording
  // its result. Reclaim only stale "sending" markers, using updateTime as an
  // optimistic concurrency precondition so overlapping cron runs cannot both win.
  const existing=await getDeliveryMarker(env,token,path);
  if (!existing || !existing.fields) return {path,claimed:false,claimId:null};
  const values=decodeFirestoreFields(existing.fields);
  const age=Date.now()-Date.parse(values.createdAt||"");
  const staleAfterMs=15*60*1000;
  if (values.status!=="sending" || !Number.isFinite(age) || age<staleAfterMs || !existing.updateTime) {
    return {path,claimed:false,claimId:null};
  }
  const reclaimUrl="https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT_ID+
    "/databases/(default)/documents/"+path+
    "?updateMask.fieldPaths=status&updateMask.fieldPaths=createdAt&updateMask.fieldPaths=claimId"+
    "&currentDocument.updateTime="+encodeURIComponent(existing.updateTime);
  const reclaim=await fetch(reclaimUrl,{
    method:"PATCH",
    headers:{authorization:"Bearer "+token,"content-type":"application/json"},
    body:JSON.stringify({fields:{
      status:{stringValue:"sending"},
      createdAt:{stringValue:createdAt},
      claimId:{stringValue:claimId}
    }})
  });
  if (reclaim.ok) return {path,claimed:true,claimId};
  if (reclaim.status===409 || reclaim.status===400 || reclaim.status===412) return {path,claimed:false,claimId:null};
  const details=await reclaim.text();
  throw new Error("Could not reclaim stale reminder marker ("+reclaim.status+"): "+details.slice(0,300));
}
async function releaseDelivery(env,token,path,claimId) {
  try {
    const existing=await getDeliveryMarker(env,token,path);
    if (!existing || decodeFirestoreFields(existing.fields||{}).claimId!==claimId || !existing.updateTime) return;
    const url="https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT_ID+
      "/databases/(default)/documents/"+path+
      "?currentDocument.updateTime="+encodeURIComponent(existing.updateTime);
    const response=await fetch(url,{method:"DELETE",headers:{authorization:"Bearer "+token}});
    if (!response.ok && response.status!==404) console.warn("Could not release failed reminder claim:",response.status);
  } catch (error) { console.warn("Could not release failed reminder claim:",error); }
}
async function markDeliverySent(env,token,path,claimId) {
  const existing=await getDeliveryMarker(env,token,path);
  if (!existing || decodeFirestoreFields(existing.fields||{}).claimId!==claimId || !existing.updateTime) return false;
  const url="https://firestore.googleapis.com/v1/projects/"+env.FIREBASE_PROJECT_ID+
    "/databases/(default)/documents/"+path+
    "?updateMask.fieldPaths=status&currentDocument.updateTime="+encodeURIComponent(existing.updateTime);
  const response=await fetch(url,{
    method:"PATCH",
    headers:{authorization:"Bearer "+token,"content-type":"application/json"},
    body:JSON.stringify({fields:{status:{stringValue:"sent"}}})
  });
  if (!response.ok) {
    console.warn("Could not mark reminder as sent:",response.status);
    return false;
  }
  return true;
}
async function sendPush(env,accessToken,device,title,body,eventKey) {
  const response=await fetch(FCM_BASE+env.FIREBASE_PROJECT_ID+"/messages:send",{
    method:"POST",
    headers:{authorization:"Bearer "+accessToken,"content-type":"application/json"},
    body:JSON.stringify({message:{
      token:device.token,
      data:{title:String(title).slice(0,100),body:String(body).slice(0,500),url:"./",reminderKey:eventKey},
      webpush:{headers:{TTL:"3600"}}
    }})
  });
  const result=await response.json().catch(()=>({}));
  if (!response.ok) {
    const details=result && result.error && result.error.details || [];
    const fcm=details.find(item=>item["@type"] && item["@type"].includes("FcmError"));
    const error=new Error("FCM send failed ("+response.status+"): "+(result.error && result.error.message || "unknown error"));
    error.fcmCode=fcm && fcm.errorCode;
    throw error;
  }
  return result;
}
async function sendOnce(env,accessToken,userId,deviceId,device,eventKey,title,body) {
  const claim=await claimDelivery(env,accessToken,userId,eventKey,title,body,deviceId);
  if (!claim.claimed) return "duplicate";
  try {
    await sendPush(env,accessToken,device,title,body,eventKey);
    await markDeliverySent(env,accessToken,claim.path,claim.claimId);
    return "sent";
  } catch (error) {
    await releaseDelivery(env,accessToken,claim.path,claim.claimId);
    if (error.fcmCode==="UNREGISTERED") {
      await firestoreRequest(env,accessToken,
        "users/"+encodeURIComponent(userId)+"/devices/"+encodeURIComponent(deviceId)+"?updateMask.fieldPaths=notificationsEnabled",
        {method:"PATCH",body:JSON.stringify({fields:{notificationsEnabled:{booleanValue:false}}})}
      ).catch(()=>{});
    }
    throw error;
  }
}
async function processUser(env,accessToken,userId,deviceDocuments,now,stats) {
  const userPath="users/"+encodeURIComponent(userId);
  const workspaceDocument=await firestoreRequest(env,accessToken,userPath+"/loki/main");
  if (!workspaceDocument || !workspaceDocument.fields) {
    stats.usersWithoutWorkspace++;
    return;
  }
  const workspace=decodeFirestoreFields(workspaceDocument.fields);
  const tasks=Array.isArray(workspace.tasks)?workspace.tasks:[];
  const routines=Array.isArray(workspace.routines)?workspace.routines:[];
  // Legacy device records may not contain a timezone. Prefer an explicit
  // workspace timezone, otherwise inherit a valid timezone from another
  // enabled device belonging to the same account. Never guess UTC: that
  // could deliver reminders at an unexpected local time.
  const workspaceTimezone = validTimeZone(workspace.timezone) ? workspace.timezone : null;
  // Timezone may exist on a disabled/legacy sibling device. Device
  // notification preference controls delivery only, not timezone discovery.
  const siblingDevices = deviceDocuments.map(document => decodeFirestoreFields(document.fields||{}));
  const validSiblingTimezones = siblingDevices.filter(device => validTimeZone(device.timezone));
  const uniqueSiblingTimezones = [...new Set(validSiblingTimezones.map(device => device.timezone))];
  stats.devicesWithValidTimezone = (stats.devicesWithValidTimezone || 0) + validSiblingTimezones.length;
  if (uniqueSiblingTimezones.length===1) stats.usersWithValidSiblingTimezone = (stats.usersWithValidSiblingTimezone || 0) + 1;
  // Only inherit a sibling timezone when every known device agrees. Choosing
  // an arbitrary first device can schedule reminders at the wrong local time
  // for accounts whose devices are in different time zones.
  const fallbackTimezone = workspaceTimezone || (uniqueSiblingTimezones.length===1 ? uniqueSiblingTimezones[0] : null);
  for (const deviceDocument of deviceDocuments) {
    const deviceId=documentId(deviceDocument);
    const device=decodeFirestoreFields(deviceDocument.fields||{});
    if (!device.notificationsEnabled) {
      stats.skippedDevices++; stats.skippedDisabled++; continue;
    }
    if (typeof device.token!=="string" || !device.token.trim()) {
      stats.skippedDevices++; stats.skippedMissingToken++; continue;
    }
    const ownTimezone = validTimeZone(device.timezone) ? device.timezone : null;
    const effectiveTimezone = ownTimezone || fallbackTimezone;
    if (!effectiveTimezone) {
      stats.skippedDevices++;
      if (!device.timezone) stats.skippedMissingTimezone++;
      else stats.skippedInvalidTimezone++;
      continue;
    }
    if (!ownTimezone) stats.timezoneFallbackDevices++;
    const local=localParts(now,effectiveTimezone);
    const fa=device.language!=="en";
    const taskTitle=fa?"یادآوری کار در A.U.R.A":"A.U.R.A task reminder";
    const routineTitle=fa?"یادآوری روتین در A.U.R.A":"A.U.R.A routine reminder";
    for (const task of tasks) {
      if (!task || task.done || task.date!==local.date || !isDue(task.time,local)) continue;
      const eventKey="task:"+task.id+":"+task.date+":"+task.time;
      try {
        const result=await sendOnce(env,accessToken,userId,deviceId,device,eventKey,taskTitle,String(task.title||"A.U.R.A"));
        if (result==="sent") stats.sent++; else stats.duplicates++;
      } catch (error) { stats.errors++; console.error("Task reminder failed for user "+userId+":",error.message); }
    }
    for (const routine of routines) {
      if (!routineMatches(routine,local) || !isDue(routine.time,local)) continue;
      // A routine already confirmed for this local calendar day must not alert again.
      if (routine.confirm && Array.isArray(routine.completedDates) && routine.completedDates.includes(local.date)) continue;
      const eventKey="routine:"+routine.id+":"+local.date+":"+routine.time;
      try {
        const result=await sendOnce(env,accessToken,userId,deviceId,device,eventKey,routineTitle,String(routine.title||"A.U.R.A"));
        if (result==="sent") stats.sent++; else stats.duplicates++;
      } catch (error) { stats.errors++; console.error("Routine reminder failed for user "+userId+":",error.message); }
    }
  }
}
async function runScheduler(env) {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) throw new Error("Missing FIREBASE_SERVICE_ACCOUNT_JSON secret");
  if (!env.FIREBASE_PROJECT_ID) throw new Error("Missing FIREBASE_PROJECT_ID variable");
  const serviceAccount=JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (serviceAccount.project_id!==env.FIREBASE_PROJECT_ID) throw new Error("Service account project_id does not match FIREBASE_PROJECT_ID");
  const accessToken=await getGoogleAccessToken(serviceAccount);
  const allDevices=await listDeviceDocuments(env,accessToken);
  const usersById=new Map();
  const stats={
    users:0,
    devices:allDevices.length,
    enabledDevices:0,
    sent:0,
    duplicates:0,
    skippedDevices:0,
    skippedDisabled:0,
    skippedInvalidPath:0,
    skippedMissingToken:0,
    skippedMissingTimezone:0,
    skippedInvalidTimezone:0,
    timezoneFallbackDevices:0,
    devicesWithValidTimezone:0,
    usersWithValidSiblingTimezone:0,
    usersWithoutWorkspace:0,
    errors:0
  };
  for (const deviceDocument of allDevices) {
    const parts=deviceDocument.name.split("/");
    const documentsIndex=parts.indexOf("documents");
    const userIndex=documentsIndex+1;
    if (documentsIndex<0 ||
        parts[userIndex]!=="users" ||
        !parts[userIndex+1] ||
        parts[userIndex+2]!=="devices" ||
        !parts[userIndex+3]) {
      stats.skippedDevices++;
      stats.skippedInvalidPath++;
      continue;
    }
    const device=decodeFirestoreFields(deviceDocument.fields||{});
    // Keep every device document for same-account timezone fallback.
    // processUser() still skips disabled devices before any delivery attempt.
    if (device.notificationsEnabled===true) stats.enabledDevices++;
    const userId=parts[userIndex+1];
    if (!usersById.has(userId)) usersById.set(userId,[]);
    usersById.get(userId).push(deviceDocument);
  }
  stats.users=usersById.size;
  const now=new Date();
  for (const [userId,deviceDocuments] of usersById) {
    try { await processUser(env,accessToken,userId,deviceDocuments,now,stats); }
    catch (error) { stats.errors++; console.error("Scheduler failed for user "+userId+":",error.message); }
  }
  console.log("A.U.R.A notification scheduler finished",JSON.stringify(stats));
  return stats;
}
export default {
  async scheduled(_event,env,ctx) { ctx.waitUntil(runScheduler(env)); },
  async fetch(request,env) {
    const url=new URL(request.url);
    if (url.pathname==="/health" && request.method==="GET") {
      return Response.json({service:"A.U.R.A notification scheduler",status:"online",cron:"every minute"});
    }
    return new Response("Not found",{status:404});
  }
};