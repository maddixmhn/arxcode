# Upstream projects

The open-source projects this one builds on, pinned to exact versions. No forks and no copies.

- Get one: `./get.sh NAME` puts it in `src/NAME`, which git ignores
- Add or remove one: edit `projects.tsv`, then run `./update.sh`
- A workflow runs `update.sh` once a month and commits the new versions. It installs and deploys nothing.

| Name | Project | Use | Licence | Version | Last run |
|---|---|---|---|---|---|
| codex | [openai/codex](https://github.com/openai/codex) | Terminal agent, sandbox | Apache-2.0 | rust-v0.180.0 |  |
| gemini-cli | [google-gemini/gemini-cli](https://github.com/google-gemini/gemini-cli) | Terminal agent | Apache-2.0 | v0.74.1 |  |
| qwen-code | [QwenLM/qwen-code](https://github.com/QwenLM/qwen-code) | Terminal agent for open models | Apache-2.0 | sdk-typescript-v0.1.62 |  |
| zcode | [zai-org/ZCode](https://github.com/zai-org/ZCode) | Coding agent | Apache-2.0 | v4.0.0 |  |
| goose | [aaif-goose/goose](https://github.com/aaif-goose/goose) | Desktop and terminal agent | Apache-2.0 | v1.64.0 |  |
| openhands | [OpenHands/OpenHands](https://github.com/OpenHands/OpenHands) | Agent with its own workspace | MIT | v1.60.0 |  |
| cline | [cline/cline](https://github.com/cline/cline) | Agent inside the editor | Apache-2.0 | v4.1.30 |  |
| aider | [Aider-AI/aider](https://github.com/Aider-AI/aider) | Pair programming with git | Apache-2.0 | v0.86.0 |  |
| acp | [agentclientprotocol/agent-client-protocol](https://github.com/agentclientprotocol/agent-client-protocol) | Agents inside editors | Apache-2.0 | schema-v1.39.1 |  |
| mcp-servers | [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | MCP reference servers | NOASSERTION | v2.10.0 |  |
| playwright-mcp | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | Browser for the agent | Apache-2.0 | v0.0.88 |  |
