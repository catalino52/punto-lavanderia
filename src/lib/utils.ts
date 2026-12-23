import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Estándar de moneda para República Dominicana (Peso Dominicano - DOP)
export const CURRENCY_CODE = "DOP";
export const CURRENCY_LOCALE = "es-DO";
export const CURRENCY_SYMBOL = "RD$";

/**
 * Formatea un monto al estándar de República Dominicana (ej. RD$1,250.00).
 */
export function formatCurrency(amount: number, showDecimals: boolean = true): string {
  const numeric = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat(CURRENCY_LOCALE, {
    style: "currency",
    currency: CURRENCY_CODE,
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(numeric);
}

/**
 * Formatea un número con separadores locales de República Dominicana (sin símbolo).
 */
export function formatAmount(amount: number): string {
  const numeric = Number.isFinite(amount) ? amount : 0;
  return numeric.toLocaleString(CURRENCY_LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString(CURRENCY_LOCALE, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateLong(dateString: string) {
  return new Date(dateString).toLocaleDateString(CURRENCY_LOCALE, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function isDateOverdue(dateString: string) {
  return new Date(dateString) < new Date();
}
