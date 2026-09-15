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
