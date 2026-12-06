# Infrastruktura (Bicep)

| Plik                    | Co tworzy                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| `registry.bicep`        | wspólny Azure Container Registry (raz, osobna grupa zasobów)                                   |
| `main.bicep`            | jedno środowisko: VNet, Log Analytics, Key Vault, PostgreSQL, tożsamości, Container Apps, OIDC |
| `main.<env>.bicepparam` | parametry środowiska (bez sekretów)                                                            |
| `modules/`              | moduły używane przez `main.bicep`                                                              |
| `bicepconfig.json`      | reguły lintera (sekrety w parametrach, nieużywane parametry itp. = błąd w CI)                  |

Instrukcja krok po kroku: [`docs/setup/azure.md`](../docs/setup/azure.md). Wdrożenie: `scripts/deploy/deploy-infra.sh` (pokazuje what-if i pyta o zgodę).

## Zasady

- Brak publicznego dostępu do danych: PostgreSQL (integracja z VNet), Key Vault (private endpoint). Aplikacja domyślnie tylko w VNet.
- Brak haseł i kluczy: PostgreSQL `passwordAuth: Disabled`, ACR bez konta admina, Log Analytics bez kluczy (`disableLocalAuth`),
  Container Apps loguje przez Azure Monitor, CI loguje się przez OIDC.
- Najmniejsze uprawnienia: aplikacja — AcrPull + odczyt sekretów; migrator — AcrPull + administrator Entra bazy;
  pipeline — aktualizacja tej aplikacji i joba (+ AcrPush tylko dla stagingu, gdzie powstaje obraz).
- Logi diagnostyczne wszystkich zasobów → Log Analytics (retencja 90 dni staging / 365 dni produkcja).
- Produkcja: PostgreSQL z HA w strefach i 35-dniowymi kopiami, Container Apps z redundancją stref.

## Weryfikacja

CI (`infra-lint`) kompiluje wszystkie pliki i uruchamia linter Bicep. Przed wdrożeniem `deploy-infra.sh` pokazuje listę zmian (what-if).
