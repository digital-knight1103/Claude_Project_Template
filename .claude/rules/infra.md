---
paths:
  - 'infra/**'
  - 'Dockerfile'
  - '.github/workflows/**'
---

# Infrastruktura i CI/CD (Azure, GitHub Actions)

- Infrastruktura tylko jako kod (Bicep w `infra/`). Żadnych ręcznych zmian w portalu Azure — ręczna zmiana zniknie przy następnym wdrożeniu.
- Każdy zasób z danymi bez publicznego dostępu: PostgreSQL i Key Vault tylko z sieci prywatnej (VNet, private endpoint).
- Tożsamość: user-assigned Managed Identity, osobna dla aplikacji i dla migracji. Minimalne role (AcrPull, Key Vault Secrets User).
- Logowanie lokalne (klucze, hasła admina) wyłączone wszędzie, gdzie się da: `disableLocalAuth`, `passwordAuth: Disabled`, `adminUserEnabled: false`.
- Logi diagnostyczne każdego zasobu → Log Analytics. Retencja zgodna z polityką firmy.
- GitHub Actions: każda akcja przypięta do pełnego SHA commita (nie do tagu — tagi można przesunąć, jak w ataku na trivy-action w 2026 r.).
- Workflow: `permissions` minimalne na poziomie joba, logowanie do Azure przez OIDC (bez sekretów), `persist-credentials: false`.
- Nigdy nie używaj `pull_request_target` ani danych z PR (tytuł, branch) wprost w `run:` — ryzyko wstrzyknięcia komend.
- Obraz kontenera: wieloetapowy build, użytkownik bez roota, bez npm w obrazie końcowym.
