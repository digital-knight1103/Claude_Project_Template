// Azure Database for PostgreSQL (Flexible Server):
//  - bez publicznego dostępu (integracja z VNet, prywatny DNS),
//  - tylko logowanie Entra ID (hasła wyłączone — nie ma czego ukraść),
//  - administratorzy: grupa Entra (ludzie, awaryjnie) + tożsamość „migrator” (pipeline).
//  Aplikacja dostaje tylko prawa do danych — nadaje je job migracji (apps/backend/src/db/migrate.ts).

param name string
param location string
param tags object
param vnetId string
param databaseSubnetId string
param logAnalyticsWorkspaceId string
param databaseName string

@description('Grupa Entra ID administratorów bazy (dostęp awaryjny dla ludzi).')
param adminGroupObjectId string
param adminGroupName string

@description('Tożsamość zarządzana uruchamiająca migracje.')
param migratorPrincipalId string
param migratorName string

param skuName string
@allowed(['Burstable', 'GeneralPurpose', 'MemoryOptimized'])
param skuTier string
param storageSizeGB int
@minValue(7)
@maxValue(35)
param backupRetentionDays int
@allowed(['Disabled', 'ZoneRedundant', 'SameZone'])
param highAvailability string

resource dnsZone 'Microsoft.Network/privateDnsZones@2020-06-01' = {
  name: '${name}.private.postgres.database.azure.com'
  location: 'global'
  tags: tags
}

resource dnsLink 'Microsoft.Network/privateDnsZones/virtualNetworkLinks@2020-06-01' = {
  parent: dnsZone
  name: 'postgres-link'
  location: 'global'
  properties: {
    virtualNetwork: { id: vnetId }
    registrationEnabled: false
  }
}

resource server 'Microsoft.DBforPostgreSQL/flexibleServers@2024-08-01' = {
  name: name
  location: location
  tags: tags
  sku: {
    name: skuName
    tier: skuTier
  }
  properties: {
    version: '17'
    authConfig: {
      activeDirectoryAuth: 'Enabled'
      passwordAuth: 'Disabled'
      tenantId: tenant().tenantId
    }
    network: {
      delegatedSubnetResourceId: databaseSubnetId
      privateDnsZoneArmResourceId: dnsZone.id
      publicNetworkAccess: 'Disabled'
    }
    storage: {
      storageSizeGB: storageSizeGB
      autoGrow: 'Enabled'
    }
    backup: {
      backupRetentionDays: backupRetentionDays
      // Polska Centralna nie ma regionu sparowanego — kopie geo-redundantne wymagają osobnej decyzji (ADR).
      geoRedundantBackup: 'Disabled'
    }
    highAvailability: {
      mode: highAvailability
    }
  }
  dependsOn: [dnsLink]
}

resource database 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2024-08-01' = {
  parent: server
  name: databaseName
  properties: {
    charset: 'UTF8'
    collation: 'en_US.utf8'
  }
}

// Administratorów dodajemy po kolei — serwer nie przyjmuje równoległych zmian.
resource adminGroup 'Microsoft.DBforPostgreSQL/flexibleServers/administrators@2024-08-01' = {
  parent: server
  name: adminGroupObjectId
  properties: {
    principalType: 'Group'
    principalName: adminGroupName
    tenantId: tenant().tenantId
  }
  dependsOn: [database]
}

resource adminMigrator 'Microsoft.DBforPostgreSQL/flexibleServers/administrators@2024-08-01' = {
  parent: server
  name: migratorPrincipalId
  properties: {
    principalType: 'ServicePrincipal'
    principalName: migratorName
    tenantId: tenant().tenantId
  }
  dependsOn: [adminGroup]
}

// Logowanie połączeń (audyt dostępu do danych).
resource logConnections 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: server
  name: 'log_connections'
  properties: {
    value: 'on'
    source: 'user-override'
  }
  dependsOn: [adminMigrator]
}

resource logDisconnections 'Microsoft.DBforPostgreSQL/flexibleServers/configurations@2024-08-01' = {
  parent: server
  name: 'log_disconnections'
  properties: {
    value: 'on'
    source: 'user-override'
  }
  dependsOn: [logConnections]
}

resource diagnostics 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'to-log-analytics'
  scope: server
  properties: {
    workspaceId: logAnalyticsWorkspaceId
    logs: [
      { categoryGroup: 'allLogs', enabled: true }
    ]
  }
}

output fqdn string = server.properties.fullyQualifiedDomainName
output databaseName string = database.name
