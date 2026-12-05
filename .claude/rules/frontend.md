---
paths:
  - "apps/frontend/**"
---
# Frontend (React + Vite)

- Komponenty funkcyjne i hooki. Jeden komponent = jeden plik, nazwa w `PascalCase`.
- Ekrany grupujemy według funkcji: `features/orders/OrdersPage.tsx`, `features/orders/useOrders.ts`.
- Dane z API przez jeden klient w `api/`; typy i schematy ze `packages/shared` — nigdy nie przepisuj typów ręcznie.
- Pobieranie danych: TanStack Query (cache, ładowanie, błędy w jednym miejscu).
- Formularze: react-hook-form + ten sam schemat zod co na backendzie.
- Stan globalny tylko gdy naprawdę potrzebny. Najpierw stan lokalny i dane z TanStack Query.
- TypeScript `strict`, zakaz `any`.
- Wygląd: tylko Fluent UI — patrz `.claude/rules/design.md`.
