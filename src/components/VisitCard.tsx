import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MAX_AUTO_RETRIES } from '../services/syncService';
import { SyncStatus, Visit, VisitOutcome } from '../types/visit';
import { formatVisitTime } from '../utils/date';

interface VisitCardProps {
  visit: Visit;
  onRetry: (visitId: string) => void;
}

const SYNC_STYLES: Record<
  SyncStatus,
  { bg: string; text: string; dot: string }
> = {
  Pending: { bg: '#FEF3C7', text: '#B45309', dot: '#D97706' },
  Syncing: { bg: '#DBEAFE', text: '#1D4ED8', dot: '#2563EB' },
  Synced: { bg: '#DCFCE7', text: '#15803D', dot: '#16A34A' },
  Failed: { bg: '#FEE2E2', text: '#B91C1C', dot: '#DC2626' },
};

const OUTCOME_STYLES: Record<VisitOutcome, { bg: string; text: string }> = {
  'Order Placed': { bg: '#ECFDF5', text: '#047857' },
  'Follow-up Needed': { bg: '#EFF6FF', text: '#1D4ED8' },
  'Not Interested': { bg: '#F1F5F9', text: '#475569' },
  Closed: { bg: '#FEF2F2', text: '#991B1B' },
};

export function VisitCard({ visit, onRetry }: VisitCardProps) {
  const syncStyle = SYNC_STYLES[visit.syncStatus];
  const outcomeStyle = OUTCOME_STYLES[visit.outcome];
  const isFailed = visit.syncStatus === 'Failed';
  const isSyncing = visit.syncStatus === 'Syncing';
  const showAutoRetryHint = isFailed && visit.retryCount <= MAX_AUTO_RETRIES;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.shopName} numberOfLines={1}>
          {visit.shopName}
        </Text>
        <View style={[styles.syncBadge, { backgroundColor: syncStyle.bg }]}>
          {isSyncing ? (
            <ActivityIndicator size="small" color={syncStyle.text} style={styles.spinner} />
          ) : (
            <View style={[styles.dot, { backgroundColor: syncStyle.dot }]} />
          )}
          <Text style={[styles.syncText, { color: syncStyle.text }]}>
            {visit.syncStatus}
          </Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View
          style={[styles.outcomeBadge, { backgroundColor: outcomeStyle.bg }]}
        >
          <Text style={[styles.outcomeText, { color: outcomeStyle.text }]}>
            {visit.outcome}
          </Text>
        </View>
        <Text style={styles.timestamp}>{formatVisitTime(visit.createdAt)}</Text>
      </View>

      {visit.note.length > 0 ? (
        <Text style={styles.note} numberOfLines={2}>
          {visit.note}
        </Text>
      ) : (
        <Text style={styles.noNote}>No note added</Text>
      )}

      {isFailed ? (
        <View style={styles.errorBox}>
          <View style={styles.errorTextContainer}>
            <Text style={styles.errorMessage}>
              {visit.lastError ?? 'Could not sync this visit.'}
            </Text>
            <Text style={styles.retryMeta}>
              Attempts: {visit.retryCount}
              {showAutoRetryHint ? ' · Auto-retrying with backoff' : ' · Auto-retry paused'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Retry sync for ${visit.shopName}`}
            onPress={() => onRetry(visit.id)}
            style={({ pressed }) => [
              styles.retryButton,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.retryButtonText}>Retry Sync</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  shopName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  spinner: {
    transform: [{ scale: 0.65 }],
    marginHorizontal: -4,
  },
  syncText: {
    fontSize: 12,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  outcomeBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  outcomeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timestamp: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  note: {
    marginTop: 9,
    fontSize: 14,
    lineHeight: 20,
    color: '#334155',
  },
  noNote: {
    marginTop: 9,
    fontSize: 13,
    fontStyle: 'italic',
    color: '#94A3B8',
  },
  errorBox: {
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#FEE2E2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  errorTextContainer: {
    flex: 1,
  },
  errorMessage: {
    fontSize: 12,
    color: '#B91C1C',
    fontWeight: '500',
  },
  retryMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  retryButton: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  retryButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
  },
  pressed: {
    opacity: 0.7,
  },
});
