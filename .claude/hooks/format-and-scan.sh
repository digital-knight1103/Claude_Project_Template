#!/usr/bin/env bash
# PostToolUse (Edit|Write): formatuje zapisany plik i skanuje go pod kątem sekretów.
# Wykrycie sekretu → exit 2: Claude dostaje komunikat i musi to poprawić.
# Wymaga: jq
set -uo pipefail

path=$(jq -r '.tool_input.file_path // empty')
[ -z "$path" ] || [ ! -f "$path" ] && exit 0

# 1. Formatowanie (ciche — brak prettiera nie jest błędem)
case "$path" in
  *.ts|*.tsx|*.js|*.jsx|*.json|*.css|*.md)
    (cd "${CLAUDE_PROJECT_DIR:-.}" && pnpm exec prettier --write "$path" >/dev/null 2>&1) || true ;;
esac

# 2. Skan sekretów w zapisanym pliku
patterns='(AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|ghp_[A-Za-z0-9]{36}|sk-[A-Za-z0-9_-]{20,}|xox[baprs]-[A-Za-z0-9-]{10,}|(password|passwd|secret|api_?key|token)["'"'"']?\s*[:=]\s*["'"'"'][^"'"'"'$\{]{8,}["'"'"'])'

if grep -Eiqn "$patterns" "$path"; then
  echo "WYKRYTO MOŻLIWY SEKRET w $path:" >&2
  grep -Ein "$patterns" "$path" | cut -c1-120 >&2
  echo "Usuń go. Sekrety są w Azure Key Vault, konfiguracja w zmiennych środowiskowych. Patrz .claude/rules/security.md" >&2
  exit 2
fi

exit 0
