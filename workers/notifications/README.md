# A.U.R.A — Scheduled notification Worker

This Worker sends due task and routine reminders through Firebase Cloud Messaging (FCM), including when the PWA is closed.

## Data paths

- Workspace: users/{uid}/loki/main
- Devices: users/{uid}/devices/{deviceId}
- Delivery deduplication: users/{uid}/notificationDeliveries/{eventHash}

The Worker does not modify tasks, routines, accounts, or themes. It creates delivery records only. It skips devices without a valid timezone field.

## One-time Cloudflare setup

Deploy the Worker and configure its secret before publishing the updated PWA. The updated app routes signed-in reminders through this server scheduler to prevent duplicate local and FCM notifications.

Run these commands from this directory:

```bash
npm install --save-dev wrangler
npx wrangler login
npx wrangler secret put FIREBASE_SERVICE_ACCOUNT_JSON
npx wrangler deploy
```

When prompted for FIREBASE_SERVICE_ACCOUNT_JSON, paste the complete JSON contents of a dedicated service-account key for project loki-2d9d9. Do not commit that JSON file, paste it into chat, or put it in browser code.

Before deploying, ensure the Firestore API and Firebase Cloud Messaging API are enabled for the project. The service account needs Firestore data read/write access (for example, the Cloud Datastore User role) and permission to send FCM messages (Firebase Cloud Messaging API Admin). Grant only the required Google Cloud IAM roles. The credential remains a Cloudflare Worker secret.

The project ID is configured in wrangler.toml. The Cron Trigger runs once per minute. After deployment, /health confirms the Worker is reachable; actual delivery must still be tested with a due reminder and the PWA fully closed.

## Device timezone

The updated PWA writes each device's IANA timezone and language alongside its existing FCM token. After the updated app is deployed, each signed-in device should open A.U.R.A online with notifications enabled so its device record receives those fields. Devices without a timezone are intentionally skipped rather than receiving reminders at an incorrect local time.

## Scheduling behavior

- Tasks: sent when date and time match the device's local date/time and done is not true.
- Routines: supports daily, weekdays, weekly, and monthly recurrence fields used by the PWA. Monthly recurrence follows the Persian calendar day.
- Each device/event pair gets a Firestore delivery marker before FCM send to prevent repeat sends on subsequent Cron runs.
- The Worker sends data-only FCM messages; the existing Service Worker displays them in the background.
- Invalid/unregistered FCM tokens are disabled on their device document.

## Important

The first deployment requires a valid service-account secret. No secret is included in this repository. After the Worker is deployed and its Cron runs successfully, publish the app changes from this branch. The scheduler is not considered live until a real test reminder arrives with the PWA fully closed.
<!-- Cloudflare build test -->
