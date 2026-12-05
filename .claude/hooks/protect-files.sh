#!/usr/bin/env bash
# PreToolUse (Read|Edit|Write): drugi poziom ochrony plików wrażliwych
# (pierwszy to "deny" w settings.json). Exit 2 = blokada.
# Wymaga: jq
set -euo pipefail

input=$(cat)
tool=$(echo "$input" | jq -r '.tool_name // empty')
path=$(echo "$input" | jq -r '.tool_input.file_path // empty')
[ -z "$path" ] && exit 0

block() {
  echo "ZABLOKOWANE przez protect-files.sh: $1 ($path)" >&2
  exit 2
}

# Sekrety — zakaz odczytu i zapisu
case "$path" in
  *.env.example) ;;  # przykładowy plik jest OK
  */.env|*/.env.*|.env|.env.*) block "pliki .env zawierają sekrety" ;;
  */secrets/*|secrets/*)        block "katalog secrets/" ;;
  *.pem|*.key|*.pfx|*id_rsa*|*/.ssh/*|*/.azure/*) block "klucze i dane uwierzytelniające" ;;
esac

# Konfiguracja bezpieczeństwa — Claude nie może sam sobie poluzować zasad
if [ "$tool" = "Edit" ] || [ "$tool" = "Write" ]; then
  case "$path" in
    */.claude/settings.json|*/.claude/hooks/*) block "konfiguracja bezpieczeństwa może być zmieniana tylko przez człowieka" ;;
    */pnpm-lock.yaml|*/package-lock.json)      block "lockfile — generuj przez pnpm install, nie edytuj ręcznie" ;;
    */db/migrations/*.sql)                     block "migracje generuj przez 'pnpm db:generate', nie pisz ręcznie" ;;
  esac
fi

exit 0
