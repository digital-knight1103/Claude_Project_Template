# Claude Project Template — start pracy z Claude Code

Monorepo w TypeScript (Fastify + React + Fluent UI) przygotowane do pracy zespołowej z Claude Code.
Zasady dla AI, zabezpieczenia, review i flow pracy są już skonfigurowane — po sklonowaniu
i kilku krokach poniżej możesz zaczynać.

> Pełne wyjaśnienie „co jest do czego i dlaczego tak”: dokument **Instrukcja: struktura projektu z Claude Code**
> (link u lidera technicznego) oraz komentarze w plikach `.claude/`.

---

## 1. Pierwsze uruchomienie (każdy programista, ~15 minut)

### Wymagania
| Narzędzie | Po co | Instalacja |
|---|---|---|
| Node.js 22+ | uruchamianie projektu | https://nodejs.org |
| pnpm | menedżer pakietów | `corepack enable` |
| Git | wersjonowanie | https://git-scm.com |
| GitHub CLI (`gh`) | skille pracują na Issues i PR | `winget install GitHub.cli` / `brew install gh` |
| Azure CLI (`az`) | logowanie do bazy bez hasła | `winget install Microsoft.AzureCLI` / `brew install azure-cli` |
| `jq` | potrzebny hookom bezpieczeństwa | `winget install jqlang.jq` / `brew install jq` |
| Claude Code | asystent AI | https://claude.com/product/claude-code |

**Windows:** hooki to skrypty bash — pracuj w **WSL** albo uruchamiaj Claude Code z **Git Bash**.

### Kroki
```bash
git clone <adres-tego-repo>
cd <nazwa-repo>
pnpm install                      # instaluje zależności i hook formatowania przy commicie
chmod +x .claude/hooks/*.sh       # hooki bezpieczeństwa muszą być wykonywalne
cp .env.example .env              # uzupełnij wartości (bez haseł — patrz komentarze w pliku)
gh auth login                     # dostęp do Issues i PR
az login                          # lokalny dostęp do bazy przez Entra ID
```

Ustaw zmienną `GITHUB_TOKEN` (dla serwera MCP GitHub) w swoim profilu powłoki — **nie w repo**.

### Pierwsze uruchomienie Claude Code
```bash
claude
```
1. Claude zapyta, czy ufasz temu folderowi → **Tak**.
2. Zaproponuje instalację pluginu **mattpocock-skills** i serwerów MCP z `.mcp.json` → **zaakceptuj**.
3. Sprawdź, że wszystko się załadowało:
   - `/plugin` → widać `mattpocock-skills`
   - `/hooks` → widać 3 hooki z `.claude/hooks/`
   - `/permissions` → widać listy allow / ask / deny
   - `/mcp` → widać `context7` i `github`
4. Wpisz `/ask-matt` i opisz pierwsze zadanie swoimi słowami.

> **Masz u siebie plugin Superpowers (albo inny zestaw skilli do flow pracy)?** Wyłącz go w tym projekcie:
> `/plugin` → wybierz go → **Disable**. Superpowers robi to samo co skille Pococka (przesłuchanie, plan, TDD, review),
> ale inaczej i sam się uruchamia — dwa zestawy naraz to dwa sprzeczne sposoby pracy i podwójny koszt kontekstu.
> W tym repo jedynym flow jest Pocock.

---

## 2. Jak pracujemy

### Każde zadanie tą samą drogą
```
pomysł ─► /grill-with-docs ─► (duże?) /to-spec ─► /to-tickets ─► /implement (ticket na sesję) ─► PR ─► /retro
                              (małe?) ──────────────────────────► /implement ──────────────────► PR ─► /retro
```

| Skill | Kiedy | Co robi |
|---|---|---|
| `/ask-matt` | nie wiesz, od czego zacząć | mówi, którego skilla użyć i w jakiej kolejności |
| `/grill-with-docs` | początek każdego zadania | przepytuje Cię, aż nie zostanie żadna otwarta decyzja; zapisuje słownik (`GLOSSARY.md`) i decyzje (`docs/adr/`) |
| `/to-spec` | zadanie na więcej niż jedną sesję | zamienia ustalenia w specyfikację (issue na GitHubie) |
| `/to-tickets` | po `/to-spec` | dzieli specyfikację na małe tickety z zależnościami |
| `/implement` | budowa | robi ticket metodą TDD (`/tdd`) i kończy przeglądem (`/code-review`) |
| `/diagnosing-bugs` | trudny błąd | najpierw test, który pokazuje błąd, potem przyczyna i poprawka |
| `/code-review` | przed PR, w **nowej sesji** | sprawdza zgodność ze specyfikacją i ze standardami |
| `/retro` | po zadaniu, przed `/clear` | proponuje zmiany zasad, testów, narzędzi, żeby błąd się nie powtórzył |
| `/handoff` | przekazanie pracy komuś innemu | zapisuje stan pracy do pliku |
| `/resolve-conflicts` | konflikt przy merge | łączy obie strony według ich celu (nasz skill) |

