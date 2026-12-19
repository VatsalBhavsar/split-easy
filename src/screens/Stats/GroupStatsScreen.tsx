import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppTheme } from '../../theme';
import { useSwipeBack } from '../../hooks/useSwipeBack';
import { listenGroupExpenses } from '../../services/expenseService';
import { Expense } from '../../types/expense';
import { Group } from '../../types/group';
import { UserProfile } from '../../types/user';
import { DateRange, RangePreset, computeGroupStats, customRange, rangeForPreset } from '../../utils/groupStats';
import { formatCurrency } from '../../utils/money';
import Card from '../../ui/Card';
import SectionLabel from '../../ui/SectionLabel';
import FilterChip from '../../ui/FilterChip';
import EmptyState from '../../ui/EmptyState';
import LoadingState from '../../ui/LoadingState';
import DateField from '../../ui/DateField';
import { Avatar } from '../../ui/Avatar';

type Props = {
  group: Group;
  baseCurrency: string;
  members: UserProfile[];
  currentUserId: string;
  onBack: () => void;
};

const PRESETS: { value: RangePreset; label: string }[] = [
  { value: 'all', label: 'All time' },
  { value: 'this-month', label: 'This month' },
  { value: 'last-month', label: 'Last month' },
  { value: 'this-year', label: 'This year' },
  { value: 'custom', label: 'Custom' },
];

const COLUMN_MAX_HEIGHT = 120;
const NET_EPSILON = 0.005;

// Share of a track filled, as a 0-100 number.
function Bar({ percent, color, track }: { percent: number; color: string; track: string }) {
  const pct = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.barTrack, { backgroundColor: track }]}>
      {pct > 0 && <View style={{ flex: Math.max(pct, 0.5), backgroundColor: color, borderRadius: 4 }} />}
      {pct < 100 && <View style={{ flex: 100 - pct }} />}
    </View>
  );
}

