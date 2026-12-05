# packages/shared — wspólne typy i schematy

Jedno miejsce, w którym opisujemy dane wymieniane między frontem a backendem.

```ts
// src/order.ts
export const OrderSchema = z.object({ id: z.string().uuid(), total: z.number().nonnegative() });
export type Order = z.infer<typeof OrderSchema>;
```

Backend używa schematu do walidacji wejścia, frontend — typu i tego samego schematu w formularzach.
Zmienisz pole tutaj → TypeScript pokaże błędy w obu aplikacjach.
