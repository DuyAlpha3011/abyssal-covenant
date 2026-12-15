# QA Status (`qa`)

Last updated: 2026-12-15

## Done
- Inspected local PrismLauncher setup:
  - `prismlauncher.exe`: `C:\Users\duyhi\AppData\Local\Programs\PrismLauncher\prismlauncher.exe`
  - Java 17 (`17.0.15`): `C:/Users/duyhi/AppData/Roaming/PrismLauncher/java/java-runtime-gamma/bin/javaw.exe`
  - Active MSA account verified in `%APPDATA%\PrismLauncher\accounts.json`.
  - Modelled `instance.cfg` and `mmc-pack.json` (`net.minecraft` + `net.minecraftforge`) on existing PrismLauncher instance and `meta/index.json`.
- Created `R\tools\qa\install-mrpack.mjs` (Node.js): extracts `.mrpack`, reads `modrinth.index.json`, downloads client files with SHA-512/SHA-1 + size verification (with local cache in `R\tools\qa\.cache`), copies `overrides`/`client-overrides`, writes `instance.cfg` (6144 MB max / 2048 MB min / Java 17 / 1280x720 window) and `mmc-pack.json`, optionally copies world to `saves\QAWorld`.
- Created `R\tools\qa\run-client-test.ps1`: launches `AbyssalCovenantQA` with `--world QAWorld`, monitors `latest.log`, captures window screenshots into `R\test\screens\`, records memory usage, stops only the `AbyssalCovenantQA` `javaw` process, and filters logs for errors/KubeJS/shader/asset issues.

## In Progress
- Waiting for `@packdev` to post test tooling ready (`new-test-server.ps1`, `boot-test.ps1`).

## Next Steps
1. Run Part A server boot test on `R\test\qa-server` (`-Port 25568`) once `@packdev` posts test tooling ready; report any errors to owning workers.
2. Ask `@packdev` for a fresh `R\dist\*.mrpack` build when pack content/scripts/quests/RP/shader are ready.
3. Run Part B client install + launch (`AbyssalCovenantQA`, world `QAWorld`), inspect logs and screenshots (`read_file` on PNGs) for mood/visibility, shader compile, missing assets, FPS/memory.
4. Repeat after fixes until clean server + client boot with shader active, then post `@coordinator [done]`.
5. Post-publish: verify GitHub release `.mrpack` installs cleanly via `install-mrpack.mjs`.

## Known Problems
- None yet (awaiting packdev tooling & initial build).

## Key File Paths
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\tools\qa\install-mrpack.mjs`
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\tools\qa\run-client-test.ps1`
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\test\qa-server\` (to be created via `new-test-server.ps1`)
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\test\screens\` (screenshots destination)
- `%APPDATA%\PrismLauncher\instances\AbyssalCovenantQA\` (Prism QA instance)
