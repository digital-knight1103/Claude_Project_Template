# 0004. Fluent UI React v9 jako jedyna biblioteka komponentów

- Status: przyjęta
- Data: 2026-12-06

## Kontekst

Użytkownicy znają Microsoft 365 i Power Apps. Bez biblioteki komponentów każdy ekran (pisany częściowo przez AI) wygląda trochę inaczej.

## Decyzja

Fluent UI React v9 (`@fluentui/react-components`) — wygląd jak Microsoft 365, wbudowana dostępność. Style tylko przez `makeStyles` i `tokens`.
Alternatywa rozważona: shadcn/ui (świetna, ale własny wygląd, kod komponentów kopiowany do repo i do utrzymania).

## Konsekwencje

- Claude składa ekrany z klocków, które dobrze zna — spójny wygląd bez projektowania każdego ekranu.
- Własny design (np. aplikacja dla klientów zewnętrznych): prototyp w Claude Design, potem przekazanie do Claude Code — osobny ADR.
- Bundle ~280 kB gzip — akceptowalne dla aplikacji wewnętrznej.
