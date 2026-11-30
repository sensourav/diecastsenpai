import { useCallback, useEffect, useState } from 'react';
import {
  SUPPORTED_CURRENCIES,
  type CurrencyCode,
  type CurrencyConfig,
} from '../types/diecast';
import { formatCurrencyCompactFromInr, formatCurrencyFromInr } from '../lib/utils';

const CURRENCY_STORAGE_KEY = 'diecastsenpai_currency';

export function useCurrency() {
  const [currency, setCurrency] = useState<CurrencyCode>(() => {
    if (typeof window === 'undefined') return 'INR';
    const saved = window.localStorage.getItem(CURRENCY_STORAGE_KEY) as CurrencyCode | null;
    return saved && saved in SUPPORTED_CURRENCIES ? saved : 'INR';
  });

  useEffect(() => {
    window.localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
  }, [currency]);

  const config: CurrencyConfig = SUPPORTED_CURRENCIES[currency];

  const formatMoney = useCallback(
    (inrValue: number) => formatCurrencyFromInr(inrValue, currency),
    [currency]
  );

  const formatMoneyCompact = useCallback(
    (inrValue: number) => formatCurrencyCompactFromInr(inrValue, currency),
    [currency]
  );

  const fromInr = useCallback(
    (inrValue: number) => {
      const converted = (Number(inrValue) || 0) * config.perInr;
      const factor = Math.pow(10, config.decimals);
      return Math.round(converted * factor) / factor;
    },
    [config]
  );

  const toInr = useCallback(
    (displayValue: number) => {
      const val = Number(displayValue) || 0;
      return Math.round((val / config.perInr) * 100) / 100;
    },
    [config]
  );

  return {
    currency,
    setCurrency,
    config,
    formatMoney,
    formatMoneyCompact,
    fromInr,
    toInr,
  };
}
