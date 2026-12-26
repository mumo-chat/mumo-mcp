# mumo SKILL.md build system

The `mumo-mcp` repo is the canonical source for the mumo SKILL.md content used across all seven client packages (Claude Code, Codex, Google Antigravity, Grok Build, VS Code, Hermes Agent, OpenClaw). This script renders the tokenized baseline into each client's `SKILL.md` by combining the shared kernel with per-client config and partials.

## Layout

```
scripts/
  build-skill.js               # the renderer
  check-copy.js                # fails on retired wording and unknown tool names
  README.md                    # this file
  clients/
    <client>.json              # per-client config (tokens + partial pointers + target path)
    <client>/
      frontmatter.yml          # client's full YAML frontmatter block
      setup.md                 # client's ## Setup section body
      framing-prompts.md       # (optional) ## Framing prompts for the panel — productivity tier only
```

The tokenized baseline lives at `../skills/mumo/SKILL.template.md`. Each render writes to the path specified by `<client>.json` → `target`.

## Tokens

The template uses `{{TOKEN_NAME}}` markers. Each client config resolves them in two ways:

- **String tokens** (`config.tokens.NAME`) — substituted inline.
- **Partial tokens** (`config.partials.NAME`) — replaced with the contents of a file under `clients/<client>/`.

Any unresolved token is replaced with empty string (so optional sections like `{{FRAMING_PROMPTS_SECTION}}` can be omitted from a client config without explicit opt-out).

Current substitution surface:

| Token | Resolved by | Notes |
|---|---|---|
| `{{FRONTMATTER}}` | partial → `frontmatter.yml` | Full YAML block including `---` delimiters |
| `{{SETUP_SECTION}}` | partial → `setup.md` | Body of `## Setup` (no heading) |
| `{{APPLICATION_NAME}}` | string | Value for `application:` arg, e.g. `"Codex"`. The template wraps it in backticks, so the value is the quoted name only |
| `{{APPLICATION_NOTE}}` | string | Optional text straight after the application name, before the full stop (currently Claude Code and Codex: the second name for a plugin that runs in two apps) |
| `{{MODERATOR_EXAMPLE}}` | string | Example moderator identity for this client |
| `{{INSTALL_URL}}` | string | Per-client install page on mumo.chat |
| `{{TOOL_NAMING_NOTE}}` | string | Optional registry-name note after the Tools table |
| `{{OFFER_NOTE}}` | string | Optional paragraph at the end of "When to use": offer a round, never start one unasked (shared default in `_shared.json`; Claude Code has its own; empty for Antigravity, which carries it in `rules/AGENTS.md`) |
| `{{FRAMING_PROMPTS_SECTION}}` | partial → `framing-prompts.md` | Optional productivity-tier section (currently OpenClaw only) |

Claude Code's `frontmatter.yml` writes its own `description` and does not use `{{DESCRIPTION_PREFIX}}` or `{{DESCRIPTION_TAIL}}`: the plugin has no always-loaded rules file, so its description carries the run-or-offer rule and must stay under 1,024 characters (and under 1,536 together with `when_to_use`). An edit to `_shared.json` does not reach it.

## Commands

```bash
# Build all clients (default)
node scripts/build-skill.js

# Build one client
node scripts/build-skill.js --target codex

# Check for drift against the checked-in SKILL.md
node scripts/build-skill.js --verify codex
node scripts/build-skill.js --verify-all
```

Verify exits non-zero on any drift and reports the first differing line.

Building all clients and `--verify-all` first run `check-copy.js`, which fails on wording the server has retired, on any tool name the server does not list, and on a client token or partial the template never uses. It covers the template, references, playbooks, and each client's README, rules and plugin manifests. It reads the tool list from the main repo at `../mumo`. When a release retires a term, add it to `RETIRED`; when the skill names a new argument or field, add it to `NOT_TOOLS`. `node scripts/check-copy.js --self-test` proves each check still fires.

## Workflow

1. Edit `skills/mumo/SKILL.template.md` for shared-kernel changes.
2. Edit `scripts/clients/<client>/setup.md` or `frontmatter.yml` for per-client overlay changes.
3. Run `node scripts/build-skill.js --all` to render to all seven target paths (sibling repos at `../mumo-<client>/...`).
4. Commit changes in each affected client repo separately.
5. In CI for each client repo, run `node ../mumo-mcp/scripts/build-skill.js --verify <client>` (or however the client repo accesses mumo-mcp) to catch drift before merge.

## Adding a new client

1. Create `scripts/clients/<client>.json` with `target`, `tokens`, and `partials`.
2. Create `scripts/clients/<client>/frontmatter.yml` and `setup.md`.
3. Run `node scripts/build-skill.js --target <client>` to render.
4. Update `docs/MCP_CLIENTS.md` (in the main mumo repo) with the new client entry.

## Notes

- Partials are stripped of trailing newlines on read so they compose cleanly with surrounding template content.
- Token markers must be all-caps with underscores, e.g. `{{APPLICATION_NAME}}`. The "everything unresolved becomes empty" rule uses this pattern as a regex.
- The renderer has no external dependencies — plain Node, no `npm install` needed.
