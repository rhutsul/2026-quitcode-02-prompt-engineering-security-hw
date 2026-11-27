import { describe, expect, it } from "vitest";
import { estimateTotalCents, formatMoney, splitInstallments } from "./quote.js";

// Базові (happy path) тести. Навмисно неповні — розширення покриття
// це і є ваш перший промпт з cookbook (Task A).

describe("estimateTotalCents", () => {
  it("рахує суму без знижки", () => {
    expect(estimateTotalCents({ hours: 10, rateCents: 5000 })).toBe(50000);
  });

  it("застосовує знижку", () => {
    expect(estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 10 })).toBe(45000);
  });

  it("hours = 0 дає нуль незалежно від ставки й знижки", () => {
    expect(estimateTotalCents({ hours: 0, rateCents: 5000, discountPercent: 10 })).toBe(0);
  });

  it("discountPercent = 0 не змінює суму", () => {
    expect(estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 0 })).toBe(50000);
  });

  it("discountPercent = 100 обнуляє суму", () => {
    expect(estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 100 })).toBe(0);
  });

  it("округлює дробову знижку до цілих центів", () => {
    // 7 * 5001 = 35007; знижка 15% = 5251.05 -> округлено
    expect(estimateTotalCents({ hours: 7, rateCents: 5001, discountPercent: 15 })).toBe(29756);
  });

  it("кидає помилку, якщо discountPercent > 100", () => {
    expect(() => estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 150 })).toThrow(
      RangeError,
    );
  });

  it("кидає помилку на від'ємні hours", () => {
    expect(() => estimateTotalCents({ hours: -5, rateCents: 5000 })).toThrow(RangeError);
  });

  it("кидає помилку на від'ємний rateCents", () => {
    expect(() => estimateTotalCents({ hours: 10, rateCents: -5000 })).toThrow(RangeError);
  });

  it("кидає помилку на від'ємний discountPercent", () => {
    expect(() => estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: -5 })).toThrow(
      RangeError,
    );
  });

  it("кидає помилку на NaN/Infinity у hours", () => {
    expect(() => estimateTotalCents({ hours: NaN, rateCents: 5000 })).toThrow(RangeError);
    expect(() => estimateTotalCents({ hours: Infinity, rateCents: 5000 })).toThrow(RangeError);
  });

  it("кидає помилку на дробовий rateCents (не ціле число центів)", () => {
    expect(() => estimateTotalCents({ hours: 10, rateCents: 5000.5 })).toThrow(RangeError);
  });

  it("кидає помилку, якщо hours * rateCents перевищує MAX_SAFE_INTEGER", () => {
    expect(() =>
      estimateTotalCents({ hours: 1e15, rateCents: 1_000_000 }),
    ).toThrow(RangeError);
  });

  it("кидає помилку на нефінітні rateCents і discountPercent", () => {
    for (const rateCents of [NaN, Infinity, -Infinity]) {
      expect(() => estimateTotalCents({ hours: 10, rateCents })).toThrow(RangeError);
    }
    for (const discountPercent of [NaN, Infinity, -Infinity]) {
      expect(() =>
        estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent }),
      ).toThrow(RangeError);
    }
  });
});

describe("splitInstallments", () => {
  it("ділить суму, що ділиться націло", () => {
    expect(splitInstallments(90000, 3)).toEqual([30000, 30000, 30000]);
  });

  it("сума елементів дорівнює total, навіть коли не ділиться націло", () => {
    const result = splitInstallments(100, 3);
    expect(result).toHaveLength(3);
    expect(result.reduce((sum, part) => sum + part, 0)).toBe(100);
  });

  it("сума елементів дорівнює total і для протилежного напрямку округлення", () => {
    const result = splitInstallments(100, 6);
    expect(result.reduce((sum, part) => sum + part, 0)).toBe(100);
  });

  it("сума елементів дорівнює total для від'ємних сум", () => {
    const result = splitInstallments(-100, 3);
    expect(result).toHaveLength(3);
    expect(result.reduce((sum, part) => sum + part, 0)).toBe(-100);
  });

  it("кидає помилку на parts = 0 (замість мовчазного [])", () => {
    expect(() => splitInstallments(9000, 0)).toThrow(RangeError);
  });

  it("кидає помилку на від'ємний parts", () => {
    expect(() => splitInstallments(10000, -2)).toThrow(RangeError);
  });

  it("кидає помилку на дробовий parts (замість втрати суми)", () => {
    expect(() => splitInstallments(100, 2.5)).toThrow(RangeError);
  });

  it("кидає помилку на дробовий totalCents (не ціле число центів)", () => {
    expect(() => splitInstallments(100.5, 3)).toThrow(RangeError);
  });

  it("кидає помилку, якщо parts перевищує MAX_PARTS", () => {
    expect(() => splitInstallments(1_000_000, 100_001)).toThrow(RangeError);
  });
});

