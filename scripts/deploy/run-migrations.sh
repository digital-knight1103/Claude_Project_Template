#!/usr/bin/env bash
# Uruchamia migracje bazy jako Azure Container Apps Job i czeka na wynik.
# Wymaga zmiennych: RESOURCE_GROUP, MIGRATION_JOB_NAME, IMAGE. Używane przez .github/workflows/deploy.yml.
set -euo pipefail

: "${RESOURCE_GROUP:?brak RESOURCE_GROUP}"
: "${MIGRATION_JOB_NAME:?brak MIGRATION_JOB_NAME}"
: "${IMAGE:?brak IMAGE}"

az containerapp job update \
  --name "$MIGRATION_JOB_NAME" --resource-group "$RESOURCE_GROUP" \
  --image "$IMAGE" --output none

execution=$(az containerapp job start \
  --name "$MIGRATION_JOB_NAME" --resource-group "$RESOURCE_GROUP" \
  --query name --output tsv)
echo "Uruchomiono migracje: $execution"

for _ in $(seq 1 90); do
  status=$(az containerapp job execution show \
    --name "$MIGRATION_JOB_NAME" --resource-group "$RESOURCE_GROUP" \
    --job-execution-name "$execution" --query properties.status --output tsv)
  case "$status" in
    Succeeded)
      echo "Migracje zakończone."
      exit 0
      ;;
    Failed | Stopped | Degraded)
      echo "::error::Migracje zakończyły się statusem: $status. Wdrożenie przerwane — aplikacja nie została zmieniona."
      exit 1
      ;;
  esac
  sleep 10
done

echo "::error::Migracje nie zakończyły się w 15 minut."
exit 1
