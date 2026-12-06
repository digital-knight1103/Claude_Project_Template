# Instrukcja: jak działa ten szablon i jak na nim pracować

> Czytasz to pierwszy raz? Przeczytaj rozdział 1 (2 minuty), potem tylko rozdziały dla swojej roli z tabeli w rozdziale 2.
> Wszystko inne jest tu po to, żeby wrócić, gdy będzie potrzebne.

**Spis treści**

1. [W 2 minuty](#1-w-2-minuty)
2. [Co czytać, zależnie od roli](#2-co-czytać-zależnie-od-roli)
3. [Słowniczek](#3-słowniczek)
4. [Jak to jest zbudowane](#4-jak-to-jest-zbudowane)
5. [Nowy projekt z szablonu](#5-nowy-projekt-z-szablonu)
6. [Pierwsze uruchomienie na komputerze](#6-pierwsze-uruchomienie-na-komputerze)
7. [Praca dzień po dniu — przykład krok po kroku](#7-praca-dzień-po-dniu--przykład-krok-po-kroku)
8. [Co Claude robi sam, o co pyta, czego nie zrobi](#8-co-claude-robi-sam-o-co-pyta-czego-nie-zrobi)
9. [Przepisy na typowe zadania](#9-przepisy-na-typowe-zadania)
10. [Wdrożenie na Azure](#10-wdrożenie-na-azure)
11. [Gdy coś nie działa](#11-gdy-coś-nie-działa)
12. [Jak rozwijamy szablon](#12-jak-rozwijamy-szablon)

---

## 1. W 2 minuty

**Szablon to gotowy plac budowy.** Fundamenty, instalacje i przepisy BHP są już na miejscu — w każdym nowym projekcie
budujesz tylko to, co jest jego sednem. Kod w dużej części pisze Claude Code, a szablon pilnuje, żeby pisał go tak samo
jak zespół i żeby nie mógł zrobić nic niebezpiecznego.

Od pierwszego dnia każdy projekt ma:

- **logowanie kontem firmowym** (Microsoft Entra ID — to samo konto co w Teams i Power Apps),
- **bazę danych bez haseł** (aplikacja loguje się do bazy swoją tożsamością w Azure),
- **działający przykład** całej ścieżki: tabela w bazie → API → ekran → testy (funkcja „notatki”, do skopiowania i usunięcia),
- **zasady dla AI** (`AGENTS.md`) i **blokady**, których AI nie obejdzie (hooki, uprawnienia),
- **automatyczne kontrole** przy każdej zmianie (testy, bezpieczeństwo, sekrety, zależności),
- **wdrożenie na Azure** jednym przyciskiem: najpierw staging, produkcja po akceptacji człowieka,
- **dokumentację pod NIS2** (co jest zabezpieczone, co zrobić przy incydencie).

Tak wygląda droga każdej zmiany:

```mermaid
flowchart LR
    A["Pomysł / zadanie<br/>(GitHub Issue)"] --> B["Sesja Claude Code<br/>najpierw test, potem kod"]
    B --> C["Commit<br/>automatyczne formatowanie<br/>i skan sekretów"]
    C --> D["Pull request"]
    D --> E["CI: 7 kontroli"]
    D --> F["Review AI<br/>w nowej sesji"]
    E --> G["Review człowieka<br/>(CODEOWNERS)"]
    F --> G
    G --> H["Merge do main"]
    H --> I["Staging<br/>automatycznie"]
    I --> J{"Akceptacja<br/>człowieka"}
    J --> K["Produkcja"]
```

---

## 2. Co czytać, zależnie od roli

| Jestem…                                   | Przeczytaj                                               | Czas   |
| ----------------------------------------- | -------------------------------------------------------- | ------ |
| osobą, która chce zrozumieć „o co chodzi” | 1, 3, 8                                                  | 10 min |
| programistą (pierwszy dzień)              | 1, 3, 6, 7, 8, potem 9 i 11 w razie potrzeby             | 30 min |
| liderem zakładającym nowy projekt         | 1, 5, 10, 12                                             | 30 min |
| administratorem GitHuba / Azure           | 5, 10, [`docs/setup/`](setup/)                           | 45 min |
| audytorem / inspektorem bezpieczeństwa    | 1, 8, [`docs/security/`](security/), [`docs/adr/`](adr/) | 30 min |

---

## 3. Słowniczek

| Pojęcie                            | Po ludzku                                                                                                                                                        |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Claude Code**                    | Asystent AI, który pracuje w terminalu albo edytorze: czyta kod, uruchamia testy, pisze zmiany. Wszystko, co robi, widzisz i zatwierdzasz.                       |
| **Sesja**                          | Jedna rozmowa z Claude Code. Zasada: jedno zadanie = jedna sesja; między zadaniami `/clear`.                                                                     |
| **`AGENTS.md`**                    | 15 twardych zasad dla AI w tym repo. `CLAUDE.md` ma jedną linię `@AGENTS.md`, czyli „przeczytaj AGENTS.md”.                                                      |
| **Skill** (np. `/grill-with-docs`) | Gotowa procedura dla Claude, wywoływana komendą z ukośnikiem. Większość pochodzi z paczki Matta Pococka; trzy są nasze (`.claude/skills/`).                      |
| **Hook**                           | Mały program, który Claude Code uruchamia przed i po każdej akcji AI. Tu: blokuje niebezpieczne komendy, chroni sekrety, formatuje kod. AI nie może go wyłączyć. |
| **Sandbox**                        | Izolacja komend AI od reszty komputera i internetu (macOS, Linux, WSL2).                                                                                         |
| **MCP**                            | Sposób podłączania narzędzi do Claude. Tu: Context7 (aktualna dokumentacja bibliotek) i Microsoft Learn (dokumentacja Azure).                                    |
| **PR (pull request)**              | Prośba o włączenie zmian do głównej gałęzi `main`. Tylko tędy zmiany trafiają do `main`.                                                                         |
| **CI**                             | Automatyczne kontrole uruchamiane przez GitHub przy każdym PR. Czerwone = nie da się zrobić merge.                                                               |
| **CODEOWNERS**                     | Plik, który mówi, kto musi zatwierdzić zmiany w danej części repo.                                                                                               |
| **Squash merge**                   | Wszystkie commity z PR łączone w jeden, z tytułem PR jako opisem.                                                                                                |
| **Migracja**                       | Zapisany w repo krok zmiany struktury bazy (np. „dodaj kolumnę termin”). Baza na produkcji zmienia się tylko migracjami.                                         |
| **Entra ID**                       | Usługa logowania Microsoft (dawniej Azure AD). Konta firmowe, MFA, role.                                                                                         |
| **MSAL**                           | Biblioteka, która w przeglądarce loguje użytkownika przez Entra ID i pobiera **token** — elektroniczną przepustkę do API.                                        |
| **Managed Identity**               | Tożsamość aplikacji w Azure. Aplikacja loguje się nią do bazy i Key Vault — bez żadnego hasła.                                                                   |
| **Key Vault**                      | Sejf Azure na sekrety (np. klucze do zewnętrznych usług).                                                                                                        |
| **Container Apps**                 | Usługa Azure, na której działa aplikacja (w kontenerze).                                                                                                         |
| **Bicep**                          | Język, w którym opisujemy infrastrukturę Azure jako kod (`infra/`).                                                                                              |
| **OIDC**                           | Sposób, w jaki GitHub loguje się do Azure bez przechowywania hasła.                                                                                              |
| **Monorepo**                       | Jedno repozytorium na frontend, backend i kod wspólny.                                                                                                           |
| **pnpm, lockfile**                 | Menedżer paczek; `pnpm-lock.yaml` zapisuje dokładne wersje wszystkich paczek. Nigdy nie edytujemy go ręcznie.                                                    |
| **TDD**                            | Najpierw test, który pokazuje, czego chcemy (czerwony), potem kod, który go spełnia (zielony).                                                                   |
| **IDOR**                           | Błąd, w którym użytkownik A widzi dane użytkownika B, zmieniając np. numer w adresie. Każda funkcja ma na to test.                                               |
| **NIS2 / ustawa o KSC**            | Przepisy o cyberbezpieczeństwie, którym podlega firma. Co pokrywa szablon: [`docs/security/nis2-mapowanie.md`](security/nis2-mapowanie.md).                      |

---

## 4. Jak to jest zbudowane

```mermaid
flowchart TB
    subgraph repo["Repozytorium (monorepo)"]
        shared["packages/shared<br/>kontrakt API: schematy zod"]
        fe["apps/frontend<br/>React + Fluent UI + MSAL"]
        be["apps/backend<br/>Fastify + Drizzle"]
        fe --> shared
        be --> shared
    end
    subgraph azure["Azure — sieć prywatna"]
        app["Container Apps<br/>backend serwuje też frontend"]
        db[("PostgreSQL<br/>bez haseł, bez publicznego dostępu")]
        kv["Key Vault"]
        app --> db
        app --> kv
    end
    user["Użytkownik<br/>(konto firmowe)"] -->|"logowanie Entra ID"| app
    repo -->|"GitHub Actions: build + wdrożenie"| app
```

### Gdzie co jest — „chcę zmienić X”

| Chcę…                                           | Idę do                                                                                                  |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| zmienić zasady dla AI                           | `AGENTS.md` (krótko!), szczegóły per katalog: `.claude/rules/`                                          |
| zobaczyć wzorzec nowej funkcji                  | `apps/backend/src/features/notes/`, `apps/frontend/src/features/notes/`, `packages/shared/src/notes.ts` |
| dodać pole lub tabelę w bazie                   | `apps/backend/src/db/schema.ts` → `pnpm db:generate` (skill `/db-migration`)                            |
| zmienić to, co API przyjmuje / zwraca           | `packages/shared/src/` (backend i frontend od razu to zobaczą)                                          |
| zmienić nazwę aplikacji                         | `pnpm init:project …` (rozdział 5)                                                                      |
| zmienić kolory firmy                            | `apps/frontend/src/theme/theme.ts`                                                                      |
| dodać zmienną konfiguracyjną                    | `apps/backend/src/config.ts` + `.env.example` + `infra/modules/containerapps.bicep`                     |
| zmienić blokady dla AI                          | `.claude/settings.json`, `.claude/hooks/` (tylko człowiek, przez PR, z testem)                          |
| zmienić CI                                      | `.github/workflows/`                                                                                    |
| zmienić infrastrukturę Azure                    | `infra/` (Bicep)                                                                                        |
| zrozumieć, dlaczego coś jest tak, a nie inaczej | `docs/adr/`                                                                                             |

---

## 5. Nowy projekt z szablonu

Czas: około 30 minut + konfiguracja Azure (rozdział 10). Robi to lider techniczny.

1. **Nowe repozytorium.** Na GitHubie w tym repo: **Use this template → Create a new repository**.
   Zalecane: repozytorium **prywatne**, w organizacji firmy.
2. **Klon i instalacja.**
   ```bash
   git clone https://github.com/twoja-firma/wnioski && cd wnioski
   pnpm install
   ```
3. **Nadaj projektowi tożsamość** — jedna komenda zmienia nazwę we wszystkich miejscach (pakiet, tytuł w przeglądarce, nagłówek aplikacji, Azure, CODEOWNERS, README, SECURITY.md):

   ```bash
   pnpm init:project --nazwa wnioski --tytul "Wnioski urlopowe" \
     --repo twoja-firma/wnioski --wlasciciel @twoja-firma/zespol-wnioski --email security@twoja-firma.pl
   ```

   | Parametr       | Co to                              | Zasady                              |
   | -------------- | ---------------------------------- | ----------------------------------- |
   | `--nazwa`      | techniczna nazwa (zasoby Azure)    | 2–12 znaków, małe litery i cyfry    |
   | `--tytul`      | nazwa widoczna dla użytkowników    | do 60 znaków                        |
   | `--repo`       | repozytorium na GitHubie           | `organizacja/nazwa`                 |
   | `--wlasciciel` | kto zatwierdza zmiany (CODEOWNERS) | `@login` albo `@organizacja/zespol` |
   | `--email`      | adres do zgłaszania podatności     | **wymagany**, patrz niżej           |

   **Adres bezpieczeństwa jest obowiązkowy.** Na ten adres ludzie z zewnątrz zgłaszają znalezione podatności (`SECURITY.md`), a NIS2 wymaga, żeby taki kanał istniał i był ktoś, kto go czyta. Użyj skrzynki zespołowej (np. `security@twoja-firma.pl`), nie prywatnej — przetrwa zmianę osób. Nie masz takiej skrzynki? Poproś dział IT lub bezpieczeństwa o jej założenie, zanim projekt trafi na produkcję.

4. **Uzupełnij kontakty** w [`docs/runbooks/incydent.md`](runbooks/incydent.md), zrób commit i push.
5. **Skonfiguruj GitHuba** (administrator). Na swoim komputerze, w terminalu, w katalogu sklonowanego projektu:
   ```bash
   gh auth login                                   # raz: logowanie do GitHuba (wymaga GitHub CLI)
   scripts/setup-github.sh twoja-firma/wnioski     # Windows: uruchom w Git Bash albo WSL
   ```
   Jesteś w repo sam? `APPROVALS=0 scripts/setup-github.sh …` — inaczej nie zatwierdzisz własnego PR.
   Potem ręcznie w przeglądarce: **Settings → Advanced Security → Dependency graph → Enable** i zmienna `DEPENDENCY_REVIEW_ENABLED=true`. Szczegóły: [`docs/setup/github.md`](setup/github.md).
6. **Azure i Entra ID**: rozdział 10.
7. **Pierwsza sesja Claude**: zostaw przykład „notatki” jako wzorzec do czasu, aż zbudujesz pierwszą własną funkcję. Potem usuń go:
   - poproś Claude: _„Usuń przykładową funkcję notatki: kontrakt w packages/shared, trasy i serwis w backendzie, ekran we frontendzie i ich testy. Zostaw konfigurację, zdrowie i logowanie.”_
   - migrację przykładu usuwa człowiek (hook nie pozwala AI ruszać zacommitowanych migracji): skasuj `apps/backend/drizzle/`, potem `pnpm db:generate`. Rób to tylko, jeśli projekt nie był jeszcze wdrożony.

---

## 6. Pierwsze uruchomienie na komputerze

### Czego potrzebujesz

| Narzędzie                  | Po co                              | Jak zainstalować                                                                    |
| -------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------- |
| Node.js 26                 | uruchamia projekt i hooki Claude   | [nodejs.org](https://nodejs.org) (wersja LTS)                                       |
| pnpm 12                    | menedżer paczek                    | `npm install -g pnpm@12`                                                            |
| Git + GitHub CLI           | repozytorium, zadania, PR          | [git-scm.com](https://git-scm.com), `winget install GitHub.cli` / `brew install gh` |
| Docker Desktop albo Podman | lokalna baza danych                | [docker.com](https://www.docker.com) / [podman.io](https://podman.io)               |
| Claude Code ≥ 2.1.324      | asystent AI                        | [code.claude.com](https://code.claude.com)                                          |
| VS Code (opcjonalnie)      | edytor; repo podpowie rozszerzenia | [code.visualstudio.com](https://code.visualstudio.com)                              |

Windows działa natywnie (hooki są w Node.js). Sandbox działa tylko w WSL2 — bez niego Claude pracuje z tymi samymi hookami i uprawnieniami, ale bez izolacji komend.

### Kroki

```bash
git clone <adres-repo> && cd <repo>
pnpm install              # instaluje też hook przed commitem
cp .env.example .env      # wpisz 3 identyfikatory Entra ID od lidera (to nie są sekrety)
pnpm db:up                # lokalna baza w Dockerze
pnpm db:migrate           # tworzy tabele
pnpm dev                  # otwórz http://localhost:5173 i zaloguj się kontem firmowym
```

Sprawdź, że wszystko działa: `pnpm check` (formatowanie, lint, typy, wszystkie testy — to samo, co robi CI).

### Pierwsze uruchomienie Claude Code

```bash
claude
```

1. „Czy ufasz temu folderowi?” → **Tak**. Zaakceptuj plugin `mattpocock-skills` i serwery MCP.
2. Sprawdź: `/hooks` (3 hooki), `/plugin` (mattpocock-skills), `/mcp` (context7, microsoft-learn).
3. Napisz `/ask-matt` i swoimi słowami, co chcesz zrobić.

> Masz w Claude Code inny zestaw skilli do sposobu pracy (np. Superpowers)? Wyłącz go w tym projekcie: `/plugin` → Disable. Dwa zestawy naraz to dwa sprzeczne sposoby pracy.

---

## 7. Praca dzień po dniu — przykład krok po kroku

Zadanie: **„Notatka ma mieć termin wykonania”.** Tak wygląda pełna droga:

```mermaid
sequenceDiagram
    actor Ty
    participant C as Claude Code
    participant G as GitHub
    Ty->>C: /ask-matt Chcę dodać termin do notatek
    C-->>Ty: Zacznij od /grill-with-docs, potem /implement
    Ty->>C: /grill-with-docs
    C-->>Ty: Pytania: termin obowiązkowy? data czy data z godziną? przypomnienia?
    Ty->>C: Odpowiedzi
    Ty->>C: /implement
    C->>C: test (czerwony) → schema.ts → pnpm db:generate → API → ekran → pnpm check (zielony)
    C-->>Ty: Gotowe + wynik pnpm check
    Ty->>C: /clear, potem w NOWEJ sesji: /code-review
    C-->>Ty: Uwagi do poprawy
    Ty->>G: push + PR (Claude pyta o zgodę na push)
    G-->>Ty: CI zielone, review człowieka, squash merge
    Ty->>C: /retro — czy zmienić zasady, testy, skille?
```

**Krok po kroku:**

1. **Zacznij od rozmowy, nie od kodu.** `/ask-matt` mówi, którą drogą iść. `/grill-with-docs` przepytuje Cię, aż nie zostanie żadna otwarta decyzja (np. „czy termin może być w przeszłości?”). Decyzje trafiają do `GLOSSARY.md` i `docs/adr/`.
2. **Duże zadanie?** `/to-spec` (specyfikacja jako GitHub Issue) → `/to-tickets` (małe zadania z zależnościami). Każdy ticket robisz w osobnej sesji.
3. **Budowa:** `/implement`. Claude najpierw pisze test, który nie przechodzi, potem kod. Przy zmianie bazy pokaże wygenerowany SQL — przeczytaj go.
4. **Commit.** Hook przed commitem formatuje kod i szuka sekretów. Coś zatrzymał? Napraw, nie omijaj.
5. **Review w nowej sesji.** `/clear`, najlepiej zmień model (`/model`), `/code-review`. Model, który pisał kod, za łatwo się z nim zgadza.
6. **PR.** Claude zapyta o zgodę na push. Opis PR wg szablonu (co, dlaczego, jak przetestowane). CI musi być zielone, a CODEOWNERS zatwierdza.
7. **Merge** (squash) robi człowiek. Wdrożenie na staging rusza samo; produkcja po akceptacji.
8. **`/retro`** — co zmienić, żeby ten sam problem nie wrócił.

**Złote zasady:** jedno zadanie = jedna sesja · najpierw test · review w nowej sesji · mały PR (< 400 linii) · gałąź żyje 1–2 dni.

---

## 8. Co Claude robi sam, o co pyta, czego nie zrobi

| Sam, bez pytania                               | Pyta o zgodę                                                           | Zablokowane (nie zrobi nawet na prośbę)                          |
| ---------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------- |
| czyta kod, szuka w repo                        | `git push`                                                             | force push, `reset --hard`, `clean -f`, `branch -D`              |
| uruchamia testy, lint, build, `pnpm dev`       | nowa paczka (`pnpm add`), `npx`                                        | omijanie hooków (`--no-verify`)                                  |
| edytuje kod aplikacji i testy                  | zmiany w `.github/`, `infra/`, `.claude/`, `AGENTS.md`, `package.json` | merge PR, usuwanie repo, publikacja paczek                       |
| `git add`, `git commit`, nowa gałąź            | `az`, `docker`, połączenia z internetem                                | odczyt `.env`, kluczy, `~/.ssh`, `~/.azure`                      |
| generuje migrację (`pnpm db:generate`)         | uruchomienie migracji, `gh pr create`                                  | zapis sekretu do pliku                                           |
| czyta dokumentację (Context7, Microsoft Learn) |                                                                        | zmiana własnych zabezpieczeń (`settings.json`, hooki)            |
|                                                |                                                                        | `drizzle-kit push`, zmiana zacommitowanej migracji, `DROP TABLE` |
|                                                |                                                                        | usuwanie zasobów Azure, nadawanie ról                            |

Gdy Claude trafi na blokadę, widzisz komunikat zaczynający się od **ZABLOKOWANE:** albo **WYMAGA ZGODY:** z powodem. To nie błąd — tak ma być. Pełna lista reguł z testami: `.claude/hooks/lib/` i `.claude/hooks/test/`.

---

## 9. Przepisy na typowe zadania

**Nowa funkcja (ekran + API + dane).** `/grill-with-docs` → `/implement`. Claude kopiuje wzorzec „notatki”: kontrakt w `packages/shared`, trasa + serwis w backendzie, ekran z 4 stanami (ładowanie, błąd, pusto, dane), testy z IDOR.

**Nowe pole albo tabela.** Skill `/db-migration`. Zmiana niszcząca (usunięcie lub zmiana nazwy kolumny) = dwa PR-y: najpierw kod przestaje używać, potem migracja usuwa.

**Rola i uprawnienia** (np. „tylko kierownik zatwierdza wnioski”). Rolę definiuje administrator w Entra ID (App roles w rejestracji API) i przypisuje ludziom lub grupom. W kodzie: `requireRole(request, 'Wnioski.Zatwierdzanie')` + test 403.

**Sekret zewnętrznej usługi** (np. klucz do API dostawcy). Wartość wpisuje człowiek do Key Vault. W `infra/modules/containerapps.bicep` dodaj referencję (przykład jest w komentarzu), w `config.ts` zmienną. Wartość nigdy nie trafia do repo ani do Claude.

**Nowa zmienna konfiguracyjna.** `apps/backend/src/config.ts` (schemat) + `.env.example` + parametr w `infra/`. Brak zmiennej = aplikacja nie wystartuje, i dobrze.

**Integracja z zewnętrznym API.** Adresy tylko z listy dozwolonych (ochrona przed SSRF), timeout, obsługa błędów, test z podstawionym serwerem. Klucz — jak sekret wyżej.

**Nowa paczka.** `/add-dependency` — Claude oceni utrzymanie, licencję i bezpieczeństwo, a zgodę dajesz Ty.

**Nowa zasada dla Claude.** Ten sam błąd drugi raz → test, reguła ESLint albo hook. Jeśli się nie da — jedna linijka w `AGENTS.md`. Trzeci raz tłumaczysz to samo → skill w `.claude/skills/<nazwa>/SKILL.md`.

---

## 10. Wdrożenie na Azure

Jednorazowa konfiguracja (administrator, ok. 1–2 godzin): [`docs/setup/azure.md`](setup/azure.md). W skrócie:
rejestracje aplikacji w Entra ID → wspólny rejestr obrazów → infrastruktura stagingu i produkcji (`scripts/deploy/deploy-infra.sh`
pokazuje listę zmian i pyta o zgodę) → zmienne w GitHubie.

Potem każde wdrożenie dzieje się samo:

```mermaid
flowchart LR
    M["Merge do main"] --> B["Build obrazu<br/>(raz, z SBOM)"]
    B --> S1["Staging: migracje bazy<br/>(Container Apps Job)"]
    S1 --> S2["Staging: nowa wersja"]
    S2 --> A{"Akceptacja w GitHub<br/>Environment „production”"}
    A --> P1["Produkcja: migracje"]
    P1 --> P2["Produkcja: nowa wersja<br/>(ten sam obraz)"]
```

Nieudana migracja zatrzymuje wdrożenie — aplikacja zostaje na poprzedniej wersji. Wycofanie wersji: `az containerapp revision activate` poprzedniej rewizji (procedura: [`docs/runbooks/incydent.md`](runbooks/incydent.md)).

---

## 11. Gdy coś nie działa

| Objaw                                                   | Przyczyna                                                       | Co zrobić                                                                                   |
| ------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Claude: **ZABLOKOWANE: …**                              | reguła bezpieczeństwa                                           | przeczytaj powód; zrób to inaczej albo zrób to sam, jeśli naprawdę trzeba                   |
| Claude: **WYMAGA ZGODY: …**                             | operacja z listy „pyta o zgodę”                                 | sprawdź komendę i zatwierdź albo odrzuć                                                     |
| `pnpm install`: `ERR_PNPM_NO_MATURE_MATCHING_VERSION`   | paczka jest młodsza niż 3 dni                                   | weź poprzednią wersję; pilna łatka bezpieczeństwa → wyjątek `minimumReleaseAgeExclude` w PR |
| `pnpm install` zatrzymuje się na skrypcie instalacyjnym | paczka chce uruchomić `postinstall`                             | decyzja człowieka: wpis w `allowBuilds` w `pnpm-workspace.yaml` (przez PR)                  |
| commit zatrzymany                                       | ESLint, Prettier albo secretlint coś znalazł                    | napraw zgłoszony problem; sekret → usuń i unieważnij go                                     |
| CI: `quality` czerwone                                  | format, lint, typy, testy albo brak migracji                    | uruchom `pnpm check` lokalnie; „brakuje migracji” → `pnpm db:generate`                      |
| CI: `supply-chain` / `container-scan` czerwone          | znana podatność w paczce lub obrazie                            | zaktualizuj paczkę / obraz bazowy (często czeka już PR Dependabota)                         |
| CI: `workflow-lint` / `infra-lint` czerwone             | problem bezpieczeństwa w workflow / błąd w Bicep                | komunikat wskazuje plik i linię                                                             |
| Claude nie zna `/ask-matt`                              | plugin nieinstalowany albo Claude Code < 2.1.324                | zaktualizuj Claude Code, `/plugin` → zainstaluj `mattpocock-skills`                         |
| `pnpm dev`: pusta strona, błąd konfiguracji             | brak identyfikatorów Entra ID w `.env`                          | uzupełnij `ENTRA_*` (od lidera)                                                             |
| logowanie zapętla się                                   | adres `http://localhost:5173` nie jest dodany w rejestracji SPA | administrator dodaje Redirect URI                                                           |
| API odpowiada 401 mimo logowania                        | token w wersji 1.0 albo brak zakresu `access_as_user`           | rejestracja API: `requestedAccessTokenVersion: 2`, zgoda administratora na zakres           |
| nie mogę zrobić merge własnego PR                       | jesteś jedyną osobą w repo                                      | `APPROVALS=0 scripts/setup-github.sh …`                                                     |
| konflikt w `pnpm-lock.yaml`                             | dwie gałęzie zmieniły paczki                                    | `pnpm install` rozwiązuje go sam; reszta: `/resolve-conflicts`                              |

---

## 12. Jak rozwijamy szablon

- **Zasady:** `AGENTS.md` zostaje krótki. Każda nowa zasada najlepiej jako test, reguła ESLint albo hook (z testem w `.claude/hooks/test/`).
- **Skille Pococka** są przypięte do sprawdzonej wersji. Aktualizacja: przejrzyj zmiany w [mattpocock/skills](https://github.com/mattpocock/skills), zmień SHA w `.claude/settings.json` w PR.
- **Paczki:** Dependabot raz w tygodniu, zgrupowane PR-y, z 7-dniowym opóźnieniem dla nowych wersji.
- **Decyzje** zapisujemy jako ADR (`docs/adr/`, szablon: `0000-szablon.md`).
- **Zmiany w szablonie** przenosimy do projektów ręcznie (PR w projekcie) — projekty nie aktualizują się same.
