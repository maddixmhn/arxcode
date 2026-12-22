import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { EOL } from "node:os"
import { Effect } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { REPORT_FILE, TASK_FILE, parse, report, run } from "../../../services/task/contract"

export default Runtime.handler(
  Commands.commands.task.commands.check,
  Effect.fn("cli.task.check")(function* () {
    if (!existsSync(TASK_FILE)) {
      process.stderr.write(`No ${TASK_FILE}. Start with: arxcode task init "your goal"${EOL}`)
      process.exitCode = 1
      return
    }
    const contract = parse(readFileSync(TASK_FILE, "utf8"))
    const result = report(contract, run(contract.verify, process.cwd()))
    writeFileSync(REPORT_FILE, result.text)
    process.stdout.write(result.text)
    if (result.status !== "DONE") process.exitCode = 1
  }),
)
