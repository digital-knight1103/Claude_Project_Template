// Tożsamość pipeline'u GitHub Actions dla jednego środowiska. Logowanie przez OIDC (federacja):
// GitHub nie przechowuje żadnego sekretu, a token działa tylko dla joba w danym GitHub Environment.
// Uprawnienia minimalne: aktualizacja tej aplikacji i joba migracji (bez dostępu do bazy i Key Vault).

param name string
param location string
param tags object

@description('Repozytorium GitHub w formacie organizacja/repo.')
param githubRepository string
param githubEnvironment string

param environmentId string
param appId string
param migrationJobId string

var contributorRoleId = 'b24988ac-6180-42a0-ab88-20f7382dd24c'

resource identity 'Microsoft.ManagedIdentity/userAssignedIdentities@2023-01-31' = {
  name: 'id-${name}-deployer'
  location: location
  tags: tags
}

resource federation 'Microsoft.ManagedIdentity/userAssignedIdentities/federatedIdentityCredentials@2023-01-31' = {
  parent: identity
  name: 'github-${githubEnvironment}'
  properties: {
    issuer: 'https://token.actions.githubusercontent.com'
    subject: 'repo:${githubRepository}:environment:${githubEnvironment}'
    audiences: ['api://AzureADTokenExchange']
  }
}

resource managedEnvironment 'Microsoft.App/managedEnvironments@2024-03-01' existing = {
  name: last(split(environmentId, '/'))
}

resource app 'Microsoft.App/containerApps@2024-03-01' existing = {
  name: last(split(appId, '/'))
}

resource job 'Microsoft.App/jobs@2024-03-01' existing = {
  name: last(split(migrationJobId, '/'))
}

// Aktualizacja aplikacji wymaga prawa „join” do środowiska Container Apps.
resource onEnvironment 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(environmentId, identity.id, contributorRoleId)
  scope: managedEnvironment
  properties: {
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', contributorRoleId)
  }
}

resource onApp 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(appId, identity.id, contributorRoleId)
  scope: app
  properties: {
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', contributorRoleId)
  }
}

resource onJob 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(migrationJobId, identity.id, contributorRoleId)
  scope: job
  properties: {
    principalId: identity.properties.principalId
    principalType: 'ServicePrincipal'
    roleDefinitionId: subscriptionResourceId('Microsoft.Authorization/roleDefinitions', contributorRoleId)
  }
}

output clientId string = identity.properties.clientId
output principalId string = identity.properties.principalId
