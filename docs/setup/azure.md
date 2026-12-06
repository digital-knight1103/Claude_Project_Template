# Konfiguracja Azure (jednorazowo, administrator z prawami Owner)

Kolejność: Entra ID → rejestr obrazów → infrastruktura (fundamenty) → pierwszy obraz → infrastruktura (aplikacja) → GitHub.

## 1. Rejestracje aplikacji w Entra ID

Dwie rejestracje na środowisko (albo wspólne dla stagingu i produkcji — decyzja organizacji):

**API** (`<app>-api`)

```bash
az ad app create --display-name "<app>-api" --sign-in-audience AzureADMyOrg
# Zapisz appId jako ENTRA_API_CLIENT_ID. Potem w portalu (Expose an API):
#  - Application ID URI: api://<appId>
#  - scope: access_as_user (Admins and users)
#  - Manifest: "requestedAccessTokenVersion": 2   ← wymagane, backend przyjmuje tokeny v2.0
#  - App roles (opcjonalnie): np. Notes.Admin
```

**SPA** (`<app>-spa`)

```bash
az ad app create --display-name "<app>-spa" --sign-in-audience AzureADMyOrg \
  --enable-access-token-issuance false --enable-id-token-issuance false
# Zapisz appId jako ENTRA_SPA_CLIENT_ID. W portalu:
#  - Authentication → Single-page application → Redirect URI: https://<adres-aplikacji> oraz http://localhost:5173
#  - API permissions → <app>-api → access_as_user → Grant admin consent
```

Rejestracje nie mają żadnych sekretów (SPA to klient publiczny, API tylko weryfikuje tokeny).

**Grupa administratorów bazy:** utwórz grupę Entra ID (np. `sg-<app>-db-admins`) — dostęp awaryjny dla ludzi.

**Dostęp warunkowy (Conditional Access):** przypisz aplikację do polityki z MFA (i, jeśli używacie, wymaganiem zgodnego urządzenia).

## 2. Wspólny rejestr obrazów

```bash
az group create -n rg-<app>-shared -l polandcentral
az deployment group create -g rg-<app>-shared -f infra/registry.bicep -p appName=<app>
# Wynik: registryResourceId → do obu plików infra/main.*.bicepparam; registryName → zmienna GitHub ACR_NAME
```

**Dostęp sieciowy do rejestru — świadomy kompromis.** Domyślnie rejestr jest osiągalny z internetu (`publicNetworkAccess=Enabled`), bo obrazy pushują runnery GitHuba o zmiennych adresach IP. Wejść da się wyłącznie z tokenem Entra ID: konto admina i anonimowe pobieranie są wyłączone, a Container Apps pobiera obraz przez Managed Identity. Gdy macie self-hosted runner w sieci firmy, przejdź na wariant w pełni prywatny: `-p sku=Premium publicNetworkAccess=Disabled` + private endpoint do VNetu. SonarCloud oznacza ustawienie domyślne jako „Security Hotspot” — po przeczytaniu tego akapitu oznacz je w SonarCloud jako przejrzane („Safe” z uzasadnieniem).

## 3. Infrastruktura środowiska — fundamenty

Uzupełnij `infra/main.staging.bicepparam`, potem:

```bash
az group create -n rg-<app>-staging -l polandcentral
RESOURCE_GROUP=rg-<app>-staging scripts/deploy/deploy-infra.sh staging
```

Bez obrazu powstaje: VNet, PostgreSQL (prywatny, tylko Entra ID), Key Vault (prywatny), Log Analytics, tożsamości.

## 4. Pierwszy obraz i aplikacja

```bash
az acr build --registry <ACR_NAME> --image app:bootstrap .
RESOURCE_GROUP=rg-<app>-staging scripts/deploy/deploy-infra.sh staging <ACR_NAME>.azurecr.io/app:bootstrap
```

Wynik `githubEnvironmentVariables` wpisz jako zmienne środowiska `staging` w GitHubie. Powtórz kroki 3–4 dla `production`.
Pierwsze uruchomienie migracji: `RESOURCE_GROUP=… MIGRATION_JOB_NAME=… IMAGE=… scripts/deploy/run-migrations.sh`
(później robi to pipeline przy każdym wdrożeniu).

## 5. Dostęp do aplikacji

Domyślnie (`publicIngress = false`) aplikacja jest dostępna tylko z VNet. Potrzebne jest połączenie sieci firmowej z VNet
(VPN Gateway / ExpressRoute / Virtual WAN) i rozwiązywanie nazw prywatnej strefy DNS (np. Azure DNS Private Resolver).
Bez tego: świadomie ustaw `publicIngress = true` — aplikacja będzie dostępna z internetu, chroniona logowaniem Entra ID i Conditional Access.

## 6. Zalecane na poziomie subskrypcji (poza szablonem)

- Microsoft Defender for Cloud: plany dla Containers, Key Vault, Databases (wykrywanie zagrożeń, skan obrazów w ACR).
- Azure Policy: wbudowane inicjatywy (np. „Microsoft cloud security benchmark”), zakaz publicznego dostępu do baz.
- Blokady zasobów (`CanNotDelete`) na grupach produkcyjnych.
- Alerty w Azure Monitor (np. skok liczby `auth.token_rejected`, błędy 5xx, nieudane migracje).
