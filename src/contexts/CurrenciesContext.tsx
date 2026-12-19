import React, { createContext, useContext, useEffect, useState } from 'react';
import { getCurrencies, getCurrencySymbolSync, type CurrencyData } from '../services/currenciesService';

export type CurrencyOption = {
  code: string;
  label: string;
  symbol: string;
};

type CurrenciesContextType = {
  currencies: CurrencyOption[];
  allCurrencies: CurrencyOption[];
  loading: boolean;
  error: string | null;
  isReady: boolean;
};

const CurrenciesContext = createContext<CurrenciesContextType | undefined>(undefined);

export function CurrenciesProvider({ children }: { children: React.ReactNode }) {
  const [apiData, setApiData] = useState<Record<string, CurrencyData>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const load = async () => {
      try {
        const data = await getCurrencies();
        if (mounted) {
          setApiData(data);
          setError(null);
        }
      } catch (e) {
        if (mounted) {
          const msg = e instanceof Error ? e.message : 'Failed to load currencies';
          setError(msg);
          console.error('[CurrenciesContext] Error:', msg);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, []);

  const allCurrencies = buildOptions(apiData);
  const commonCodes = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'CHF'];
  const currencies = allCurrencies.filter(c => commonCodes.includes(c.code));

  const value: CurrenciesContextType = {
    currencies,
    allCurrencies,
    loading,
    error,
    isReady: !loading && !error && allCurrencies.length > 0,
  };

  return (
    <CurrenciesContext.Provider value={value}>
      {children}
    </CurrenciesContext.Provider>
  );
}

export function useCurrenciesContext() {
  const ctx = useContext(CurrenciesContext);
  if (!ctx) throw new Error('useCurrenciesContext must be used within CurrenciesProvider');
  return ctx;
}

function buildOptions(data: Record<string, CurrencyData>): CurrencyOption[] {
  return Object.entries(data)
    .map(([code, currData]) => {
      if (!code || !currData?.name || !currData?.symbol) return null;
      return {
        code,
        label: currData.name.trim(),
        symbol: currData.symbol,
      };
    })
    .filter((c): c is CurrencyOption => c !== null)
    .sort((a, b) => {
      const commonCodes = ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD', 'JPY', 'CHF'];
      const aIsCommon = commonCodes.includes(a.code) ? 0 : 1;
      const bIsCommon = commonCodes.includes(b.code) ? 0 : 1;
      if (aIsCommon !== bIsCommon) return aIsCommon - bIsCommon;
      return a.code.localeCompare(b.code);
    });
}
