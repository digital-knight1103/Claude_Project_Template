// Wspólny rejestr obrazów dla wszystkich środowisk — wdrażany RAZ, do osobnej grupy zasobów.
// Obraz budujemy raz i ten sam (ten sam digest) trafia na staging i produkcję.
//
//   az group create -n rg-<app>-shared -l polandcentral
//   az deployment group create -g rg-<app>-shared -f infra/registry.bicep -p appName=<app>

targetScope = 'resourceGroup'

@description('Krótka nazwa aplikacji (małe litery i cyfry).')
@minLength(2)
@maxLength(12)
param appName string

param location string = resourceGroup().location

@description('Premium pozwala na private endpoint i retencję nieoznaczonych obrazów. Standard wystarcza na start.')
@allowed(['Standard', 'Premium'])
param sku string = 'Standard'

@description('''Dostęp do rejestru z internetu (nadal tylko z tokenem Entra ID — bez konta admina i bez anonimowego pobierania).
Enabled: potrzebne, gdy obrazy pushują runnery hostowane przez GitHub (ich adresy IP się zmieniają).
Disabled: wymaga sku Premium, private endpointu i self-hosted runnera w sieci firmy — zalecane, gdy to macie.''')
@allowed(['Enabled', 'Disabled'])
param publicNetworkAccess string = 'Enabled'

param tags object = {}

resource registry 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: toLower('acr${appName}${uniqueString(resourceGroup().id)}')
  location: location
  tags: tags
  sku: {
    name: sku
  }
  properties: {
    // Tylko Entra ID: bez konta admina i bez anonimowego pobierania.
    adminUserEnabled: false
    anonymousPullEnabled: false
    publicNetworkAccess: publicNetworkAccess
    zoneRedundancy: sku == 'Premium' ? 'Enabled' : 'Disabled'
  }
}

output registryName string = registry.name
output registryResourceId string = registry.id
output loginServer string = registry.properties.loginServer
