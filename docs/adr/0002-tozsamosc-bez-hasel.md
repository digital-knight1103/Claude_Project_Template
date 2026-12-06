# 0002. Tożsamość bez haseł: Entra ID dla ludzi, Managed Identity dla usług, OIDC dla CI

- Status: przyjęta
- Data: 2026-12-06

## Kontekst

Wyciek poświadczeń to najczęstsza przyczyna incydentów. NIS2 wymaga kontroli dostępu i uwierzytelniania wieloskładnikowego.

## Decyzja

- **Użytkownicy:** logowanie wyłącznie przez Microsoft Entra ID (MSAL w przeglądarce). MFA i dostęp warunkowy egzekwuje Entra ID (Conditional Access), nie aplikacja.
- **API:** weryfikacja tokenu dostępu v2.0 (`jose`): podpis z JWKS, `iss`, `aud`, `exp`, `tid` i zakres `scp`. Uprawnienia przez role aplikacji (`roles`).
- **Baza:** PostgreSQL z wyłączonymi hasłami. Aplikacja łączy się tokenem swojej user-assigned Managed Identity. Migracje — osobna tożsamość „migrator” (administrator Entra bazy); aplikacja ma tylko prawa do danych.
- **Inne sekrety:** Key Vault (RBAC, private endpoint) → referencje w Container Apps.
- **GitHub Actions → Azure:** OIDC (federacja tożsamości) per GitHub Environment. W GitHubie nie ma żadnego sekretu Azure.

## Konsekwencje

- Nie ma haseł do rotowania ani do wycieku. Odebranie dostępu = zmiana w Entra ID.
- Lokalny development używa PostgreSQL z docker compose (bez hasła, tylko localhost). Łączenie się z bazą w Azure wymaga sieci firmowej i `az login`.
- Tokeny aplikacji (service-to-service, bez `scp`) są obecnie odrzucane — ich obsługa wymaga osobnego ADR (role aplikacji, `idtyp`).
