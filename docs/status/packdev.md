# Status: `packdev`

**Last Updated:** 2026-12-15

## Done
- Downloaded portable tools into `R\tools\bin\` (gitignored): `packwiz.exe`, `packwiz-installer-bootstrap.jar`, `gh.exe` (`DuyAlpha3011` authenticated).
- Initialized Git repository at `R` with `.gitignore`, `LICENSE` (dual MIT / CC BY-NC-SA 4.0), and `.github\workflows\release.yml`.
- Initialized packwiz pack in `R\pack\` (`Abyssal Covenant`, MC `1.20.1`, Forge `47.4.29`, version `0.1.0`) and `.packwizignore`.
- Created `R\docs\HANDOFF.md` with project goal, swarm plan, ownership map, and worker briefs #2–#9.

## In Progress
- Performing initial GitHub push (`DuyAlpha3011/abyssal-covenant`, public) per board #11.
- Resolving exact Modrinth/CurseForge slugs for all candidate mods (1.20.1 Forge).

## Next Steps
- Add all 1.20.1 Forge mods with `packwiz` (target 100–140 jars), verify client-only `side = "client"` flags.
- Write performance/horror configs in `R\pack\config\`, `defaultconfigs\`, `options.txt` (preserving `quests` & `shader` owned paths).
- Create `R\tools\pack\new-test-server.ps1` and `R\tools\pack\boot-test.ps1` and run clean server boot-test (port 25565, `-Xmx3G`).
- Post `@scripter @quests @qa test tooling ready` and `@coordinator [done]` for Phase 1 modpack + boot-test.
- Write `R\tools\pack\build.ps1` and `R\README.md`, and push periodic checkpoints to GitHub on `[done]` / status updates.

## Known Problems
- None (initial Modrinth slug scan showed `let-me-despawn` slug mismatch; will look up exact Modrinth/CurseForge slug).

## Key File Paths
- `R\pack\pack.toml`, `R\pack\index.toml`, `R\pack\.packwizignore`
- `R\docs\HANDOFF.md`
- `R\tools\bin\` (gitignored)
- `R\.gitignore`, `R\LICENSE`, `R\.github\workflows\release.yml`
