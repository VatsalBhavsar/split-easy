import { useEffect, useState } from 'react';
import { CurrencyData, getCurrencies, getCurrencySymbolSync } from '../services/currenciesService';

export type CurrencyOption = {
  code: string;
  label: string;
  symbol: string;
};

const COMMON_CODES = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'CHF', 'CNY', 'SEK'];

function buildCurrencyOptions(data: Record<string, CurrencyData>): CurrencyOption[] {
  return Object.entries(data)
    .filter(([code, info]) => Boolean(code && info?.name))
    .map(([code, info]) => ({ code, label: info.name, symbol: info.symbol || code }))
    .sort((a, b) => {
      const aIsCommon = COMMON_CODES.includes(a.code) ? 0 : 1;
      const bIsCommon = COMMON_CODES.includes(b.code) ? 0 : 1;
      if (aIsCommon !== bIsCommon) return aIsCommon - bIsCommon;
      return a.code.localeCompare(b.code);
    });
}

export function useCurrencies() {
  const [currencies, setCurrencies] = useState<CurrencyOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await getCurrencies();
        if (mounted) {
          setCurrencies(buildCurrencyOptions(data));
        }
      } catch (e) {
        if (mounted) {
          const msg = e instanceof Error ? e.message : 'Failed to load currencies';
          setError(msg);
          setCurrencies([]);
          console.error('useCurrencies error:', e);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, []);

  return { currencies, loading, error };
}

export function getCommonCurrencies(): CurrencyOption[] {
  const labels: Record<string, string> = {
    INR: 'Indian Rupee', USD: 'US Dollar', EUR: 'Euro', GBP: 'British Pound',
    AUD: 'Australian Dollar', CAD: 'Canadian Dollar', JPY: 'Japanese Yen',
    CHF: 'Swiss Franc', CNY: 'Chinese Yuan', SEK: 'Swedish Krona',
  };
  return COMMON_CODES.map(code => ({
    code,
    label: labels[code] || code,
    symbol: getCurrencySymbolSync(code),
  }));
}
