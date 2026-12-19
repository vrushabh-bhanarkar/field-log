import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useVisits } from '../hooks/useVisits';
import { RootStackParamList } from '../types/navigation';
import { VISIT_OUTCOMES, VisitOutcome } from '../types/visit';

type Props = NativeStackScreenProps<RootStackParamList, 'LogVisit'>;

export function LogVisitScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const { addVisit, networkMode } = useVisits();

  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<VisitOutcome>('Order Placed');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    if (shopName.trim().length === 0) {
      setError('Please enter a shop name.');
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await addVisit({ shopName, outcome, note });
      navigation.goBack();
    } catch {
      setError('Could not save visit locally. Please try again.');
      setIsSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {networkMode !== 'online' ? (
          <View style={styles.offlineBanner}>
            <Text style={styles.offlineBannerText}>
              Simulated {networkMode === 'offline' ? 'offline' : 'flaky'} mode is
              on — this visit will save locally right away and queue for sync.
            </Text>
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>
            Shop Name <Text style={styles.required}>*</Text>
          </Text>
          <TextInput
            value={shopName}
            onChangeText={(value) => {
              setShopName(value);
              if (error) {
                setError(null);
              }
            }}
            placeholder="e.g. Cornerstone Grocers"
            placeholderTextColor="#94A3B8"
            style={[styles.input, error && styles.inputError]}
            autoFocus
            returnKeyType="next"
            maxLength={120}
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Outcome</Text>
          <View style={styles.outcomesGrid}>
            {[VISIT_OUTCOMES.slice(0, 2), VISIT_OUTCOMES.slice(2, 4)].map(
              (row, rowIndex) => (
                <View key={rowIndex} style={styles.outcomesRow}>
                  {row.map((option) => {
                    const selected = option === outcome;
                    return (
                      <Pressable
                        key={option}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        onPress={() => setOutcome(option)}
                        style={({ pressed }) => [
                          styles.outcomeOption,
                          selected && styles.outcomeOptionSelected,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.outcomeOptionText,
                            selected && styles.outcomeOptionTextSelected,
                          ]}
                        >
                          {option}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )
            )}
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Note</Text>
          <TextInput
            value={note}
            onChangeText={setNote}
            placeholder="Optional details about stock, pricing, or next step..."
            placeholderTextColor="#94A3B8"
            style={[styles.input, styles.noteInput]}
            multiline
            textAlignVertical="top"
            maxLength={500}
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 14) },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save Visit"
          onPress={() => void handleSave()}
          disabled={isSaving}
          style={({ pressed }) => [
            styles.saveButton,
            isSaving && styles.saveButtonDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.saveButtonText}>
            {isSaving ? 'Saving...' : 'Save Visit'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7F9',
  },
  content: {
    padding: 16,
  },
  offlineBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  offlineBannerText: {
    fontSize: 13,
    lineHeight: 18,
    color: '#991B1B',
    fontWeight: '500',
  },
  fieldGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  required: {
    color: '#DC2626',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: '#0F172A',
  },
  inputError: {
    borderColor: '#DC2626',
  },
  errorText: {
    marginTop: 6,
    fontSize: 13,
    color: '#DC2626',
    fontWeight: '500',
  },
  outcomesGrid: {
    gap: 8,
  },
  outcomesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  outcomeOption: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  outcomeOptionSelected: {
    borderColor: '#0F766E',
    backgroundColor: '#F0FDFA',
  },
  outcomeOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  outcomeOptionTextSelected: {
    color: '#0F766E',
    fontWeight: '700',
  },
  noteInput: {
    minHeight: 110,
    paddingTop: 12,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  saveButton: {
    backgroundColor: '#0F766E',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.65,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
});
