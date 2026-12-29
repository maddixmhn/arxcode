// Loaded by Rune's Review plugin in the desktop artifact only.
module.exports = function register(ctx, activeFile) {
  const app = ctx.GetService("App")
  if (app.Platform === "web") return
  const dialog = ctx.GetService("Dialog")
  const sessions = ctx.GetService("Sessions")
  const label = (en, fa) => app.Locale().split("-")[0] === "fa" ? fa : en
  const updates = label("ARX Code updates", "به‌روزرسانی ARX Code")
  ctx.AddCommand({
    id: "arx-releases",
    title: updates,
    async run() {
      if (await dialog.ConfirmAsync({
        title: updates,
        body: label("Installed version ", "نسخهٔ نصب‌شده ") + app.Version,
        confirmLabel: label("Open GitHub Releases", "نمایش نسخه‌ها در گیت‌هاب"),
        cancelLabel: label("Close", "بستن"),
      })) ctx.GetService("System").OpenExternal("https://github.com/maddixmhn/arxcode/releases")
    },
  })

  const pending = new Set()
  for (const accept of [true, false]) {
    const title = accept
      ? label("Stage selected file", "افزودن فایل انتخابی به مرحلهٔ ثبت")
      : label("Set aside selected changes", "کنار گذاشتن تغییرات فایل انتخابی")
    ctx.AddCommand({
      id: accept ? "arx-stage" : "arx-refuse",
      title,
      requiresSession: true,
      async run() {
        const session = sessions.Routed()
        if (!session || session.serverId !== "local" || session.busy || pending.has(session.directory))
          return dialog.AlertAsync({ title, body: label("Choose an idle local session.", "یک نشست محلی بدون کار در حال اجرا انتخاب کنید.") })
        const cwd = session.directory
        const file = activeFile(session.id)
        if (!file || /[\\:\x00-\x1f]/.test(file) || file.split("/").some(part => !part || part === "." || part === ".." || part.toLowerCase() === ".git"))
          return dialog.AlertAsync({ title, body: label("Select a file in Review.", "در بخش بازبینی یک فایل انتخاب کنید.") })
        pending.add(cwd)
        const git = async (...args) => {
          const result = await ctx.GetService("Process").RunAsync({
            program: "git", cwd, timeout: 30,
            args: ["--literal-pathspecs", "-c", "core.fsmonitor=false", ...args],
          })
          if (!result.ok || result.timedOut) throw new Error("git")
          return result.stdout.trimEnd()
        }
        try {
          const dirs = (await git("rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir")).split(/\r?\n/)
          if (dirs.length !== 2 || dirs[0] === dirs[1] || await git("rev-parse", "--show-prefix")) throw new Error("worktree")
          const snapshot = async () => {
            const status = await git("status", "--porcelain=v1", "--untracked-files=all", "--", file)
            if (!/^( M| D|\?\?) [^\r\n]+$/.test(status)) throw new Error("status")
            return status + (status.startsWith(" D") ? "" : await git("hash-object", "--no-filters", "--", file))
          }
          const before = await snapshot()
          const args = accept ? ["add", "--", file] : ["stash", "push", "--include-untracked", "--", file]
          if (!await dialog.ConfirmAsync({
            title, body: cwd + "\n" + "git " + args.slice(0, -1).join(" ") + " " + JSON.stringify(file),
            confirmLabel: title, cancelLabel: label("Cancel", "لغو"), destructive: !accept,
          })) return
          const current = sessions.Routed()
          if (!current || current.id !== session.id || current.busy || current.serverId !== "local" ||
              current.directory !== cwd || activeFile(current.id) !== file || before !== await snapshot()) throw new Error("changed")
          await git(...args)
          await dialog.AlertAsync({ title, body: accept ? label("File staged.", "فایل آمادهٔ ثبت شد.") : label("Saved in Git stash.", "تغییرات در Git stash ذخیره شد.") })
        } catch {
          await dialog.AlertAsync({ title, body: label("Check Git status. Choose one unstaged file in a linked worktree and retry.", "وضعیت گیت را بررسی کنید. در پوشهٔ کاری جدا، یک فایل آماده‌نشده برای ثبت انتخاب و دوباره تلاش کنید.") })
        } finally {
          pending.delete(cwd)
        }
      },
    })
  }
}
