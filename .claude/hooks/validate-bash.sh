#!/usr/bin/env bash
# PreToolUse (Bash): blokuje niebezpieczne komendy, ZANIM się wykonają.
# Exit 2 = blokada; komunikat ze stderr trafia do Claude'a jako powód odmowy.
# Wymaga: jq
set -euo pipefail

cmd=$(jq -r '.tool_input.command // empty')
[ -z "$cmd" ] && exit 0

block() {
  echo "ZABLOKOWANE przez validate-bash.sh: $1" >&2
  echo "Komenda: $cmd" >&2
  exit 2
}

# Usuwanie rekurencyjne (dowolna kolejność flag: -rf, -fr, -r -f, --recursive)
echo "$cmd" | grep -Eq '\brm\s+(-[a-zA-Z]*[rR][a-zA-Z]*|--recursive)' \
  && block "rekurencyjne usuwanie plików (rm -r). Usuń pliki pojedynczo albo poproś człowieka."

# Eskalacja uprawnień
echo "$cmd" | grep -Eq '(^|[;&|[:space:]])(sudo|su|doas)\s' \
  && block "eskalacja uprawnień (sudo/su)."

# Pobieranie i wykonywanie kodu z sieci
echo "$cmd" | grep -Eq '(curl|wget)[^|]*\|\s*(ba|z)?sh' \
  && block "pobieranie skryptu z sieci i uruchamianie go (curl | sh)."

# Wyciek danych przez sieć
echo "$cmd" | grep -Eq '\b(curl|wget|nc|ncat|netcat|scp|rsync|ssh)\b' \
  && block "połączenia sieciowe z shella są zabronione. Użyj WebFetch albo serwera MCP."

# Dostęp do sekretów przez shell (omija deny na Read)
echo "$cmd" | grep -Eq '(\.env\b|\.env\.|secrets/|\.pem\b|\.key\b|id_rsa|\.ssh/|\.aws/)' \
  && block "dostęp do plików z sekretami."

# Wypisywanie zmiennych środowiskowych
echo "$cmd" | grep -Eq '(^|[;&|[:space:]])(env|printenv)(\s|$)' \
  && block "wypisywanie zmiennych środowiskowych (mogą zawierać sekrety)."

# Niszczące operacje git
echo "$cmd" | grep -Eq 'git\s+push\s+.*(--force|-f\b)|git\s+reset\s+--hard|git\s+clean\s+-[a-zA-Z]*f|git\s+branch\s+(-D|--delete\s+--force|-d\s+-f)|git\s+checkout\s+--\s+\.|git\s+restore\s+\.|git\s+stash\s+(drop|clear)' \
  && block "niszcząca operacja git (force push / reset --hard / clean -f / branch -D / porzucenie zmian). Powiedz, co chcesz zrobić — zdecyduje człowiek."

# Niebezpieczne uprawnienia i dyski
echo "$cmd" | grep -Eq 'chmod\s+(-R\s+)?777|\bmkfs\b|\bdd\s+if=' \
  && block "niebezpieczna operacja systemowa (chmod 777 / mkfs / dd)."

# Publikacja paczek
echo "$cmd" | grep -Eq '\b(npm|pnpm|yarn)\s+publish\b' \
  && block "publikacja paczki — robi to tylko człowiek."

exit 0
