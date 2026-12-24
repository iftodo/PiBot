# 16 · Using 心腹 from your editor (ACP)

Editors that speak the [Agent Client Protocol (ACP)](https://agentclientprotocol.com), such as Zed, can put 心腹的 Bots to work: what you type in the editor is handled by a 心腹 Bot, and commands and approvals still go through 心腹的 permissions on this computer.

The other way round, adding coding agents on your computer such as Codex or Claude Agent to 心腹 as Bots, is described in [2 · Bots and roles](02-bots-and-roles.md#external-agents).

## Open 心腹 from pi

If you use the [pi](https://pi.dev) command line, run `pi install npm:pibot-desktop` once, then type `/pibot` in pi: it brings 心腹的 window to the front, or, if 心腹 isn't installed, tells you to download it from pibot.space.

## Connect

1. Open the desktop 心腹 first (ACP connects to the running app; it does not start another one).
2. In the editor's ACP agent settings, set the command to the 心腹 app with `--acp`:
   - macOS: `"/Applications/心腹.app/Contents/MacOS/心腹" --acp`
   - Linux: `pi-bot --acp` in the install folder (implemented, not yet verified on a real machine)
   - Windows: connecting to the running app is not supported yet and returns `attach_unsupported_platform`.

Common answers: `app_not_running` (心腹 is not open), `acp_busy` (another editor is already connected), `version_mismatch` (the editor started a different version from the one running).

## Choose a Bot

The editor's **mode** list is your Bots (and groups). A new session uses the ACP default Bot from Settings; switching the mode in the editor switches to another Bot. Each Bot keeps its own working folders, permissions and memory.

## Switch the model and thinking level from the editor

A session offers three settings (editors usually show them at the model picker):

| Setting | What it does |
|---|---|
| Model | The model this Bot uses. Same as switching it in the Bot's settings, so the Bot's other topics follow. |
| Thinking | Choose from Off, Low, Medium, High, Extra high and Max. The editor lists the current model's supported levels and hides this setting when there is only one choice. |
| 心腹 default model | The app-wide default model (Settings › Models & API keys), used by every Bot without its own model. If the new model cannot use your preferred thinking level, 心腹 uses the closest supported level. Switching back restores your preference. |

The lists only contain models of providers you have set up. Group sessions do not offer these settings (each member uses its own model).

## Development mode

In the open-source repository, `node apps/cli/bin/pibot.mjs acp` connects to a desktop app built from the same checkout; `acp --data <folder>` uses a private development data folder with credentials stored in plain text, for development and scripted checks only. See `apps/cli/README.md`.
