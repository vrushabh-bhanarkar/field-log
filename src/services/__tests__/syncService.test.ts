import { Visit } from '../../types/visit';
import { createSyncService, getBackoffDelayMs } from '../syncService';

function createMemoryStore(initialVisits: Visit[]) {
  let store = initialVisits.map((visit) => ({ ...visit }));

  return {
    getAll: () => store,
    loadVisits: async () => store.map((visit) => ({ ...visit })),
    updateVisit: async (visitId: string, updater: (visit: Visit) => Visit) => {
      let updated: Visit | null = null;
      store = store.map((visit) => {
        if (visit.id !== visitId) {
          return visit;
        }
        updated = updater(visit);
        return updated;
      });

      return { updated, visits: store.map((visit) => ({ ...visit })) };
    },
  };
}

function makeVisit(overrides: Partial<Visit> = {}): Visit {
  return {
    id: 'visit_1',
    shopName: 'Cornerstone Grocers',
    outcome: 'Order Placed',
    note: 'Restocked coffee beans',
    createdAt: new Date().toISOString(),
    syncStatus: 'Pending',
    retryCount: 0,
    lastError: null,
    ...overrides,
  };
}

describe('syncService', () => {
  it('transitions a Pending visit through Syncing to Synced on success', async () => {
    const store = createMemoryStore([makeVisit()]);
    const observedStatuses: string[] = [];

    const service = createSyncService({
      loadVisits: store.loadVisits,
      updateVisit: store.updateVisit,
      postVisit: async () => undefined,
      onVisitsUpdated: (visits) => {
        observedStatuses.push(visits[0].syncStatus);
      },
    });

    const result = await service.syncVisit('visit_1');

    expect(observedStatuses).toEqual(['Syncing', 'Synced']);
    expect(result?.syncStatus).toBe('Synced');
    expect(result?.retryCount).toBe(0);
    expect(result?.lastError).toBeNull();
  });

  it('transitions a Pending visit to Failed and increments retryCount on error', async () => {
    const store = createMemoryStore([makeVisit()]);

    const service = createSyncService({
      loadVisits: store.loadVisits,
      updateVisit: store.updateVisit,
      postVisit: async () => {
        throw new Error('No signal (simulated offline mode).');
      },
    });

    const result = await service.syncVisit('visit_1');

    expect(result?.syncStatus).toBe('Failed');
    expect(result?.retryCount).toBe(1);
    expect(result?.lastError).toBe('No signal (simulated offline mode).');
    expect(getBackoffDelayMs(result?.retryCount ?? 1)).toBe(2000);
  });

  it('recovers a previously Failed visit when retried online', async () => {
    const store = createMemoryStore([
      makeVisit({
        syncStatus: 'Failed',
        retryCount: 2,
        lastError: 'Network timeout (simulated flaky signal).',
      }),
    ]);

    const service = createSyncService({
      loadVisits: store.loadVisits,
      updateVisit: store.updateVisit,
      postVisit: async () => undefined,
    });

    const [updated] = await service.syncPendingVisits();

    expect(updated.syncStatus).toBe('Synced');
    expect(updated.retryCount).toBe(2);
    expect(updated.lastError).toBeNull();
  });
});
