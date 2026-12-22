// ARX task contract: a small markdown file (.arx/task.md) that says what
// "done" means for a task and how to prove it.
import { spawnSync } from "node:child_process"

export const TASK_FILE = ".arx/task.md"
export const REPORT_FILE = ".arx/report.md"

export interface Contract {
  goal: string
  done: { text: string; checked: boolean }[]
  verify: string[]
}

export function template(goal: string) {
  return [
    "# Task",
    "",
    "## Goal",
    goal || "Describe the outcome in one sentence.",
    "",
    "## Done when",
    "- [ ] First observable result",
    "",
    "## Verify",
    "One shell command per line. Every command must exit 0.",
    "```sh",
    "echo replace me with a real check",
    "```",
    "",
    "## Out of scope",
    "- ",
    "",
  ].join("\n")
}

function section(md: string, name: string) {
  const re = new RegExp(`^##\\s+${name}\\s*$([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, "im")
  return re.exec(md)?.[1] ?? ""
}

export function parse(md: string): Contract {
  const goal = section(md, "Goal").trim()
  const done = [...section(md, "Done when").matchAll(/^\s*[-*]\s+\[([ xX])\]\s+(.+)$/gm)].map((m) => ({
    checked: m[1] !== " ",
    text: m[2].trim(),
  }))
  const block = /```[a-z]*\n([\s\S]*?)```/.exec(section(md, "Verify"))?.[1] ?? ""
  const verify = block
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
  return { goal, done, verify }
}

export interface Result {
  command: string
  ok: boolean
  code: number | null
  output: string
}

export function run(commands: string[], cwd: string): Result[] {
  return commands.map((command) => {
    const r = spawnSync(command, { cwd, shell: true, encoding: "utf8", timeout: 10 * 60_000 })
    const output = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split("\n").slice(-15).join("\n")
    return { command, ok: r.status === 0, code: r.status, output }
  })
}

export type Status = "DONE" | "NOT DONE" | "UNPROVEN"

export function status(c: Contract, results: Result[]): Status {
  if (results.some((r) => !r.ok)) return "NOT DONE"
  if (c.done.some((d) => !d.checked)) return "NOT DONE"
  if (results.length === 0) return "UNPROVEN"
  return "DONE"
}

export function report(c: Contract, results: Result[]) {
  const s = status(c, results)
  const lines = [`# Status: ${s}`, "", `Goal: ${c.goal || "(missing)"}`, "", "## Done when"]
  for (const d of c.done) lines.push(`- [${d.checked ? "x" : " "}] ${d.text}`)
  if (c.done.length === 0) lines.push("- (no items)")
  lines.push("", "## Proof")
  for (const r of results) {
    lines.push(`- ${r.ok ? "PASS" : "FAIL"} \`${r.command}\` (exit ${r.code ?? "timeout"})`)
    if (!r.ok && r.output) lines.push("  ```", ...r.output.split("\n").map((l) => "  " + l), "  ```")
  }
  if (results.length === 0) lines.push("- No verify commands, so nothing is proven.")
  return { status: s, text: lines.join("\n") + "\n" }
}
