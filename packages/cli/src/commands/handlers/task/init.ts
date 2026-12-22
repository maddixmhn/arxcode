import { EOL } from "node:os"
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { Effect, Option } from "effect"
import { Commands } from "../../commands"
import { Runtime } from "../../../framework/runtime"
import { TASK_FILE, template } from "../../../services/task/contract"

export default Runtime.handler(
  Commands.commands.task.commands.init,
  Effect.fn("cli.task.init")(function* (input) {
    if (existsSync(TASK_FILE)) {
      process.stderr.write(`${TASK_FILE} already exists. Edit it or delete it first.${EOL}`)
      process.exitCode = 1
      return
    }
    mkdirSync(dirname(TASK_FILE), { recursive: true })
    writeFileSync(TASK_FILE, template(Option.getOrUndefined(input.goal) ?? ""))
    process.stdout.write(`Wrote ${TASK_FILE}. Fill in "Done when" and "Verify", then run: arxcode task check${EOL}`)
  }),
)
