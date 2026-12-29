import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { EOL } from "node:os"
import { Effect, Option } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { REPORT_FILE, TASK_FILE, parse, report, run } from "../../../services/task/contract"
import { approval, taskPath } from "../../../services/task/workspace"

export default Runtime.handler(
  Commands.commands.task.commands.check,
  Effect.fn("cli.task.check")(function* (input) {
    const cwd = process.cwd()
    const file = yield* Effect.try(() => taskPath(cwd, TASK_FILE))
    if (!existsSync(file)) {
      process.stderr.write(`No ${TASK_FILE}. Start with: arxcode task init "your goal"${EOL}`)
      process.exitCode = 1
      return
    }
    const contract = parse(readFileSync(file, "utf8"))
    const digest = approval(cwd, contract.verify)
    if (contract.verify.length && Option.getOrUndefined(input.approve) !== digest) {
      const fa = (process.env.LC_ALL || process.env.LANG || "").startsWith("fa")
      process.stderr.write(
        [
          fa
            ? "این دستورها می‌توانند به شبکه وصل شوند یا فایل‌های خارج از پروژه را تغییر دهند. برای تأیید، دستور آخر را اجرا کنید."
            : "These commands can access the network or change files outside the project. Run the last line to approve.",
          JSON.stringify(cwd),
          ...contract.verify.map((command) => JSON.stringify(command)),
          `arxcode task check --approve ${digest}`,
          "",
        ].join(EOL),
      )
      process.exitCode = 1
      return
    }
    const output = yield* Effect.try(() => taskPath(cwd, REPORT_FILE))
    const result = report(contract, run(contract.verify, cwd))
    yield* Effect.try(() => taskPath(cwd, REPORT_FILE))
    writeFileSync(output, result.text)
    process.stdout.write(result.text)
    if (result.status !== "DONE") process.exitCode = 1
  }),
)
