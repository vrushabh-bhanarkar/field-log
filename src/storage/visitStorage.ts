import AsyncStorage from '@react-native-async-storage/async-storage';
import { Visit } from '../types/visit';

const VISITS_STORAGE_KEY = 'fieldlog:visits:v1';

// Serializes read-modify-write cycles so concurrent saves and sync updates never clobber each other.
let storageQueue: Promise<unknown> = Promise.resolve();

function runSerialized<T>(operation: () => Promise<T>): Promise<T> {
  const next = storageQueue.then(operation, operation);
  storageQueue = next.catch(() => undefined);
  return next;
}

function isVisitArray(value: unknown): value is Visit[] {
  return Array.isArray(value);
}

async function readRawVisits(): Promise<Visit[]> {
  const raw = await AsyncStorage.getItem(VISITS_STORAGE_KEY);
  if (!raw) {
    return [];
  }

  const parsed: unknown = JSON.parse(raw);
  return isVisitArray(parsed) ? parsed : [];
}

async function writeRawVisits(visits: Visit[]): Promise<void> {
  await AsyncStorage.setItem(VISITS_STORAGE_KEY, JSON.stringify(visits));
}

export async function loadVisits(): Promise<Visit[]> {
  return runSerialized(async () => {
    const visits = await readRawVisits();

    // Recover visits left in "Syncing" if the app was killed mid-request.
    let recovered = false;
    const normalized = visits.map((visit) => {
      if (visit.syncStatus === 'Syncing') {
        recovered = true;
        return { ...visit, syncStatus: 'Pending' as const };
      }
      return visit;
    });

    if (recovered) {
      await writeRawVisits(normalized);
    }

    return normalized;
  });
}

export async function saveVisits(visits: Visit[]): Promise<void> {
  return runSerialized(() => writeRawVisits(visits));
}

export async function prependVisit(visit: Visit): Promise<Visit[]> {
  return runSerialized(async () => {
    const existing = await readRawVisits();
    const next = [visit, ...existing];
    await writeRawVisits(next);
    return next;
  });
}

export async function updateVisitInStorage(
  visitId: string,
  updater: (visit: Visit) => Visit
): Promise<{ updated: Visit | null; visits: Visit[] }> {
  return runSerialized(async () => {
    const existing = await readRawVisits();
    let updated: Visit | null = null;

    const next = existing.map((visit) => {
      if (visit.id !== visitId) {
        return visit;
      }
      updated = updater(visit);
      return updated;
    });

    if (updated) {
      await writeRawVisits(next);
    }

    return { updated, visits: next };
  });
}
