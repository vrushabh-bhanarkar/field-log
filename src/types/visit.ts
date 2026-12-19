export const VISIT_OUTCOMES = [
  'Order Placed',
  'Follow-up Needed',
  'Not Interested',
  'Closed',
] as const;

export type VisitOutcome = (typeof VISIT_OUTCOMES)[number];

export type SyncStatus = 'Pending' | 'Syncing' | 'Synced' | 'Failed';

export type NetworkSimulationMode = 'online' | 'offline' | 'flaky';

export interface Visit {
  id: string;
  shopName: string;
  outcome: VisitOutcome;
  note: string;
  createdAt: string;
  syncStatus: SyncStatus;
  retryCount: number;
  lastError: string | null;
}

export interface NewVisitInput {
  shopName: string;
  outcome: VisitOutcome;
  note: string;
}
