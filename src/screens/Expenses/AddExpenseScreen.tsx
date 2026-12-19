// expo install @react-native-community/datetimepicker
import React, { useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, View, Text, TextInput, Pressable, Modal, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import PrimaryButton from '../../ui/PrimaryButton';
import { Avatar } from '../../ui/Avatar';
import { User } from 'firebase/auth';
import { SplitType } from '../../types/expense';
import { UserProfile } from '../../types/user';
import { Group } from '../../types/group';
import { createExpense, updateExpense } from '../../services/expenseService';
import { updateGroupDetails } from '../../services/groupService';
import { calculateSplits } from '../../utils/splitCalculator';
import ParticipantsPicker from '../../components/ParticipantsPicker';
import SplitEditor from '../../components/SplitEditor';
import MemberPickerModal from '../../components/MemberPickerModal';
import { toDate, formatDateInput } from '../../utils/date';
import DateField from '../../ui/DateField';
import { convertToBase, getDateKeyForExpense } from '../../services/fxService';
import { getCurrencySymbolSync } from '../../services/currenciesService';
import { useCurrenciesContext } from '../../contexts/CurrenciesContext';
import { useAppTheme } from '../../theme';
import { formatAmountDisplay, sanitizeAmountInput } from '../../utils/money';
import { useSwipeBack } from '../../hooks/useSwipeBack';
import { EXPENSE_CATEGORIES, DEFAULT_CATEGORY_ID, getCategoryInfo, getExpenseCategory } from '../../utils/expenseIcon';

type Props = {
  groupId: string;
  groupBaseCurrency: string;
  group: Group;
  members: UserProfile[];
  currentUser: User;
  onBack: () => void;
  expense?: any;
};

export default function AddExpenseScreen({
  groupId,
  groupBaseCurrency,
  group,
  members,
  currentUser,
  onBack,
  expense,
}: Props) {
  const theme = useAppTheme();
  const { allCurrencies, isReady: currenciesReady } = useCurrenciesContext();
  const [description, setDescription] = useState(expense?.description || '');
  const [amount, setAmount] = useState(expense?.amount?.toString() || '');
  const [currency, setCurrency] = useState(
    expense?.originalCurrency || expense?.currency || groupBaseCurrency,
  );
  const [paidBy, setPaidBy] = useState(expense?.paidBy || currentUser.uid);
  const [expenseDate, setExpenseDate] = useState<Date>(
    toDate(expense?.expenseDate || expense?.createdAt) || new Date(),
  );
  const [splitType, setSplitType] = useState<SplitType>(expense?.splitType || 'EQUAL');
  const [participants, setParticipants] = useState<string[]>(
    expense?.participants || members.map((m) => m.id),
  );
  const [values, setValues] = useState<Record<string, number>>(
    expense?.participants?.reduce((acc: Record<string, number>, id: string) => {
      const split = expense?.splits?.[id];
      if (splitType === 'AMOUNT') acc[id] = split?.owed || 0;
      if (splitType === 'PERCENT') acc[id] = split?.percent || 0;
      if (splitType === 'SHARES') acc[id] = split?.shares || 1;
      return acc;
    }, {}) || {},
  );
  const [showPaidBy, setShowPaidBy] = useState(false);
  const [showCurrencyMenu, setShowCurrencyMenu] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Category: saved value when editing; otherwise guessed from the description until the user picks one.
  const [categoryId, setCategoryId] = useState<string>(
    () => expense?.categoryId ?? getExpenseCategory(description)?.id ?? DEFAULT_CATEGORY_ID,
  );
  const [categoryTouched, setCategoryTouched] = useState<boolean>(Boolean(expense?.categoryId));
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');

  useEffect(() => {
    if (categoryTouched) return;
    setCategoryId(getExpenseCategory(description)?.id ?? DEFAULT_CATEGORY_ID);
  }, [description, categoryTouched]);

  useEffect(() => {
    const next: Record<string, number> = {};
    participants.forEach((id) => {
      next[id] = splitType === 'SHARES' ? 1 : splitType === 'EQUAL' ? 0 : values[id] || 0;
    });
    setValues(next);
  }, [participants, splitType]);

  const splits = useMemo(
    () => calculateSplits({ total: Number(amount) || 0, splitType, participants, values }),
    [amount, splitType, participants, values],
  );

  const splitTotal = useMemo(
    () => participants.reduce((acc, id) => acc + (splits[id]?.owed || 0), 0),
    [participants, splits],
  );

  const percentTotal = useMemo(
    () =>
      splitType === 'PERCENT'
        ? participants.reduce((acc, id) => acc + (Number(values[id]) || 0), 0)
        : 0,
    [participants, values, splitType],
  );

  const multiCurrencyEnabled = group.multiCurrencyEnabled ?? true;

  useEffect(() => {
    if (!multiCurrencyEnabled && currency !== groupBaseCurrency) {
      setCurrency(groupBaseCurrency);
    }
  }, [multiCurrencyEnabled, currency, groupBaseCurrency]);

  const selectedCurrency = useMemo(
    () => allCurrencies.find(c => c.code === currency) || allCurrencies[0] || { code: 'INR', label: 'Indian Rupee', symbol: '₹' },
    [currency, allCurrencies],
  );

  const valid =
    description.trim() &&
    Number(amount) > 0 &&
    participants.length > 0 &&
    (splitType !== 'PERCENT' || Math.round(percentTotal) === 100) &&
    (splitType !== 'AMOUNT' ||
      Math.round(splitTotal * 100) === Math.round(Number(amount) * 100));

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true); setError('');
    try {
      const numericAmount = Number(amount);
      const expenseCurrency = multiCurrencyEnabled ? currency : groupBaseCurrency;
      const dateKey = getDateKeyForExpense(expenseDate);
      const { amountInBase, rateToBase, fx } = await convertToBase({
        amount: numericAmount,
        fromCurrency: expenseCurrency,
        groupBaseCurrency,
        dateKey,
      });
      const valuesBase =
        splitType === 'AMOUNT'
          ? participants.reduce<Record<string, number>>((acc, id) => {
              acc[id] = (Number(values[id]) || 0) * rateToBase;
              return acc;
            }, {})
          : values;
      const splitsInBase = calculateSplits({
        total: amountInBase,
        splitType,
        participants,
        values: valuesBase,
      });
      const payload = {
        groupId,
        description: description.trim(),
        amount: numericAmount,
        currency: expenseCurrency,
        originalAmount: numericAmount,
        originalCurrency: expenseCurrency,
        baseCurrency: groupBaseCurrency,
        amountInBase,
        splitsInBase,
        fx,
        paidBy,
        splitType,
        participants,
        splits,
        createdBy: currentUser.uid,
        expenseDate,
        categoryId,
      };
      if (expense) {
        await updateExpense(groupId, expense.id, payload as any);
      } else {
        await createExpense(groupId, payload as any);
      }
      if (multiCurrencyEnabled && !group.supportedCurrencies?.includes(expenseCurrency)) {
        const nextCurrencies = Array.from(
          new Set([groupBaseCurrency, ...(group.supportedCurrencies || []), expenseCurrency]),
        );
        await updateGroupDetails(groupId, { supportedCurrencies: nextCurrencies });
      }
      onBack();
    } catch (e: any) {
      setError(e?.message || 'Could not save expense');
    } finally {
      setSaving(false);
    }
  };

  const memberProfiles = members.reduce<Record<string, UserProfile>>((acc, m) => {
    acc[m.id] = m;
    return acc;
  }, {});
  const paidByProfile = memberProfiles[paidBy];
  const paidByName = paidByProfile?.displayName || paidByProfile?.email || 'Select';

  // Auto-detect: drop the user's pick and use the keyword guess from the description.
  const useAutoCategory = () => {
    setCategoryTouched(false);
    setCategoryId(getExpenseCategory(description)?.id ?? DEFAULT_CATEGORY_ID);
  };

  const categoryInfo = getCategoryInfo(categoryId);
  const categorySearchQuery = categorySearch.trim().toLowerCase();
  const filteredCategories = EXPENSE_CATEGORIES.filter(
    (c) => !categorySearchQuery || c.label.toLowerCase().includes(categorySearchQuery),
  );

  const currencySymbol = getCurrencySymbolSync(currency);
  const swipeBack = useSwipeBack(onBack);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]} {...swipeBack}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.bg }}>
        <View style={styles.header}>
          <Pressable style={[styles.headerBtn, { backgroundColor: theme.cardAlt }]} onPress={onBack} hitSlop={4}>
            <MaterialCommunityIcons name="chevron-left" size={22} color={theme.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: theme.text }]}>
            {expense ? 'Edit expense' : 'Add expense'}
          </Text>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Amount hero card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>AMOUNT</Text>
          <View style={styles.amountRow}>
            <Text style={[styles.currencySymbol, { color: theme.textSec }]}>{currencySymbol}</Text>
            <TextInput
              keyboardType="decimal-pad"
              inputMode="decimal"
              value={formatAmountDisplay(amount)}
              onChangeText={(text) => setAmount(sanitizeAmountInput(text))}
              style={[styles.amountInput, { color: theme.text }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]}
              placeholderTextColor={theme.placeholder}
              placeholder="0.00"
            />
          </View>
          <View style={styles.amountMeta}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: theme.textSec }]}>Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                style={[styles.descInput, { color: theme.text, borderColor: theme.border }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]}
                placeholderTextColor={theme.placeholder}
                placeholder="What was it for?"
              />
            </View>
          </View>
          {multiCurrencyEnabled && (
            <Pressable
              onPress={() => setShowCurrencyMenu(true)}
              style={[styles.rowBtn, { borderColor: theme.border, backgroundColor: theme.surface }]}
            >
              <MaterialCommunityIcons name="currency-usd" size={16} color={theme.textMuted} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.rowBtnLabel, { color: theme.textMuted }]}>Currency</Text>
                <Text style={[styles.rowBtnValue, { color: theme.text }]}>{currency}</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={16} color={theme.textMuted} />
            </Pressable>
          )}
          <View style={{ marginTop: 10 }}>
            <DateField label="Date" value={expenseDate} onChange={setExpenseDate} format={formatDateInput} />
          </View>
          <Pressable
            onPress={() => setShowCategoryMenu(true)}
            style={[styles.rowBtn, { borderColor: theme.border, backgroundColor: theme.surface }]}
          >
            <MaterialCommunityIcons name={categoryInfo.icon as any} size={16} color={theme.textMuted} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowBtnLabel, { color: theme.textMuted }]}>Category (optional)</Text>
              <Text style={[styles.rowBtnValue, { color: theme.text }]}>
                {categoryInfo.label}{categoryTouched ? '' : ' (auto-detected)'}
              </Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={16} color={theme.textMuted} />
          </Pressable>
        </View>

        {/* Paid by card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>PAID BY</Text>
          <Pressable
            onPress={() => setShowPaidBy(true)}
            style={[styles.paidByRow, { backgroundColor: theme.cardAlt, borderRadius: 12 }]}
          >
            <Avatar id={paidBy} name={paidByName} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.paidByName, { color: theme.text }]}>{paidByName}</Text>
              <Text style={[styles.paidByHint, { color: theme.textSec }]}>Tap to change</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={18} color={theme.textMuted} />
          </Pressable>
        </View>

        {/* Participants card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>PARTICIPANTS</Text>
          <ParticipantsPicker
            participants={participants}
            members={members}
            onToggle={(id) =>
              setParticipants((prev) =>
                prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id],
              )
            }
            onSelectAll={() => setParticipants(members.map((m) => m.id))}
          />
        </View>

        {/* Split method card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <SplitEditor
            total={Number(amount) || 0}
            splitType={splitType}
            participants={participants}
            members={members}
            values={values}
            onChangeValues={setValues}
            onChangeSplitType={setSplitType}
          />
        </View>

        {error ? (
          <Text style={[styles.errorText, { color: theme.errorText }]}>{error}</Text>
        ) : null}

        <View style={{ height: 88 }} />
      </ScrollView>

      {/* Pinned save button */}
      <View style={[styles.bottomBar, { backgroundColor: theme.bg }]}>
        <PrimaryButton
          onPress={handleSave}
          disabled={!valid || saving}
          loading={saving}
          full
          size="lg"
        >
          Save expense
        </PrimaryButton>
      </View>

      <MemberPickerModal
        visible={showPaidBy}
        onDismiss={() => setShowPaidBy(false)}
        members={members}
        selectedId={paidBy}
        onSelect={setPaidBy}
      />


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
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Currency</Text>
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
                    onPress={() => { setCurrency(opt.code); setShowCurrencyMenu(false); }}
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
                    {opt.code === currency && (
                      <MaterialCommunityIcons name="check" size={18} color={theme.primary} />
                    )}
                  </Pressable>
                ))
              )}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showCategoryMenu}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryMenu(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setShowCategoryMenu(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}
            onPress={() => {}}
          >
            <View style={styles.sheetHandleWrap}>
              <View style={[styles.sheetHandle, { backgroundColor: theme.borderStrong }]} />
            </View>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>Category</Text>
            <View style={styles.searchWrap}>
              <TextInput
                value={categorySearch}
                onChangeText={setCategorySearch}
                placeholder="Search categories"
                placeholderTextColor={theme.placeholder}
                style={[
                  styles.searchInput,
                  { color: theme.text, borderColor: theme.border },
                  Platform.OS === 'web' && ({ outlineStyle: 'none' } as any),
                ]}
              />
            </View>
            <ScrollView
              showsVerticalScrollIndicator
              style={styles.sheetScroll}
              keyboardShouldPersistTaps="handled"
            >
              {!categorySearchQuery && (
                <Pressable
                  onPress={() => {
                    useAutoCategory();
                    setShowCategoryMenu(false);
                    setCategorySearch('');
                  }}
                  style={({ pressed }) => [
                    styles.sheetItem,
                    { borderBottomColor: theme.divider },
                    pressed && { backgroundColor: theme.cardAlt },
                  ]}
                >
                  <View style={[styles.symbolBox, { backgroundColor: theme.primarySoft }]}>
                    <MaterialCommunityIcons name="auto-fix" size={18} color={theme.primary} />
                  </View>
                  <View style={styles.sheetItemInfo}>
                    <Text style={[styles.sheetItemLabel, { color: theme.text }]}>Auto-detect from description</Text>
                    <Text style={[styles.sheetItemCode, { color: theme.textSec }]}>Picked from keywords when you save</Text>
                  </View>
                  {!categoryTouched && (
                    <MaterialCommunityIcons name="check" size={18} color={theme.primary} />
                  )}
                </Pressable>
              )}
              {filteredCategories.map((opt) => (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    setCategoryId(opt.id);
                    setCategoryTouched(true);
                    setShowCategoryMenu(false);
                    setCategorySearch('');
                  }}
                  style={({ pressed }) => [
                    styles.sheetItem,
                    { borderBottomColor: theme.divider },
                    pressed && { backgroundColor: theme.cardAlt },
                  ]}
                >
                  <View style={[styles.symbolBox, { backgroundColor: theme.cardAlt }]}>
                    <MaterialCommunityIcons name={opt.icon as any} size={18} color={theme.text} />
                  </View>
                  <View style={styles.sheetItemInfo}>
                    <Text style={[styles.sheetItemLabel, { color: theme.text }]}>{opt.label}</Text>
                  </View>
                  {opt.id === categoryId && (
                    <MaterialCommunityIcons name="check" size={18} color={theme.primary} />
                  )}
                </Pressable>
              ))}
              {filteredCategories.length === 0 && (
                <Text style={[styles.sheetItemText, { color: theme.textSec, padding: 20 }]}>No matching categories</Text>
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
  scroll: { padding: 16, gap: 12, paddingBottom: 24 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  sectionLabel: {
    fontSize: 11, fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.7, textTransform: 'uppercase', marginBottom: 10,
  },
  amountRow: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center',
    gap: 6, marginBottom: 16,
  },
  currencySymbol: {
    fontSize: 24, fontFamily: 'Inter_500Medium', letterSpacing: -0.5,
  },
  amountInput: {
    fontSize: 44, fontFamily: 'Inter_700Bold', letterSpacing: -1.5,
    textAlign: 'center', minWidth: 120,
  },
  amountMeta: { gap: 12, marginBottom: 12 },
  fieldLabel: { fontSize: 12, fontFamily: 'Inter_500Medium', marginBottom: 4 },
  descInput: {
    fontSize: 16, fontFamily: 'Inter_400Regular',
    borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10, minHeight: 44,
  },
  rowBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, height: 48, marginTop: 10,
  },
  rowBtnLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', letterSpacing: 0.2 },
  rowBtnValue: { fontSize: 14, fontFamily: 'Inter_500Medium', marginTop: 1 },
  paidByRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 10, marginTop: 8,
  },
  paidByName: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  paidByHint: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  errorText: {
    fontSize: 13, fontFamily: 'Inter_400Regular',
    textAlign: 'center',
  },
  bottomBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: 16, paddingVertical: 24,
  },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 24, borderTopRightRadius: 24, borderTopWidth: 1, maxHeight: '85%',
  },
  sheetScroll: { paddingBottom: 32 },
  sheetHandleWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 4 },
  sheetHandle: { width: 36, height: 5, borderRadius: 3 },
  sheetTitle: {
    fontSize: 17, fontFamily: 'Inter_600SemiBold', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8,
  },
  sheetItem: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  symbolBox: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  symbolText: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
  sheetItemInfo: { flex: 1 },
  sheetItemLabel: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  sheetItemCode: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  sheetItemText: { fontSize: 15, fontFamily: 'Inter_400Regular' },
  searchWrap: { paddingHorizontal: 20, paddingBottom: 8 },
  searchInput: {
    fontSize: 15, fontFamily: 'Inter_400Regular',
    borderWidth: 1, borderRadius: 10,
    paddingHorizontal: 12, paddingVertical: 10,
  },
});
