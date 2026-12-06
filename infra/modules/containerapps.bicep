// Azure Container Apps: środowisko w VNet, aplikacja (API + frontend w jednym kontenerze)
// i job migracji bazy. Każde z nich ma własną tożsamość zarządzaną — żadnych haseł ani kluczy.

param name string
param location string
param tags object
param appsSubnetId string
param vnetId string
param logAnalyticsWorkspaceId string
param zoneRedundant bool

@description('false = aplikacja dostępna tylko z sieci prywatnej (VNet / VPN firmy).')
param publicIngress bool

param registryLoginServer string
param image string
param appIdentityId string
param appIdentityClientId string
param appIdentityName string
param appIdentityPrincipalId string
param migratorIdentityId string
param migratorIdentityClientId string
param migratorIdentityName string

param appEnvironment string
param postgresHost string
param databaseName string
param entraTenantId string
param entraApiClientId string
param entraSpaClientId string
param minReplicas int
param maxReplicas int

var port = 8080

var commonEnv = [
  { name: 'NODE_ENV', value: 'production' }
  { name: 'APP_ENVIRONMENT', value: appEnvironment }
  { name: 'LOG_LEVEL', value: 'info' }
  { name: 'DB_AUTH', value: 'entra' }
  { name: 'PGHOST', value: postgresHost }
  { name: 'PGDATABASE', value: databaseName }
]

resource environment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: 'cae-${name}'
  location: location
  tags: tags
  properties: {
    // Logi przez Azure Monitor (ustawienia diagnostyczne niżej) — bez klucza Log Analytics.
    appLogsConfiguration: {
      destination: 'azure-monitor'
    }
    vnetConfiguration: {
      infrastructureSubnetId: appsSubnetId
      internal: !publicIngress
    }
    workloadProfiles: [
      {
        name: 'Consumption'
        workloadProfileType: 'Consumption'
      }
    ]
    zoneRedundant: zoneRedundant
  }
}

resource environmentDiagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-analytics'
  scope: environment
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      { categoryGroup: 'allLogs', enabled: true }
    ]
  }
}

// Środowisko wewnętrzne: prywatna strefa DNS, żeby nazwa aplikacji rozwiązywała się w VNet.
// Osobny moduł, bo nazwa strefy (defaultDomain) znana jest dopiero po utworzeniu środowiska.
module privateDns 'apps-private-dns.bicep' = if (!publicIngress) {
  name: 'apps-private-dns'
  params: {
    zoneName: environment.properties.defaultDomain
    staticIp: environment.properties.staticIp
    vnetId: vnetId
    tags: tags
  }
}

resource app 'Microsoft.App/containerApps@2024-03-01' = {
  name: 'ca-${name}'
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${appIdentityId}': {} }
  }
  properties: {
    environmentId: environment.id
    workloadProfileName: 'Consumption'
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: port
        transport: 'auto'
        allowInsecure: false
      }
      registries: [
        {
          server: registryLoginServer
          identity: appIdentityId
        }
      ]
      // Sekrety z Key Vault dodajesz tak (bez kopiowania wartości):
      // secrets: [{ name: 'zewnetrzne-api-key', keyVaultUrl: '<vaultUri>secrets/zewnetrzne-api-key', identity: appIdentityId }]
    }
    template: {
      containers: [
        {
          name: 'app'
          image: image
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: concat(commonEnv, [
            { name: 'HOST', value: '0.0.0.0' }
            { name: 'PORT', value: string(port) }
            { name: 'TRUST_PROXY', value: 'true' }
            { name: 'PGUSER', value: appIdentityName }
            { name: 'AZURE_CLIENT_ID', value: appIdentityClientId }
            { name: 'ENTRA_TENANT_ID', value: entraTenantId }
            { name: 'ENTRA_API_CLIENT_ID', value: entraApiClientId }
            { name: 'ENTRA_SPA_CLIENT_ID', value: entraSpaClientId }
          ])
          probes: [
            {
              type: 'Startup'
              httpGet: { path: '/health/live', port: port }
              periodSeconds: 5
              failureThreshold: 24
            }
            {
              type: 'Liveness'
              httpGet: { path: '/health/live', port: port }
              periodSeconds: 15
            }
            {
              type: 'Readiness'
              httpGet: { path: '/health/ready', port: port }
              periodSeconds: 10
            }
          ]
        }
      ]
      scale: {
        minReplicas: minReplicas
        maxReplicas: maxReplicas
        rules: [
          {
            name: 'http'
            http: { metadata: { concurrentRequests: '50' } }
          }
        ]
      }
    }
  }
}

resource migrationJob 'Microsoft.App/jobs@2024-03-01' = {
  name: 'caj-${name}-migrate'
  location: location
  tags: tags
  identity: {
    type: 'UserAssigned'
    userAssignedIdentities: { '${migratorIdentityId}': {} }
  }
  properties: {
    environmentId: environment.id
    workloadProfileName: 'Consumption'
    configuration: {
      triggerType: 'Manual'
      replicaTimeout: 900
      replicaRetryLimit: 0
      manualTriggerConfig: {
        parallelism: 1
        replicaCompletionCount: 1
      }
      registries: [
        {
          server: registryLoginServer
          identity: migratorIdentityId
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'migrate'
          image: image
          command: ['node']
          args: ['--enable-source-maps', 'dist/migrate.js']
          resources: {
            cpu: json('0.5')
            memory: '1Gi'
          }
          env: concat(commonEnv, [
            { name: 'PGUSER', value: migratorIdentityName }
            { name: 'AZURE_CLIENT_ID', value: migratorIdentityClientId }
            { name: 'APP_DB_ROLE_NAME', value: appIdentityName }
            { name: 'APP_DB_ROLE_OBJECT_ID', value: appIdentityPrincipalId }
          ])
        }
      ]
    }
  }
}

output environmentId string = environment.id
output appId string = app.id
output appName string = app.name
output appFqdn string = app.properties.configuration.ingress.fqdn
output migrationJobId string = migrationJob.id
output migrationJobName string = migrationJob.name
