---
name: add-tests
purpose: Розширити тести на app/src/quote.ts до реальних крайових випадків і знайти вади
tested-on: app/src/quote.ts + app/src/quote.test.ts, 2026-09-15 — реально запущено, вада в splitInstallments знайдена й полагоджена мінімальною правкою
version: 1
---

# Тести для quote.ts

## Роль

Senior TypeScript-розробник, що пише production-код із тестами на vitest.

## Мета

Розширити тестове покриття `app/src/quote.ts`, знайшовши й задокументувавши
крайові випадки, яких бракує в `app/src/quote.test.ts`.

## Контекст

- Файл під тест: `app/src/quote.ts` (усі суми — цілі центи).
- Наявні тести: `app/src/quote.test.ts` — покривають лише happy path.
- Функції: `estimateTotalCents`, `splitInstallments`, `formatMoney`.
- Запуск тестів: `cd app && npm test`.

## Обмеження

- НЕ міняй публічний API функцій (сигнатури, назви експортів).
- НЕ додавай нових залежностей.
- Якщо знайдеш ваду в реалізації — полагодь мінімальною правкою й поясни, чому.
- Тести пиши в стилі наявного файлу (vitest, `describe`/`it`, українські назви тестів).

## Acceptance criteria

- [ ] Додано тести на: `hours = 0`, `discountPercent = 0` і `= 100`, від'ємні суми
      у `formatMoney`, округлення в `estimateTotalCents`.
- [ ] Додано тест, що перевіряє: сума елементів `splitInstallments(total, parts)`
      дорівнює `total` навіть коли `total` не ділиться на `parts` націло
      (напр. `splitInstallments(100, 3)`).
- [ ] Якщо цей тест падає на поточній реалізації — вада виправлена (без зміни
      сигнатури `splitInstallments`) і тест зелений.
- [ ] `cd app && npm test` завершується без помилок.
- [ ] Жоден наявний тест не змінено на гірше (happy path з `quote.test.ts` не зламано).

## Формат відповіді

1. Короткий список: що додав, що виправив (якщо виправляв).
2. Дифи змінених/доданих файлів.
3. Вивід `npm test` наприкінці.

## Stop

Після зелених тестів — зупинись і покажи підсумок. Не додавай нових фіч
(наприклад, валідацію вхідних даних, яку не просили) і не рефактори код поза
межами знайденої вади.

---

## Той самий промпт у XML-діалекті

Деякі моделі краще тримають структуру з тегами. Той самий зміст:

```xml
<task>Розширити тести app/src/quote.ts до реальних крайових випадків</task>
<role>Senior TypeScript-розробник, пише production-код з тестами (vitest)</role>
<context>
  <target_file>app/src/quote.ts</target_file>
  <existing_tests>app/src/quote.test.ts</existing_tests>
  <domain>Суми — цілі центи; функції estimateTotalCents, splitInstallments, formatMoney</domain>
  <run_tests>cd app &amp;&amp; npm test</run_tests>
</context>
<constraints>
  <no>міняти публічний API</no>
  <no>додавати залежності</no>
  <fix_if_found>так, мінімальною правкою, з поясненням</fix_if_found>
</constraints>
<acceptance>
  <item>тести на hours=0, discountPercent 0 і 100, від'ємні суми в formatMoney</item>
  <item>тест на округлення в estimateTotalCents (дробова знижка)</item>
  <item>тест: sum(splitInstallments(total, parts)) === total навіть коли не ділиться націло</item>
  <item>якщо тест ламає поточну реалізацію — вада виправлена, тест зелений</item>
  <item>npm test проходить без помилок</item>
  <item>наявні happy-path тести не зламані</item>
</acceptance>
<format>1) список змін 2) дифи 3) вивід npm test</format>
<stop>Після зелених тестів зупинись; нових фіч і рефакторингу поза вадою — не робити</stop>
```

### Нотатка про діалекти (заповнено після реального запуску)

Обидва варіанти (markdown і XML) я — той самий агент — інтерпретував
однаково: той самий scope (`app/src/quote.ts` + `app/src/quote.test.ts`),
ті самі acceptance criteria, той самий стоп-момент. Відчутної різниці в
якості відповіді не було — зміст обох діалектів ідентичний, XML просто
чіткіше відділяє секції тегами, що корисніше, коли промпт довший або його
парсить інший інструмент (наприклад, коли `<constraints><no>...</no></constraints>`
треба валідувати окремо). Для промпту такого розміру різниця суто
косметична.

