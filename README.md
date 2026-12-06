# Szablon projektu: TypeScript + Azure + Claude Code

**Gotowy punkt startowy dla każdej nowej aplikacji wewnętrznej firmy.** Logowanie kontem firmowym, baza bez haseł,
automatyczne kontrole jakości i bezpieczeństwa, wdrożenie na Azure i zasady, dzięki którym Claude Code pisze kod
tak samo jak zespół — i nie może zrobić nic niebezpiecznego. Zgodny z wymaganiami NIS2 / ustawy o KSC w części technicznej.

> **Pierwszy raz tutaj?** Przeczytaj **[Instrukcję](docs/INSTRUKCJA.md)** — rozdział 1 zajmuje 2 minuty, a tabela w rozdziale 2 mówi, co dalej.

---

## Zacznij tutaj

| Chcę…                                  | Idź do                                                                                                                           |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| zrozumieć, o co chodzi                 | [Instrukcja → W 2 minuty](docs/INSTRUKCJA.md#1-w-2-minuty)                                                                       |
| założyć nowy projekt na tym szablonie  | [Instrukcja → Nowy projekt z szablonu](docs/INSTRUKCJA.md#5-nowy-projekt-z-szablonu)                                             |
| uruchomić projekt na swoim komputerze  | [Instrukcja → Pierwsze uruchomienie](docs/INSTRUKCJA.md#6-pierwsze-uruchomienie-na-komputerze)                                   |
| zobaczyć, jak wygląda praca z Claude   | [Instrukcja → Praca dzień po dniu](docs/INSTRUKCJA.md#7-praca-dzień-po-dniu--przykład-krok-po-kroku)                             |
| wiedzieć, czego Claude nie może zrobić | [Instrukcja → Co Claude robi sam, o co pyta, czego nie zrobi](docs/INSTRUKCJA.md#8-co-claude-robi-sam-o-co-pyta-czego-nie-zrobi) |
| skonfigurować GitHub i Azure           | [`docs/setup/`](docs/setup/)                                                                                                     |
| sprawdzić zgodność z NIS2              | [`docs/security/nis2-mapowanie.md`](docs/security/nis2-mapowanie.md)                                                             |
| rozwiązać problem                      | [Instrukcja → Gdy coś nie działa](docs/INSTRUKCJA.md#11-gdy-coś-nie-działa)                                                      |

---

## Szybki start (programista)

```bash
pnpm install
cp .env.example .env          # 3 identyfikatory Entra ID od lidera — to nie są sekrety
pnpm db:up && pnpm db:migrate # lokalna baza w Dockerze
pnpm dev                      # http://localhost:5173
pnpm check                    # to samo, co CI: format, lint, typy, testy
claude                        # potem: /ask-matt i opisz zadanie swoimi słowami
```

Nowy projekt z szablonu: **Use this template** na GitHubie, a potem `pnpm init:project --nazwa … --tytul "…" --repo … --wlasciciel @…`.

---

## Co jest w środku

| Warstwa                 | Technologia                                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Frontend                | React 19, Vite, **Fluent UI v9** (wygląd Microsoft 365), MSAL (logowanie Entra ID), TanStack Query                       |
| Backend                 | Node.js 26, **Fastify 5**, **Drizzle** + PostgreSQL, zod (ten sam kontrakt co frontend)                                  |
| Testy                   | Vitest — API na prawdziwym PostgreSQL w procesie, UI przez Testing Library, testy zabezpieczeń AI                        |
| Praca z AI              | Claude Code: `AGENTS.md`, reguły per katalog, hooki bezpieczeństwa, sandbox, skille Matta Pococka (przypięte) + 3 własne |
| Jakość i bezpieczeństwo | ESLint (ścisły), Prettier, secretlint, CodeQL, TruffleHog, zizmor, Grype, `pnpm audit`, Dependabot                       |
| Azure                   | Container Apps w sieci prywatnej, PostgreSQL bez haseł, Key Vault, Log Analytics, wszystko w Bicep                       |
| Wdrożenie               | GitHub Actions + OIDC (bez sekretów): staging automatycznie, produkcja po akceptacji                                     |

```
├── AGENTS.md              ← 15 twardych zasad dla AI
├── apps/backend/          ← API (wzorzec: src/features/notes/)
├── apps/frontend/         ← aplikacja w przeglądarce (wzorzec: src/features/notes/)
├── packages/shared/       ← kontrakt API wspólny dla obu stron
├── infra/                 ← infrastruktura Azure (Bicep)
├── .claude/               ← ustawienia, hooki, reguły, skille i agenci dla Claude Code
├── .github/               ← CI, review, Dependabot, ruleset, szablony PR i zgłoszeń
├── docs/                  ← instrukcja, decyzje (ADR), bezpieczeństwo, konfiguracja
└── scripts/               ← nowy projekt, konfiguracja GitHuba, wdrożenie
```

---

## Zasady, które robią największą różnicę

1. **Jedno zadanie = jedna sesja Claude.** Między zadaniami `/clear`.
2. **Najpierw test, potem kod.** Błąd naprawiamy od testu, który go pokazuje.
3. **Review w nowej sesji** (najlepiej innym modelem) — potem człowiek.
4. **Do `main` tylko przez PR**: zielone CI + akceptacja. Push, merge i wdrożenie na produkcję robi człowiek.
5. **Ten sam błąd drugi raz → nowa zasada**, najlepiej jako test albo hook.

---

Dokumentacja: [Instrukcja](docs/INSTRUKCJA.md) · [Jak wnosić zmiany](CONTRIBUTING.md) · [Bezpieczeństwo](SECURITY.md) ·
[Decyzje (ADR)](docs/adr/) · [Infrastruktura](infra/README.md) · [Procedura incydentu](docs/runbooks/incydent.md)
