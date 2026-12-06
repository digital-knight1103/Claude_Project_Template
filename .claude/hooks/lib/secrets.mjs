// Wykrywanie sekretów w treści, którą Claude chce zapisać do pliku.
// To pierwsza linia obrony — przed commitem działa jeszcze secretlint, a na GitHubie
// secret scanning z push protection. Wyjątek (np. dane testowe): `secretlint-disable-line` w tej linii.

const SECRET_PATTERNS = [
  { name: 'klucz prywatny', pattern: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/ },
  { name: 'klucz AWS', pattern: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  {
    name: 'token GitHub',
    pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b|\bgithub_pat_[A-Za-z0-9_]{60,}\b/,
  },
  { name: 'klucz Anthropic / OpenAI', pattern: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}\b/ },
  { name: 'token Slack', pattern: /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'token npm', pattern: /\bnpm_[A-Za-z0-9]{36}\b/ },
  {
    name: 'sekret aplikacji Entra ID',
    pattern: /\b[A-Za-z0-9_~.-]{3}\dQ~[A-Za-z0-9_~.-]{31,34}\b/,
  },
  { name: 'klucz Azure Storage', pattern: /AccountKey=[A-Za-z0-9+/]{40,}={0,2}/ },
  { name: 'podpis Azure SAS', pattern: /[?&]sig=[A-Za-z0-9%+/]{30,}={0,2}/ },
  { name: 'hasło w connection stringu', pattern: /\b(?:Password|Pwd)\s*=\s*[^;'"\s$<{]{6,}/i },
  {
    name: 'hasło w URL bazy danych',
    pattern: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:/\s@]+:[^@\s/$<{]{3,}@/,
  },
  {
    name: 'token JWT',
    pattern: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/,
  },
  {
    name: 'sekret przypisany w kodzie',
    pattern:
      /\b(?:secret|password|passwd|api[_-]?key|client[_-]?secret|access[_-]?token)\b["']?\s*[:=]\s*["'][^"'\s$<{]{12,}["']/i,
  },
];

/**
 * @param {string} content
 * @returns {{ name: string, line: number }[]}
 */
export function findSecrets(content) {
  /** @type {{ name: string, line: number }[]} */
  const findings = [];
  // Bardzo długie linie (np. zminifikowany kod) skracamy — chroni przed wolnym dopasowaniem wzorców.
  const lines = content.split(/\r?\n/).map((line) => line.slice(0, 4_000));
  lines.forEach((text, index) => {
    if (text.includes('secretlint-disable-line')) return;
    for (const { name, pattern } of SECRET_PATTERNS) {
      if (pattern.test(text)) findings.push({ name, line: index + 1 });
    }
  });
  return findings;
}
