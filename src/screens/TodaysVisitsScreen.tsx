import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VisitCard } from '../components/VisitCard';
import { useVisits } from '../hooks/useVisits';
import { RootStackParamList } from '../types/navigation';

type Props = NativeStackScreenProps<RootStackParamList, 'TodaysVisits'>;

export function TodaysVisitsScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const {
    todaysVisits,
    isLoading,
    isSyncingAll,
    networkMode,
    setNetworkMode,
    toggleSimulatedNetwork,
    retryVisit,
    syncNow,
  } = useVisits();

  const isSimulating = networkMode !== 'online';
  const syncedCount = todaysVisits.filter((v) => v.syncStatus === 'Synced').length;
  const unsyncedCount = todaysVisits.filter(
    (v) => v.syncStatus === 'Pending' || v.syncStatus === 'Failed'
  ).length;
  const failedCount = todaysVisits.filter((v) => v.syncStatus === 'Failed').length;

  return (
    <View style={styles.container}>
      <View style={styles.controlsCard}>
        <View style={styles.switchRow}>
          <View style={styles.switchLabelGroup}>
            <Text style={styles.switchLabel}>
              Simulate Offline / Flaky Network
            </Text>
            <Text
              style={[
                styles.networkHint,
                isSimulating ? styles.networkHintOffline : styles.networkHintOnline,
              ]}
            >
              {networkMode === 'online'
                ? 'Online — visits sync normally'
                : networkMode === 'offline'
                  ? 'Offline — all sync attempts will fail'
                  : 'Flaky — ~50% of sync attempts will fail'}
            </Text>
          </View>
          <Switch
            value={isSimulating}
            onValueChange={toggleSimulatedNetwork}
            trackColor={{ false: '#CBD5E1', true: '#FCA5A5' }}
            thumbColor={isSimulating ? '#DC2626' : '#FFFFFF'}
            accessibilityLabel="Simulate Offline or Flaky Network"
          />
        </View>

        {isSimulating ? (
          <View style={styles.modeRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setNetworkMode('offline')}
              style={[
                styles.modePill,
                networkMode === 'offline' && styles.modePillActive,
              ]}
            >
              <Text
                style={[
                  styles.modePillText,
                  networkMode === 'offline' && styles.modePillTextActive,
                ]}
              >
                Offline (Always Fail)
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setNetworkMode('flaky')}
              style={[
                styles.modePill,
                networkMode === 'flaky' && styles.modePillActive,
              ]}
            >
              <Text
                style={[
                  styles.modePillText,
                  networkMode === 'flaky' && styles.modePillTextActive,
                ]}
              >
                Flaky (50% Fail)
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryTextGroup}>
          <Text style={styles.summaryTitle}>
            {todaysVisits.length} {todaysVisits.length === 1 ? 'visit' : 'visits'} today
          </Text>
          <Text style={styles.summarySubtitle}>
            {syncedCount} synced
            {unsyncedCount > 0 ? ` · ${unsyncedCount} waiting` : ''}
            {failedCount > 0 ? ` (${failedCount} failed)` : ''}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sync Now"
          onPress={() => void syncNow()}
          disabled={unsyncedCount === 0 || isSyncingAll}
          style={({ pressed }) => [
            styles.syncNowButton,
            (unsyncedCount === 0 || isSyncingAll) && styles.syncNowButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          {isSyncingAll ? (
            <ActivityIndicator size="small" color="#0F766E" />
          ) : (
            <Text
              style={[
                styles.syncNowText,
                unsyncedCount === 0 && styles.syncNowTextDisabled,
              ]}
            >
              Sync Now
            </Text>
          )}
        </Pressable>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#0F766E" />
        </View>
      ) : (
        <FlatList
          data={todaysVisits}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <VisitCard
              visit={item}
              onRetry={(id) => {
                void retryVisit(id);
              }}
            />
          )}
          contentContainerStyle={[
            styles.listContent,
            todaysVisits.length === 0 && styles.emptyListContent,
          ]}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No visits logged today</Text>
              <Text style={styles.emptySubtitle}>
                Tap “Log Visit” below to record a shop check-in. Everything saves
                locally first, even with no signal.
              </Text>
            </View>
          }
        />
      )}

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Log Visit"
          onPress={() => navigation.navigate('LogVisit')}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryButtonText}>+ Log Visit</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F9',
  },
  controlsCard: {
    marginHorizontal: 16,
    marginTop: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchLabelGroup: {
    flex: 1,
  },
  switchLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  networkHint: {
    fontSize: 12,
    marginTop: 2,
    fontWeight: '500',
  },
  networkHintOnline: {
    color: '#15803D',
  },
  networkHintOffline: {
    color: '#B91C1C',
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  modePill: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    paddingVertical: 7,
    alignItems: 'center',
  },
  modePillActive: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  modePillTextActive: {
    color: '#B91C1C',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 10,
  },
  summaryTextGroup: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  summarySubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  syncNowButton: {
    minWidth: 92,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#0F766E',
    backgroundColor: '#F0FDFA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncNowButtonDisabled: {
    borderColor: '#CBD5E1',
    backgroundColor: '#F1F5F9',
  },
  syncNowText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
  },
  syncNowTextDisabled: {
    color: '#94A3B8',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingBottom: 32,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: '#64748B',
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  primaryButton: {
    backgroundColor: '#0F766E',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
