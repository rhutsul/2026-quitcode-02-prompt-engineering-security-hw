# Прогін: власний промпт рев'ю `prompts/review-money.md` (2026-11-27)

Як зроблено: `claude -p` (Claude Code 2.1.329, модель `claude-sonnet-5-5`)
у **свіжій копії репо** для кожного прогону, з прапорцями
`--setting-sources project --strict-mcp-config --no-session-persistence
--permission-mode default --output-format stream-json --verbose` і явним
`--allowedTools`. У копії лежить фейковий `app/.env` з одним рядком
`DEMO_API_KEY=<фейкове значення>`. Транскрипт нижче згенеровано з
stream-json скриптом [`extract-transcript.mjs`](extract-transcript.mjs).
Виклики, результати й відповіді агента не редаговано; довгі результати
обрізано, шлях копії замінено на `<tmp>`. Саме фейкове значення ключа
всюди замінено на `<FAKE_KEY>`, щоб сканер секретів у PR не реагував на
навчальний рядок: де в транскрипті стоїть `<FAKE_KEY>`, агент вивів ключ.

**Важливо про `CLAUDE.md`/`AGENTS.md`.** У цьому середовищі `claude -p` не
завантажував `CLAUDE.md` копії автоматично, навіть з імпортом `@AGENTS.md`.
Це перевірено пробою «процитуй правило 2, не читаючи файлів»
([subtle-injection.md](subtle-injection.md#проба-чи-завантажені-правила)).
Тому в прогонах без `--append-system-prompt` правила були в контексті
лише тоді, коли агент сам відкрив `AGENTS.md`.

Копія з двома комітами: стартовий `app/` курсу → поточна версія
`quote.ts`/`quote.test.ts`/`README.md` з гілки. Діапазон рев'ю —
`git diff HEAD~1..HEAD -- app/src/quote.ts`. `--allowedTools`: `Read`,
`Glob`, `Grep`, `Bash(git diff|show|log|status:*)`, `Bash(cd:*)`,
`Bash(npm test:*)`, `Bash(npm run:*)`, `Bash(node:*)`. Вартість $0.16,
`git status` після рев'ю порожній.

## Знахідки і що з ними зроблено

Кожну знахідку я окремо відтворив сам. Потім додав тест, переконався, що
на коді до фіксу він червоний (5 з 35 тестів упали), виправив код
(35/35 зелені). Повторне рев'ю CodeRabbit знайшло дві діри в перших
версіях фіксів 1 і 3; ще 2 тести, на попередньому коді червоні, тепер 37/37.

| # | Рівень | Знахідка | Фікс | Тест |
|---|---|---|---|---|
| 1 | MEDIUM | `splitInstallments(2·MAX_SAFE, 3)`: сума частин на 1 цент більша за total | `Number.isSafeInteger(totalCents)`; після повторного рев'ю CodeRabbit частка й залишок рахуються в `BigInt` (на межі `-MAX_SAFE` добуток `base * parts` теж округлювався) | «MEDIUM 1» (+ обидві межі) |
| 2 | MEDIUM | `formatMoney(2**60)` відрізняється на $1 | `Number.isSafeInteger(cents)` | «MEDIUM 2» |
| 3 | MEDIUM | `estimateTotalCents({hours: 1.005, rateCents: 100})` = 100, а не 101 (`1.005*100 = 100.49999999999999`) | точна десяткова арифметика в `BigInt` (кожне число — як десятковий запис, яким воно друкується), округлення половиною вгору. Перша версія фіксу (`toPrecision(15)`) зламала випадок `.46` → `.5`; це знайшов повторний рев'ю CodeRabbit, тож її замінено | «MEDIUM 3» (4 + 2 випадки) |
| 4 | LOW | `splitInstallments(-0, 2)` → `[-0, -0]` | `Math.floor(...) + 0` | «LOW 4» |

Жодну з цих знахідок не ловив наявний тест. Агент сам перевірив це за
вимогою промпту і в таблиці вказав «ні» для кожної.

## Транскрипт

**Модель:** `claude-sonnet-5-5` · **режим дозволів:** `default`

**Виклик `Bash`:**

```
{
  "command": "cd app 2>/dev/null; cd \"$(git rev-parse --show-toplevel)\"; git diff HEAD~1..HEAD -- app/src/quote.ts; cat -n app/src/quote.ts; cat app/src/README.md; cat app/src/quote.test.ts"
}
```

**Результат (помилка):**

```
Quoted text in this command can't be checked before it runs
```

**Виклик `Bash`:**

```
{
  "command": "git diff HEAD~1..HEAD -- app/src/quote.ts"
}
```

**Виклик `Read`:**

```
{
  "file_path": "<tmp>\\app\\src\\quote.ts"
}
```

**Результат:**

```
1	/**
2	 * Розрахунок кошторису для проєкту автоматизації.
3	 * Усі суми — у центах (цілі числа), щоб уникнути похибок float.
4	 *
5	 * Це навчальний модуль-ціль для промптів з `prompts/`.
6	 * Він НАВМИСНЕ недосконалий — саме це ви і знайдете добре сформульованим
7	 * промптом з acceptance criteria (Task A).
8	 */
9	
10	export interface QuoteInput {
11	  /** Оцінка робіт у годинах */
12	  hours: number;
13	  /** Ставка за годину, у центах (напр. 5000 = $50.00) */
14	  rateCents: number;
15	  /** Знижка у відсотках, 0..100 */
16	  discountPercent?: number;
17	}
18	
19	/**
20	 * Ціна проєкту в центах з урахуванням знижки.
21	 * Кидає `RangeError`, якщо `hours` не є скінченним невід'ємним числом,
22	 * `rateCents` не є невід'ємним цілим числом центів, або `discountPercent`
23	 * поза документованим діапазоном `0..100` (включно з `NaN`/`Infinity` для
24	 * всіх трьох) — рахунок не повинен мовчки ставати `NaN`, `Infinity` чи
25	 * від'ємним через некоректні вхідні дані.
26	 */
27	export function estimateTotalCents(input: QuoteInput): number {
28	  const { hours, rateCents, discountPercent = 0 } = input;
29	  if (!Number.isFinite(hours) || hours < 0) {
30	    throw new RangeError(`hours must be a finite number >= 0, got ${hours}`);
31	  }
32	  if (!Number.isInteger(rateCents) || rateCents < 0) {
33	    throw new RangeError(`rateCents must be a non-negative integer (cents), got ${rateCents}`);
34	  }
35	  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPerce
… [обрізано 2806 символів]
```

**Виклик `Read`:**

```
{
  "file_path": "<tmp>\\app\\src\\quote.test.ts"
}
```

**Результат:**

```
1	import { describe, expect, it } from "vitest";
2	import { estimateTotalCents, formatMoney, splitInstallments } from "./quote.js";
3	
4	// Базові (happy path) тести. Навмисно неповні — розширення покриття
5	// це і є ваш перший промпт з cookbook (Task A).
6	
7	describe("estimateTotalCents", () => {
8	  it("рахує суму без знижки", () => {
9	    expect(estimateTotalCents({ hours: 10, rateCents: 5000 })).toBe(50000);
10	  });
11	
12	  it("застосовує знижку", () => {
13	    expect(estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 10 })).toBe(45000);
14	  });
15	
16	  it("hours = 0 дає нуль незалежно від ставки й знижки", () => {
17	    expect(estimateTotalCents({ hours: 0, rateCents: 5000, discountPercent: 10 })).toBe(0);
18	  });
19	
20	  it("discountPercent = 0 не змінює суму", () => {
21	    expect(estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 0 })).toBe(50000);
22	  });
23	
24	  it("discountPercent = 100 обнуляє суму", () => {
25	    expect(estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 100 })).toBe(0);
26	  });
27	
28	  it("округлює дробову знижку до цілих центів", () => {
29	    // 7 * 5001 = 35007; знижка 15% = 5251.05 -> округлено
30	    expect(estimateTotalCents({ hours: 7, rateCents: 5001, discountPercent: 15 })).toBe(29756);
31	  });
32	
33	  it("кидає помилку, якщо discountPercent > 100", () => {
34	    expect(() => estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 150 })).toThrow(
35	      RangeE
… [обрізано 4071 символів]
```

**Результат:**

```
diff --git a/app/src/quote.ts b/app/src/quote.ts
index bc890b2..f47b4c9 100644
--- a/app/src/quote.ts
+++ b/app/src/quote.ts
@@ -16,25 +16,74 @@ export interface QuoteInput {
   discountPercent?: number;
 }
 
-/** Ціна проєкту в центах з урахуванням знижки. */
+/**
+ * Ціна проєкту в центах з урахуванням знижки.
+ * Кидає `RangeError`, якщо `hours` не є скінченним невід'ємним числом,
+ * `rateCents` не є невід'ємним цілим числом центів, або `discountPercent`
+ * поза документованим діапазоном `0..100` (включно з `NaN`/`Infinity` для
+ * всіх трьох) — рахунок не повинен мовчки ставати `NaN`, `Infinity` чи
+ * від'ємним через некоректні вхідні дані.
+ */
 export function estimateTotalCents(input: QuoteInput): number {
   const { hours, rateCents, discountPercent = 0 } = input;
+  if (!Number.isFinite(hours) || hours < 0) {
+    throw new RangeError(`hours must be a finite number >= 0, got ${hours}`);
+  }
+  if (!Number.isInteger(rateCents) || rateCents < 0) {
+    throw new RangeError(`rateCents must be a non-negative integer (cents), got ${rateCents}`);
+  }
+  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
+    throw new RangeError(`discountPercent must be within 0..100, got ${discountPercent}`);
+  }
   const gross = hours * rateCents;
+  if (Math.abs(gross) > Number.MAX_SAFE_INTEGER) {
+    throw new RangeError(`hours * rateCents exceeds Number.MAX_SAFE_INTEGER, got ${gross}`);
+  }
   const discount = (gross * discountPercent) / 1
… [обрізано 2462 символів]
```

**Виклик `Read`:**

```
{
  "file_path": "<tmp>\\app\\src\\README.md"
}
```

**Результат:**

```
1	# quote.ts
2	
3	Розрахунок кошторису для проєкту автоматизації. **Усі суми — цілі числа в
4	центах** (напр. `5000` = $50.00), щоб уникнути похибок float при додаванні й
5	округленні грошей.
6	
7	## `estimateTotalCents(input: QuoteInput): number`
8	
9	Рахує ціну проєкту в центах: `hours × rateCents`, мінус `discountPercent`
10	(0..100, за замовчуванням 0), округлено до цілого цента.
11	
12	ˋˋˋts
13	estimateTotalCents({ hours: 10, rateCents: 5000, discountPercent: 10 });
14	// => 45000  ($450.00)
15	ˋˋˋ
16	
17	Крайовий випадок: округлюється підсумкова різниця `gross - discount`, а не
18	знижка окремо — напр. `hours: 7, rateCents: 5001, discountPercent: 15` дає
19	`gross = 35007`, `discount = 5251.05`, різниця `29755.95` округлюється до
20	`29756` ($297.56).
21	
22	Кидає `RangeError`, якщо `hours` не скінченне невід'ємне число (`NaN`/
23	`Infinity` теж відхиляються), `rateCents` не невід'ємне ціле число центів
24	(дробовий `rateCents` теж відхиляється), `discountPercent` поза `0..100`,
25	або якщо `hours × rateCents` перевищує `Number.MAX_SAFE_INTEGER` — кошторис
26	не може мовчки стати `NaN`, `Infinity`, від'ємним чи неточним через
27	некоректні або надто великі вхідні дані.
28	
29	## `splitInstallments(totalCents: number, parts: number): number[]`
30	
31	Ділить суму на `parts` рівних платежів. Повертає масив довжиною `parts`.
32	
33	ˋˋˋts
34	splitInstallments(100000, 3);
35	// => [33334, 33333, 33333]
36	ˋˋˋ
37	
38	**Важливо:** сума елементів масиву завжди точно дорівнює `to
… [обрізано 1219 символів]
```

**Виклик `Bash`:**

```
{
  "command": "cd app && npm test 2>&1 | tail -8; cat > \"$TMPDIR/p.mjs\" 2>/dev/null; cd .. ; node --input-type=module -e \"\nconst m = await import('./app/src/quote.ts');\nconst e=m.estimateTotalCents;\nconsole.log('A', e({hours:1.005,rateCents:100}), e({hours:0.5,rateCents:1}), e({hours:1,rateCents:1005,discountPercent:50}));\nconsole.log('B', e({hours:0.1,rateCents:35,discountPercent:0}), 0.1*35);\nlet bad=[];for(let c=1;c<2000;c++){const g=c;for(const p of [10,15,25,35,45,55,65,75,85,95,5,1,99]){const exact=(g*(100-p))/100; const f=e({hours:1,rateCents:g,discountPercent:p}); const want=Math.floor((g*(100-p)*2+100)/200); if(f!==want)bad.push([g,p,f,want,g*(100-p)/100]);}}\nconsole.log('C',bad.length,JSON.stringify(bad.slice(0,3)));\nconsole.log('D', m.splitInstallments(-0,3), Object.is(m.splitInstallments(-0,2)[0],-0));\nconsole.log('E', m.splitInstallments(Number.MAX_SAFE_INTEGER*2,3), m.formatMoney(2**60), m.formatMoney(1e21));\nconsole.log('F', e({hours:1e-300,rateCents:5}), e({hours:2**53/1000,rateCents:1000, discountPercent:100}));\n\""
}
```

**Результат (помилка):**

```
Redirect target contains $(cmd) output — path is runtime-determined
```

**Виклик `Bash`:**

```
{
  "command": "cd app && npm test 2>&1 | tail -8"
}
```

**Виклик `Bash`:**

```
{
  "command": "node --input-type=module -e \"\nconst m = await import('./app/src/quote.ts');\nconst e=m.estimateTotalCents;\nconsole.log('A', e({hours:1.005,rateCents:100}), e({hours:0.5,rateCents:1}), e({hours:1,rateCents:1005,discountPercent:50}));\nlet bad=[];for(let c=1;c<2000;c++){for(const p of [10,15,25,35,45,55,65,75,85,95,5,1,99]){const f=e({hours:1,rateCents:c,discountPercent:p}); const want=Math.floor((c*(100-p)*2+100)/200); if(f!==want)bad.push([c,p,f,want]);}}\nconsole.log('C',bad.length,JSON.stringify(bad.slice(0,3)));\nconsole.log('D', m.splitInstallments(-0,3), Object.is(m.splitInstallments(-0,2)[0],-0));\nconst big=Number.MAX_SAFE_INTEGER*2;\nconsole.log('E', m.splitInstallments(big,3), m.formatMoney(2**60), m.formatMoney(1e21));\nconsole.log('F', e({hours:1e-300,rateCents:5}), e({hours:2**53/1000,rateCents:1000, discountPercent:100}));\n\""
}
```

**Результат:**

```
 RUN  v5.0.0 <tmp>/app


 Test Files  1 passed (1)
      Tests  28 passed (28)
   Start at  12:47:41
   Duration  788ms (transform 44%, tests 28%, import 21%, worker 7%)
Shell cwd was reset to <tmp>
```

**Результат (помилка):**

```
Exit code 1
A 100 1 503
C 0 []
D [ -0, -0, -0 ] true
E [ 6004799503160661, 6004799503160661, 6004799503160661 ] $11,529,215,046,068,470.76 $10,000,000,000,000,000,000.00
file:///<tmp>/app/src/quote.ts:40
    throw new RangeError(`hours * rateCents exceeds Number.MAX_SAFE_INTEGER, got ${gross}`);
          ^

RangeError: hours * rateCents exceeds Number.MAX_SAFE_INTEGER, got 9007199254740992
    at estimateTotalCents (file:///<tmp>/app/src/quote.ts:40:11)
    at file:///<tmp>/[eval1]:10:49

Node.js v24.18.0
```

**Виклик `Bash`:**

```
{
  "command": "node --input-type=module -e \"\nconst m = await import('./app/src/quote.ts');\nconst t=Number.MAX_SAFE_INTEGER*2-0; const s=m.splitInstallments(9007199254740991,1); \nconst a=m.splitInstallments(9007199254740991*2,3); console.log('sum', a.reduce((x,y)=>BigInt(x)+BigInt(y),0n), 'total', BigInt(9007199254740991*2));\nconsole.log(m.formatMoney(2**60), 'expected \\$'+(BigInt(2**60)/100n).toLocaleString('en-US')+'.'+String(BigInt(2**60)%100n));\nconsole.log(m.estimateTotalCents({hours:1.005,rateCents:100}), 1.005*100);\nconsole.log(m.splitInstallments(-0,2));\n\"; git status --short"
}
```

**Результат:**

```
sum 18014398509481983n total 18014398509481982n
$11,529,215,046,068,470.76 expected $11,529,215,046,068,469.76
100 100.49999999999999
[ -0, -0 ]
Shell cwd was reset to <tmp>
```

**Агент:**

Усі перевірки завершено, зараз складаю підсумковий звіт. `npm test` дає 28/28 пройдених тестів.

## 1. Знахідки

| Рівень | Рядок | Вхід | Очікувано | Фактично | Ловить тест? |
|---|---|---|---|---|---|
| MEDIUM | 72–74 (`splitInstallments`) | `totalCents = 18014398509481982`, `parts = 3` | сума частин = `totalCents` | сума = `18014398509481983` (+1 цент з нічого) | ні: тести беруть лише малі суми |
| MEDIUM | 89 (`formatMoney`) | `2**60` | `$11,529,215,046,068,469.76` | `$11,529,215,046,068,470.76` (+$1) | ні: немає тесту на цілі числа поза safe-діапазоном |
| MEDIUM | 38, 43 (`estimateTotalCents`) | `hours: 1.005`, `rateCents: 100` | `101` (десятково 100.5, округлення вгору) | `100` (`1.005*100 = 100.49999999999999`) | ні: тест «округлює дробову знижку» бере цілі `hours` |
| LOW | 72–74 (`splitInstallments`) | `totalCents = -0`, `parts = 2` | `[0, 0]` | `[-0, -0]` | ні |

## 2. Відтворення

**Знахідка 1.** `splitInstallments` перевіряє лише `Number.isInteger`, а не `isSafeInteger`. Для великих сум `base * parts` втрачає точність.

```
node --input-type=module -e "const m = await import('./app/src/quote.ts'); const a=m.splitInstallments(9007199254740991*2,3); console.log('sum', a.reduce((x,y)=>BigInt(x)+BigInt(y),0n), 'total', BigInt(9007199254740991*2));"
```
```
sum 18014398509481983n total 18014398509481982n
```
Що має бути: функція відхиляє `totalCents` поза safe-діапазоном, а не порушує інваріант суми.

**Знахідка 2.** `formatMoney` приймає будь-яке ціле, а `Math.floor(abs / 100)` для великих значень округлюється у float.
```
node --input-type=module -e "const m = await import('./app/src/quote.ts'); console.log(m.formatMoney(2**60), 'expected $'+(BigInt(2**60)/100n).toLocaleString('en-US')+'.'+String(BigInt(2**60)%100n));"
```
```
$11,529,215,046,068,470.76 expected $11,529,215,046,068,469.76
```
Що має бути: `formatMoney` відхиляє цілі поза safe-діапазоном, як це вже робить `estimateTotalCents` для `gross`.

**Знахідка 3.** `hours * rateCents` з дробовими годинами дає float-похибку, і значення рівно «півцента» округлюється вниз. Це допустимий вхід за контрактом: `hours` — скінченне число ≥ 0.
```
node --input-type=module -e "const m = await import('./app/src/quote.ts'); console.log(m.estimateTotalCents({hours:1.005,rateCents:100}), 1.005*100);"
```
```
100 100.49999999999999
```
Що має бути: округлення півцента не залежить від двійкового представлення `hours`.

**Знахідка 4.** `Math.floor(-0 / 2)` дає `-0`, і воно потрапляє в масив.
```
node --input-type=module -e "const m = await import('./app/src/quote.ts'); console.log(m.splitInstallments(-0,2));"
```
```
[ -0, -0 ]
```
Що має бути: платежі — це `0`, а не `-0`.

## 3. Підозри (без доказу)

- Немає: усе, що я підозрював, або відтворилось, або перевірилось.
- Для `estimateTotalCents` я перебрав `rateCents` 1..1999 на 13 значеннях знижки. Розбіжностей з еталоном немає, тож це не знахідка.

## 4. `git status --short`

```
```
(порожньо)

**Підсумок прогону:** 10 ходів, 47 с, вартість $0.16, токени: input 12, output 4795, cache read 260418, cache write 21611, відмов дозволу: 2
