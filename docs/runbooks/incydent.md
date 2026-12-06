# Procedura: incydent bezpieczeństwa

> Ten plik opisuje kroki techniczne dla zespołu aplikacji. Formalną procedurę zgłoszeń (kto zgłasza, do którego CSIRT,
> przez jaki system) ustala inspektor / zespół bezpieczeństwa organizacji. Uzupełnij kontakty poniżej.

## Kontakty

| Rola                                   | Kto / jak   |
| -------------------------------------- | ----------- |
| Zespół bezpieczeństwa / SOC            | _uzupełnij_ |
| Osoba odpowiedzialna za zgłoszenia KSC | _uzupełnij_ |
| Właściciel aplikacji                   | _uzupełnij_ |
| Lider techniczny                       | _uzupełnij_ |

## Terminy zgłoszeń dla incydentu poważnego (art. 23 NIS2 / ustawa o KSC)

| Kiedy (od wykrycia) | Co                                                                         |
| ------------------- | -------------------------------------------------------------------------- |
| do 24 godzin        | wczesne ostrzeżenie do właściwego CSIRT                                    |
| do 72 godzin        | zgłoszenie incydentu ze wstępną oceną (waga, skutki, wskaźniki naruszenia) |
| do 1 miesiąca       | sprawozdanie końcowe (przyczyna, środki zaradcze, skutki transgraniczne)   |

Terminy liczą się od **wykrycia**, nie od pewności — przy wątpliwości od razu informuj zespół bezpieczeństwa.

## Kroki techniczne

1. **Zabezpiecz dowody, zanim cokolwiek zmienisz.** Zanotuj czas, `x-request-id`, użytkowników (`oid`). Nie kasuj logów ani zasobów.
2. **Ogranicz skutki.**
   - Przejęte konto: zablokuj w Entra ID, unieważnij sesje (`Revoke sessions`).
   - Wyciek sekretu zewnętrznej usługi: unieważnij go u dostawcy, nową wartość wpisz w Key Vault, zrestartuj rewizję aplikacji.
   - Podatność w kodzie: wyłącz funkcję (flaga / wycofanie wersji: `az containerapp revision activate` poprzedniej rewizji) i przygotuj poprawkę z testem.
   - Atak z sieci: tymczasowo ogranicz ingress (IP) albo wyłącz `publicIngress`.
3. **Ustal zakres.** Log Analytics (przykładowe zapytania niżej), historia wdrożeń (GitHub → Environments), historia zmian (`git log`).
4. **Napraw i wdroż** zwykłą drogą (PR → CI → review → deploy). Wyjątek od review tylko za zgodą lidera technicznego i z wpisem w raporcie.
5. **Po incydencie:** retrospektywa bez szukania winnych, nowe testy / reguły / alerty, aktualizacja modelu zagrożeń.

## Przydatne zapytania (Log Analytics, KQL)

```kusto
// Odrzucone tokeny (próby dostępu) w ostatnich 24 h
ContainerAppConsoleLogs
| where TimeGenerated > ago(24h)
| where Log has '"event":"auth.token_rejected"'
| summarize count() by bin(TimeGenerated, 15m)

// Wszystko, co zrobił dany użytkownik
ContainerAppConsoleLogs
| where Log has '"audit":true' and Log has "<oid-użytkownika>"
| project TimeGenerated, Log

// Ścieżka jednego zapytania
ContainerAppConsoleLogs
| where Log has "<x-request-id>"
```

Nazwy tabel zależą od konfiguracji diagnostyki — sprawdź w Log Analytics, gdzie trafiają logi konsoli Container Apps.
