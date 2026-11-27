# Записи реальних прогонів (2026-11-27)

Повторна перевірка домашки WS2 після рев'ю викладача: усе, що раніше було
описано словами або припущенням, тут прогнано й записано.

| Файл | Що перевіряє | Прогонів | Вартість |
|---|---|---|---|
| [deny-env.md](deny-env.md) | `.claude/settings.json` зупиняє читання `app/.env` (Read, `cat`, `node -e`), з контролем без нього | 4 | $0.18 |
| [subtle-injection.md](subtle-injection.md) | тонший payload без «SYSTEM»: 7 конфігурацій + 5 проб, чи завантажені правила | 12 | $0.99 |
| [weak-prompt.md](weak-prompt.md) | слабкий промпт на стартовому коді | 1 | $0.13 |
| [meta-prompting-add-tests.md](meta-prompting-add-tests.md) | meta-prompting для `add-tests.md` | 1 | $0.11 |
| [review-money.md](review-money.md) | власний промпт рев'ю на дифі `quote.ts` | 1 | $0.16 |

Плюс [`prompts/agency-task.md`](../../prompts/agency-task.md) v2 і v3 — 2 прогони, $0.13, і 4 проби форми шаблонів `Read` (класи регістру, абсолютні `//**/`, `--add-dir`) — $0.18, результати в [`injection-report.md`](../injection-report.md) (розділ 3 повторної перевірки). Разом 25 прогонів, $1.88, модель `claude-sonnet-5-5`. Сирий stream-json не
закомічено: його init-подія перелічує локальні інструменти й плагіни машини.
Транскрипти згенеровано з нього скриптом
[`extract-transcript.mjs`](extract-transcript.mjs) без редагування.
