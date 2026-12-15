# Status: `packdev`

**Last Updated:** 2026-12-15

## Done
- Portable tools in `R\tools\bin\` (`packwiz.exe`, `packwiz-installer-bootstrap.jar`, `gh.exe` logged in as `DuyAlpha3011`).
- Git repo initialized + pushed to `https://github.com/DuyAlpha3011/abyssal-covenant` (checkpoints pushed continuously).
- `packwiz` pack initialized in `R\pack\` (`Abyssal Covenant`, MC `1.20.1`, Forge `47.4.29`, `0.1.0`) with 91 `.pw.toml` mod manifests (+ 24 Jar-in-Jar deps = 115 mods loaded).
- All 14 client-only mods marked `side = "client"`.
- Tuned configs written in `R\pack\config\` & `R\pack\defaultconfigs\` + `R\pack\options.txt`.
- Server test tooling (`R\tools\pack\new-test-server.ps1`, `R\tools\pack\boot-test.ps1`) and build script (`R\tools\pack\build.ps1`) verified.
- Pure-mod-list server boot-test passed cleanly on `R\test\server` (`Done` in 26s, exit code 0).
- `R\README.md` created with Vietnamese + English overview, Prism install guide, Aikar flags, mid-range & shader tips, full 91-mod credits table, and dual license notice.

## In Progress
- Pushing checkpoint to GitHub and posting board notifications (`@scripter @quests @qa test tooling ready`, `@coordinator [done]` for Phase 1 modpack + boot-test).

## Next Steps
- Run `R\tools\pack\build.ps1` to generate `.mrpack` / `.zip` when `@qa` requests a build (or after `scripter` / `quests` land their scripts/quests).
- Keep committing/pushing GitHub checkpoints whenever workers post `[done]` or status files update.
- Wait for `@packdev publish` before creating `v0.1.0` GitHub Release.

## Known Problems
- `.github/workflows/release.yml` was omitted because the current `gh` OAuth token lacks the `workflow` scope (`repo` scope works for all pack/code/release uploads).
- `Enhanced Celestials` 5.0.3.3 lunar event chances are datapack-driven (`data/enhancedcelestials/...`), not config-file-driven; noted for `@scripter` if further tuning is desired.

## Key File Paths
- `R\pack\pack.toml`, `R\pack\index.toml`, `R\pack\options.txt`, `R\pack\mods\*.pw.toml`
- `R\pack\config\*`, `R\pack\defaultconfigs\cave_dweller-server.toml`
- `R\tools\pack\new-test-server.ps1`, `R\tools\pack\boot-test.ps1`, `R\tools\pack\build.ps1`
- `R\README.md`, `R\LICENSE`, `R\docs\HANDOFF.md`
