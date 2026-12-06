# Claude Code w organizacji

## Instalacja (każdy programista)

Instrukcja: [code.claude.com](https://code.claude.com). Wymagana wersja ≥ 2.1.324 (przypinanie pluginu po SHA).
Po sklonowaniu repo i `claude`: zaakceptuj zaufanie do folderu, plugin i serwery MCP. Kontrola: `/status`, `/hooks`, `/permissions`.

## Gdzie trafiają dane — wybór dostawcy

| Opcja                         | Kiedy                                                         | Konfiguracja                                                      |
| ----------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------- |
| Claude Team / Enterprise      | najprostszy start, zarządzanie użytkownikami w konsoli Claude | logowanie kontem organizacji                                      |
| **Microsoft Foundry** (Azure) | dane i rozliczenia w tenancie Azure firmy, logowanie Entra ID | `CLAUDE_CODE_USE_FOUNDRY=1`, `ANTHROPIC_FOUNDRY_RESOURCE=<zasób>` |

Przy Foundry pamiętaj: `AGENTS.md` bez `CLAUDE.md` nie zadziała (stąd `CLAUDE.md` z `@AGENTS.md` w szablonie).

## Ustawienia zarządzane (dział IT)

Ustawienia z repo (`.claude/settings.json`) obowiązują w tym projekcie. Zasady, których **nikt nie może wyłączyć**,
IT wdraża jako ustawienia zarządzane (MDM / plik `managed-settings.json` / konsola Claude). Przykład:
[`managed-settings.example.json`](managed-settings.example.json):

- blokada trybu bypass i trybu auto,
- zakaz czytania poświadczeń na każdym komputerze,
- dozwolone tylko zatwierdzone marketplace'y pluginów,
- minimalna wersja Claude Code.

Uwaga: `strictKnownMarketplaces` porównuje też `ref`. Jeśli projekt przypina marketplace do commita (jak ten szablon),
wpisz w allowliście ten sam `ref` albo użyj wzorca `owner/*`.

## Czego Claude nie robi w tym repo (i dlaczego)

| Blokada                                       | Warstwa                              | Powód                                    |
| --------------------------------------------- | ------------------------------------ | ---------------------------------------- |
| force push, reset --hard, clean -f, branch -D | `deny` + hook `guard-bash`           | nie kasuje cudzej pracy                  |
| `--no-verify`, `HUSKY=0`                      | hook                                 | nie omija kontroli jakości i sekretów    |
| merge PR, usuwanie repo                       | `deny` + hook                        | decyzja człowieka                        |
| odczyt `.env`, kluczy, `~/.ssh`, `~/.azure`   | `deny` + hook `guard-files`          | sekrety nie trafiają do kontekstu modelu |
| zapis sekretu do pliku                        | hook `guard-files` (skan treści)     | sekret nie trafi do repo                 |
| zmiana `settings.json` i hooków               | `deny` + hook + CODEOWNERS           | AI nie poluzuje sobie zasad              |
| `drizzle-kit push`, zmiana starej migracji    | hook                                 | baza tylko przez przeglądane migracje    |
| usuwanie zasobów Azure, nadawanie ról         | hook                                 | zmiany infrastruktury tylko przez IaC    |
| sieć z powłoki                                | hook (`ask`) + sandbox (lista domen) | ochrona przed wyciekiem danych           |
