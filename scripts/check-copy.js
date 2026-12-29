#!/usr/bin/env node
// check-copy.js: catches skill text that no longer matches the server.
//
//   node scripts/check-copy.js              # check the template, references, playbooks and READMEs
//   node scripts/check-copy.js --self-test  # prove each check fires on a known-bad line
//
// build-skill.js runs this before a build of all clients and in --verify-all.
// Tool names come from the server's own list in the main repo, checked out at
// ../mumo. Without that checkout the check fails; it never passes unchecked.

const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "..");
const CATALOG = path.resolve(REPO_ROOT, "../mumo/src/lib/server/mcp/catalog.ts");

// Wording the server has dropped. Add a line when a release retires a term.
const RETIRED = [
  [/\bfour groups\b/i, "the read tools print one Reactions list"],
  [/\bgrouped (claims|reactions)\b/i, "the read tools print one Reactions list"],
  [/\b(in|above in) the groups\b|\bclaims in the groups\b/i, "the read tools print one Reactions list"],
  [/\*\*(Contested|Open|Pivotal|Kept)\*\*|\| (Contested|Open|Pivotal|Kept) \||\bPivotal\b/, "the claim groups are gone"],
  [/\bclaim map\b/i, "say reactions"],
  [/\b(changed|reframes) the (frame|question)\b/i, "SHIFT means the reactor's own view changed"],
];

// Every other `snake_case` name the skill may use: arguments, result fields,
// Action values, error codes. A name in neither list fails, so a renamed or
// misspelled tool cannot slip through.
const NOT_TOOLS = new Set(
  `session_id round_id moderator_name web_search panel_size model_options response_reasoning quoted_model
   round_takeaway round_status error_code provider_refusal internal_error region_unavailable
   proceed_with_complete_result proceed_with_partial_result poll_again
   execution_status moderation_status refund_status refund_deadline_at failure_code not_applicable
   progress_version partial_text_length last_chunk_at since_last_chunk_ms deadline_at expired_at_read`.split(/\s+/),
);

function loadTools() {
  if (!fs.existsSync(CATALOG)) throw new Error(`cannot check tool names: ${CATALOG} not found`);
  const src = fs.readFileSync(CATALOG, "utf8");
  const start = src.indexOf("export const MCP_TOOL_CATALOG");
  const body = src.slice(start, start + src.slice(start).search(/\n\]/));
  const tools = new Set([...body.matchAll(/^\s+name: "([a-z_]+)"/gm)].map((m) => m[1]));
  // The image tool is registered behind a switch, so the server lists it apart.
  const upload = src.match(/const CREATE_UPLOAD_ENTRY = \{\s+name: "([a-z_]+)"/);
  if (upload) tools.add(upload[1]);
  if (start === -1 || !tools.has("wait_for_round")) throw new Error(`cannot read the tool list in ${CATALOG}`);
  return tools;
}

function checkText(text, tools) {
  const problems = [];
  text.split("\n").forEach((line, i) => {
    for (const [pattern, why] of RETIRED) {
      const hit = line.match(pattern);
      if (hit) problems.push({ line: i + 1, message: `retired wording "${hit[0]}": ${why}` });
    }
    for (const [, prefix, name] of line.matchAll(/`(mcp_mumo_|mumo__)?([a-z]+(?:_[a-z]+)+)[`(]/g)) {
      if (tools.has(name) || (!prefix && NOT_TOOLS.has(name))) continue;
      problems.push({ line: i + 1, message: `unknown name \`${prefix || ""}${name}\`: not a tool on the server, and not in NOT_TOOLS` });
    }
  });
  return problems;
}

function markdownUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return markdownUnder(p);
    return /\.(md|yml|json)$/.test(e.name) ? [p] : [];
  });
}

/** Files under check: this repo's sources, plus any rendered clients passed in. */
function checkCopy(extraFiles = []) {
  const tools = loadTools();
  const files = [
    path.join(REPO_ROOT, "README.md"),
    ...markdownUnder(path.join(REPO_ROOT, "skills")),
    ...markdownUnder(path.join(__dirname, "clients")),
    ...extraFiles.filter((f) => fs.existsSync(f)),
  ];
  let ok = true;
  for (const f of files) {
    for (const p of checkText(fs.readFileSync(f, "utf8"), tools)) {
      ok = false;
      console.error(`  ${path.relative(REPO_ROOT, f)}:${p.line}  ${p.message}`);
    }
  }
  if (ok) console.log(`  copy check: ${files.length} files, ${tools.size} tools, no problems`);
  return ok;
}

function selfTest() {
  const tools = loadTools();
  const bad = [
    "print the claims in four groups",
    "Read the grouped reactions first",
    "does not appear in the groups",
    "| Contested | CHALLENGE |",
    "A number in Pivotal is unverified",
    "read the claim map",
    "| SHIFT | this changed the frame |",
    "SHIFT: this reframes the question",
    "call `wait_for_rounds`",
    "call `create_session` first",
    "surfaces as `mcp_mumo_ask_model`",
    "call `get_sessions(session_id)`",
  ];
  const good = [
    "Load `contested-decision` when choosing between options",
    "call `wait_for_round(session_id)`",
    "surfaces as `mumo__create_deliberation`",
    "The `Action:` line says `poll_again`",
    "Open the plugin page",
  ];
  const unused = unusedTokens("{{A}} {{SETUP}}", { tokens: { A: "x", B: "in a partial" }, partials: { SETUP: "s.md", LOST: "l.md" }, partialText: { SETUP: "{{B}}" } });
  if (unused.join() !== "LOST") {
    console.error(`  unused-token check found "${unused.join()}", expected "LOST"`);
    return false;
  }
  const missed = bad.filter((l) => checkText(l, tools).length === 0);
  const wrong = good.filter((l) => checkText(l, tools).length > 0);
  missed.forEach((l) => console.error(`  did not fire on: ${l}`));
  wrong.forEach((l) => console.error(`  fired on good text: ${l}`));
  if (!missed.length && !wrong.length) console.log(`  self-test: ${bad.length} bad lines caught, ${good.length} good lines passed`);
  return !missed.length && !wrong.length;
}

/** Tokens and partials a client defines that the template never uses: their
 *  text silently disappears from that client's skill. */
function unusedTokens(template, config) {
  const partials = Object.keys(config.partials || {});
  const all = [template, ...partials.map((k) => config.partialText?.[k] || "")].join("\n");
  return [...partials, ...Object.keys(config.tokens || {})].filter((k) => !all.includes(`{{${k}}}`));
}

/** The text a client ships that is written by hand: README, rules, manifests. */
function handWrittenFiles(root) {
  const found = [path.join(root, "README.md")];
  const walk = (dir, depth) => {
    if (!fs.existsSync(dir)) return;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory() && depth > 0 && e.name !== "node_modules" && e.name !== ".git") walk(p, depth - 1);
      else if (/^(plugin|marketplace)\.json$|^openai\.yaml$/.test(e.name) || (path.basename(dir) === "rules" && /\.(md|mdc)$/.test(e.name))) found.push(p);
    }
  };
  walk(root, 6);
  return found;
}

module.exports = { checkCopy, unusedTokens, handWrittenFiles };

if (require.main === module) {
  try {
    process.exit((process.argv.includes("--self-test") ? selfTest() : checkCopy()) ? 0 : 1);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
