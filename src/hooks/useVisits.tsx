import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  createSyncService,
  getBackoffDelayMs,
  MAX_AUTO_RETRIES,
  simulateRemotePost,
} from '../services/syncService';
import {
  loadVisits,
  prependVisit,
  updateVisitInStorage,
} from '../storage/visitStorage';
import {
  NetworkSimulationMode,
  NewVisitInput,
  Visit,
} from '../types/visit';
import { createVisitId, isToday } from '../utils/date';

interface VisitsContextValue {
  todaysVisits: Visit[];
  isLoading: boolean;
  isSyncingAll: boolean;
  networkMode: NetworkSimulationMode;
  setNetworkMode: (mode: NetworkSimulationMode) => void;
  toggleSimulatedNetwork: (enabled: boolean) => void;
  addVisit: (input: NewVisitInput) => Promise<Visit>;
  retryVisit: (visitId: string) => Promise<void>;
  syncNow: () => Promise<void>;
}

const VisitsContext = createContext<VisitsContextValue | null>(null);

export function VisitsProvider({ children }: { children: React.ReactNode }) {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [networkMode, setNetworkModeState] =
    useState<NetworkSimulationMode>('online');

  const networkModeRef = useRef<NetworkSimulationMode>('online');
  const retryTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const isMountedRef = useRef(true);

  const safeSetVisits = useCallback((next: Visit[]) => {
    if (isMountedRef.current) {
      setVisits(next);
    }
  }, []);

  const clearRetryTimer = useCallback((visitId: string) => {
    const existing = retryTimersRef.current.get(visitId);
    if (existing) {
      clearTimeout(existing);
      retryTimersRef.current.delete(visitId);
    }
  }, []);

  const clearAllRetryTimers = useCallback(() => {
    retryTimersRef.current.forEach((timer) => clearTimeout(timer));
    retryTimersRef.current.clear();
  }, []);

  const syncServiceRef = useRef(
    createSyncService({
      loadVisits,
      updateVisit: updateVisitInStorage,
      postVisit: (visit) =>
        simulateRemotePost(visit, { mode: networkModeRef.current }),
      onVisitsUpdated: (next) => safeSetVisits(next),
    })
  );

  const scheduleAutoRetryRef = useRef<(visit: Visit) => void>(() => undefined);

  const attemptSyncVisit = useCallback(
    async (visitId: string) => {
      clearRetryTimer(visitId);
      const result = await syncServiceRef.current.syncVisit(visitId);

      if (result?.syncStatus === 'Failed') {
        scheduleAutoRetryRef.current(result);
      }
    },
    [clearRetryTimer]
  );

  const scheduleAutoRetry = useCallback(
    (visit: Visit) => {
      if (visit.syncStatus !== 'Failed' || visit.retryCount > MAX_AUTO_RETRIES) {
        return;
      }

      clearRetryTimer(visit.id);
      const delayMs = getBackoffDelayMs(visit.retryCount);

      const timer = setTimeout(() => {
        retryTimersRef.current.delete(visit.id);
        void attemptSyncVisit(visit.id);
      }, delayMs);

      retryTimersRef.current.set(visit.id, timer);
    },
    [attemptSyncVisit, clearRetryTimer]
  );

  useEffect(() => {
    scheduleAutoRetryRef.current = scheduleAutoRetry;
  }, [scheduleAutoRetry]);

  const setNetworkMode = useCallback((mode: NetworkSimulationMode) => {
    networkModeRef.current = mode;
    setNetworkModeState(mode);
  }, []);

  const toggleSimulatedNetwork = useCallback(
    (enabled: boolean) => {
      setNetworkMode(enabled ? 'offline' : 'online');
    },
    [setNetworkMode]
  );

  const syncNow = useCallback(async () => {
    clearAllRetryTimers();
    setIsSyncingAll(true);

    try {
      const updatedVisits = await syncServiceRef.current.syncPendingVisits();
      safeSetVisits(updatedVisits);

      updatedVisits.forEach((visit) => {
        if (visit.syncStatus === 'Failed') {
          scheduleAutoRetry(visit);
        }
      });
    } finally {
      if (isMountedRef.current) {
        setIsSyncingAll(false);
      }
    }
  }, [clearAllRetryTimers, safeSetVisits, scheduleAutoRetry]);

  const addVisit = useCallback(
    async (input: NewVisitInput): Promise<Visit> => {
      const newVisit: Visit = {
        id: createVisitId(),
        shopName: input.shopName.trim(),
        outcome: input.outcome,
        note: input.note.trim(),
        createdAt: new Date().toISOString(),
        syncStatus: 'Pending',
        retryCount: 0,
        lastError: null,
      };

      const persisted = await prependVisit(newVisit);
      safeSetVisits(persisted);

      // Fire-and-forget so saving offline feels instantaneous.
      void attemptSyncVisit(newVisit.id);
      return newVisit;
    },
    [attemptSyncVisit, safeSetVisits]
  );

  const retryVisit = useCallback(
    async (visitId: string) => {
      await attemptSyncVisit(visitId);
    },
    [attemptSyncVisit]
  );

  useEffect(() => {
    isMountedRef.current = true;

    async function hydrate() {
      const stored = await loadVisits();
      if (!isMountedRef.current) {
        return;
      }

      setVisits(stored);
      setIsLoading(false);

      const hasPending = stored.some((visit) => visit.syncStatus === 'Pending');
      if (hasPending) {
        void syncNow();
      }
    }

    void hydrate();

    return () => {
      isMountedRef.current = false;
      clearAllRetryTimers();
    };
  }, [clearAllRetryTimers, syncNow]);

  const todaysVisits = useMemo(
    () => visits.filter((visit) => isToday(visit.createdAt)),
    [visits]
  );

  const value = useMemo<VisitsContextValue>(
    () => ({
      todaysVisits,
      isLoading,
      isSyncingAll,
      networkMode,
      setNetworkMode,
      toggleSimulatedNetwork,
      addVisit,
      retryVisit,
      syncNow,
    }),
    [
      todaysVisits,
      isLoading,
      isSyncingAll,
      networkMode,
      setNetworkMode,
      toggleSimulatedNetwork,
      addVisit,
      retryVisit,
      syncNow,
    ]
  );

  return (
    <VisitsContext.Provider value={value}>{children}</VisitsContext.Provider>
  );
}

export function useVisits(): VisitsContextValue {
  const context = useContext(VisitsContext);
  if (!context) {
    throw new Error('useVisits must be used within a VisitsProvider');
  }
  return context;
}
