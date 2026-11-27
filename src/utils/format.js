import { getCurrencyConfig, DEFAULT_CURRENCY } from "@/lib/currency";

export function formatCurrency(amount, currencyCode = DEFAULT_CURRENCY, options = {}) {
  const { compact = false, decimals } = options;
  const config = getCurrencyConfig(currencyCode);
  const safeAmount = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;

  if (compact && Math.abs(safeAmount) >= 1000) {
    if (config.code === "INR") {
      const absVal = Math.abs(safeAmount);
      const sign = safeAmount < 0 ? "-" : "";
      if (absVal >= 10000000) {
        return `${sign}${config.symbol}${(absVal / 10000000).toFixed(2)}Cr`;
      }
      if (absVal >= 100000) {
        return `${sign}${config.symbol}${(absVal / 100000).toFixed(2)}L`;
      }
      if (absVal >= 1000) {
        return `${sign}${config.symbol}${(absVal / 1000).toFixed(1)}k`;
      }
    }
    try {
      return new Intl.NumberFormat(config.locale, {
        style: "currency",
        currency: config.code,
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(safeAmount);
    } catch {
      // Fallback below
    }
  }

  const fractionDigits = typeof decimals === "number" ? decimals : config.decimals;

  try {
    return new Intl.NumberFormat(config.locale, {
      style: "currency",
      currency: config.code,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(safeAmount);
  } catch {
    return `${config.symbol}${safeAmount.toFixed(fractionDigits)}`;
  }
}

export function formatSignedCurrency(amount, currencyCode = DEFAULT_CURRENCY, options = {}) {
  const safeAmount = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  const formatted = formatCurrency(Math.abs(safeAmount), currencyCode, options);
  if (safeAmount > 0) return `+${formatted}`;
  if (safeAmount < 0) return `-${formatted}`;
  return formatted;
}

export function formatPercent(value, decimals = 1) {
  const safe = typeof value === "number" && Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatMonths(months) {
  if (typeof months !== "number" || !Number.isFinite(months)) return "N/A";
  if (months <= 0) return "0 months";
  const rounded = Math.round(months * 10) / 10;
  if (rounded >= 24 && Number.isInteger(rounded) && rounded % 12 === 0) {
    return `${rounded / 12} yrs (${rounded} mos)`;
  }
  return `${rounded} ${rounded === 1 ? "month" : "months"}`;
}

export function formatNumber(value, decimals = 1, locale = "en-IN") {
  const safe = typeof value === "number" && Number.isFinite(value) ? value : 0;
  try {
    return new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    }).format(safe);
  } catch {
    return safe.toFixed(decimals);
  }
}

export function formatMetricValue(value, format, currencyCode = DEFAULT_CURRENCY) {
  if (format === "text") {
    return String(value ?? "");
  }
  switch (format) {
    case "currency":
      return formatCurrency(value, currencyCode);
    case "signedCurrency":
      return formatSignedCurrency(value, currencyCode);
    case "compactCurrency":
      return formatCurrency(value, currencyCode, { compact: true });
    case "percent":
      return formatPercent(value, 1);
    case "months":
      return formatMonths(value);
    case "integer":
      return formatNumber(Math.round(value || 0), 0);
    case "ratio":
      return `${formatNumber(value, 2)}x`;
    case "number":
    default:
      return formatNumber(value, 1);
  }
}

export function resolveUnitLabel(unit, currencyCode = DEFAULT_CURRENCY) {
  if (!unit) return "";
  const { symbol } = getCurrencyConfig(currencyCode);
  return unit.replaceAll("{currency}", symbol);
}

/**
 * Formats deterministic currency tokens ([[cur:1234]] / [[scur:-1234]]) embedded
 * in pure engine prose without coupling engines to locale formatting.
 */
export function formatEngineProse(text, currencyCode = DEFAULT_CURRENCY) {
  if (typeof text !== "string" || !text) return "";
  return text.replace(/\[\[(s?cur):(-?\d+(?:\.\d+)?)\]\]/g, (_, kind, rawNum) => {
    const num = Number(rawNum);
    if (!Number.isFinite(num)) return rawNum;
    return kind === "scur"
      ? formatSignedCurrency(num, currencyCode)
      : formatCurrency(num, currencyCode);
  });
}
