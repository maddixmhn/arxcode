import { describe, expect, test } from "bun:test"
import { linkSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { approval, taskPath } from "./workspace"
import { REPORT_FILE, parse, report, run, status, template } from "./contract"

describe("task contract", () => {
  test("template round-trips", () => {
    const c = parse(template("Ship login"))
    expect(c.goal).toBe("Ship login")
    expect(c.done).toEqual([{ checked: false, text: "First observable result" }])
    expect(c.verify).toEqual(["echo replace me with a real check"])
  })

  test("status is honest", () => {
    const c = { goal: "g", done: [{ checked: true, text: "a" }], verify: ["true"] }
    expect(status(c, [])).toBe("UNPROVEN")
    expect(status(c, run(["true"], "."))).toBe("DONE")
    expect(status(c, run(["false"], "."))).toBe("NOT DONE")
    expect(status({ ...c, done: [{ checked: false, text: "a" }] }, run(["true"], "."))).toBe("NOT DONE")
  })

  test("report shows failing proof", () => {
    const c = { goal: "g", done: [], verify: ["echo boom && exit 3"] }
    const r = report(c, run(c.verify, "."))
    expect(r.status).toBe("NOT DONE")
    expect(r.text).toContain("FAIL")
    expect(r.text).toContain("boom")
  })
})

describe("task approval", () => {
  test("binds approval to the directory and ordered commands", () => {
    const digest = approval(".", ["true", "false"])
    expect(approval("./", ["true", "false"])).toBe(digest)
    expect(approval("..", ["true", "false"])).not.toBe(digest)
    expect(approval(".", ["false", "true"])).not.toBe(digest)
    expect(approval(".", ["true", "true"])).not.toBe(digest)
  })

  test("rejects redirected task directories and reports", () => {
    const root = mkdtempSync(join(tmpdir(), "arx-check-"))
    try {
      const dir = join(root, ".arx")
      symlinkSync(root, dir, "junction")
      expect(() => taskPath(root, REPORT_FILE)).toThrow()
      unlinkSync(dir)
      mkdirSync(dir)
      const file = taskPath(root, REPORT_FILE)
      writeFileSync(file, "previous report")
      expect(taskPath(root, REPORT_FILE)).toBe(file)
      linkSync(file, join(root, "other"))
      expect(() => taskPath(root, REPORT_FILE)).toThrow()
    } finally {
      rmSync(root, { force: true, recursive: true })
    }
  })
})
