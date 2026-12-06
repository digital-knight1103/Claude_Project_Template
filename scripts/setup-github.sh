#!/usr/bin/env bash
# Jednorazowa konfiguracja repozytorium na GitHubie (uruchamia administrator repo, nie Claude).
# Wymaga: gh (zalogowany: `gh auth login`) z uprawnieniami admina do repozytorium.
# Użycie: scripts/setup-github.sh twoja-firma/twoje-repo
#   APPROVALS=0 scripts/setup-github.sh …  — gdy w repo jest jedna osoba (nie da się zatwierdzić własnego PR);
#   PR i zielone CI nadal są wymagane. Gdy dojdzie druga osoba: uruchom ponownie bez APPROVALS.
set -euo pipefail

REPO="${1:?Podaj repozytorium: owner/nazwa}"
APPROVALS="${APPROVALS:-1}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

step() { printf '\n==> %s\n' "$1"; }
warn() { printf '    UWAGA: %s\n' "$1" >&2; }

step "Ustawienia merge: tylko squash, tytuł PR jako commit, usuwanie gałęzi po merge"
gh api --method PATCH "repos/$REPO" --silent \
  -F allow_squash_merge=true -F allow_merge_commit=false -F allow_rebase_merge=false \
  -F delete_branch_on_merge=true -F allow_auto_merge=true \
  -f squash_merge_commit_title=PR_TITLE -f squash_merge_commit_message=PR_BODY

step "Secret scanning + push protection (blokuje push z kluczem)"
gh api --method PATCH "repos/$REPO" --silent --input - <<'JSON' ||
{ "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" } } }
JSON
  warn "Repo prywatne wymaga licencji GitHub Secret Protection. Bez niej działa skan w CI (trufflehog + secretlint)."

step "Alerty i automatyczne poprawki bezpieczeństwa Dependabot"
gh api --method PUT "repos/$REPO/vulnerability-alerts" --silent || warn "Nie udało się włączyć alertów Dependabot."
gh api --method PUT "repos/$REPO/automated-security-fixes" --silent || warn "Nie udało się włączyć poprawek Dependabot."

step "Prywatne zgłaszanie podatności (SECURITY.md)"
gh api --method PUT "repos/$REPO/private-vulnerability-reporting" --silent ||
  warn "Niedostępne dla tego repozytorium — ustaw inny kanał w SECURITY.md."

step "Ruleset dla main: PR, $APPROVALS akceptacja(e) (CODEOWNERS), zielone CI, squash, bez force push"
node -e '
  const rules = require(process.argv[1]);
  const pr = rules.rules.find((r) => r.type === "pull_request").parameters;
  pr.required_approving_review_count = Number(process.argv[2]);
  if (pr.required_approving_review_count === 0) {
    pr.require_code_owner_review = false;
    pr.require_last_push_approval = false;
  }
  process.stdout.write(JSON.stringify(rules));
' "$ROOT/.github/rulesets/main.json" "$APPROVALS" |
  gh api --method POST "repos/$REPO/rulesets" --silent --input - ||
  warn "Ruleset już istnieje albo brak uprawnień — sprawdź Settings → Rules."

step "Etykiety używane przez /triage"
for label in needs-triage needs-info ready-for-agent ready-for-human; do
  gh label create "$label" --repo "$REPO" --force >/dev/null
done

step "Środowiska wdrożeniowe"
gh api --method PUT "repos/$REPO/environments/staging" --silent
gh api --method PUT "repos/$REPO/environments/production" --silent
echo "    Ustaw ręcznie: Settings → Environments → production → Required reviewers (min. 1 osoba)."

printf '\nGotowe. Dalej: docs/setup/github.md (zmienne, CODEOWNERS) i docs/setup/azure.md.\n'
