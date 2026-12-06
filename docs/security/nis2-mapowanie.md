# NIS2 / ustawa o KSC — co pokrywa szablon

Szablon pokrywa **techniczną** część środków z art. 21 ust. 2 dyrektywy NIS2 (wdrożonej w Polsce nowelizacją ustawy o krajowym
systemie cyberbezpieczeństwa, w mocy od 3 kwietnia 2026 r.) dla aplikacji zbudowanych na jego bazie.
**Nie zastępuje** systemu zarządzania bezpieczeństwem informacji (polityki, szacowanie ryzyka, szkolenia, odpowiedzialność zarządu),
który organizacja wdraża i dokumentuje sama. Ten dokument to materiał dla audytora i inspektora bezpieczeństwa.

| Art. 21 ust. 2                                               | Co robi szablon                                                                                                    | Co zostaje po stronie organizacji                                     |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| a) analiza ryzyka, polityki bezpieczeństwa                   | model zagrożeń aplikacji (`docs/security/model-zagrozen.md`), ADR z uzasadnieniem decyzji                          | polityka bezpieczeństwa, rejestr ryzyk, akceptacja ryzyk              |
| b) obsługa incydentów                                        | logi audytowe (`audit: true`), logi wszystkich zasobów w Log Analytics, `x-request-id`, procedura incydentu        | zespół / dostawca SOC, alerty, kontakt z CSIRT, ćwiczenia             |
| c) ciągłość działania, kopie zapasowe                        | kopie PostgreSQL (35 dni na prod.), HA w strefach, redundancja stref Container Apps, IaC = odtworzenie środowiska  | plan ciągłości, testy odtwarzania, RTO/RPO, kopie poza regionem       |
| d) bezpieczeństwo łańcucha dostaw                            | ADR 0006: blokada świeżych paczek i skryptów, SHA akcji, SBOM i provenance, audyt zależności, przypięte skille AI  | ocena dostawców (Microsoft, GitHub, Anthropic), umowy, DPA            |
| e) bezpieczny rozwój, obsługa i ujawnianie podatności        | TDD, review (CODEOWNERS + AI w nowej sesji), CodeQL, lint, skan obrazu, `SECURITY.md` z terminami poprawek         | proces zarządzania podatnościami w całej organizacji                  |
| f) ocena skuteczności środków                                | testy hooków i zabezpieczeń w CI, wymagane statusy w rulesecie, ślad zmian w git i GitHub                          | audyty, testy penetracyjne, przeglądy                                 |
| g) cyberhigiena i szkolenia                                  | zasady w `AGENTS.md` i `.claude/rules/` egzekwowane automatycznie, szablony PR i issue                             | szkolenia zespołu (także z bezpiecznej pracy z AI)                    |
| h) kryptografia i szyfrowanie                                | TLS wszędzie (HSTS, `require_secure_transport`), szyfrowanie danych w spoczynku (Azure), brak własnej kryptografii | polityka kryptograficzna, ewentualnie klucze zarządzane przez klienta |
| i) bezpieczeństwo zasobów ludzkich, kontrola dostępu, aktywa | role aplikacji z Entra ID, IDOR-testy, najmniejsze uprawnienia tożsamości, tagi zasobów, IaC jako inwentarz        | proces nadawania i odbierania dostępu, przeglądy uprawnień            |
| j) MFA, bezpieczna komunikacja                               | logowanie tylko przez Entra ID (MFA egzekwowane przez Conditional Access), brak haseł w systemie                   | polityki Conditional Access, bezpieczna komunikacja kryzysowa         |

## Zgłaszanie incydentów (art. 23 NIS2)

Terminy i kanał zgłoszeń opisuje [`docs/runbooks/incydent.md`](../runbooks/incydent.md). Szablon dostarcza dane potrzebne do zgłoszenia:
logi z identyfikatorem zapytania, zdarzenia audytowe, historię wdrożeń (GitHub Environments) i historię zmian infrastruktury (git).

## Dane osobowe (RODO)

Szablon zapisuje jako identyfikator użytkownika tylko `oid` z Entra ID i nie loguje treści formularzy. Każda nowa funkcja przetwarzająca
dane osobowe wymaga wpisu w rejestrze czynności przetwarzania (po stronie organizacji) — pole „Dane i uprawnienia” w szablonie issue.