describe("formatMoney", () => {
  it("форматує центи", () => {
    expect(formatMoney(123450)).toBe("$1,234.50");
  });

  it("форматує від'ємні суми зі знаком мінус перед $", () => {
    expect(formatMoney(-500)).toBe("-$5.00");
  });

  it("форматує нуль без знаку", () => {
    expect(formatMoney(0)).toBe("$0.00");
  });

  it("кидає помилку на дробові центи", () => {
    expect(() => formatMoney(1.5)).toThrow(RangeError);
  });

  it("кидає помилку на NaN/Infinity", () => {
    expect(() => formatMoney(NaN)).toThrow(RangeError);
    expect(() => formatMoney(Infinity)).toThrow(RangeError);
  });
});

// Знахідки прогону prompts/review-money.md (2026-11-27), див. docs/runs/review-money.md.
describe("review-money: знахідки", () => {
  it("MEDIUM 1: splitInstallments відхиляє totalCents поза safe-діапазоном (інакше сума частин ≠ total)", () => {
    expect(() => splitInstallments(Number.MAX_SAFE_INTEGER * 2, 3)).toThrow(RangeError);
    const parts = splitInstallments(Number.MAX_SAFE_INTEGER, 3);
    expect(parts.map(BigInt).reduce((a, b) => a + b, 0n)).toBe(BigInt(Number.MAX_SAFE_INTEGER));
  });

  it("MEDIUM 2: formatMoney відхиляє центи поза safe-діапазоном (інакше рядок відрізняється на долари)", () => {
    expect(() => formatMoney(2 ** 60)).toThrow(RangeError);
    expect(formatMoney(Number.MAX_SAFE_INTEGER)).toBe("$90,071,992,547,409.91");
  });

  it.each([
    [{ hours: 1.005, rateCents: 100 }, 101],
    [{ hours: 1.015, rateCents: 100 }, 102],
    [{ hours: 2.675, rateCents: 100 }, 268],
    [{ hours: 1, rateCents: 5, discountPercent: 10 }, 5],
  ])("MEDIUM 3: рівно півцента округлюється вгору незалежно від двійкової похибки: %o → %i", (input, expected) => {
    expect(estimateTotalCents(input)).toBe(expected);
  });

  // Повторне рев'ю CodeRabbit (2026-11-27): перша версія фіксу MEDIUM 3
  // (toPrecision(15)) перетворювала справжню дробову частину .46 на .5.
  it("MEDIUM 3: дробова частина нижче половини не стає половиною (великі суми)", () => {
    expect(estimateTotalCents({ hours: 10000000000000.46, rateCents: 1 })).toBe(10000000000000);
    expect(estimateTotalCents({ hours: 10000000000000.5, rateCents: 1 })).toBe(10000000000001);
  });

  it("MEDIUM 3: rateCents поза safe-діапазоном береться як десятковий запис, а не двійкове значення", () => {
    // 0.004 × 1000000000000000100 = 4000000000000000.4 → 4000000000000000
    // (з BigInt(rateCents) було б …128n і результат 4000000000000001).
    expect(estimateTotalCents({ hours: 0.004, rateCents: 1000000000000000100 })).toBe(4000000000000000);
  });

  it("MEDIUM 3: точний результат понад MAX_SAFE_INTEGER відхиляється, навіть якщо двійковий добуток у межах", () => {
    // 0.57 × 15802103955685950 у float = 9007199254740991 (проходить guard),
    // а точно = 9007199254740991.5 → 9007199254740992.
    expect(() => estimateTotalCents({ hours: 0.57, rateCents: 15802103955685950 })).toThrow(RangeError);
  });

  it("MEDIUM 1: точна сума частин і на від'ємній safe-межі", () => {
    for (const total of [-Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]) {
      const parts = splitInstallments(total, 3);
      expect(parts.map(BigInt).reduce((a, b) => a + b, 0n)).toBe(BigInt(total));
    }
  });

  it("LOW 4: splitInstallments(-0, n) повертає 0, а не -0", () => {
    expect(splitInstallments(-0, 2)).toEqual([0, 0]);
    expect(Object.is(splitInstallments(-0, 2)[0], 0)).toBe(true);
  });
});
