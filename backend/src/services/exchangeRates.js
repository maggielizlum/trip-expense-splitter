const API_BASE = 'https://v6.exchangerate-api.com/v6';
const RATE_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const CODES_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

const rateCache = new Map();
let supportedCodesCache = null;

function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

function getApiKey() {
  const key = process.env.EXCHANGE_RATE_API_KEY?.trim();
  if (!key) {
    throw new Error('Exchange rate API key is not configured');
  }
  return key;
}

function cacheKey(fromCurrency, toCurrency) {
  return `${fromCurrency}-${toCurrency}`;
}

function getCachedRate(fromCurrency, toCurrency) {
  const entry = rateCache.get(cacheKey(fromCurrency, toCurrency));
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.fetchedAt > RATE_CACHE_TTL_MS) {
    rateCache.delete(cacheKey(fromCurrency, toCurrency));
    return null;
  }
  return entry.rate;
}

function setCachedRate(fromCurrency, toCurrency, rate) {
  rateCache.set(cacheKey(fromCurrency, toCurrency), {
    rate,
    fetchedAt: Date.now(),
  });
}

function mapApiError(errorType) {
  switch (errorType) {
    case 'unsupported-code':
      return 'Unsupported currency code';
    case 'invalid-key':
      return 'Exchange rate API key is invalid';
    case 'inactive-account':
      return 'Exchange rate API account is inactive';
    case 'quota-reached':
      return 'Exchange rate API quota reached';
    default:
      return 'Could not fetch exchange rate';
  }
}

/**
 * Fetch all currency codes supported by ExchangeRate-API (cached 24h).
 */
export async function getSupportedCurrencies() {
  if (
    supportedCodesCache
    && Date.now() - supportedCodesCache.fetchedAt < CODES_CACHE_TTL_MS
  ) {
    return supportedCodesCache.currencies;
  }

  const response = await fetch(`${API_BASE}/codes`, {
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
    },
  });

  const data = await response.json();

  if (data.result !== 'success') {
    throw new Error(mapApiError(data['error-type']));
  }

  const currencies = data.supported_codes
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => a.code.localeCompare(b.code));

  supportedCodesCache = {
    currencies,
    fetchedAt: Date.now(),
  };

  return currencies;
}

export async function isSupportedCurrency(currencyCode) {
  const code = currencyCode.toUpperCase();
  const currencies = await getSupportedCurrencies();
  return currencies.some((currency) => currency.code === code);
}

async function fetchPairRate(fromCurrency, toCurrency) {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();

  const cached = getCachedRate(from, to);
  if (cached !== null) {
    return cached;
  }

  const response = await fetch(`${API_BASE}/pair/${from}/${to}`, {
    headers: {
      Authorization: `Bearer ${getApiKey()}`,
    },
  });

  const data = await response.json();

  if (data.result !== 'success') {
    throw new Error(mapApiError(data['error-type']));
  }

  const rate = Number(data.conversion_rate);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Received invalid exchange rate');
  }

  setCachedRate(from, to, rate);
  return rate;
}

/**
 * Convert an amount from one currency to another using ExchangeRate-API pair endpoint.
 * Stores the rate at conversion time on expenses for stable balance history.
 */
export async function convertCurrency(amount, fromCurrency, toCurrency) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Amount must be a positive number');
  }

  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();

  if (from === to) {
    return {
      originalAmount: roundMoney(numericAmount),
      convertedAmount: roundMoney(numericAmount),
      exchangeRate: 1,
      fromCurrency: from,
      toCurrency: to,
    };
  }

  const rate = await fetchPairRate(from, to);

  return {
    originalAmount: roundMoney(numericAmount),
    convertedAmount: roundMoney(numericAmount * rate),
    exchangeRate: rate,
    fromCurrency: from,
    toCurrency: to,
  };
}
