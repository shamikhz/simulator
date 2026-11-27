export const DEFAULT_CURRENCY = "INR";

export const CURRENCIES = {
  INR: {
    code: "INR",
    symbol: "₹",
    locale: "en-IN",
    name: "Indian Rupee",
    shortLabel: "INR (₹)",
    decimals: 0,
  },
  USD: {
    code: "USD",
    symbol: "$",
    locale: "en-US",
    name: "US Dollar",
    shortLabel: "USD ($)",
    decimals: 0,
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    locale: "en-IE",
    name: "Euro",
    shortLabel: "EUR (€)",
    decimals: 0,
  },
  GBP: {
    code: "GBP",
    symbol: "£",
    locale: "en-GB",
    name: "British Pound",
    shortLabel: "GBP (£)",
    decimals: 0,
  },
};

export const SUPPORTED_CURRENCY_CODES = Object.keys(CURRENCIES);

export function getCurrencyConfig(code) {
  if (code && Object.prototype.hasOwnProperty.call(CURRENCIES, code)) {
    return CURRENCIES[code];
  }
  return CURRENCIES[DEFAULT_CURRENCY];
}
