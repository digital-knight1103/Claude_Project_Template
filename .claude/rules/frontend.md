---
paths:
  - 'apps/frontend/**'
---

# Frontend (React + Vite + Fluent UI v9)

- Wzorzec do kopiowania: `src/features/notes/` + `test/NotesPage.test.tsx`.
- Ekrany grupujemy według funkcji: `features/<funkcja>/<Funkcja>Page.tsx`, `use<Funkcja>.ts`. Komponent = plik, nazwa w PascalCase.
- Dane z API tylko przez `useApiClient()` + TanStack Query. Każda odpowiedź przechodzi przez schemat z `@app/shared`.
- Formularze: ten sam schemat zod co backend (`safeParse` przy wysyłce), błąd pola w `Field validationMessage`.
- Token do API pobiera `useAccessToken` (MSAL, `acquireTokenSilent`). Nigdy nie zapisuj tokenów w `localStorage` ani w stanie aplikacji.
- Zakaz `dangerouslySetInnerHTML` (ESLint) i `eval`. Linki zewnętrzne: `rel="noopener noreferrer"`.
- Konfiguracja przychodzi z `/api/config` w runtime — nie dodawaj zmiennych `VITE_*` z identyfikatorami środowisk.

## Wygląd (Fluent UI v9 — wygląda jak Microsoft 365, ludzie znają go z Power Apps i Teams)

- Każdy element to komponent z `@fluentui/react-components` (`Button`, `Field`, `Input`, `Table`, `Dialog`, `MessageBar`, `Spinner`…). Najpierw sprawdź, czy istnieje.
- Style tylko przez `makeStyles` i `tokens` (`tokens.spacingHorizontalM`, `tokens.colorBrandBackground`). Zero hexów i pikseli w kolorach i odstępach.
- Ikony tylko z `@fluentui/react-icons`. Przycisk z samą ikoną ma `aria-label`.
- Każdy widok z danymi: `PageState` (ładowanie, błąd, pusto) + dane. Jeden przycisk `appearance="primary"` na widok.
- Nieodwracalne akcje (usuwanie) zawsze przez `Dialog` z potwierdzeniem.
- Teksty po polsku, krótko i po ludzku: „Zapisano zmiany”, a błąd mówi, co zrobić.
