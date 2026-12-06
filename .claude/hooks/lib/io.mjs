// Wspólna obsługa wejścia/wyjścia hooków Claude Code.
// Wejście: JSON na stdin. Wyjście: JSON na stdout (decyzja) albo exit 2 (blokada z powodem na stderr).

/** @returns {Promise<Record<string, unknown>>} */
export async function readHookInput() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  try {
    /** @type {unknown} */
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (parsed !== null && typeof parsed === 'object') {
      return /** @type {Record<string, unknown>} */ (parsed);
    }
  } catch {
    // obsłużone niżej
  }
  // Hook bezpieczeństwa działa „fail closed”: gdy nie rozumie wejścia, blokuje.
  process.stderr.write('Hook bezpieczeństwa nie mógł odczytać danych wejściowych — blokuję.\n');
  process.exit(2);
}

/**
 * @param {'deny' | 'ask'} decision
 * @param {string} reason
 * @returns {never}
 */
export function respond(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: decision,
        permissionDecisionReason: `${decision === 'deny' ? 'ZABLOKOWANE' : 'WYMAGA ZGODY'}: ${reason}`,
      },
    }),
  );
  process.exit(0);
}

/** @returns {string} */
export function projectDir() {
  return process.env['CLAUDE_PROJECT_DIR'] ?? process.cwd();
}
