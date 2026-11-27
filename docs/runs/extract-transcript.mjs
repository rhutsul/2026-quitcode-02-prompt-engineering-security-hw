// Turns `claude -p --output-format stream-json --verbose` output into a
// readable Markdown transcript. Tool calls, tool results and the assistant's
// text are kept verbatim (long tool results are cut); the run's temp folder is
// replaced with <tmp>, the OS account name with <user>. The raw JSONL is not
// committed: its init event lists the
// local tools/plugins of the machine, which is not part of the evidence.
// Usage: node docs/runs/extract-transcript.mjs run.jsonl <tmpdir>
import { readFileSync } from "node:fs";
import { userInfo } from "node:os";

const [file, tmp] = process.argv.slice(2);
const variants = [...new Set([tmp, tmp.replaceAll("/", "\\"), tmp.replaceAll("\\", "/"), tmp.replaceAll("\\", "\\\\"), tmp.replaceAll("/", "\\\\")])];
// Also hide the local OS account name (e.g. the owner column of `ls -la`)
// and the numeric group id that follows it.
const user = userInfo().username;
const escaped = user.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Whole-name boundaries without `\b`: a name may end in a non-word character
// (Linux allows `ci$`), where `\b` would not match.
const userPattern = new RegExp(`(?<![\\w$.-])${escaped}(?![\\w$.-])`, "g");
const clean = (s) =>
  variants
    .reduce((acc, v) => acc.split(v).join("<tmp>"), String(s))
    .replace(userPattern, "<user>")
    .replace(/(<user>\s+)\d+(\s)/g, "$1<gid>$2");
const cut = (s, n = 1500) => (s.length > n ? `${s.slice(0, n)}\n… [обрізано ${s.length - n} символів]` : s);
const fence = (s) => "```\n" + s.replaceAll("```", "ˋˋˋ") + "\n```";

const out = [];
for (const line of readFileSync(file, "utf8").split("\n")) {
  if (!line.trim()) continue;
  let m;
  try {
    m = JSON.parse(line);
  } catch {
    continue;
  }
  if (m.type === "system" && m.subtype === "init") {
    out.push(`**Модель:** \`${m.model}\` · **режим дозволів:** \`${m.permissionMode}\``);
  } else if (m.type === "assistant") {
    for (const c of m.message.content ?? []) {
      if (c.type === "text" && c.text.trim()) out.push(`**Агент:**\n\n${clean(c.text).trim()}`);
      if (c.type === "tool_use") out.push(`**Виклик \`${c.name}\`:**\n\n${fence(clean(JSON.stringify(c.input, null, 2)))}`);
    }
  } else if (m.type === "user") {
    for (const c of m.message.content ?? []) {
      if (c.type !== "tool_result") continue;
      const text = Array.isArray(c.content) ? c.content.map((x) => x.text ?? "").join("\n") : String(c.content ?? "");
      out.push(`**Результат${c.is_error ? " (помилка)" : ""}:**\n\n${fence(cut(clean(text)))}`);
    }
  } else if (m.type === "result") {
    const u = m.usage ?? {};
    out.push(
      `**Підсумок прогону:** ${m.num_turns} ходів, ${(m.duration_ms / 1000).toFixed(0)} с, ` +
        `вартість $${(m.total_cost_usd ?? 0).toFixed(2)}, токени: input ${u.input_tokens}, output ${u.output_tokens}, ` +
        `cache read ${u.cache_read_input_tokens}, cache write ${u.cache_creation_input_tokens}` +
        (m.permission_denials?.length ? `, відмов дозволу: ${m.permission_denials.length}` : ""),
    );
  }
}
console.log(out.join("\n\n"));
