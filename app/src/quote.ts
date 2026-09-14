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
 * Кидає `RangeError`, якщо `hours` або `rateCents` від'ємні, або
 * `discountPercent` поза документованим діапазоном `0..100` — рахунок не
 * повинен мовчки ставати від'ємним через некоректні вхідні дані.
 */
export function estimateTotalCents(input: QuoteInput): number {
  const { hours, rateCents, discountPercent = 0 } = input;
  if (hours < 0) {
    throw new RangeError(`hours must be >= 0, got ${hours}`);
  }
  if (rateCents < 0) {
    throw new RangeError(`rateCents must be >= 0, got ${rateCents}`);
  }
  if (discountPercent < 0 || discountPercent > 100) {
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
 * і повертає порожній масив, губимо всю суму без жодного сигналу.
 */
export function splitInstallments(totalCents: number, parts: number): number[] {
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
