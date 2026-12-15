# Shader Status — `AbyssalVeil`

## Done
- Downloaded portable `glslang.exe` (Khronos Glslang 16.7.0) to `tools/shader/bin/bin/glslang.exe` for static GLSL validation.
- Checked `CONTRACT.md` and Iris/Oculus uniform specifications (`currentPlayerHealth`, `maxPlayerHealth`, `darknessFactor`, `blindness`, `moonPhase`, `worldDay`, `oculus.properties`).

## In Progress
- Designing and implementing `pack/shaderpacks/AbyssalVeil/shaders/` (all required gbuffers, composite, final, optional shadow pass, `shaders.properties`, lang files) and `pack/config/oculus.properties`.

## Next Steps
- Author `pack/shaderpacks/AbyssalVeil/shaders/` programs and shared `.glsl` helpers.
- Create `pack/config/oculus.properties` (verify exact Oculus keys once `@packdev` adds Oculus).
- Write and run static GLSL validator script in `tools/shader/validate.ps1` using `glslang.exe`.
- Hand off to `@qa` for in-game Oculus + Embeddium compile/visual/FPS verification.

## Known Problems
- `pack/mods/` does not have Oculus installed yet (`@packdev` in progress); exact Oculus config keys will be double-checked against the installed Oculus version.
- `tools/shader/bin/` holds the portable `glslang.exe` binary; will either ask `@packdev` to gitignore `tools/shader/bin/` or clean up before final commit.

## Key File Paths
- `pack/shaderpacks/AbyssalVeil/shaders/`
- `pack/config/oculus.properties`
- `tools/shader/`
