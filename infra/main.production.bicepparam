using 'main.bicep'

// Uzupełnij wartości oznaczone <…> (docs/setup/azure.md). Tu nie ma żadnych sekretów.
param appName = 'aplikacja' // 2–12 znaków: małe litery i cyfry (ustawia pnpm init:project)
param environmentName = 'production'
param location = 'polandcentral'
param githubRepository = 'digital-knight1103/Claude_Project_Template'
param containerRegistryResourceId = '<id-z-wyniku-registry.bicep>'
param containerImage = readEnvironmentVariable('CONTAINER_IMAGE', '')

param entraApiClientId = '<client-id-rejestracji-api>'
param entraSpaClientId = '<client-id-rejestracji-spa>'
param databaseAdminGroupObjectId = '<object-id-grupy-adminow-bazy>'
param databaseAdminGroupName = '<nazwa-grupy-adminow-bazy>'

param publicIngress = false
param vnetAddressPrefix = '10.41.0.0/16'
param logRetentionInDays = 365

// Produkcja: wysoka dostępność bazy w strefach, dłuższe kopie zapasowe, redundancja stref dla aplikacji.
param postgresSkuName = 'Standard_D2ds_v5'
param postgresSkuTier = 'GeneralPurpose'
param postgresStorageSizeGB = 64
param postgresBackupRetentionDays = 35
param postgresHighAvailability = 'ZoneRedundant'
param zoneRedundant = true
param minReplicas = 2
param maxReplicas = 6
