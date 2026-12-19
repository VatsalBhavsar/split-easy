import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

export type CurrencyData = {
  name: string;
  symbol: string;
};

const currenciesCache = new Map<string, Record<string, CurrencyData>>();
const CACHE_KEY = 'currencies_v3';
const CURRENCIES_COLLECTION = 'metadata';

export async function getCurrencies(): Promise<Record<string, CurrencyData>> {
  if (currenciesCache.has(CACHE_KEY)) {
    return currenciesCache.get(CACHE_KEY)!;
  }

  try {
    const fsRef = doc(db, CURRENCIES_COLLECTION, CACHE_KEY);
    const snap = await getDoc(fsRef);
    if (snap.exists()) {
      const stored = snap.data().data;
      if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
        currenciesCache.set(CACHE_KEY, stored);
        return stored;
      }
    }
  } catch (e) {
    console.warn('Failed to read currencies from Firestore:', e);
  }

  try {
    const res = await fetch('https://api.frankfurter.dev/v2/currencies');
    if (!res.ok) throw new Error('API returned ' + res.status);

    const data = await res.json();
    const currencies: Record<string, CurrencyData> = {};

    if (Array.isArray(data)) {
      data.forEach((item: any) => {
        if (item?.iso_code && item?.name && item?.symbol) {
          currencies[item.iso_code] = {
            name: item.name,
            symbol: item.symbol || item.iso_code,
          };
        }
      });
    }

    if (Object.keys(currencies).length === 0) {
      throw new Error('No currencies found in API response');
    }

    currenciesCache.set(CACHE_KEY, currencies);

    try {
      await setDoc(doc(db, CURRENCIES_COLLECTION, CACHE_KEY), { data: currencies }, { merge: true });
    } catch (e) {
      console.warn('Failed to cache currencies in Firestore:', e);
    }

    return currencies;
  } catch (error) {
    console.error('Failed to fetch currencies:', error);
    throw error;
  }
}

export async function getCurrencyName(code: string): Promise<string | undefined> {
  const currencies = await getCurrencies();
  return currencies[code]?.name;
}

export async function getCurrencySymbol(code: string): Promise<string> {
  try {
    const currencies = await getCurrencies();
    return currencies[code]?.symbol || code;
  } catch {
    return code;
  }
}

export function getCurrencySymbolSync(code: string): string {
  const cached = currenciesCache.get(CACHE_KEY);
  if (cached) return cached[code]?.symbol || code;
  return code;
}
