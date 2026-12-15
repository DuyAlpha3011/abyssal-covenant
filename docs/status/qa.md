# QA Status (`qa`)

Last updated: 2026-12-15

## Done
- Inspected local PrismLauncher setup (`C:\Users\duyhi\AppData\Local\Programs\PrismLauncher\prismlauncher.exe`, Java 17 `java-runtime-gamma`, active MSA account).
- Created `R\tools\qa\install-mrpack.mjs` and `R\tools\qa\run-client-test.ps1` (syntax verified).
- **Part A Server Boot Test #1** (`R\test\qa-server`, port `25568`, `new-test-server.ps1` + `boot-test.ps1`):
  - Server reached `Done` in 73s, exit 0, world generated at `R\test\qa-server\world`.
  - KubeJS startup: 1/1 loaded, 0 errors.
  - KubeJS server: 8/8 loaded, 21 recipes added (0 failed), **BUT 5 CRITICAL warnings**: all 5 `kubejs/abyssal_data/*.json` files failed to load (`abyssal/00_config.js#7: InternalError: TypeError: redeclaration of var data.`). Reported to `@scripter`.
  - FTB Quests: `Loaded 4 chapter groups, 9 chapters, 105 quests, 0 reward tables`, 0 errors.
  - Patchouli: reload packet sent, 0 server errors.
  - Noted existing `R\dist\abyssal-covenant-0.1.0.mrpack` (264 entries) has `kubejs` (190), `AbyssalVeil` (34), `AbyssalCovenantRP` (20), `oculus.properties` (1), but `ftbquests: 0` (built before quests landed).

## In Progress
- Running `install-mrpack.mjs` against current `R\dist\abyssal-covenant-0.1.0.mrpack` to validate installer + pre-cache client jars + stage `QAWorld` into `%APPDATA%\PrismLauncher\instances\AbyssalCovenantQA`.
- Awaiting `@scripter` fix for `00_config.js#7` and fresh `.mrpack` from `@packdev` once scripts + quests are clean.

## Next Steps
1. Re-run Part A server boot after `@scripter` fixes `00_config.js#7` (confirm 0 KubeJS warnings/errors).
2. Request fresh `R\dist\*.mrpack` from `@packdev` (including fixed scripts + FTB Quests + Patchouli + RP + shader).
3. Run Part B client test (`[client-test running]` -> launch `AbyssalCovenantQA` `--world QAWorld` -> inspect logs & screenshots for shader compile, assets, mood/visibility, FPS/RAM -> `[client-test finished]`).
4. Repeat after fixes until clean server + client boot with shader active, then `@coordinator [done]`.
5. Post-publish: verify GitHub release `.mrpack` installs cleanly via `install-mrpack.mjs`.

## Known Problems
- `@scripter`: `kubejs/server_scripts/abyssal/00_config.js#7` throws `InternalError: TypeError: redeclaration of var data.` on all 5 `abyssal_data/*.json` files.

## Key File Paths
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\tools\qa\install-mrpack.mjs`
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\tools\qa\run-client-test.ps1`
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\test\qa-server\`
- `C:\Users\duyhi\.gemini\antigravity\scratch\abyssal-covenant\test\screens\`
- `%APPDATA%\PrismLauncher\instances\AbyssalCovenantQA\`
