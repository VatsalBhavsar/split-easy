# Multi-Currency & Dynamic Currency Support - Changes Summary

## Overview
Updated the app to use the new frankfurter.dev v2 API with dynamic currency loading and rate provider metadata display.

## Core Service Updates

### 1. **FX Service** (`src/services/fxService.ts`)
- ✅ Updated endpoint from `api.frankfurter.app` → `api.frankfurter.dev/v2/rates`
- ✅ Added `expand=providers` parameter to fetch provider metadata
- ✅ Stores provider information from first provider in rates
- ✅ Passes provider to FxLock for expense rate tracking

### 2. **Currencies Service** (`src/services/currenciesService.ts`)
- ✅ Fetches from `/v2/currencies` endpoint
- ✅ Caches in Firestore for persistence + in-memory for speed
- ✅ Added `getCurrencySymbol()` utility with 30+ currency symbols as fallback
- ✅ Supports all 205 currencies from frankfurter.dev

### 3. **Currencies Hook** (`src/hooks/useCurrencies.ts`)
- ✅ React hook to fetch and cache currency list with loading state
- ✅ `getCommonCurrencies()` function for fallback UI (INR, USD, EUR, GBP, AUD, CAD)
- ✅ Returns typed `CurrencyOption[]` with code, label, symbol

### 4. **FX Types** (`src/types/fx.ts`)
- ✅ Added `providers?: string[]` to `FxRatesDoc`
- ✅ Added `provider?: string` to `FxLock` for rate attribution

## Screen Updates

### 1. **CreateGroupScreen** (`src/screens/Groups/CreateGroupScreen.tsx`)
- ✅ Removed hardcoded CURRENCIES array
- ✅ Integrated `useCurrencies()` hook
- ✅ Shows all 205 supported currencies (or fallback common currencies while loading)
- ✅ Added loading spinner and empty state handling

### 2. **HomeScreen** (`src/screens/Home/HomeScreen.tsx`)
- ✅ Removed hardcoded `CURRENCY_SYMBOLS`
- ✅ Uses `getCurrencySymbol()` from currenciesService
- ✅ Supports all currency symbols dynamically

### 3. **AddExpenseScreen** (`src/screens/Expenses/AddExpenseScreen.tsx`)
- ✅ Removed hardcoded `CURRENCY_SYMBOLS`
- ✅ Imports `getCurrencySymbol()` from currenciesService

### 4. **ExpenseDetailsScreen** (`src/screens/Expenses/ExpenseDetailsScreen.tsx`)
- ✅ Added provider metadata display when rate is shown
- ✅ Displays format: "Rate: 1.2500 (ECB)" if provider available
- ✅ Added `rateSource` style for consistent formatting

## API Changes

### Old Endpoint
```
GET https://api.frankfurter.app/{dateKey}?from=EUR
```

### New Endpoint
```
GET https://api.frankfurter.dev/v2/rates?base=EUR&date={dateKey}&expand=providers
```

## Features Enabled

1. **Dynamic Currency Loading** — All 205 currencies available instead of hardcoded 6
2. **Rate Provider Attribution** — Users see which bank (ECB, Fed, etc.) provided the rate
3. **Better Maintainability** — Currency data sourced from API, not hardcoded
4. **Fallback Support** — Shows common currencies while API loads
5. **CORS Fixed** — New v2 API endpoint should resolve browser CORS issues

## Files Changed
- src/services/fxService.ts
- src/services/currenciesService.ts (new)
- src/hooks/useCurrencies.ts (new)
- src/types/fx.ts
- src/screens/Groups/CreateGroupScreen.tsx
- src/screens/Home/HomeScreen.tsx
- src/screens/Expenses/AddExpenseScreen.tsx
- src/screens/Expenses/ExpenseDetailsScreen.tsx

## Testing Checklist
- [ ] Test creating a new group with various currencies
- [ ] Verify all 205 currencies load in CreateGroupScreen
- [ ] Test adding expenses in different currencies
- [ ] Confirm provider metadata appears in ExpenseDetailsScreen
- [ ] Test on both mobile and web (for CORS)
- [ ] Verify offline fallback with common currencies
- [ ] Check Firestore currency cache updates

## Next Steps
- Monitor FX API rate limiting (currently unlimited per frankfurter.dev)
- Consider UI enhancement for currency search/filter if list feels too long
- Optional: Add currency conversion calculator on home screen
