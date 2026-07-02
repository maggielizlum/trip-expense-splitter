import { apiFetch } from '../api/client';
import { FALLBACK_CURRENCIES } from '../constants/currencies';

let cachedCurrencies = null;
let fetchPromise = null;

export async function loadCurrencies() {
  if (cachedCurrencies) {
    return cachedCurrencies;
  }

  if (!fetchPromise) {
    fetchPromise = apiFetch('/api/exchange/currencies')
      .then((data) => {
        cachedCurrencies = data.currencies;
        return cachedCurrencies;
      })
      .catch(() => {
        cachedCurrencies = FALLBACK_CURRENCIES;
        return cachedCurrencies;
      })
      .finally(() => {
        fetchPromise = null;
      });
  }

  return fetchPromise;
}

export function sortCurrencies(currencies, preferredCode) {
  if (!preferredCode) {
    return currencies;
  }

  const preferred = currencies.filter((currency) => currency.code === preferredCode);
  const rest = currencies.filter((currency) => currency.code !== preferredCode);
  return [...preferred, ...rest];
}
