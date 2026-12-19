import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Modal, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ThemeMode, useThemeMode, useAppTheme } from '../../theme';
import { useSwipeBack } from '../../hooks/useSwipeBack';
import SegmentedControl from '../../ui/SegmentedControl';
import { useCurrenciesContext } from '../../contexts/CurrenciesContext';
import { updateUserProfile, getUserProfile } from '../../services/userService';
import { User } from 'firebase/auth';

type Props = {
  onClose: () => void;
  user?: User | null;
};

export default function SettingsScreen({ onClose, user }: Props) {
  const theme = useAppTheme();
  const swipeBack = useSwipeBack(onClose);
  const { themeMode, setThemeMode } = useThemeMode();
  const { allCurrencies, isReady: currenciesReady } = useCurrenciesContext();
  const [preferredCurrency, setPreferredCurrency] = useState<string>('INR');
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    getUserProfile(user.uid).then(p => {
      setPreferredCurrency(p?.preferredCurrency || 'INR');
    }).catch(() => {});
  }, [user?.uid]);

  const handleCurrencyChange = async (code: string) => {
    if (!user?.uid) return;
    setPreferredCurrency(code);
    setShowCurrencyMenu(false);
    try {
      await updateUserProfile(user.uid, { preferredCurrency: code });
    } catch (e) {
      console.error('Failed to update preferred currency:', e);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]} {...swipeBack}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.bg }}>
        <View style={styles.header}>
          <Pressable style={[styles.headerBtn, { backgroundColor: theme.cardAlt }]} onPress={onClose} hitSlop={4}>
            <MaterialCommunityIcons name="chevron-left" size={22} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Settings</Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Appearance card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>APPEARANCE</Text>
          <Text style={[styles.helperText, { color: theme.textSec }]}>
            Choose how Dividez follows your device theme.
          </Text>
          <SegmentedControl
            value={themeMode}
            onValueChange={(v) => setThemeMode(v as ThemeMode)}
            buttons={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'system', label: 'System' },
            ]}
            style={{ marginTop: 4 }}
          />
          {/* Theme swatches — label below each box */}
          <View style={[styles.swatchRow, { backgroundColor: theme.cardAlt }]}>
            {[
              { color: theme.surface, label: 'Surface', bordered: true },
              { color: theme.primary, label: 'Primary', bordered: false },
              { color: theme.successText, label: 'Owed', bordered: false },
              { color: theme.errorText, label: 'Owe', bordered: false },
            ].map((s) => (
              <View key={s.label} style={styles.swatchItem}>
                <View style={[
                  styles.swatchBox,
                  { backgroundColor: s.color },
                  s.bordered && { borderWidth: 1, borderColor: theme.border },
                ]} />
                <Text style={[styles.swatchLabel, { color: theme.textMuted }]}>{s.label}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Currency Preference card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>CURRENCY</Text>
          <Pressable
            style={[styles.currencyRow, { backgroundColor: theme.cardAlt }]}
            onPress={() => setShowCurrencyMenu(true)}
          >
            <View>
              <Text style={[styles.currencyLabel, { color: theme.textMuted }]}>Preferred Currency</Text>
              <Text style={[styles.currencyCode, { color: theme.text }]}>{preferredCurrency}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={22} color={theme.textSec} />
          </Pressable>
        </View>

        <Text style={[styles.version, { color: theme.textMuted }]}>
          Dividez · build 2026.05
        </Text>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Currency picker modal */}
      <Modal
        visible={showCurrencyMenu}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencyMenu(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setShowCurrencyMenu(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => {}}
          >
            <View style={styles.sheetHandleWrap}>
              <View style={[styles.sheetHandle, { backgroundColor: theme.borderStrong }]} />
            </View>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Preferred Currency</Text>
            <ScrollView showsVerticalScrollIndicator style={styles.sheetScroll}>
              {!currenciesReady ? (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={theme.primary} />
                </View>
              ) : allCurrencies.length === 0 ? (
                <Text style={[styles.sheetItemText, { color: theme.textSec, padding: 20 }]}>No currencies available</Text>
              ) : (
                allCurrencies.map((opt) => (
                  <Pressable
                    key={opt.code}
                    onPress={() => handleCurrencyChange(opt.code)}
                    style={({ pressed }) => [
                      styles.sheetItem,
                      { borderBottomColor: theme.divider },
                      pressed && { backgroundColor: theme.cardAlt },
                    ]}
                  >
                    <View style={[styles.symbolBox, { backgroundColor: theme.cardAlt }]}>
                      <Text style={[styles.symbolText, { color: theme.text }]}>{opt.symbol}</Text>
                    </View>
                    <View style={styles.sheetItemInfo}>
                      <Text style={[styles.sheetItemLabel, { color: theme.text }]}>{opt.label}</Text>
                      <Text style={[styles.sheetItemCode, { color: theme.textSec }]}>{opt.code}</Text>
                    </View>
                    {opt.code === preferredCurrency && (
                      <MaterialCommunityIcons name="check" size={18} color={theme.primary} />
                    )}
                  </Pressable>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 14, paddingTop: 12, paddingBottom: 10,
  },
  headerBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  scroll: { padding: 16, gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  sectionLabel: {
    fontSize: 11, fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.7, textTransform: 'uppercase', marginBottom: 8,
  },
  helperText: { fontSize: 13, fontFamily: 'Inter_400Regular', lineHeight: 18, marginBottom: 12 },
  swatchRow: {
    flexDirection: 'row', gap: 8, borderRadius: 12, padding: 10, marginTop: 14,
  },
  swatchItem: { flex: 1, alignItems: 'center', gap: 5 },
  swatchBox: { width: '100%', height: 48, borderRadius: 10 },
  swatchLabel: { fontSize: 10, fontFamily: 'Inter_500Medium' },
  currencyRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: 12, paddingHorizontal: 12, borderRadius: 10, marginTop: 8,
  },
  currencyLabel: { fontSize: 12, fontFamily: 'Inter_500Medium', marginBottom: 2 },
  currencyCode: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  overlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderRadius: 20, borderWidth: 1, maxHeight: '80%',
  },
  sheetHandleWrap: { alignItems: 'center', paddingTop: 8, paddingBottom: 6 },
  sheetHandle: { width: 36, height: 4, borderRadius: 2 },
  sheetTitle: {
    fontSize: 17, fontFamily: 'Inter_600SemiBold', textAlign: 'center',
    paddingHorizontal: 16, paddingBottom: 12,
  },
  sheetScroll: { paddingHorizontal: 0 },
  sheetItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 12, paddingHorizontal: 16, borderBottomWidth: 1,
  },
  sheetItemInfo: { flex: 1 },
  sheetItemLabel: { fontSize: 14, fontFamily: 'Inter_500Medium', marginBottom: 2 },
  sheetItemCode: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  sheetItemText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  symbolBox: {
    width: 36, height: 36, borderRadius: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  symbolText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  version: {
    textAlign: 'center', fontSize: 11, fontFamily: 'Inter_400Regular', letterSpacing: 0.2,
  },
});
