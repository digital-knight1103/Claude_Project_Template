# Polityka bezpieczeństwa

## Zgłaszanie podatności

**Nie zgłaszaj podatności w publicznym issue.**

- Pracownicy i dostawcy: zakładka **Security → Report a vulnerability** w tym repozytorium (prywatne zgłoszenie)
  albo e-mail do zespołu bezpieczeństwa: `security@twoja-firma.pl` (zmień na właściwy adres).
- Opisz: czego dotyczy, jak powtórzyć, możliwy wpływ. Nie dołączaj prawdziwych danych osobowych ani haseł.

Potwierdzamy zgłoszenie w ciągu 2 dni roboczych i informujemy o postępie co najmniej raz w tygodniu.

## Jak obsługujemy podatności

| Waga (CVSS)          | Czas na poprawkę na produkcji |
| -------------------- | ----------------------------- |
| Krytyczna (9.0–10.0) | 72 godziny                    |
| Wysoka (7.0–8.9)     | 14 dni                        |
| Średnia (4.0–6.9)    | 30 dni                        |
| Niska                | najbliższy planowy release    |

Źródła informacji o podatnościach: zgłoszenia, Dependabot, CodeQL, skan obrazu w CI, Microsoft Defender for Cloud.
Jeśli podatność była wykorzystana albo mogła doprowadzić do incydentu — uruchamiamy [procedurę incydentu](docs/runbooks/incydent.md)
(obowiązki zgłoszeniowe wg NIS2 / ustawy o KSC).

## Wspierane wersje

Wspieramy tylko wersję działającą na produkcji (gałąź `main`). Poprawki nie są przenoszone do starszych wydań.
