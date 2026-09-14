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
  const discount = (gross * discountPercent) / 100;
  return Math.round(gross - discount);
}

/**
 * Розбити суму на `parts` рівних платежів (у центах).
 * Повертає масив довжиною `parts`, сума елементів якого завжди дорівнює
 * `totalCents` (навіть коли `totalCents / parts` не ціле): базова частка —
 * `Math.floor(totalCents / parts)`, а залишок (завжди 0..parts-1 для
 * parts > 0, за визначенням цілочисельного ділення) розподіляється по
 * +1 центу на перші `remainder` платежів — передбачувано, без випадковості.
 * Кидає `RangeError`, якщо `parts` не є додатним цілим числом — інакше
 * `Array.from({ length })` мовчки обрізає нецілу/від'ємну довжину до `0`
 * і повертає порожній масив, губимо всю суму без жодного сигналу. Так само
 * кидає `RangeError`, якщо `totalCents` не є цілим числом центів — інакше
 * інваріант "сума елементів === totalCents" порушується (дробові рештки не
 * розподіляються без похибки).
 */
export function splitInstallments(totalCents: number, parts: number): number[] {
  if (!Number.isInteger(totalCents)) {
    throw new RangeError(`totalCents must be an integer (cents), got ${totalCents}`);
  }
  if (!Number.isInteger(parts) || parts <= 0) {
    throw new RangeError(`parts must be a positive integer, got ${parts}`);
  }
  const base = Math.floor(totalCents / parts);
  const remainder = totalCents - base * parts;
  return Array.from({ length: parts }, (_, i) => (i < remainder ? base + 1 : base));
}

/** Форматування центів у рядок на кшталт "$1,234.50". */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const whole = Math.floor(abs / 100).toLocaleString("en-US");
  const frac = String(abs % 100).padStart(2, "0");
  return `${sign}$${whole}.${frac}`;
}
