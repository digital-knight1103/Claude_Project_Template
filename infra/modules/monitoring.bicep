// Centralne logi (NIS2: wykrywanie i obsługa incydentów). Bez kluczy współdzielonych —
// zasoby wysyłają logi przez ustawienia diagnostyczne (Azure Monitor), a nie przez klucz workspace'u.

param name string
param location string
param tags object

@minValue(30)
@maxValue(730)
param retentionInDays int

resource workspace 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: 'log-${name}'
  location: location
  tags: tags
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: retentionInDays
    features: {
      disableLocalAuth: true
    }
  }
}

output workspaceId string = workspace.id
