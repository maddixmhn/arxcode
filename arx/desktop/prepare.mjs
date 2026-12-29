// Apply only to an ephemeral Actions checkout, never to the developer's checkout.
import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"

if (process.env.GITHUB_ACTIONS !== "true") throw new Error("Run in the desktop packaging job")
const root = resolve("packages/desktop")
const changes = new Map()
function patch(file, before, after, count = 1) {
  const path = resolve(root, file)
  const source = changes.get(path) ?? readFileSync(path, "utf8")
  if (source.split(before).length !== count + 1) throw new Error("Review upstream changes in " + file)
  changes.set(path, source.replaceAll(before, () => after))
}

const review = "plugins/review/init.js"
const actions = readFileSync(new URL("./actions.cjs", import.meta.url), "utf8")
  .replace("module.exports = function register", "function registerArx")
patch("plugins/review/plugin.toml", 'id = "review"', 'id = "review"\ncapabilities = ["process"]')
patch(review, "const plugin = require", actions + "\nconst plugin = require")
patch(review, "    // Track the routed session", `    registerArx(ctx, (sid) => {
        const doc = getPanel().doc(env, sid);
        return doc.Source() === "git" ? doc.Active() : null;
    });

    // Track the routed session`)

const start = "apps/desktop/src/workspace/lifecycle/new_session/mod.rs"
patch(start, "let place = self.start_place();", `let place = self.start_place();
        if matches!(&place, Place::Existing(_)) {
            let message = if opencode_i18n::locale().id() == "fa" {
                "برای این کار از منوی شاخه، پوشهٔ کاری جدید بسازید."
            } else {
                "Choose New worktree in the branch menu for this job."
            };
            crate::status_toast::fail(self, FAILED, crate::status_toast::plain(message));
            return false;
        }`)

const processFile = "apps/desktop/src/workspace/servers/sidecar/process.rs"
const spawn = "pub(super) fn spawn_detached(\n    program: &str,\n    args: &[String],\n    env: &BTreeMap<String, String>,\n) -> io::Result<DetachedChild> {"
patch(processFile, spawn, spawn + "\n" + readFileSync(new URL("./sidecar.rs", import.meta.url), "utf8"))
patch("features/updater/src/config.rs",
  'env("OPENCODE_DISABLE_AUTOUPDATE").is_some_and(|v| v == "1" || v.eq_ignore_ascii_case("true"))',
  "true")

const theme = resolve(root, "apps/desktop/assets/theme.json")
changes.set(theme, readFileSync(theme, "utf8").replace(/#([\da-f]{2})([\da-f]{2})([\da-f]{2})/gi, (_, r, g, b) => {
  const grey = Math.round(0.2126 * parseInt(r,16) + 0.7152 * parseInt(g,16) + 0.0722 * parseInt(b,16))
  return "#" + grey.toString(16).padStart(2,"0").repeat(3)
}))
for (const [file, contents] of changes) writeFileSync(file, contents)
