#!/usr/bin/env bash
# Wdrożenie infrastruktury jednego środowiska (uruchamia człowiek z uprawnieniami Owner na grupie zasobów).
# Pokazuje listę zmian (what-if) i czeka na potwierdzenie, zanim cokolwiek zmieni.
#
# Użycie:
#   RESOURCE_GROUP=rg-app-staging scripts/deploy/deploy-infra.sh staging [obraz]
#
# Bez podanego obrazu skrypt zachowuje obraz, który już działa — wdrożenie infrastruktury
# nigdy nie cofa wersji aplikacji. Przy pierwszym wdrożeniu (brak aplikacji i brak obrazu)
# powstaje tylko sieć, baza i Key Vault; aplikację dodaje drugie uruchomienie z obrazem.
set -euo pipefail

ENVIRONMENT="${1:?Podaj środowisko: staging albo production}"
IMAGE="${2:-}"
: "${RESOURCE_GROUP:?Ustaw RESOURCE_GROUP}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

if [[ -z "$IMAGE" ]]; then
  APP=$(az containerapp list --resource-group "$RESOURCE_GROUP" --query "[0].name" --output tsv 2>/dev/null || true)
  if [[ -n "$APP" ]]; then
    IMAGE=$(az containerapp show --resource-group "$RESOURCE_GROUP" --name "$APP" \
      --query "properties.template.containers[0].image" --output tsv)
    echo "Zachowuję działający obraz: $IMAGE"
  else
    echo "Brak aplikacji i obrazu — wdrażam same fundamenty (sieć, baza, Key Vault)."
  fi
fi

CONTAINER_IMAGE="$IMAGE" az deployment group create \
  --resource-group "$RESOURCE_GROUP" \
  --name "infra-$ENVIRONMENT-$(date +%Y%m%d-%H%M%S)" \
  --parameters "$ROOT/infra/main.$ENVIRONMENT.bicepparam" \
  --confirm-with-what-if \
  --query properties.outputs --output json
