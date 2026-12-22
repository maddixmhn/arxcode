import { describe, expect, test } from "bun:test"
import { parse, report, run, status, template } from "./contract"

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
