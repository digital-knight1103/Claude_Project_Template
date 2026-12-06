# Konfiguracja GitHuba (jednorazowo, administrator repozytorium)

## 1. Skrypt

Uruchamiasz na swoim komputerze, w terminalu, w katalogu sklonowanego repozytorium. Potrzebujesz
[GitHub CLI](https://cli.github.com) (`gh`) i Node.js, a na Windows — Git Bash albo WSL (to skrypt bash).

```bash
cd sciezka/do/repozytorium
gh auth login                                  # raz: zaloguj się kontem z prawami admina do repo
scripts/setup-github.sh twoja-firma/twoje-repo
```

Przeniesienie repozytorium (np. z konta prywatnego do organizacji firmy) = uruchom skrypt ponownie dla nowego adresu.
Ruleset i ustawienia bezpieczeństwa nie zawsze przechodzą razem z repozytorium.

Jesteś w repozytorium jedyną osobą? Uruchom `APPROVALS=0 scripts/setup-github.sh …` — GitHub nie pozwala zatwierdzić
własnego PR, więc z wymaganą akceptacją nie zrobisz merge. PR i zielone CI nadal są wymagane. Gdy dojdzie druga osoba,
uruchom skrypt ponownie bez `APPROVALS` (najpierw usuń stary ruleset w Settings → Rules).

Ustawia: tylko squash merge, usuwanie gałęzi po merge, secret scanning z push protection, alerty i poprawki Dependabota,
prywatne zgłaszanie podatności, ruleset dla `main` (z `.github/rulesets/main.json`), etykiety dla `/triage`, środowiska `staging` i `production`.

## 2. Ręcznie

- [ ] **Settings → General → Template repository** — jeśli z tego repo mają powstawać kolejne projekty.
- [ ] **Settings → Advanced Security → Dependency graph → Enable**, potem zmienna repo `DEPENDENCY_REVIEW_ENABLED=true`
      (Settings → Secrets and variables → Actions → Variables). Bez tego workflow „Dependency review” jest pomijany.
- [ ] **Adres bezpieczeństwa w `SECURITY.md`** — ustawia go `pnpm init:project --email …` (parametr wymagany).
- [ ] **`.github/CODEOWNERS`** — ustawia go `pnpm init:project --wlasciciel …`. W organizacji użyj zespołów (przykłady w komentarzu pliku).
- [ ] **Settings → Environments → production → Required reviewers** — min. 1 osoba (zatwierdza wdrożenie na produkcję).
- [ ] **Settings → Environments → production → Deployment branches** — tylko `main`.
- [ ] **Zmienne** (Settings → Secrets and variables → Actions → Variables) — patrz tabela niżej.

## 3. Zmienne

| Zmienna                     | Poziom      | Wartość                                                                                  |
| --------------------------- | ----------- | ---------------------------------------------------------------------------------------- |
| `DEPLOY_ENABLED`            | repo        | `true` po skonfigurowaniu Azure                                                          |
| `AZURE_TENANT_ID`           | repo        | ID tenanta Entra ID                                                                      |
| `AZURE_SUBSCRIPTION_ID`     | repo        | ID subskrypcji                                                                           |
| `ACR_NAME`                  | repo        | nazwa wspólnego rejestru (wynik `infra/registry.bicep`)                                  |
| `AZURE_CLIENT_ID`           | environment | z wyniku `deploy-infra.sh` (tożsamość pipeline'u)                                        |
| `RESOURCE_GROUP`            | environment | grupa zasobów środowiska                                                                 |
| `APP_NAME`                  | environment | z wyniku `deploy-infra.sh`                                                               |
| `MIGRATION_JOB_NAME`        | environment | z wyniku `deploy-infra.sh`                                                               |
| `CODE_SECURITY_ENABLED`     | repo        | `true`, jeśli repo prywatne ma licencję GitHub Code Security (CodeQL, dependency review) |
| `DEPENDENCY_REVIEW_ENABLED` | repo        | `true` po włączeniu Dependency graph (Settings → Advanced Security)                      |
| `CLAUDE_REVIEW_ENABLED`     | repo        | `true`, jeśli chcesz review Claude w PR (patrz niżej)                                    |

To są identyfikatory, nie sekrety — dlatego „Variables”, a nie „Secrets”. Logowanie do Azure odbywa się przez OIDC.

## 4. Licencje GitHuba — co jest płatne

| Funkcja                            | Repo publiczne | Repo prywatne            | Zastępstwo w szablonie bez licencji                        |
| ---------------------------------- | -------------- | ------------------------ | ---------------------------------------------------------- |
| Secret scanning + push protection  | za darmo       | GitHub Secret Protection | secretlint (pre-commit + CI), TruffleHog (CI), hook Claude |
| CodeQL, dependency review          | za darmo       | GitHub Code Security     | ESLint + `eslint-plugin-security`, `pnpm audit`            |
| Dependabot (alerty, aktualizacje)  | za darmo       | za darmo                 | —                                                          |
| Rulesets, CODEOWNERS, Environments | za darmo       | plan Team / Enterprise   | —                                                          |

## 5. Review Claude w PR (opcjonalnie)

Workflow `.github/workflows/claude-review.yml` jest wyłączony, dopóki nie ustawisz `CLAUDE_REVIEW_ENABLED=true`. Wtedy:

- przy otwarciu PR (nie szkicu, nie z forka) Claude zostawia komentarze do linii i podsumowanie.

Celowo nie ma trybu „`@claude` w komentarzu”: taki workflow startuje na podstawie tekstu, który może napisać każdy, kto widzi PR, a to znany wektor ataku na GitHub Actions. Pytania o kod zadajesz w Claude Code na swoim komputerze.

Claude ma tylko prawo komentowania (bez pushowania kodu). Dostawca modelu:

- **Anthropic API** — sekret `ANTHROPIC_API_KEY` i zainstalowana [aplikacja Claude GitHub](https://github.com/apps/claude) (`/install-github-app` w Claude Code),
- **Microsoft Foundry** — zmienne `CLAUDE_PROVIDER=foundry`, `ANTHROPIC_FOUNDRY_RESOURCE`, `AZURE_CLIENT_ID` (tożsamość z dostępem do Foundry). Bez sekretów, dane w tenancie Azure.
