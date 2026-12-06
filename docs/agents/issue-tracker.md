# Issue tracker: GitHub

Zadania i specyfikacje tego repo to GitHub Issues. Wszystkie operacje przez CLI `gh` (repo wynika z `git remote -v`).

## Konwencje

- **Utwórz issue:** `gh issue create --title "..." --body "..."` (dłuższa treść przez heredoc).
- **Odczytaj issue:** `gh issue view <nr> --json number,title,body,labels,comments`.
- **Lista:** `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` z filtrami `--label` i `--state`.
- **Pod-zadanie (sub-issue):** `gh issue create --parent <rodzic> ...` albo `gh issue edit <rodzic> --add-sub-issue <dziecko>` (`gh` 2.94+). Bez sub-issues: `Part of #<rodzic>` na początku treści.
- **Blokady:** natywne zależności GitHuba — `gh issue create --blocked-by <nr>,<nr> ...` albo `gh issue edit <dziecko> --add-blocked-by <blokujące>` (`gh` 2.94+). Bez nich: linia `Blocked by: #<nr>` na początku treści. Ticket można zacząć, gdy wszystkie blokujące są zamknięte.
- **Otwarte blokady:** `gh api repos/<owner>/<repo>/issues/<nr> --jq .issue_dependencies_summary.blocked_by` (0 = można zaczynać).
- **Komentarz:** `gh issue comment <nr> --body "..."`.
- **Etykiety:** `gh issue edit <nr> --add-label "..."` / `--remove-label "..."`.
- **Zamknięcie:** najpierw komentarz z wyjaśnieniem, potem `gh issue close <nr>`.

Issues zakładamy tylko w repozytorium firmy — nigdy w `mattpocock/skills`. Przed pierwszym `gh issue create` w sesji sprawdź cel: `gh repo view --json nameWithOwner`.

## Pull requesty jako zgłoszenia

**PR-y jako źródło zgłoszeń: nie.** _(Zmień na `tak`, jeśli zewnętrzne PR-y traktujemy jak zgłoszenia — czyta to `/triage`.)_

## Gdy skill mówi „opublikuj w issue trackerze”

Utwórz GitHub Issue.

## Gdy skill mówi „pobierz ticket”

Odczytaj go jak w „Odczytaj issue”.

## Operacje `/wayfinder`

- **Mapa:** jedno issue z etykietą `wayfinder:map` (notatki / dotychczasowe decyzje / niewiadome).
- **Ticket:** sub-issue mapy, etykiety `wayfinder:<typ>` (`research` / `prototype` / `grilling` / `task`). Po podjęciu — przypisany do osoby.
- **Kolejny ticket:** otwarte dzieci mapy bez przypisania i bez otwartych blokad, w kolejności mapy.
- **Podjęcie:** `gh issue edit <nr> --add-assignee @me`.
- **Rozwiązanie:** komentarz z odpowiedzią → `gh issue close <nr>` → krótki wpis (sedno + link) w decyzjach mapy.
