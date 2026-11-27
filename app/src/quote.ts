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
  // Exact decimal arithmetic instead of float: `1.005 * 100` is
  // 100.49999999999999 in binary, so a real half cent would round down, and
  // any float "cleanup" (e.g. toPrecision) can turn a genuine .46 into .5.
  // Each number (hours, rateCents, discount) is taken as the decimal it prints as (`String(1.005)` is
  // "1.005"), and net = hours * rateCents * (100 - discount%) / 100 is rounded
  // half up exactly, with BigInt.
  // rateCents too: above MAX_SAFE_INTEGER `BigInt(rateCents)` would take the
  // binary value (1000000000000000100 → …128n), not the decimal it prints as.
  const h = toDecimal(hours);
  const r = toDecimal(rateCents);
  const d = toDecimal(discountPercent);
  const numerator = h.units * r.units * (100n * d.scale - d.units);
  const denominator = h.scale * r.scale * d.scale * 100n;
  const total = (2n * numerator + denominator) / (2n * denominator);
  // The `gross` guard above uses the binary product; the exact decimal result
  // can still land just above MAX_SAFE_INTEGER (0.57 × 15802103955685950 =
  // 9007199254740991.5 → 9007199254740992), so check the exact value too.
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new RangeError(`estimated total exceeds Number.MAX_SAFE_INTEGER, got ${total}`);
  }
  return Number(total);
}

/** A finite non-negative number as the exact decimal `units / scale` it prints as. */
function toDecimal(value: number): { units: bigint; scale: bigint } {
  const [mantissa, exponent = "0"] = String(value).toLowerCase().split("e");
  const [whole, fraction = ""] = mantissa.split(".");
  const shift = fraction.length - Number(exponent);
  const digits = BigInt(whole + fraction);
  return shift >= 0
    ? { units: digits, scale: 10n ** BigInt(shift) }
    : { units: digits * 10n ** BigInt(-shift), scale: 1n };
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
  // BigInt, because `base * parts` can leave the safe range near
  // ±MAX_SAFE_INTEGER and round, which would make the remainder wrong.
  // Floor division (also for negative totals), so remainder is 0..parts-1.
  // BigInt(-0) is 0n, so splitting -0 gives 0, not -0.
  const total = BigInt(totalCents);
  const count = BigInt(parts);
  let base = total / count;
  if (total % count !== 0n && total < 0n) base -= 1n;
  const remainder = Number(total - base * count);
  const low = Number(base);
  return Array.from({ length: parts }, (_, i) => (i < remainder ? low + 1 : low));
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