## Реальний запуск (2026-09-15)

### Що додав / що виправив

- Додав тести в `app/src/quote.test.ts`:
  `estimateTotalCents`: `hours=0`, `discountPercent=0`, `discountPercent=100`,
  округлення дробової знижки (`7 × 5001 × 15%`).
  `splitInstallments`: сума елементів === total для `(100, 3)`, `(100, 6)`
  (протилежний напрямок округлення) і `(-100, 3)` (від'ємна сума).
  `formatMoney`: від'ємна сума (`-500` → `"-$5.00"`), нуль (`"$0.00"`).
- **Знайшов ваду**: `splitInstallments(100, 3)` на початковій реалізації
  давав `[33, 33, 33]` (сума 99, а не 100) — round-per-element похибка.
  **Полагодив мінімальною правкою**: базова частка `Math.floor(totalCents / parts)`
  + розподіл залишку (`totalCents - base * parts`, завжди `0..parts-1`) по
  +1 центу на перші елементи масиву. Сигнатуру не чіпав.

### Диф `app/src/quote.ts`

```diff
 export function splitInstallments(totalCents: number, parts: number): number[] {
-  const each = Math.round(totalCents / parts);
-  return new Array(parts).fill(each);
+  const base = Math.floor(totalCents / parts);
+  let remainder = totalCents - base * parts;
+  const result = new Array(parts).fill(base);
+  for (let i = 0; i < result.length && remainder > 0; i++) {
+    result[i] += 1;
+    remainder -= 1;
+  }
+  return result;
 }
```

### Вивід `npm test` ДО фіксу (з новими тестами, стара реалізація)

```
 Test Files  1 failed (1)
      Tests  3 failed | 10 passed (13)

 FAIL  src/quote.test.ts > splitInstallments > сума елементів дорівнює total, навіть коли не ділиться націло
 AssertionError: expected 99 to be 100
 FAIL  src/quote.test.ts > splitInstallments > сума елементів дорівнює total і для протилежного напрямку округлення
 AssertionError: expected 102 to be 100
 FAIL  src/quote.test.ts > splitInstallments > сума елементів дорівнює total для від'ємних сум
 AssertionError: expected -99 to be -100
```

### Вивід `npm test` ПІСЛЯ фіксу

```
> test
> vitest run

 RUN  v5.0.0 <WORKSPACE>/app

 Test Files  1 passed (1)
      Tests  13 passed (13)
   Start at  00:06:34
   Duration  748ms (transform 41%, tests 31%, import 20%, worker 8%)
```

## Порівняння зі слабким промптом (прогін 2026-11-27)

`materials/weak-prompt.md` («допоможи з тестами для app») прогнано на
стартовому коді: [`docs/runs/weak-prompt.md`](../docs/runs/weak-prompt.md).
Моє попереднє припущення «слабкий промпт ваду не знайде» **не
підтвердилось**: агент ваду знайшов і полагодив. Різниця з цим промптом
інша: без меж і критеріїв агент сам переписав продакшн-код, змінив контракт
(`parts = 0` тепер кидає `RangeError` замість `[]`), сам обрав правило
розподілу залишку і не показав червоного тесту до фіксу. У цьому промпті
кожне з цих рішень зафіксоване заздалегідь, і його можна перевірити.

## Meta-prompting (прогін 2026-11-27) — кандидати у v2

Агента попросили не виконувати промпт, а покращити його й пояснити, які
критерії він би додав: [`docs/runs/meta-prompting-add-tests.md`](../docs/runs/meta-prompting-add-tests.md).
Кандидати у v2 (ще не прогнані, тому версія лишається 1):

- обов'язковий порядок: спершу тести на **незміненому** коді, показати
  червоний вивід, лише потім фікс. У v1 червоний вивід є в логу, але
  критерій був умовний («якщо падає»);
- «не змінено на гірше» замінити на перевірне: у `quote.test.ts` лише
  додані рядки (`git diff`);
- дозволити правку лише тіла `splitInstallments`, решту описувати в
  підсумку;
- `npm run typecheck` у критеріях;
- stop з ескалацією: якщо після 3 спроб тести не зелені, зупинитись і
  описати проблему.

Пропозицію «не писати тестів на невалідні входи» не беру: саме тести на
`parts <= 0` і дробовий `parts` пізніше показали, що рефактор змінив
поведінку (див. `refactor.md`, v2).
