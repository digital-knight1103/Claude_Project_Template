// Infrastruktura jednego środowiska (staging albo production). Szczegóły i kolejność kroków: infra/README.md.
//
//   scripts/deploy/deploy-infra.sh staging
//
// Zasady (NIS2): brak publicznego dostępu do danych, brak haseł (Managed Identity + Entra ID),
// logi każdego zasobu w Log Analytics, minimalne uprawnienia, wszystko jako kod.

targetScope = 'resourceGroup'

@description('Krótka nazwa aplikacji (małe litery i cyfry).')
@minLength(2)
@maxLength(12)
param appName string

@allowed(['staging', 'production'])
param environmentName string

param location string = resourceGroup().location

@description('Repozytorium GitHub (organizacja/repo) — dla logowania pipeline\'u przez OIDC.')
param githubRepository string

@description('Pełne ID wspólnego rejestru obrazów (wynik infra/registry.bicep).')
param containerRegistryResourceId string

@description('Obraz aplikacji. Puste przy pierwszym wdrożeniu = bez aplikacji i joba (tylko sieć, baza, Key Vault).')
param containerImage string = ''

@description('Rejestracje aplikacji w Entra ID (docs/setup/azure.md).')
param entraApiClientId string
param entraSpaClientId string

@description('Grupa Entra ID administratorów bazy danych.')
param databaseAdminGroupObjectId string
param databaseAdminGroupName string

@description('false = aplikacja tylko z sieci firmowej (VPN/ExpressRoute do VNet). true = z internetu, chroniona logowaniem Entra ID.')
param publicIngress bool = false

param vnetAddressPrefix string = '10.40.0.0/16'
param keyVaultAllowedIpRanges array = []
param logRetentionInDays int = 90

param postgresSkuName string = 'Standard_B1ms'
@allowed(['Burstable', 'GeneralPurpose', 'MemoryOptimized'])
param postgresSkuTier string = 'Burstable'
param postgresStorageSizeGB int = 32
param postgresBackupRetentionDays int = 7
@allowed(['Disabled', 'ZoneRedundant', 'SameZone'])
param postgresHighAvailability string = 'Disabled'

param zoneRedundant bool = false
param minReplicas int = 1
param maxReplicas int = 3

var name = '${appName}-${environmentName}'
var suffix = take(uniqueString(resourceGroup().id), 6)
var databaseName = 'app'
var keyVaultName = 'kv-${take(appName, 8)}-${take(environmentName, 4)}-${suffix}'
var deployApp = !empty(containerImage)
var tags = {
  application: appName
  environment: environmentName
  'managed-by': 'bicep'
  compliance: 'nis2'
}
var registryIdParts = split(containerRegistryResourceId, '/')
var registrySubscriptionId = registryIdParts[2]
var registryResourceGroup = registryIdParts[4]
var registryName = last(registryIdParts)

resource registry 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: registryName
  scope: resourceGroup(registrySubscriptionId, registryResourceGroup)
}

// --- Tożsamości (bez haseł) ---
resource appIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-${name}-app'
  location: location
  tags: tags
}

resource migratorIdentity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-${name}-migrator'
  location: location
  tags: tags
}

// --- Fundamenty ---
module network 'modules/network.bicep' = {
  name: 'network'
  params: {
    name: name
    location: location
    tags: tags
    addressPrefix: vnetAddressPrefix
  }
}

module monitoring 'modules/monitoring.bicep' = {
  name: 'monitoring'
  params: {
    name: name
    location: location
    tags: tags
    retentionInDays: logRetentionInDays
  }
}

module keyVault 'modules/keyvault.bicep' = {
  name: 'keyvault'
  params: {
    name: keyVaultName
    location: location
    tags: tags
    vnetId: network.outputs.vnetId
    privateEndpointsSubnetId: network.outputs.privateEndpointsSubnetId
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
    allowedIpRanges: keyVaultAllowedIpRanges
  }
}

