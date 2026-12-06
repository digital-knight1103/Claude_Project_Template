# 0005. Jak pracujemy z Claude Code

- Status: przyjęta
- Data: 2026-12-06

## Decyzja

1. **`AGENTS.md` + `CLAUDE.md` z jedną linią `@AGENTS.md`.** Claude Code czyta `AGENTS.md` natywnie tylko bez `CLAUDE.md` i tylko
   przy dostępie do flag Anthropic (nie działa np. przez Microsoft Foundry). Import `@AGENTS.md` działa zawsze.
2. **Skille w `.claude/skills/`**, nie w `.agents/skills/` — Claude Code ładuje skille tylko z `.claude/skills/`.
   Inne narzędzia (Codex, Copilot) czytają też `.claude/skills/` albo dostaną dowiązanie, gdy będą potrzebne.
3. **Flow: skille Matta Pococka** jako plugin, **przypięty do commita** (wersja 1.3.2). Skille to instrukcje wykonywane przez AI
   na naszym kodzie — aktualizacja przechodzi przez PR jak każda zależność.
4. **Własne skille tylko dla rzeczy specyficznych dla nas** (konflikty z migracjami, migracje, zależności). Nowy skill dopiero, gdy trzeci raz tłumaczymy to samo.
5. **Hooki w Node.js** (nie bash + jq): działają tak samo na Windows, macOS i Linux, mają testy w CI i działają „fail closed”.
6. **Warstwy ochrony:** `deny`/`ask` w `settings.json` → hooki (pełne wyrażenia regularne, skan sekretów) → sandbox (izolacja OS dla komend) →
   hooki git (pre-commit) → CI → ruleset GitHuba → review człowieka. Żadna warstwa nie jest jedyna.
7. **Review AI na GitHubie** (`claude-code-action`) opcjonalne, domyślnie wyłączone. Główny review AI robimy lokalnie w nowej sesji przed PR.

## Konsekwencje

- Zmiany w `.claude/settings.json` i hookach może zrobić tylko człowiek (blokada + CODEOWNERS).
- Wymagany Claude Code ≥ 2.1.324 (przypinanie pluginu po SHA).
