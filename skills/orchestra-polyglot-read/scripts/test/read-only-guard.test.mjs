import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { decide } from "../read-only-guard.mjs";
import { mkdtempSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GUARD = fileURLToPath(new URL("../read-only-guard.mjs", import.meta.url));

function hook(payload) {
  const run = spawnSync(process.execPath, [GUARD], { input: JSON.stringify(payload), encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout ? JSON.parse(run.stdout) : null;
}

test("refuses file-writing tools", () => {
  for (const tool of ["Edit", "MultiEdit", "Write", "NotebookEdit"]) assert.ok(decide(tool, {}), tool);
});

test("refuses MCP tools that change something", () => {
  for (const tool of [
    "mcp__linear-server__save_issue",
    "mcp__linear-server__save_comment",
    "mcp__github__create_pull_request",
    "mcp__slack__send_message",
    "mcp__notion__update-page",
  ]) assert.ok(decide(tool, {}), tool);
});

test("lets MCP reads through", () => {
  for (const tool of ["mcp__linear-server__get_issue", "mcp__linear-server__list_issues", "mcp__mobbin__search_screens"]) {
    assert.equal(decide(tool, {}), null, tool);
  }
});

test("lets the host's own session tools through", () => {
  for (const tool of [
    "mcp__ccd_session_mgmt__archive_session",
    "mcp__ccd_session_mgmt__send_message",
    "mcp__ccd_turn__update_plan",
  ]) assert.equal(decide(tool, {}), null, tool);
});

test("refuses shell writes", () => {
  for (const command of [
    "git push origin HEAD",
    "git commit -m wip",
    "rm -rf build",
    "sed -i '' 's/a/b/' app_ko.arb",
    "echo hi > notes.md",
    "cat a >> b",
    "npm install left-pad",
    "gh pr comment 3 --body hi",
  ]) assert.ok(decide("Bash", { command }), command);
});

test("lets shell reads through", () => {
  for (const command of [
    "sed -n 1,40p references/read.md",
    "grep -n 'tripPicker' lib/l10n/app_ko.arb",
    "jq -r 'keys[]' app_ko.arb | head -40",
    "node scripts/measure.mjs --lang ko --patterns ko lib/l10n/app_ko.arb 2>/dev/null",
    "node -e 'const f = (a) => a + 1; console.log(f(1))'",
    "git log --oneline -3 && git show HEAD:app_en.arb | head",
    "ls 2>&1 | head",
  ]) assert.equal(decide("Bash", { command }), null, command);
});

test("lets read tools through", () => {
  for (const tool of ["Read", "Grep", "Glob", "WebSearch", "WebFetch"]) assert.equal(decide(tool, {}), null, tool);
});

test("answers the hook with a deny decision, or with nothing", () => {
  const denied = hook({ tool_name: "Edit", tool_input: { file_path: "a" } });
  assert.equal(denied.hookSpecificOutput.permissionDecision, "deny");
  assert.match(denied.hookSpecificOutput.permissionDecisionReason, /only reads/);
  assert.equal(hook({ tool_name: "Read", tool_input: { file_path: "a" } }), null);
});

test("still refuses when the skill folder is reached through a symlink", () => {
  const dir = mkdtempSync(join(tmpdir(), "polyglot-guard-"));
  const link = join(dir, "skill");
  symlinkSync(fileURLToPath(new URL("../..", import.meta.url)), link);
  try {
    const run = spawnSync(process.execPath, [join(link, "scripts", "read-only-guard.mjs")], {
      input: JSON.stringify({ tool_name: "Write", tool_input: { file_path: "a" } }),
      encoding: "utf8",
    });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(JSON.parse(run.stdout).hookSpecificOutput.permissionDecision, "deny");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
