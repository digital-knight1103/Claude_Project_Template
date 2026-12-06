using 'main.bicep'

// Uzupełnij wartości oznaczone <…> (docs/setup/azure.md). Tu nie ma żadnych sekretów.
param appName = 'aplikacja' // 2–12 znaków: małe litery i cyfry (ustawia pnpm init:project)
param environmentName = 'staging'
param location = 'polandcentral'
param githubRepository = 'digital-knight1103/Claude_Project_Template'
param containerRegistryResourceId = '<id-z-wyniku-registry.bicep>'
param containerImage = readEnvironmentVariable('CONTAINER_IMAGE', '')

param entraApiClientId = '<client-id-rejestracji-api>'
param entraSpaClientId = '<client-id-rejestracji-spa>'
param databaseAdminGroupObjectId = '<object-id-grupy-adminow-bazy>'
param databaseAdminGroupName = '<nazwa-grupy-adminow-bazy>'

param publicIngress = false
param vnetAddressPrefix = '10.40.0.0/16'

param postgresSkuName = 'Standard_B1ms'
param postgresSkuTier = 'Burstable'
param postgresBackupRetentionDays = 7
param postgresHighAvailability = 'Disabled'
param zoneRedundant = false
param minReplicas = 0
param maxReplicas = 2
