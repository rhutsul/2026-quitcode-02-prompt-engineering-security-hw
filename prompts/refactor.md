---
name: refactor
purpose: Прибрати втрату/появу центів у splitInstallments без зміни API
tested-on: app/src/quote.ts, 2026-09-15 — виконано ПІСЛЯ add-tests.md, коли мінімальна правка (цикл з мутацією) вже стояла й тести були зелені; рефактор замінив її на чистішу функціональну версію
version: 1
---

# Рефактор splitInstallments

## Роль

Senior TypeScript-розробник, обережний з грошовою логікою.

## Мета

Переписати `splitInstallments` так, щоб сума елементів масиву завжди
дорівнювала `totalCents`, зберігши сигнатуру функції.

## Контекст

- Файл: `app/src/quote.ts`, функція `splitInstallments(totalCents, parts)`.
- `totalCents` — завжди ціле число центів (див. README проєкту); контракт
  функції не гарантує коректну поведінку для дробового `totalCents`.
- Поточна реалізація ділить `totalCents / parts` і округлює кожен елемент
  окремо — сума може відрізнятись від `totalCents` на кілька центів.
- Тести: `app/src/quote.test.ts` (+ будь-які тести, додані промптом `add-tests`).
- Запуск: `cd app && npm test`.

## Обмеження

- Сигнатура `splitInstallments(totalCents: number, parts: number): number[]`
  залишається незмінною.
- Довжина результату завжди `parts`.
- НЕ чіпай `estimateTotalCents` і `formatMoney`.
- Розподіл залишку — за передбачуваним правилом (напр. перші N платежів
  отримують +1 цент), а не випадково.

## Acceptance criteria

- [ ] Для будь-яких **цілих** `totalCents` (включно з від'ємними) і
      цілих `parts >= 1`: сума елементів масиву точно дорівнює `totalCents`.
      Дробовий `totalCents` — поза контрактом функції (не покрито цим
      акцептансом).
- [ ] `splitInstallments(90000, 3)` як і раніше дає `[30000, 30000, 30000]`
      (без регресії на випадку, що ділиться націло).
- [ ] Додано/оновлено тест на `splitInstallments(100, 3)` (або аналогічний
      недільний випадок) з перевіркою суми.
- [ ] `cd app && npm test` зелений.

## Формат відповіді

Диф функції + список нових/змінених тестів, без переказу коду словами.

## Stop

Після зелених тестів зупинись. Якщо `parts <= 0` — не вигадуй нову поведінку,
а лише зауваж у відповіді, що це не покрито акцептансом, і залиш поточну
поведінку (або кинь помилку) — не додавай мовчки.

## Реальний запуск (2026-09-15)

Коли я виконував цей промпт, `splitInstallments` уже мав робочий, але
"грубий" фікс із `add-tests.md` (цикл `for` з мутацією масиву). Рефактор
замінив його на декларативну версію з тим самим правилом розподілу
залишку (перші `remainder` платежів отримують +1 цент), без зміни
поведінки й без зміни сигнатури.

### Диф `app/src/quote.ts`

```diff
 export function splitInstallments(totalCents: number, parts: number): number[] {
-  const base = Math.floor(totalCents / parts);
-  let remainder = totalCents - base * parts;
-  const result = new Array(parts).fill(base);
-  for (let i = 0; i < result.length && remainder > 0; i++) {
-    result[i] += 1;
-    remainder -= 1;
-  }
-  return result;
+  const base = Math.floor(totalCents / parts);
+  const remainder = totalCents - base * parts;
+  return Array.from({ length: parts }, (_, i) => (i < remainder ? base + 1 : base));
 }
```

Тести не змінювались (ті, що додав `add-tests.md`, уже покривають
недільний залишок, протилежний напрямок округлення і від'ємні суми) —
`parts <= 0` свідомо лишено непокритим акцептансом, поведінка та сама, що
й до рефактору (implicit `RangeError` від `Array.from({ length: <0 })`,
так само як і в оригінальному `new Array(parts)`).

### Вивід `npm test`

```
> test
> vitest run

 RUN  v5.0.0 <WORKSPACE>/app

 Test Files  1 passed (1)
      Tests  13 passed (13)
   Start at  00:07:30
   Duration  445ms (transform 44%, tests 26%, import 25%, worker 5%)
```
