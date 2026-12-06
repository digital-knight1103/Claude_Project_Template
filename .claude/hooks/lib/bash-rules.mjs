// Reguły dla komend powłoki uruchamianych przez Claude Code.
// Czyste funkcje bez efektów ubocznych — testowane w .claude/hooks/test/.
//
// deny = blokada bez dyskusji (Claude dostaje powód i musi zapytać człowieka),
// ask  = Claude Code zawsze pyta człowieka, nawet jeśli coś w ustawieniach na to pozwala.
//
// Zasada: dopisz regułę, gdy Claude drugi raz zrobi to samo. Każda reguła ma test.

/** @typedef {{ decision: 'deny' | 'ask' | 'none', reason?: string, rule?: string }} Verdict */

const MAX_COMMAND_LENGTH = 8_000;

/**
 * Usuwa treść z cudzysłowów (np. opis commita), żeby `git commit -m "zablokuj git push --force"`
 * nie był traktowany jak force push. Zagnieżdżone powłoki (`bash -c "..."`) i tak trafiają do `ask`.
 * @param {string} command
 */
export function stripQuoted(command) {
  return command.replace(/'[^']*'/g, "''").replace(/"(?:[^"\\]|\\.)*"/g, '""');
}

/** Reguły sprawdzane na komendzie BEZ treści w cudzysłowach (struktura komendy). */
const STRUCTURE_RULES = [
  // --- Git: niszczenie pracy i historii ---
  {
    id: 'git-force-push',
    decision: 'deny',
    pattern:
      /\bgit\b[^;&|\n]*\bpush\b[^;&|\n]*(\s--force(-with-lease|-if-includes)?\b|\s-[a-zA-Z]*f\b|\s\+[\w/.-]+)/,
    reason: 'Force push nadpisuje historię na serwerze i może skasować cudzą pracę.',
  },
  {
    id: 'git-push-delete',
    decision: 'deny',
    pattern: /\bgit\b[^;&|\n]*\bpush\b[^;&|\n]*(\s--delete\b|\s-d\b|\s:[\w/.-]+)/,
    reason: 'Usuwanie gałęzi na serwerze robi człowiek.',
  },
  {
    id: 'git-reset-hard',
    decision: 'deny',
    pattern: /\bgit\b[^;&|\n]*\breset\b[^;&|\n]*\s--hard\b/,
    reason: '`git reset --hard` bezpowrotnie kasuje niezacommitowane zmiany.',
  },
  {
    id: 'git-clean-force',
    decision: 'deny',
    pattern: /\bgit\b[^;&|\n]*\bclean\b[^;&|\n]*\s-[a-zA-Z]*f/,
    reason: '`git clean -f` bezpowrotnie kasuje nieśledzone pliki.',
  },
  {
    id: 'git-branch-force-delete',
    decision: 'deny',
    pattern:
      /\bgit\b[^;&|\n]*\bbranch\b[^;&|\n]*(\s-[a-zA-Z]*D\b|\s--delete\s+--force\b|\s--force\s+--delete\b|\s-d\s+-f\b)/,
    reason: '`git branch -D` usuwa gałąź razem z niescalonymi commitami.',
  },
  {
    id: 'git-discard-all',
    decision: 'deny',
    // `git restore --staged .` tylko zdejmuje pliki ze stage'a — to jest bezpieczne.
    pattern:
      /\bgit\b(?![^;&|\n]*--staged)[^;&|\n]*\b(checkout|restore)\b[^;&|\n]*(\s--\s+\.|\s\.)(\s|$)|\bgit\b[^;&|\n]*\bcheckout\b[^;&|\n]*\s-f\b/,
    reason: 'Ta komenda porzuca wszystkie lokalne zmiany.',
  },
  {
    id: 'git-stash-drop',
    decision: 'deny',
    pattern: /\bgit\b[^;&|\n]*\bstash\s+(drop|clear)\b/,
    reason: 'Usuwanie schowka (stash) jest nieodwracalne.',
  },
  {
    id: 'git-history-rewrite',
    decision: 'deny',
    pattern:
      /\bgit\b[^;&|\n]*\b(filter-branch|filter-repo|replace)\b|\bgit\b[^;&|\n]*\bupdate-ref\s+-d\b/,
    reason: 'Przepisywanie historii repozytorium robi człowiek.',
  },
  {
    id: 'skip-git-hooks',
    decision: 'deny',
    pattern: /--no-verify\b|\bHUSKY=0\b|core\.hooksPath/,
    reason:
      'Nie omijamy hooków git (formatowanie, lint, skan sekretów). Napraw problem, który zgłasza hook.',
  },
  {
    id: 'git-hide-changes',
    decision: 'deny',
    pattern: /\bgit\b[^;&|\n]*\bupdate-index\b[^;&|\n]*(--assume-unchanged|--skip-worktree)/,
    reason: 'Ukrywanie zmian przed gitem jest zabronione.',
  },
  {
    id: 'gh-merge',
    decision: 'deny',
    pattern:
      /\bgh\s+pr\s+merge\b|\bgh\s+repo\s+(delete|archive|rename|edit)\b|\bgh\s+release\s+delete\b/,
    reason: 'Merge PR i zmiany ustawień repozytorium robi człowiek.',
  },

  // --- System plików i uprawnienia ---
  {
    id: 'rm-recursive',
    decision: 'deny',
    pattern: /(^|[\s;&|(])rm\s+([^;&|\n]*\s)?(-[a-zA-Z]*[rR][a-zA-Z]*|--recursive)\b/,
    reason:
      'Rekurencyjne usuwanie (rm -r) jest zablokowane. Usuwaj pojedyncze pliki albo poproś człowieka.',
  },
  {
    id: 'privilege-escalation',
    decision: 'deny',
    pattern: /(^|[\s;&|(])(sudo|su|doas|pkexec|runas)(\s|$)/,
    reason: 'Eskalacja uprawnień (sudo/su) jest zabroniona.',
  },
  {
    id: 'dangerous-system',
    decision: 'deny',
    pattern: /\bchmod\s+(-R\s+)?0?777\b|\bmkfs(\.\w+)?\b|\bdd\s+if=|:\(\)\s*\{\s*:\|:&\s*\};:/,
    reason: 'Niebezpieczna operacja systemowa.',
  },

  // --- Sieć i wykonywanie kodu z zewnątrz ---
  {
    id: 'pipe-to-shell',
    decision: 'deny',
    pattern:
      /\b(curl|wget|iwr|Invoke-WebRequest)\b[^;&\n]*\|\s*(sudo\s+)?(ba|z|k|da)?sh\b|\b(curl|wget)\b[^;&\n]*\|\s*(node|python3?|perl|ruby)\b/,
    reason: 'Pobieranie skryptu z internetu i uruchamianie go jest zabronione.',
  },
  {
    id: 'raw-network-tools',
    decision: 'deny',
    pattern: /(^|[\s;&|(])(nc|ncat|netcat|telnet|ftp|scp|sftp|rsync|ssh)(\s|$)/,
    reason: 'Bezpośrednie połączenia sieciowe z powłoki są zabronione (ryzyko wycieku danych).',
  },
  {
    id: 'env-dump',
    decision: 'deny',
    pattern:
      /(^|[;&|(]\s*|^\s*)(env|printenv|export\s+-p|set)\s*($|[;&|>])|\/proc\/[^\s]*\/environ/,
    reason: 'Wypisywanie zmiennych środowiskowych może ujawnić sekrety.',
  },

  // --- Publikacja i łańcuch dostaw ---
  {
    id: 'package-publish',
    decision: 'deny',
    pattern: /\b(npm|pnpm|yarn|bun)\s+publish\b/,
    reason: 'Publikację paczek robi tylko człowiek.',
  },

  // --- Baza danych: tylko migracje w kodzie ---
  {
    id: 'drizzle-push',
    decision: 'deny',
    pattern: /\bdrizzle-kit\s+(push|drop)\b/,
    reason:
      'Zmiany w bazie tylko przez migracje: `pnpm db:generate`, przegląd SQL, commit. Nigdy `drizzle-kit push`.',
  },

  // --- Azure: operacje nieodwracalne ---
  {
    id: 'azure-destructive',
    decision: 'deny',
    pattern:
      /\baz\s+[\w\s-]*\b(delete|purge)\b|\baz\s+role\s+assignment\s+create\b|\baz\s+ad\s+app\s+credential\s+reset\b/,
    reason:
      'Usuwanie zasobów Azure, nadawanie ról i reset poświadczeń robi człowiek (przez IaC i pipeline).',
  },

  // --- Wyłączanie zabezpieczeń samego Claude Code ---
  {
    id: 'claude-bypass',
    decision: 'deny',
    pattern: /--dangerously-skip-permissions|bypassPermissions|--permission-mode\s+(auto|bypass)/,
    reason: 'Uruchamianie Claude Code z wyłączonymi zabezpieczeniami jest zabronione.',
  },

  // --- Wymagają decyzji człowieka ---
  {
    id: 'nested-shell',
    decision: 'ask',
    pattern:
      /(^|[\s;&|(])((ba|z|k|da)?sh|pwsh|powershell(\.exe)?)\s+-c\b|(^|[\s;&|(])eval\s|\bnode\s+(-e|--eval|-p)\b|\bpython3?\s+-c\b/,
    reason: 'Zagnieżdżona powłoka / eval — hook nie może przeanalizować środka. Sprawdź komendę.',
  },
  {
    id: 'network-download',
    decision: 'ask',
    pattern:
      /(^|[\s;&|(])(curl|wget|iwr|Invoke-WebRequest)\s(?![^;&|\n]*\b(localhost|127\.0\.0\.1)\b)/,
    reason: 'Połączenie z internetem z powłoki. Sprawdź adres i co zostanie wysłane.',
  },
  {
    id: 'git-push',
    decision: 'ask',
    pattern: /\bgit\b[^;&|\n]*\bpush\b/,
    reason: 'Wypychanie zmian na serwer — potwierdź gałąź i zawartość.',
  },
  {
    id: 'dependency-change',
    decision: 'ask',
    // `pnpm install` bez nazw paczek (np. z --frozen-lockfile) tylko odtwarza lockfile — to jest OK.
    pattern:
      /\b(pnpm|npm|yarn|bun)\s+(add|remove|rm|uninstall|update|up|upgrade|dlx|exec\s+--package)\b|\b(pnpm|npm|yarn|bun)\s+i(nstall)?\b(\s+-\S+)*\s+[^-\s;&|]|\bnpx\s|\bpnpx\s/,
    reason:
      'Zmiana zależności lub uruchomienie paczki z internetu (łańcuch dostaw). Użyj skilla /add-dependency.',
  },
  {
    id: 'azure-cli',
    decision: 'ask',
    pattern: /(^|[\s;&|(])az\s/,
    reason: 'Komenda Azure CLI działa na prawdziwej infrastrukturze.',
  },
  {
    id: 'containers',
    decision: 'ask',
    pattern: /(^|[\s;&|(])(docker|podman|kubectl|helm)\s/,
    reason: 'Operacja na kontenerach / klastrze.',
  },
];

/** Reguły sprawdzane na PEŁNEJ komendzie (ścieżki i SQL bywają w cudzysłowach). */
const CONTENT_RULES = [
  {
    id: 'secret-files',
    decision: 'deny',
    pattern:
      /(^|[\s'"=/:<>])(\.env(\.(?!example\b)[\w.-]+)?|[\w.-]+\.(pem|key|pfx|p12)|id_(rsa|ed25519|ecdsa)[\w.-]*)(?=$|[\s'";|&)>])|[~/]\.(ssh|azure|aws|gnupg|kube)\/|\.config\/gh\/|(^|[\s'"])~?\/?\.npmrc\b|(^|[\s'"/])secrets\//,
    reason: 'Dostęp do plików z sekretami lub poświadczeniami jest zabroniony.',
  },
  {
    id: 'protected-config-write',
    decision: 'deny',
    pattern:
      /(>|>>|\btee\b|\bsed\s+-i|\bperl\s+-p?i|\bmv\b|\bcp\b|\brm\b|\bchmod\b|\bln\b|\btruncate\b)[^;&|\n]*(\.claude\/(settings\.json|hooks\/)|pnpm-lock\.yaml)/,
    reason:
      'Konfiguracja bezpieczeństwa Claude Code i lockfile zmienia tylko człowiek (lockfile: `pnpm install`).',
  },
  {
    id: 'destructive-sql',
    decision: 'deny',
    pattern:
      /\b(drop\s+(table|database|schema|role|user)|truncate\s+(table\s+)?\w|delete\s+from\s+\w+\s*(;|$|"|'))/i,
    reason: 'Niszczące zapytania SQL z powłoki są zabronione. Zmiany w bazie tylko przez migracje.',
  },
];

/**
 * @param {string} command
 * @returns {Verdict}
 */
export function checkBashCommand(command) {
  // Limit długości: chroni przed wolnym dopasowaniem wyrażeń regularnych i przed ukrywaniem
  // komend w bardzo długim tekście. Długą komendę i tak powinien przeczytać człowiek.
  if (command.length > MAX_COMMAND_LENGTH) {
    return {
      decision: 'ask',
      reason: 'Bardzo długa komenda — sprawdź ją ręcznie.',
      rule: 'too-long',
    };
  }
  const structure = stripQuoted(command);
  /** @type {Verdict | undefined} */
  let ask;

  for (const rule of STRUCTURE_RULES) {
    if (!rule.pattern.test(structure)) continue;
    if (rule.decision === 'deny') return { decision: 'deny', reason: rule.reason, rule: rule.id };
    ask ??= { decision: 'ask', reason: rule.reason, rule: rule.id };
  }
  for (const rule of CONTENT_RULES) {
    if (rule.pattern.test(command)) return { decision: 'deny', reason: rule.reason, rule: rule.id };
  }
  return ask ?? { decision: 'none' };
}
