/**
 * Розрахунок кошторису для проєкту автоматизації.
 * Усі суми — у центах (цілі числа), щоб уникнути похибок float.
 *
 * Це навчальний модуль-ціль для промптів з `prompts/`.
 * Він НАВМИСНЕ недосконалий — саме це ви і знайдете добре сформульованим
 * промптом з acceptance criteria (Task A).
 */

export interface QuoteInput {
  /** Оцінка робіт у годинах */
  hours: number;
  /** Ставка за годину, у центах (напр. 5000 = $50.00) */
  rateCents: number;
  /** Знижка у відсотках, 0..100 */
  discountPercent?: number;
}

/**
 * Ціна проєкту в центах з урахуванням знижки.
 * Кидає `RangeError`, якщо `hours` не є скінченним невід'ємним числом,
 * `rateCents` не є невід'ємним цілим числом центів, або `discountPercent`
 * поза документованим діапазоном `0..100` (включно з `NaN`/`Infinity` для
 * всіх трьох) — рахунок не повинен мовчки ставати `NaN`, `Infinity` чи
 * від'ємним через некоректні вхідні дані.
 */
export function estimateTotalCents(input: QuoteInput): number {
  const { hours, rateCents, discountPercent = 0 } = input;
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError(`hours must be a finite number >= 0, got ${hours}`);
  }
  if (!Number.isInteger(rateCents) || rateCents < 0) {
    throw new RangeError(`rateCents must be a non-negative integer (cents), got ${rateCents}`);
  }
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    throw new RangeError(`discountPercent must be within 0..100, got ${discountPercent}`);
  }
  const gross = hours * rateCents;
  if (Math.abs(gross) > Number.MAX_SAFE_INTEGER) {
    throw new RangeError(`hours * rateCents exceeds Number.MAX_SAFE_INTEGER, got ${gross}`);
  }
  const discount = (gross * discountPercent) / 100;
  // `hours` is a binary float, so an exact half cent can arrive as
  // 100.49999999999999 (1.005 * 100) and round down. Rounding to 15
  // significant digits first removes that representation error; above 1e15
  // there are no fractional cents left to protect, so the value is used as is.
  const net = gross - discount;
  const cleaned = Math.abs(net) < 1e15 ? Number(net.toPrecision(15)) : net;
  return Math.round(cleaned);
}

/** Верхня межа `parts` для `splitInstallments` — захист від виділення
 * величезного масиву при необмеженому вході. */
const MAX_PARTS = 100_000;

/**
 * Розбити суму на `parts` рівних платежів (у центах).
 * Повертає масив довжиною `parts`, сума елементів якого завжди дорівнює
 * `totalCents` (навіть коли `totalCents / parts` не ціле): базова частка —
 * `Math.floor(totalCents / parts)`, а залишок (завжди 0..parts-1 для
 * parts > 0, за визначенням цілочисельного ділення) розподіляється по
 * +1 центу на перші `remainder` платежів — передбачувано, без випадковості.
 * Кидає `RangeError`, якщо `parts` не є додатним цілим числом у межах
 * `MAX_PARTS` — інакше `Array.from({ length })` мовчки обрізає нецілу/
 * від'ємну довжину до `0` і повертає порожній масив (губимо всю суму без
 * сигналу), а необмежено велике `parts` виділило б величезний масив.
 * Так само кидає `RangeError`, якщо `totalCents` не є safe-цілим числом центів —
 * інакше інваріант "сума елементів === totalCents" порушується (дробові
 * рештки не розподіляються без похибки).
 */
export function splitInstallments(totalCents: number, parts: number): number[] {
  if (!Number.isSafeInteger(totalCents)) {
    throw new RangeError(`totalCents must be a safe integer (cents), got ${totalCents}`);
  }
  if (!Number.isInteger(parts) || parts <= 0 || parts > MAX_PARTS) {
    throw new RangeError(`parts must be a positive integer <= ${MAX_PARTS}, got ${parts}`);
  }
  // `+ 0` turns -0 (from splitting -0) into 0.
  const base = Math.floor(totalCents / parts) + 0;
  const remainder = totalCents - base * parts;
  return Array.from({ length: parts }, (_, i) => (i < remainder ? base + 1 : base));
}

/**
 * Форматування центів у рядок на кшталт "$1,234.50".
 * Кидає `RangeError`, якщо `cents` не є safe-цілим числом — інакше
 * `NaN`/`Infinity`/дробові центи мовчки дають сміттєвий рядок
 * (напр. `"$NaN.NaN"` чи `"$0.1.5"`) замість помилки.
 */
export function formatMoney(cents: number): string {
  if (!Number.isSafeInteger(cents)) {
    throw new RangeError(`cents must be a safe integer, got ${cents}`);
  }
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100).toLocaleString("en-US");
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}$${whole}.${frac}`;
}