module postgres 'modules/postgres.bicep' = {
  name: 'postgres'
  params: {
    name: 'psql-${name}-${suffix}'
    location: location
    tags: tags
    vnetId: network.outputs.vnetId
    databaseSubnetId: network.outputs.databaseSubnetId
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
    databaseName: databaseName
    adminGroupObjectId: databaseAdminGroupObjectId
    adminGroupName: databaseAdminGroupName
    migratorPrincipalId: migratorIdentity.properties.principalId
    migratorName: migratorIdentity.name
    skuName: postgresSkuName
    skuTier: postgresSkuTier
    storageSizeGB: postgresStorageSizeGB
    backupRetentionDays: postgresBackupRetentionDays
    highAvailability: postgresHighAvailability
  }
}

// Aplikacja czyta sekrety z Key Vault (tylko odczyt wartości, bez zarządzania).
var keyVaultSecretsUserRoleId = '4633458b-17de-408a-b874-0445c86b69e6'
resource vaultRef 'Microsoft.KeyVault/vaults@2023-07-01' existing = {
  name: keyVaultName
}
resource appSecretsAccess 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(vaultRef.id, appIdentity.id, keyVaultSecretsUserRoleId)
  scope: vaultRef
  properties: {
    principalId: appIdentity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', keyVaultSecretsUserRoleId)
  }
  dependsOn: [keyVault]
}

// --- Aplikacja (po pierwszym obrazie w rejestrze) ---
module apps 'modules/containerapps.bicep' = if (deployApp) {
  name: 'containerapps'
  params: {
    name: name
    location: location
    tags: tags
    appsSubnetId: network.outputs.appsSubnetId
    vnetId: network.outputs.vnetId
    logAnalyticsWorkspaceId: monitoring.outputs.workspaceId
    zoneRedundant: zoneRedundant
    publicIngress: publicIngress
    registryLoginServer: registry.properties.loginServer
    image: containerImage
    appIdentityId: appIdentity.id
    appIdentityClientId: appIdentity.properties.clientId
    appIdentityName: appIdentity.name
    appIdentityPrincipalId: appIdentity.properties.principalId
    migratorIdentityId: migratorIdentity.id
    migratorIdentityClientId: migratorIdentity.properties.clientId
    migratorIdentityName: migratorIdentity.name
    appEnvironment: environmentName
    postgresHost: postgres.outputs.fqdn
    databaseName: databaseName
    entraTenantId: tenant().tenantId
    entraApiClientId: entraApiClientId
    entraSpaClientId: entraSpaClientId
    minReplicas: minReplicas
    maxReplicas: maxReplicas
  }
  dependsOn: [registryAccess]
}

module deployer 'modules/deployer.bicep' = if (deployApp) {
  name: 'deployer'
  params: {
    name: name
    location: location
    tags: tags
    githubRepository: githubRepository
    githubEnvironment: environmentName
    environmentId: apps!.outputs.environmentId
    appId: apps!.outputs.appId
    migrationJobId: apps!.outputs.migrationJobId
  }
}

// Wypychać obrazy może tylko pipeline stagingu (tam powstaje obraz); produkcja tylko z niego korzysta.
module registryAccess 'modules/registry-access.bicep' = {
  name: 'registry-access-${environmentName}'
  scope: resourceGroup(registrySubscriptionId, registryResourceGroup)
  params: {
    registryName: registryName
    pullPrincipalIds: [appIdentity.properties.principalId, migratorIdentity.properties.principalId]
    pushPrincipalId: ''
  }
}

module registryPush 'modules/registry-access.bicep' = if (deployApp && environmentName == 'staging') {
  name: 'registry-push-${environmentName}'
  scope: resourceGroup(registrySubscriptionId, registryResourceGroup)
  params: {
    registryName: registryName
    pullPrincipalIds: []
    pushPrincipalId: deployer!.outputs.principalId
  }
}

output keyVaultUri string = keyVault.outputs.vaultUri
output postgresHost string = postgres.outputs.fqdn
output appUrl string = deployApp ? 'https://${apps!.outputs.appFqdn}' : ''
output githubEnvironmentVariables object = deployApp
  ? {
      AZURE_CLIENT_ID: deployer!.outputs.clientId
      RESOURCE_GROUP: resourceGroup().name
      APP_NAME: apps!.outputs.appName
      MIGRATION_JOB_NAME: apps!.outputs.migrationJobName
    }
  : {}
