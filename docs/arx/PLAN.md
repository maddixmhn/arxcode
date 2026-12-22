# ARX Code: working plan (draft, not final)

This plan is a draft for discussion. It re-plans the ARX master plan around one question: **what is the smallest real thing we can ship first, and how does it grow into the rest?**

## 1. What changed from the master plan

The master plan describes 16 core systems and 12 products. It's a good map, but it's too much to start with. This draft makes four changes.

1. **One product first: ARX Code.** A coding agent (the master plan's "ARX Dev") is the fastest way to prove the core ideas. It also helps build every later product, so the team gets faster as it grows.
2. **Start from a working agent, not from zero.** ARX Code starts as a fork of OpenCode (MIT): a terminal agent with tools, sessions, many model providers, MCP and plugins already working. ARX work goes into layers on top of it, not into rewriting what already works.
3. **Build in the cloud.** All builds, tests and heavy jobs run on GitHub Actions or remote machines, never on our laptops.
4. **Five core systems first, the other eleven later.** Of the 16 systems, five matter for a coding agent on day one:
   - Intent Compiler
   - Outcome Contracts
   - State Ledger
   - Trust Fabric (permissions and sandbox)
   - Model Negotiator

   The rest (Memory OS, Skills OS, Capability Graph and so on) come once these five work.

## 2. What ARX Code must do that others don't

These are the reasons to use ARX Code instead of plain OpenCode or Codex.

| Feature | What the user sees |
|---|---|
| **Task contract** (Intent Compiler + Outcome Contracts) | Before working, the agent writes a short contract: goal, files in scope, what "done" means, and the checks it will run. You approve or edit it. |
| **Proof at the end** | The final report says `completed`, `partial`, `blocked`, `failed` or `unverified`, with the commands it actually ran and their output. Nothing gets called done without a passing check. |
| **Ledger** (State Ledger) | Every step, tool call and file change is saved, so a session can be paused, resumed or handed to another agent. |
| **Safe by default** (Trust Fabric) | Risky commands (deleting files, pushing, deploying, network calls) need approval, and secrets never go into prompts or logs. |
| **Model routing** (Model Negotiator) | Cheap or local models for simple steps, stronger models only when checks fail. Private code stays local if the user wants. |
| **Persian and English** | Full Persian interface and correct RTL text. |

## 3. Phases

### Phase 0: base (now)
- [x] Fork OpenCode as `arxcode`, keep its license and credit.
- [x] Remove the upstream release and bot workflows.
- [ ] Get a clean build on GitHub Actions (`ARX Code build`).
- [ ] Rename what users see: command `arxcode`, name "ARX Code", ARX colors in the terminal. Internal package names stay the same, so upstream updates still merge.
- [ ] A weekly job that pulls upstream OpenCode changes into a branch and opens a pull request.

### Phase 1: contract and proof
- [ ] `contract` step: the agent turns a request into a contract file (`.arx/task.md`) before editing anything.
- [ ] `verify` step: run the contract's checks and write the honest status.
- [ ] Final report format with evidence.
- [ ] Tests for both steps, run in CI.

### Phase 2: ledger and safety
- [ ] Session ledger (`.arx/ledger.jsonl`): steps, tool calls, file hashes, approvals.
- [ ] Resume and hand-off from the ledger.
- [ ] Approval rules for risky commands, and secret redaction.

### Phase 3: models
- [ ] Routing rules: local model (Ollama) → mid-size → strongest, with escalation when checks fail.
- [ ] Per-project privacy setting: "local models only".

### Phase 4: grow into the platform
- [ ] Skills, with a small reviewed set and loaded only when needed.
- [ ] MCP connector setup without editing JSON by hand.
- [ ] Memory per project.
- [ ] Then the other products from the master plan, reusing these parts.

## 4. Rules for anyone working on this (people or agents)

- Work on a branch, open a pull request, and wait for review. Never push straight to `dev`.
- Small changes, each with a test or a clear check.
- Never claim something works without running it. Report what you ran.
- Keep OpenCode's license and credit. Don't remove the MIT notice.
- Builds run on GitHub Actions, not on laptops.
- The team is anonymous: only the names `arx` and `arxproman` appear.

## 5. Open questions

- Should the main command be `arxcode` or just `arx`?
- Which models are the defaults for the routing ladder?
- Do we also want ARX Code inside the ARX AI desktop app (as one of its agents) in phase 1, or later?
