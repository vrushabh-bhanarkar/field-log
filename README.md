# FieldLog

A minimal, offline-first React Native (Expo + TypeScript) app for field reps to log shop visits even when there is no signal.

## Run

```bash
npm install && npx expo start
```

Open it on an iOS simulator, Android emulator, or Expo Go by following the terminal prompt.

## Tests & Typecheck

```bash
npm test
npm run typecheck
```

## Architecture

- **Screens (`src/screens/`)**
  - `TodaysVisitsScreen`: Shows today's logged visits with outcome badge, note preview, timestamp, sync status pill (`Pending`, `Syncing`, `Synced`, `Failed`), the **Simulate Offline / Flaky Network** toggle (with optional `Offline` vs `Flaky` mode pills), a **Sync Now** button, and per-item **Retry Sync** buttons on failed visits.
  - `LogVisitScreen`: Form for `Shop Name` (required), `Outcome` (`Order Placed`, `Follow-up Needed`, `Not Interested`, `Closed`), and optional `Note`. Saves immediately to local storage and returns to Today's Visits without waiting for the network.
- **Local Persistence (`src/storage/visitStorage.ts`)**
  - Stores visits as JSON in `AsyncStorage` (`fieldlog:visits:v1`) using the model:
    `{ id, shopName, outcome, note, createdAt, syncStatus, retryCount, lastError }`.
  - Serializes read-modify-write updates so concurrent saves and sync completions cannot overwrite each other.
  - Resets any visits stuck in `Syncing` back to `Pending` on app restart.
- **Sync Engine & Retry (`src/services/syncService.ts` + `src/hooks/useVisits.tsx`)**
  - Posts visits to a stubbed async endpoint with controllable offline or flaky failure modes.
  - Prevents duplicate in-flight requests per visit ID.
  - Transitions visits `Pending -> Syncing -> Synced` on success, or `Pending -> Syncing -> Failed` with incremented `retryCount` and `lastError` on failure.
  - Retries failed visits with exponential backoff (`2s`, `4s`, `8s`, up to 3 automatic retries), plus manual **Retry Sync** / **Sync Now** triggers at any time.

## What I Would Change Next

- **SQLite + outbox queue table:** Replace `AsyncStorage` with `expo-sqlite` so queries, pagination across dates, and transactional outbox updates scale beyond a small JSON array.
- **Automatic connectivity detection:** Wire up `@react-native-community/netinfo` to trigger `syncPendingVisits()` as soon as real signal returns.
- **Shop-front photo uploads:** Capture compressed local photos and upload them in a separate resumable media queue.
- **Production API & idempotency:** Add authentication, server-assigned conflict handling, and idempotency keys (`visit.id`) so retries never create duplicate records on the backend.
