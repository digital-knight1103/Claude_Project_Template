---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
---
# Testy

- Vitest wszędzie. Test leży obok pliku: `orders.service.ts` → `orders.service.test.ts`.
- Backend: testy serwisów + testy endpointów przez `app.inject()` z Fastify, na prawdziwej bazie testowej.
- Frontend: Testing Library — testuj to, co widzi użytkownik (role, etykiety), nie wewnętrzny stan.
- TDD: najpierw test (czerwony), potem kod (zielony), potem porządki.
- Bug → najpierw test, który go pokazuje (trudny błąd: `/diagnosing-bugs`).
- Nazwa testu opisuje zachowanie: `it("zwraca 404, gdy zamówienie nie istnieje")`.
- Mockuj tylko granice: sieć, czas, zewnętrzne API. Nie mockuj tego, co testujesz.
- Testuj też błędy i przypadki brzegowe: puste dane, brak uprawnień, cudzy rekord.
- Nigdy nie usuwaj ani nie osłabiaj testu, żeby przeszedł.
