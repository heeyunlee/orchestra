#!/usr/bin/env node
// PreToolUse hook for orchestra-polyglot. The skill only reads: Set up returns settings, Write
// returns copy, Read returns a table, and the caller does every write. On hosts that run skill
// hooks (Claude Code), this refuses write tools while the skill is active. It is a backstop for
// the written limits in SKILL.md, not a sandbox: it reads the hook's JSON on stdin and answers
// with a deny decision, or with nothing to let the call through.

import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

const WRITE_TOOLS = new Set(["Edit", "MultiEdit", "Write", "NotebookEdit"]);

// MCP tools are named mcp__<server>__<tool>. A tool whose name starts with one of these verbs
// changes something outside the session.
const MCP_WRITE_VERB =
  /^(save|create|update|delete|remove|send|post|publish|merge|archive|add|upload|write|edit|apply|submit|cancel|trash|set|move|rename|reply|comment|assign|close|reopen|label|unlabel|forward|share|unshare|restore|resolve|approve|transfer)(_|-|$)/i;

// Shell commands that write. Reading commands (cat, sed -n, grep, jq, node measure.mjs, git log,
// git show, git rev-parse) pass.
const SHELL_WRITES = [
  [/\bgit\s+(push|commit|add|rm|mv|reset|checkout|switch|restore|merge|rebase|cherry-pick|stash|tag|branch\s+-[dDmM]|clean|apply|am)\b/, "a git command that changes the repository"],
  [/\b(rm|mv|cp|rmdir|mkdir|touch|chmod|chown|ln|truncate|tee|dd)\s/, "a command that changes files"],
  [/\bsed\s+(-[a-zA-Z]*i|--in-place)/, "an in-place sed edit"],
  [/\bperl\s+-[a-zA-Z]*i/, "an in-place perl edit"],
  [/(^|[^<>&0-9=-])>>?\s*(?!\/dev\/null\b|&)[^\s|&;]/, "output redirected into a file"],
  [/\b(npm|pnpm|yarn|bun|pip|pip3|brew|gem|cargo)\s+(install|add|remove|uninstall|publish|update|upgrade)\b/, "a package install or publish"],
  [/\b(gh)\s+(pr|issue|release|repo|api)\s+(create|edit|merge|close|comment|delete|review|-X|--method)/, "a GitHub write"],
  [/\bcurl\b.*\s-(X|-request)\s*(POST|PUT|PATCH|DELETE)\b/i, "an HTTP write"],
];

export function decide(toolName, toolInput = {}) {
  if (WRITE_TOOLS.has(toolName)) return `${toolName} writes a file`;
  if (toolName.startsWith("mcp__")) {
    const tool = toolName.split("__").slice(2).join("__");
    if (MCP_WRITE_VERB.test(tool)) return `${toolName} changes something outside this session`;
    return null;
  }
  if (toolName === "Bash") {
    const command = String(toolInput.command ?? "");
    for (const [pattern, what] of SHELL_WRITES) {
      if (pattern.test(command)) return `this is ${what}`;
    }
  }
  return null;
}

function main() {
  let input;
  try {
    input = JSON.parse(readFileSync(0, "utf8") || "{}");
  } catch {
    return; // Not a hook payload; let the host decide.
  }
  const why = decide(String(input.tool_name ?? ""), input.tool_input ?? {});
  if (!why) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason:
          `orchestra-polyglot only reads, and ${why}. Return the settings, copy or verdicts ` +
          `to the caller, which does the writing.`,
      },
    }),
  );
}

// Compare real paths, so the hook still runs when the skill folder is reached through a symlink.
const isEntry = (arg) => {
  try {
    return realpathSync(arg) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
};
if (process.argv[1] && isEntry(process.argv[1])) main();
