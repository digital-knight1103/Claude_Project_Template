---
paths:
  - "apps/frontend/**/*.tsx"
  - "apps/frontend/src/theme/**"
---
# Design — Fluent UI React (v9)

Aplikacja ma wyglądać jak Microsoft 365: ludzie znają ten wygląd z Power Apps i Teams.
Nie projektujemy własnego wyglądu — składamy ekrany z gotowych klocków.

## Zasady
1. Każdy element UI to komponent z `@fluentui/react-components`: `Button`, `Input`, `Field`, `Dropdown`,
   `Table` / `DataGrid`, `Dialog`, `Card`, `MessageBar`, `Spinner`, `Toast`… Najpierw sprawdź, czy taki istnieje.
2. Zero własnych kolorów, pikseli i fontów. Wartości tylko z `tokens` (`tokens.colorBrandBackground`,
   `tokens.spacingHorizontalM`, `tokens.fontSizeBase300`), style przez `makeStyles`.
3. Cała aplikacja jest w jednym `FluentProvider` z motywem z `src/theme/` (kolor marki → jasny i ciemny motyw).
4. Ikony tylko z `@fluentui/react-icons`.
5. Brakuje komponentu → złóż go z klocków Fluent w `src/components/` i użyj wszędzie, zamiast tworzyć kolejny.

## Wzorce ekranów
- Lista: `DataGrid` z sortowaniem, nad nią pasek z wyszukiwaniem i jednym przyciskiem `appearance="primary"`.
- Formularz: każde pole w `Field` z etykietą (`label`) i komunikatem błędu (`validationMessage`).
- Każdy widok z danymi ma 4 stany: ładowanie (`Spinner` / `Skeleton`), pusto, błąd (`MessageBar intent="error"`), dane.
- Usuwanie i nieodwracalne akcje: `Dialog` z potwierdzeniem.
- Jeden przycisk `primary` na widok.

## Dostępność
- Komponenty Fluent są dostępne z pudełka — nie psuj tego: nie wyłączaj focusa, dawaj `aria-label` przyciskom z samą ikoną.
- Obrazy mają `alt`. Kolor nie jest jedynym nośnikiem informacji.

## Teksty w UI
- Krótko, po ludzku, po polsku: „Zapisano zmiany”, a nie „Operacja zakończona powodzeniem”.
- Błąd mówi, co zrobić: „Podaj datę w formacie DD.MM.RRRR”.
