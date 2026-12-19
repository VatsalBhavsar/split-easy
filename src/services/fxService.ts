import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { FxRatesDoc } from '../types/fx';
import { getDateKey } from '../utils/dateKey';

const ratesCache = new Map<string, FxRatesDoc>();
const fxColPath = 'fxRates';

type ConvertInput = {
  amount: number;
  fromCurrency: string;
  groupBaseCurrency: string;
  dateKey: string;
};

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function round6(n: number) {
  return Math.round((n + Number.EPSILON) * 1_000_000) / 1_000_000;
}

function getDateKeyForDaysAgo(dateKey: string, daysAgo: number): string {
  const date = new Date(dateKey);
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().split('T')[0];
}

export async function getRate(dateKey: string): Promise<FxRatesDoc> {
  const cached = ratesCache.get(dateKey);
  if (cached) {
    console.log('[getRate] Returning from memory cache for', dateKey, 'rates:', Object.keys(cached.rates).length);
    return cached;
  }

  const ref = doc(db, fxColPath, dateKey);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    const docData = { ...(snap.data() as any) } as FxRatesDoc;
    const ratesCount = Object.keys(docData.rates || {}).length;
    console.log('[getRate] Found Firestore doc for', dateKey, 'rates:', ratesCount);

    // Skip empty rate documents - fetch fresh if rates are empty
    if (ratesCount === 0) {
      console.log('[getRate] Rates document is empty, fetching fresh from API');
      // Continue to fetch from API below
    } else {
      console.log('[getRate] Returning from Firestore for', dateKey, 'rates:', ratesCount);
      ratesCache.set(dateKey, docData);
      return docData;
    }
  }

  // Try to fetch from API, with fallback to previous days if needed
  let data;
  let foundDate = dateKey;

  for (let daysBack = 0; daysBack <= 7; daysBack++) {
    const dateToTry = daysBack === 0 ? dateKey : getDateKeyForDaysAgo(dateKey, daysBack);
    console.log('[getRate] Attempting to fetch from API for', dateToTry);

    const res = await fetch(`https://api.frankfurter.dev/v2/rates?base=EUR&date=${dateToTry}&expand=providers`);
    if (!res.ok) {
      console.log('[getRate] API call failed for', dateToTry, '- status', res.status);
      continue;
    }

    data = await res.json();
    const isValidArray = Array.isArray(data) && data.length > 0;
    const isValidObject = data?.base && data?.rates && Object.keys(data.rates).length > 0;

    console.log('[getRate] API response for', dateToTry, ':', {
      isArray: Array.isArray(data),
      itemCount: Array.isArray(data) ? data.length : 0,
      hasRates: isValidArray || isValidObject
    });

    if (isValidArray || isValidObject) {
      foundDate = dateToTry;
      console.log('[getRate] Found valid rates for', dateToTry);
      break;
    }
  }

  if (!data) {
    throw new Error('Unable to fetch FX rates - no data available for recent dates');
  }

  // Transform array format to rates object
  let rates: Record<string, number> = {};
  const providersSet = new Set<string>();

  if (Array.isArray(data)) {
    data.forEach((item: any) => {
      if (item.quote && typeof item.rate === 'number') {
        rates[item.quote] = item.rate;
        if (item.providers && Array.isArray(item.providers)) {
          item.providers.forEach((p: any) => {
            if (p.key) providersSet.add(p.key);
          });
        }
      }
    });
  } else if (data.rates && typeof data.rates === 'object') {
    rates = data.rates;
  }

  if (Object.keys(rates).length === 0) {
    throw new Error('Unable to fetch FX rates - no rates found in API response');
  }

  console.log('[getRate] Using rates from', foundDate, '(requested:', dateKey, ') - found', Object.keys(rates).length, 'currencies');

  const providers = Array.from(providersSet);
  const payload: FxRatesDoc = {
    dateKey,
    base: 'EUR',
    rates,
    source: 'ECB',
    providers: providers.length > 0 ? providers : undefined,
    fetchedAt: serverTimestamp() as any,
  };
  const docData: any = {
    dateKey: payload.dateKey,
    base: payload.base,
    rates: payload.rates,
    source: payload.source,
    fetchedAt: payload.fetchedAt,
  };
  if (providers.length > 0) {
    docData.providers = providers;
  }
  await setDoc(ref, docData, { merge: true });
  const cachedPayload: FxRatesDoc = {
    dateKey: payload.dateKey,
    base: payload.base,
    rates: payload.rates,
    source: payload.source,
    ...(providers.length > 0 && { providers }),
    fetchedAt: payload.fetchedAt,
  };
  ratesCache.set(dateKey, cachedPayload);
  return cachedPayload;
}

export function getDateKeyForExpense(expenseDate: Date) {
  return getDateKey(expenseDate);
}

export async function convertToBase({ amount, fromCurrency, groupBaseCurrency, dateKey }: ConvertInput) {
  const safeAmount = Number(amount) || 0;
  if (fromCurrency === groupBaseCurrency) {
    return {
      amountInBase: round2(safeAmount),
      rateToBase: 1,
      fx: {
        dateKey,
        source: 'ECB' as const,
        base: 'EUR',
        rateToBase: 1,
      },
    };
  }

  const ratesDoc = await getRate(dateKey);
  const rates: Record<string, number> = { ...ratesDoc.rates, EUR: 1 };
  const fromRate = rates[fromCurrency];
  const baseRate = rates[groupBaseCurrency];

  console.log('[convertToBase] dateKey:', dateKey, 'from:', fromCurrency, 'to:', groupBaseCurrency);
  console.log('[convertToBase] available rates:', Object.keys(rates).slice(0, 10));
  console.log('[convertToBase] fromRate:', fromRate, 'baseRate:', baseRate);

  if (!fromRate || !baseRate) {
    console.error('[convertToBase] Missing rates - fromRate:', fromRate, 'baseRate:', baseRate);
    throw new Error(`FX rate not available for selected currency (from: ${fromCurrency}, base: ${groupBaseCurrency})`);
  }

  const amountInEUR = safeAmount / fromRate;
  const amountInBase = amountInEUR * baseRate;
  const rateToBase = round6(amountInBase / safeAmount);

  return {
    amountInBase: round2(amountInBase),
    rateToBase,
    fx: {
      dateKey,
      source: 'ECB' as const,
      base: 'EUR',
      rateToBase,
      provider: ratesDoc.providers?.[0],
    },
  };
}
