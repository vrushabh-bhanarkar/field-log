import { NetworkSimulationMode, Visit } from '../types/visit';

export const BASE_BACKOFF_MS = 2000;
export const MAX_BACKOFF_MS = 30000;
export const MAX_AUTO_RETRIES = 3;
export const DEFAULT_SYNC_DELAY_MS = 650;
export const DEFAULT_FLAKY_FAILURE_RATE = 0.5;

export interface SimulatedNetworkOptions {
  mode: NetworkSimulationMode;
  delayMs?: number;
  flakyFailureRate?: number;
  random?: () => number;
}

export interface SyncDependencies {
  loadVisits: () => Promise<Visit[]>;
  updateVisit: (
    visitId: string,
    updater: (visit: Visit) => Visit
  ) => Promise<{ updated: Visit | null; visits: Visit[] }>;
  postVisit: (visit: Visit) => Promise<void>;
  onVisitsUpdated?: (visits: Visit[]) => void;
}

export function getBackoffDelayMs(
  retryCount: number,
  baseMs: number = BASE_BACKOFF_MS,
  maxMs: number = MAX_BACKOFF_MS
): number {
  const exponent = Math.max(0, retryCount - 1);
  return Math.min(baseMs * Math.pow(2, exponent), maxMs);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function simulateRemotePost(
  _visit: Visit,
  options: SimulatedNetworkOptions
): Promise<void> {
  const delayMs = options.delayMs ?? DEFAULT_SYNC_DELAY_MS;
  if (delayMs > 0) {
    await delay(delayMs);
  }

  if (options.mode === 'offline') {
    throw new Error('No signal (simulated offline mode).');
  }

  if (options.mode === 'flaky') {
    const failureRate = options.flakyFailureRate ?? DEFAULT_FLAKY_FAILURE_RATE;
    const roll = (options.random ?? Math.random)();
    if (roll < failureRate) {
      throw new Error('Network timeout (simulated flaky signal).');
    }
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'Sync failed due to an unknown error.';
}

export function createSyncService(deps: SyncDependencies) {
  const inFlightIds = new Set<string>();

  async function syncVisit(visitId: string): Promise<Visit | null> {
    if (inFlightIds.has(visitId)) {
      return null;
    }

    inFlightIds.add(visitId);

    try {
      const visits = await deps.loadVisits();
      const target = visits.find((item) => item.id === visitId);
      if (!target || target.syncStatus === 'Synced') {
        return target ?? null;
      }

      const syncingResult = await deps.updateVisit(visitId, (visit) => ({
        ...visit,
        syncStatus: 'Syncing',
      }));

      if (!syncingResult.updated) {
        return null;
      }

      deps.onVisitsUpdated?.(syncingResult.visits);

      try {
        await deps.postVisit(syncingResult.updated);
      } catch (error) {
        const message = getErrorMessage(error);

        const failedResult = await deps.updateVisit(visitId, (visit) => ({
          ...visit,
          syncStatus: 'Failed',
          retryCount: visit.retryCount + 1,
          lastError: message,
        }));

        deps.onVisitsUpdated?.(failedResult.visits);
        return failedResult.updated;
      }

      const syncedResult = await deps.updateVisit(visitId, (visit) => ({
        ...visit,
        syncStatus: 'Synced',
        lastError: null,
      }));

      deps.onVisitsUpdated?.(syncedResult.visits);
      return syncedResult.updated;
    } finally {
      inFlightIds.delete(visitId);
    }
  }

  async function syncPendingVisits(): Promise<Visit[]> {
    const visits = await deps.loadVisits();
    const queue = visits.filter(
      (visit) => visit.syncStatus === 'Pending' || visit.syncStatus === 'Failed'
    );

    for (const visit of queue) {
      await syncVisit(visit.id);
    }

    return deps.loadVisits();
  }

  return {
    syncVisit,
    syncPendingVisits,
  };
}
