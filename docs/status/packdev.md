# Status: `packdev`

**Last Updated:** 2026-12-15

## Done
- Downloaded portable tools into `R\tools\bin\` (`packwiz.exe`, `packwiz-installer-bootstrap.jar`, `gh.exe` logged in as `DuyAlpha3011`).
- Initialized Git repo, `.gitignore`, `LICENSE`, `R\docs\HANDOFF.md`, and pushed initial scaffold (`cf60ca6`) to `https://github.com/DuyAlpha3011/abyssal-covenant`.
- Initialized `R\pack\` (`Abyssal Covenant`, MC `1.20.1`, Forge `47.4.29`, `0.1.0`) and added 89 mod manifests (`.pw.toml`) including `FTB Quests 2001.4.22`, `KubeJS 2001.6.5-build.26`, `Create 6.0.8`, `Colorwheel 1.3.3` + `Colorwheel Patcher 1.0.5`, `Embeddium 0.3.31`, `Oculus 1.8.0`, all bosses, horror, worldgen, and MCA Reborn.
- Set `side = "client"` on client-only mods (`embeddium`, `oculus`, `immediatelyfast`, `entityculling`, `dynamic-fps`, `mouse-tweaks`, `controlling`, `searchables`, `ambientsounds`, `catalogue`, `xaeros-world-map`, `sound-physics-remastered`, `colorwheel`, `colorwheel-patcher`).
- Created `R\pack\options.txt`, `R\tools\pack\new-test-server.ps1`, `R\tools\pack\boot-test.ps1`, `R\tools\pack\build.ps1`.

## In Progress
- Running Forge server creation & `boot-test.ps1` on `R\test\server` (port 25565) (`task-155`).

## Next Steps
- Inspect `R\test\server\logs\latest.log` and generated configs; fix any missing dependencies or mod conflicts if found.
- Write tuned performance/horror/gameplay configs in `R\pack\config\` and `R\pack\defaultconfigs\` (without touching `config\ftbquests\` or `config\oculus.properties`).
- Re-run `boot-test.ps1` after config tuning, post `@scripter @quests @qa test tooling ready` and `@coordinator [done]`.
- Write `R\README.md` with full mod credits & links.
- Push checkpoint commit (`wip: ...`) for lore/artist `[done]` and packdev progress.

## Known Problems
- None yet; awaiting `task-155` boot-test results.

## Key File Paths
- `R\pack\pack.toml`, `R\pack\index.toml`, `R\pack\options.txt`, `R\pack\mods\*.pw.toml`
- `R\tools\pack\new-test-server.ps1`, `R\tools\pack\boot-test.ps1`, `R\tools\pack\build.ps1`
- `R\docs\HANDOFF.md`