export default function GroupStatsScreen({ group, baseCurrency, members, currentUserId, onBack }: Props) {
  const theme = useAppTheme();
  const swipeBack = useSwipeBack(onBack);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preset, setPreset] = useState<RangePreset>('all');
  const [customFrom, setCustomFrom] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [customTo, setCustomTo] = useState<Date>(() => new Date());

  useEffect(() => {
    const unsubscribe = listenGroupExpenses(
      group.id,
      (items) => {
        setExpenses(items);
        setError('');
        setLoading(false);
      },
      (e) => {
        setError(e?.message || 'Could not load expenses');
        setLoading(false);
      },
    );
    return unsubscribe;
  }, [group.id]);

  const range: DateRange = useMemo(
    () => (preset === 'custom' ? customRange(customFrom, customTo) : rangeForPreset(preset)),
    [preset, customFrom, customTo],
  );

  const memberIds = useMemo(() => group.members || [], [group.members]);
  const stats = useMemo(
    () => computeGroupStats(expenses, range, memberIds),
    [expenses, range, memberIds],
  );

  const profileById = useMemo(
    () => members.reduce<Record<string, UserProfile>>((acc, m) => {
      acc[m.id] = m;
      return acc;
    }, {}),
    [members],
  );

  const baseNameOf = (uid: string) => {
    const p = profileById[uid];
    return p?.displayName || p?.email || 'Former member';
  };

  const maxMonth = Math.max(0, ...stats.byMonth.map((m) => m.amount));
  const maxPersonValue = Math.max(0, ...stats.perPerson.map((p) => Math.max(p.paid, p.share)));
  const expenseWord = (n: number) => (n === 1 ? 'expense' : 'expenses');

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]} {...swipeBack}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: theme.bg }}>
        <View style={styles.header}>
          <Pressable style={[styles.headerBtn, { backgroundColor: theme.cardAlt }]} onPress={onBack} hitSlop={4}>
            <MaterialCommunityIcons name="chevron-left" size={22} color={theme.text} />
          </Pressable>
          <View style={styles.headerTitles}>
            <Text style={[styles.headerTitle, { color: theme.text }]}>Group stats</Text>
            <Text style={[styles.headerSub, { color: theme.textMuted }]} numberOfLines={1}>
              {group.name}
            </Text>
          </View>
          <View style={{ width: 36 }} />
        </View>
      </SafeAreaView>

      {loading ? (
        <LoadingState text="Loading stats..." />
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {PRESETS.map((p) => (
              <FilterChip
                key={p.value}
                label={p.label}
                active={preset === p.value}
                onPress={() => setPreset(p.value)}
              />
            ))}
          </ScrollView>

          {preset === 'custom' && (
            <View style={styles.customRow}>
              <View style={{ flex: 1 }}>
                <DateField label="From" value={customFrom} onChange={setCustomFrom} maximumDate={customTo} />
              </View>
              <View style={{ flex: 1 }}>
                <DateField label="To" value={customTo} onChange={setCustomTo} minimumDate={customFrom} />
              </View>
            </View>
          )}

          {error ? <Text style={[styles.errorText, { color: theme.errorText }]}>{error}</Text> : null}

          {stats.count === 0 ? (
            <EmptyState
              icon="📊"
              title="No expenses in this period"
              subtitle="Try a different date range, or add an expense to the group."
            />
          ) : (
            <>
              {/* Total */}
              <LinearGradient
                colors={[theme.gradFrom, theme.gradTo]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.hero}
              >
                <Text style={styles.heroLabel}>Total spent</Text>
                <Text style={styles.heroAmount}>{formatCurrency(stats.total, baseCurrency)}</Text>
                <Text style={styles.heroHint}>
                  {stats.count} {expenseWord(stats.count)} · average {formatCurrency(stats.average, baseCurrency)}
                </Text>
              </LinearGradient>

              {/* Spend by month */}
              <Card bordered style={styles.section}>
                <SectionLabel>Spend by month</SectionLabel>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.columns}
                >
                  {stats.byMonth.map((m) => {
                    const height = maxMonth > 0 ? (m.amount / maxMonth) * COLUMN_MAX_HEIGHT : 0;
                    return (
                      <View key={m.key} style={styles.column}>
                        <Text style={[styles.columnValue, { color: theme.textSec }]}>
                          {m.amount > 0 ? Math.round(m.amount).toLocaleString() : ''}
                        </Text>
                        <View style={styles.columnTrack}>
                          <View
                            style={[
                              styles.columnBar,
                              { height: m.amount > 0 ? Math.max(height, 3) : 0, backgroundColor: theme.primary },
                            ]}
                          />
                        </View>
                        <Text style={[styles.columnLabel, { color: theme.textMuted }]}>{m.label}</Text>
                      </View>
                    );
                  })}
                </ScrollView>
              </Card>

              {/* Category totals */}
              <Card bordered style={styles.section}>
                <SectionLabel>By category</SectionLabel>
                {stats.byCategory.map((c, i) => (
                  <View key={c.id} style={[styles.rowBlock, i > 0 && { marginTop: 14 }]}>
                    <View style={styles.rowTop}>
                      <View style={[styles.iconBox, { backgroundColor: theme.cardAlt }]}>
                        <MaterialCommunityIcons name={c.icon as any} size={18} color={theme.text} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>{c.label}</Text>
                        <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                          {c.count} {expenseWord(c.count)}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.rowAmount, { color: theme.text }]}>
                          {formatCurrency(c.amount, baseCurrency)}
                        </Text>
                        <Text style={[styles.rowMeta, { color: theme.textMuted }]}>{c.percent.toFixed(1)}%</Text>
                      </View>
                    </View>
                    <Bar percent={c.percent} color={theme.primary} track={theme.cardAlt} />
                  </View>
                ))}
                {stats.guessedCount > 0 && (
                  <Text style={[styles.footnote, { color: theme.textMuted }]}>
                    {stats.guessedCount} {expenseWord(stats.guessedCount)} use a category guessed from the description.
                    Edit {stats.guessedCount === 1 ? 'it' : 'them'} to set the right one.
                  </Text>
                )}
              </Card>

              {/* Per person */}
              <Card bordered style={styles.section}>
                <SectionLabel>By person</SectionLabel>
                <Text style={[styles.footnote, { color: theme.textMuted, marginTop: 0, marginBottom: 12 }]}>
                  Net = paid − share, the same as the balances screen.
                </Text>
                {stats.perPerson.map((p, i) => {
                  const net = p.net;
                  const netColor = net > NET_EPSILON ? theme.success : net < -NET_EPSILON ? theme.error : theme.textMuted;
                  const netText =
                    net > NET_EPSILON
                      ? `is owed ${formatCurrency(net, baseCurrency)}`
                      : net < -NET_EPSILON
                        ? `owes ${formatCurrency(-net, baseCurrency)}`
                        : 'settled';
                  const baseName = baseNameOf(p.userId);
                  const displayName = p.userId === currentUserId ? `${baseName} (you)` : baseName;
                  const paidPct = maxPersonValue > 0 ? (p.paid / maxPersonValue) * 100 : 0;
                  const sharePct = maxPersonValue > 0 ? (p.share / maxPersonValue) * 100 : 0;
                  return (
                    <View key={p.userId} style={[styles.rowBlock, i > 0 && { marginTop: 16 }]}>
                      <View style={styles.rowTop}>
                        <Avatar id={p.userId} name={baseName} size={34} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.rowTitle, { color: theme.text }]} numberOfLines={1}>{displayName}</Text>
                          <Text style={[styles.rowMeta, { color: theme.textMuted }]}>
                            Paid {formatCurrency(p.paid, baseCurrency)} · Share {formatCurrency(p.share, baseCurrency)}
                          </Text>
                        </View>
                        <Text style={[styles.netText, { color: netColor }]}>{netText}</Text>
                      </View>
                      <Bar percent={paidPct} color={theme.primary} track={theme.cardAlt} />
                      <View style={{ height: 4 }} />
                      <Bar percent={sharePct} color={theme.textMuted} track={theme.cardAlt} />
                    </View>
                  );
                })}
              </Card>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitles: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 17, fontFamily: 'Inter_600SemiBold', letterSpacing: -0.3 },
  headerSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  chips: { gap: 8, paddingRight: 8 },
  customRow: { flexDirection: 'row', gap: 10 },
  errorText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  hero: { borderRadius: 18, padding: 20 },
  heroLabel: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: 'Inter_500Medium' },
  heroAmount: { color: '#fff', fontSize: 32, fontFamily: 'Inter_700Bold', letterSpacing: -1, marginTop: 4 },
  heroHint: { color: 'rgba(255,255,255,0.85)', fontSize: 13, fontFamily: 'Inter_400Regular', marginTop: 6 },
  section: { borderRadius: 16 },
  columns: { alignItems: 'flex-end', gap: 10, paddingTop: 12, paddingRight: 4 },
  column: { width: 52, alignItems: 'center' },
  columnValue: { fontSize: 10, fontFamily: 'Inter_500Medium', marginBottom: 4, height: 14 },
  columnTrack: { height: COLUMN_MAX_HEIGHT, justifyContent: 'flex-end', width: 28 },
  columnBar: { width: 28, borderTopLeftRadius: 6, borderTopRightRadius: 6 },
  columnLabel: { fontSize: 11, fontFamily: 'Inter_500Medium', marginTop: 6 },
  rowBlock: {},
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  iconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  rowMeta: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  rowAmount: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  netText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', maxWidth: 110, textAlign: 'right' },
  barTrack: { height: 8, borderRadius: 4, flexDirection: 'row', overflow: 'hidden' },
  footnote: { fontSize: 12, fontFamily: 'Inter_400Regular', lineHeight: 17, marginTop: 14 },
});
