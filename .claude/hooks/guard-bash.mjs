#!/usr/bin/env node
// PreToolUse (Bash): blokuje lub wymusza pytanie, ZANIM komenda się wykona.
// Działa także w trybie auto i przy `--dangerously-skip-permissions`.
import { checkBashCommand } from './lib/bash-rules.mjs';
import { readHookInput, respond } from './lib/io.mjs';

const input = await readHookInput();
const toolInput = /** @type {{ command?: unknown }} */ (input['tool_input'] ?? {});

if (typeof toolInput.command === 'string') {
  const verdict = checkBashCommand(toolInput.command);
  if (verdict.decision !== 'none')
    respond(verdict.decision, verdict.reason ?? 'reguła bezpieczeństwa');
}
