# 0003. Azure Container Apps, jeden kontener na aplikację, sieć prywatna

- Status: przyjęta
- Data: 2026-12-06

## Kontekst

Potrzebujemy prostego hostingu dla API + SPA, z siecią prywatną, tożsamością zarządzaną i bez utrzymywania klastra.

## Decyzja

- **Azure Container Apps** (profil Consumption) w VNet. Backend serwuje zbudowany frontend — jeden origin, bez CORS, jeden obraz.
- Obraz budowany **raz**, ten sam digest trafia na staging i produkcję (wspólny rejestr, `infra/registry.bicep`).
- Migracje bazy jako **Container Apps Job** uruchamiany przez pipeline przed nową wersją aplikacji.
- Domyślnie aplikacja **tylko z sieci firmowej** (`publicIngress = false`). Wystawienie do internetu to świadoma zmiana parametru — wtedy ochroną jest logowanie Entra ID z dostępem warunkowym.
- Region: **Polska Centralna** (dane w Polsce).
- IaC: **Bicep** (natywny dla Azure, bez pliku stanu do zabezpieczania).

## Rozważane opcje

- App Service — prostszy start, ale mniej elastyczne skalowanie i joby.
- Static Web Apps + osobne API — dwa wdrożenia, CORS, prywatna sieć dopiero w planie Standard.
- AKS — za dużo utrzymania dla aplikacji wewnętrznych.
- Terraform — dobry przy wielu chmurach; tu tylko Azure, więc Bicep jest prostszy.

## Konsekwencje

- Użytkownicy potrzebują połączenia z VNet (VPN/ExpressRoute) albo trzeba świadomie włączyć `publicIngress`.
- Polska Centralna nie ma regionu sparowanego — kopie geo-redundantne bazy wymagają osobnej decyzji (np. replika w innym regionie UE).
