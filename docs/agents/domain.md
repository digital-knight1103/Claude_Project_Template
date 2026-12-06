# Dokumentacja domenowa

Jak skille mają korzystać z dokumentacji domenowej tego repozytorium.

## Przed eksploracją kodu przeczytaj

- **`GLOSSARY.md`** w katalogu głównym — słownik pojęć projektu,
- **`docs/adr/`** — decyzje dotyczące obszaru, w którym pracujesz.

Jeśli tych plików nie ma — **pracuj dalej bez komentarza**. Nie sugeruj ich tworzenia z góry: `/grill-with-docs` i `/domain-modeling`
tworzą je wtedy, gdy pojęcie lub decyzja faktycznie zostaną ustalone.

## Układ

Jeden kontekst (całe repo):

```
/
├── GLOSSARY.md
├── docs/adr/
│   ├── 0001-typescript-w-calym-repo.md
│   └── ...
└── apps/ packages/
```

## Używaj słownictwa ze słownika

Nazwy pojęć w issue, testach, propozycjach zmian — dokładnie jak w `GLOSSARY.md`. Brakuje pojęcia → albo wymyślasz język,
którego projekt nie używa (zastanów się), albo to realna luka (zanotuj dla `/domain-modeling`).

## Sprzeczność z ADR — powiedz to wprost

> _Sprzeczne z ADR-0003 (Container Apps), ale warto wrócić do tematu, bo…_