### Trzy zasady, które robią największą różnicę
1. **Jeden ticket = jedna sesja.** Między ticketami `/clear`.
2. **Review zawsze w nowej sesji**, najlepiej innym modelem (`/model`). Model łatwo zgadza się z kodem, który sam napisał.
3. **Błąd drugi raz → nowa zasada w `AGENTS.md`** (albo lepiej: test / reguła lintera). Trzeci raz tłumaczysz to samo → nowy skill.

### Git
- Gałąź na zadanie: `feat/…`, `fix/…`. Żyje 1–2 dni.
- Commity: `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`.
- Do `main` tylko przez PR (min. 1 akceptacja + zielone CI), squash merge.
- Push, merge i usuwanie gałęzi robi człowiek — Claude ma to zablokowane.

---

## 3. Struktura repo

```
├── AGENTS.md                 ← zasady dla AI (czyta Claude i inne narzędzia)
├── CLAUDE.md                 ← jedna linia: @AGENTS.md
├── README.md                 ← ten plik
├── .mcp.json                 ← MCP: Context7 (dokumentacja) + GitHub
├── .env.example              ← wzór konfiguracji, bez haseł
├── package.json              ← skrypty + lint-staged (formatowanie przy commicie)
├── .husky/pre-commit
├── .github/
│   ├── CODEOWNERS            ← kto automatycznie dostaje PR
│   ├── PULL_REQUEST_TEMPLATE.md
│   ├── dependabot.yml        ← aktualizacje paczek raz w tygodniu
│   └── workflows/
│       ├── ci.yml            ← lint + typy + testy przy każdym PR
│       └── claude-review.yml ← review Claude'a w komentarzach PR
├── .claude/
│   ├── settings.json         ← 🔒 uprawnienia allow/ask/deny, hooki, plugin Pococka
│   ├── hooks/                ← 🔒 blokady: groźne komendy, sekrety, lockfile, migracje
│   ├── rules/                ← zasady: security, backend, frontend, design, testing, git
│   ├── skills/resolve-conflicts/
│   └── agents/               ← security-auditor, design-reviewer (tylko odczyt)
├── docs/agents/              ← konfiguracja skilli Pococka (issues, etykiety, słownik)
├── apps/
│   ├── backend/              ← Fastify + Drizzle
│   └── frontend/             ← React + Vite + Fluent UI
└── packages/shared/          ← wspólne typy i schematy zod
```

Twoje prywatne preferencje dla Claude'a wpisz w `CLAUDE.local.md` (jest w `.gitignore`).

---

## 4. Bezpieczeństwo w skrócie

- **Zero haseł w repo.** Sekrety: Azure Key Vault. Baza: Managed Identity (lokalnie `az login`).
- **Logowanie: Entra ID** (konto firmowe). Nie piszemy własnego logowania.
- **Claude nie może:** czytać `.env` ani kluczy, używać `sudo`, `rm -rf`, `curl`, robić force push,
  `reset --hard`, `branch -D`, edytować lockfile'a, migracji ani własnych zasad bezpieczeństwa.
- **Claude pyta przed:** push, instalacją paczek, migracją, utworzeniem PR.
- Po każdym zapisie pliku hook szuka wpisanych sekretów i zatrzymuje Claude'a, jeśli coś znajdzie.

---

## 5. Jednorazowa konfiguracja repo (lider techniczny)

**GitHub**
- [ ] Settings → General → **Template repository** (jeśli to repo ma być szablonem kolejnych projektów)
- [ ] Settings → Rules → ochrona `main`: PR wymagany, min. 1 akceptacja, wymagany status `CI / check`, squash merge
- [ ] Settings → Code security: **secret scanning + push protection**, Dependabot alerts, **CodeQL (default setup)**
- [ ] `.github/CODEOWNERS`: wpisz prawdziwe loginy / zespoły
- [ ] Secrets → `ANTHROPIC_API_KEY` (dla automatycznego review w PR)
- [ ] Etykiety dla `/triage`: `gh label create needs-triage; gh label create needs-info; gh label create ready-for-agent; gh label create ready-for-human` (`wontfix` jest domyślnie)

**Azure (z administratorem)**
- [ ] Rejestracja aplikacji w Entra ID (frontend + API) z rolami aplikacji
- [ ] Azure Database for PostgreSQL: logowanie Entra ID, bez publicznego dostępu
- [ ] Key Vault + Managed Identity aplikacji z dostępem tylko do jej sekretów

**Kod startowy**
- [ ] Pierwsze zadanie: `/grill-with-docs` → „szkielet aplikacji: Fastify + Drizzle + React + Fluent UI + MSAL wg AGENTS.md”
