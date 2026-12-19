import { Expense } from '../types/expense';
import { toDate } from './date';
import { DEFAULT_CATEGORY_ID, EXPENSE_CATEGORIES, getExpenseCategory } from './expenseIcon';

// Pure calculations for the group Stats screen. Everything is in the group's base currency,
// using the same fields as the balances code (amountInBase / splitsInBase), so the per-person
// net matches the balances screen.

export type RangePreset = 'all' | 'this-month' | 'last-month' | 'this-year' | 'custom';

// Both ends are inclusive. null means "no limit".
export type DateRange = { start: Date | null; end: Date | null };

export type PersonStat = {
  userId: string;
  paid: number;
  share: number;
  net: number; // paid - share. Positive: the group owes this person. Negative: they owe the group.
};

export type CategoryStat = {
  id: string;
  label: string;
  icon: string;
  amount: number;
  count: number;
  percent: number;
  guessedCount: number; // expenses with no saved category, so the category was guessed from the description
};

export type MonthStat = {
  key: string; // 'YYYY-MM'
  label: string; // e.g. 'Jan 26'
  amount: number;
};

export type GroupStats = {
  count: number;
  total: number;
  average: number;
  guessedCount: number;
  perPerson: PersonStat[];
  byCategory: CategoryStat[];
  byMonth: MonthStat[];
};

export function rangeForPreset(preset: Exclude<RangePreset, 'custom'>, now: Date = new Date()): DateRange {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (preset) {
    case 'this-month':
      return { start: new Date(y, m, 1), end: endOfDay(new Date(y, m + 1, 0)) };
    case 'last-month':
      return { start: new Date(y, m - 1, 1), end: endOfDay(new Date(y, m, 0)) };
    case 'this-year':
      return { start: new Date(y, 0, 1), end: endOfDay(new Date(y, 11, 31)) };
    case 'all':
    default:
      return { start: null, end: null };
  }
}

export function customRange(from: Date, to: Date): DateRange {
  const start = startOfDay(from);
  const end = endOfDay(to);
  return start <= end ? { start, end } : { start: startOfDay(to), end: endOfDay(from) };
}

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

export function expenseDate(e: Expense): Date | null {
  return toDate(e.expenseDate) ?? toDate(e.createdAt);
}

function expenseTotal(e: Expense): number {
  return e.amountInBase ?? e.amount ?? 0;
}

function expenseShares(e: Expense): Record<string, number> {
  const splits = e.splitsInBase || e.splits || {};
  const out: Record<string, number> = {};
  Object.entries(splits).forEach(([uid, split]) => {
    out[uid] = (split as any)?.owed || 0;
  });
  return out;
}

function inRange(date: Date | null, range: DateRange): boolean {
  if (!range.start && !range.end) return true;
  if (!date) return false;
  if (range.start && date < range.start) return false;
  if (range.end && date > range.end) return false;
  return true;
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
}

// Fills gaps between the first and last month so the chart has no missing columns.
function monthSeries(totals: Map<string, number>): MonthStat[] {
  const keys = Array.from(totals.keys()).sort();
  if (keys.length === 0) return [];
  const [sy, sm] = keys[0].split('-').map(Number);
  const [ey, em] = keys[keys.length - 1].split('-').map(Number);
  const out: MonthStat[] = [];
  let y = sy;
  let m = sm;
  while (y < ey || (y === ey && m <= em)) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    out.push({ key, label: monthLabel(key), amount: totals.get(key) || 0 });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

export function computeGroupStats(expenses: Expense[], range: DateRange, memberIds: string[]): GroupStats {
  const inScope = expenses.filter((e) => inRange(expenseDate(e), range));

  const knownCategoryIds = new Set(EXPENSE_CATEGORIES.map((c) => c.id));
  const labelById = new Map(EXPENSE_CATEGORIES.map((c) => [c.id, c]));

  let total = 0;
  let guessedCount = 0;
  const paidBy = new Map<string, number>();
  const shareBy = new Map<string, number>();
  const categoryTotals = new Map<string, { amount: number; count: number; guessedCount: number }>();
  const monthTotals = new Map<string, number>();

  memberIds.forEach((id) => {
    paidBy.set(id, 0);
    shareBy.set(id, 0);
  });

  inScope.forEach((e) => {
    const amount = expenseTotal(e);
    total += amount;

    paidBy.set(e.paidBy, (paidBy.get(e.paidBy) || 0) + amount);
    Object.entries(expenseShares(e)).forEach(([uid, owed]) => {
      shareBy.set(uid, (shareBy.get(uid) || 0) + owed);
    });

    // Saved category wins. Older expenses have none, so their category is guessed from the description.
    const hasSaved = Boolean(e.categoryId);
    const isGuess = !hasSaved;
    if (isGuess) guessedCount += 1;
    const categoryId = hasSaved
      ? knownCategoryIds.has(e.categoryId as string)
        ? (e.categoryId as string)
        : DEFAULT_CATEGORY_ID
      : getExpenseCategory(e.description)?.id ?? DEFAULT_CATEGORY_ID;

    const cat = categoryTotals.get(categoryId) || { amount: 0, count: 0, guessedCount: 0 };
    cat.amount += amount;
    cat.count += 1;
    if (isGuess) cat.guessedCount += 1;
    categoryTotals.set(categoryId, cat);

    const date = expenseDate(e);
    if (date) {
      const key = monthKey(date);
      monthTotals.set(key, (monthTotals.get(key) || 0) + amount);
    }
  });

  const perPersonIds = new Set([...paidBy.keys(), ...shareBy.keys()]);
  const perPerson: PersonStat[] = Array.from(perPersonIds)
    .map((userId) => {
      const paid = paidBy.get(userId) || 0;
      const share = shareBy.get(userId) || 0;
      return { userId, paid, share, net: paid - share };
    })
    .sort((a, b) => b.paid - a.paid);

  const byCategory: CategoryStat[] = Array.from(categoryTotals.entries())
    .map(([id, t]) => {
      const info = labelById.get(id) ?? labelById.get(DEFAULT_CATEGORY_ID)!;
      return {
        id,
        label: info.label,
        icon: info.icon,
        amount: t.amount,
        count: t.count,
        percent: total > 0 ? (t.amount / total) * 100 : 0,
        guessedCount: t.guessedCount,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  return {
    count: inScope.length,
    total,
    average: inScope.length > 0 ? total / inScope.length : 0,
    guessedCount,
    perPerson,
    byCategory,
    byMonth: monthSeries(monthTotals),
  };
}
