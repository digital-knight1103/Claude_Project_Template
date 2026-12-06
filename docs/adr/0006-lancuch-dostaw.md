# 0006. Bezpieczeństwo łańcucha dostaw

- Status: przyjęta
- Data: 2026-12-06

## Kontekst

2025–2026: przejęte paczki npm (Shai-Hulud, chalk/debug), przesunięte tagi GitHub Actions (tj-actions 2025, trivy-action 2026),
złośliwe obrazy kontenerów. NIS2 art. 21 wymaga zarządzania bezpieczeństwem łańcucha dostaw.

## Decyzja

| Ryzyko                              | Kontrola                                                                   |
| ----------------------------------- | -------------------------------------------------------------------------- |
| Świeżo opublikowana złośliwa wersja | `minimumReleaseAge: 4320` (3 dni) w pnpm, `cooldown` 7/14 dni w Dependabot |
| Skrypt `postinstall`                | `strictDepBuilds` + jawna lista `allowBuilds` (przegląd w PR)              |
| Przejęte konto maintainera          | `trustPolicy: no-downgrade` (utrata provenance blokuje instalację)         |
| Zależności z git/URL                | `blockExoticSubdeps`                                                       |
| Znane podatności                    | `pnpm audit` w CI, Dependabot alerts, dependency-review (z licencją GHAS)  |
| Przesunięty tag akcji               | każda akcja przypięta do pełnego SHA, zizmor w CI                          |
| Obraz bazowy                        | oficjalny obraz Node.js, Dependabot (docker), skan Grype w CI              |
| Co jest w obrazie                   | SBOM i provenance dołączane przy buildzie                                  |
| Instrukcje dla AI z internetu       | plugin skilli przypięty do commita                                         |
| Nowa paczka „bo tak”                | skill `/add-dependency`, komenda wymaga zgody człowieka                    |

## Konsekwencje

- Nowa wersja paczki jest dostępna po 3 dniach. Pilna łatka bezpieczeństwa: wyjątek w `minimumReleaseAgeExclude` przez PR.
- Raz w tygodniu kilka zgrupowanych PR-ów Dependabota do przejrzenia.
