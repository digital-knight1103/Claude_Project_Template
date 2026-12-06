---
paths:
  - 'apps/backend/src/db/**'
  - 'apps/backend/drizzle/**'
---

# Baza danych (PostgreSQL + Drizzle)

- Jedyne źródło prawdy: `apps/backend/src/db/schema.ts`. Zmiana → `pnpm db:generate` → przeczytaj wygenerowany SQL → commit razem z kodem.
- Migracji, która jest już w repozytorium, nie zmieniasz nigdy (hook to blokuje). Poprawka = nowa migracja.
- Migracje na Azure uruchamia pipeline (Container Apps Job „migrate”). Nigdy ręcznie, nigdy `drizzle-kit push`.
- Zmiany niszczące robimy w dwóch PR-ach (expand → contract): najpierw kod przestaje używać kolumny, dopiero potem migracja ją usuwa.
- Nowa kolumna `NOT NULL` w istniejącej tabeli: z `DEFAULT` albo w trzech krokach (dodaj nullable → uzupełnij dane → ustaw NOT NULL).
- Każda tabela z danymi użytkownika ma kolumnę właściciela (`owner_id uuid` = `oid` z Entra ID) i indeks na niej.
- Aplikacja ma w bazie tylko prawa do danych (SELECT/INSERT/UPDATE/DELETE). DDL robi tylko tożsamość „migrator”.
- Szczegółowa procedura: skill `/db-migration`.
