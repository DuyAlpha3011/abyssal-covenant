# Abyssal Covenant — Giao Ước Vực Thẳm

> **Minecraft 1.20.1 · Forge 47.4.29** · *Deep Dark Psychological Horror × RPG Adventure × Create Industry × Story-Driven Choice*

---

## Giới Thiệu (Tiếng Việt)

Bạn tỉnh dậy trong một thế giới bị **Giao Ước** cổ xưa trói buộc — nơi **Thất Thần** ban ánh sáng cho các ngôi làng, còn những con quái vật và ác quỷ mang danh hiệu **Ars Goetia** ẩn mình trong bóng tối sâu thẳm. Nhưng càng đi sâu vào các tàn tích, bạn càng nghe thấy những lời thì thầm viết bằng thứ cổ ngữ bị lãng quên (**Vaelith**) — những mảnh ký ức mâu thuẫn nhau, không phải ai cũng nói thật, và mọi lựa chọn của bạn sẽ lặng lẽ xoay chuyển cục diện thế giới.

### Tính Năng Nổi Bật
- **Kinh dị tâm lý thích ứng theo ngày (Adaptive Horror Director):** Áp lực, lời thì thầm bằng cổ ngữ **Vaelith**, hiện tượng siêu nhiên và hành vi quái vật thay đổi theo **Ngày Hiệu Lực (Act I – IV)** và mức độ **Hoảng Loạn (Dread)** của bạn — căng thẳng nhưng không phá hoại công trình.
- **Cốt truyện phân nhánh & Nhiều kết cục:** 6 lựa chọn lớn (bao gồm số phận của ngôi làng và người bạn đời MCA Reborn) dẫn tới **5 kết cục** khác nhau.
- **Thế giới mở & 20+ Boss Ars Goetia:** Chinh phục *L_Ender's Cataclysm*, *Mowzie's Mobs*, *Aquamirae*, *Deeper and Darker*, *Alex's Caves*, *Born in Chaos*, *Iron's Spells 'n Spellbooks* và hệ thống **FTB Quests + Patchouli** hướng dẫn rõ ràng.
- **Tính cách quái vật & Gắn kết dân làng (MCA Reborn):** Kết bạn, hẹn hò, kết hôn với dân làng có cá tính riêng; ngay cả quái vật cũng có tính khí riêng (hèn nhát, thù dai, rình rập, bi thương...).
- **Công nghiệp Create & Nghi lễ:** Kết hợp dây chuyền cơ khí *Create* + *Crafts & Additions* để chế tạo thánh vật, chìa khóa cộng hưởng và ấn ký triệu hồi.
- **Gói tài nguyên & Shader riêng:** Resource pack **AbyssalCovenantRP** (font cổ ngữ Vaelith, âm thanh kinh dị gốc, menu Deep Dark) và shader **AbyssalVeil** tối ưu cho cấu hình tầm trung.

---

## English Summary

**Abyssal Covenant — Giao Ước Vực Thẳm** is a story-heavy Minecraft 1.20.1 Forge modpack blending Deep Dark psychological horror, RPG boss progression (20+ Ars Goetia demon vessels), adaptive day-by-day pacing, MCA Reborn villager relationships, Create automation, an original conlang (**Vaelith**), custom resource pack (**AbyssalCovenantRP**), and a lightweight custom shader (**AbyssalVeil**). Tuned for mid-range PCs (16 GB system RAM, GTX 1650-class GPU, 6 GB allocated RAM).

---

## Cài Đặt Qua Prism Launcher (Recommended)

1. Tải file `abyssal-covenant-<version>.mrpack` từ mục **Releases**.
2. Mở **Prism Launcher** → **Add Instance** → **Import** → chọn file `.mrpack` vừa tải.
3. Chọn **Java 17** (64-bit, khuyến nghị Temurin 17 hoặc `java-runtime-gamma`).
4. Cấp phát RAM: **Min `2048 MiB` — Max `6144 MiB` (6 GB)** (không nên cấp quá 8 GB để tránh giật GC trên máy 16 GB RAM).
5. Thêm **Aikar / G1GC JVM Arguments** vào phần *Java Arguments* của instance:
   ```text
   -XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 -XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC -XX:+AlwaysPreTouch -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 -XX:G1HeapRegionSize=8M -XX:G1ReservePercent=20 -XX:G1HeapWastePercent=5 -XX:G1MixedGCCountTarget=4 -XX:InitiatingHeapOccupancyPercent=15 -XX:G1MixedGCLiveThresholdPercent=90 -XX:G1RSetUpdatingPauseTimePercent=5 -XX:SurvivorRatio=32 -XX:+PerfDisableSharedMem -XX:MaxTenuringThreshold=1
   ```

### Cấu Hình Tầm Trung & Bật/Tắt Shader (Mid-Range & Shader Toggle)
- **Thiết lập mặc định (`options.txt`):** `renderDistance: 8`, `simulationDistance: 6`, `entityShadows: false`, `particles: 1`, `lang: vi_vn`, resource pack `AbyssalCovenantRP` bật sẵn.
- **Shader (`AbyssalVeil`):** Được bật mặc định ở profile **LOW** (không shadow map, tối ưu cho GTX 1650). Nếu muốn tăng FPS hoặc tắt shader: nhấn phím **`K`** (phím tắt Oculus mặc định) hoặc vào **Options → Video Settings → Shader Packs** để chuyển profile hoặc chọn **Disabled**.

---

## Danh Sách Mod & Nguồn (Mod Credits)

Modpack không phân phối lại file `.jar` của mod; toàn bộ mod được tải chính thức từ Modrinth và CurseForge thông qua `packwiz`:

| Mod | Side | Link |
|---|---|---|
| AI Improvements: Performance Tuning | both | https://modrinth.com/mod/DSVgwcji |
| Alex's Caves | both | https://modrinth.com/mod/U6GY0xp0 |
| Almanac | both | https://modrinth.com/mod/Gi02250Z |
| AmbientSounds | client | https://modrinth.com/mod/fM515JnW |
| Apotheosis | both | https://modrinth.com/mod/rqFWfVlz |
| Apothic Attributes | both | https://modrinth.com/mod/DGaH8Rh0 |
| AppleSkin | both | https://modrinth.com/mod/EsAfCjCV |
| Aquamirae | both | https://modrinth.com/mod/k23mNPhZ |
| Architectury API | both | https://modrinth.com/mod/lhGA9TYQ |
| Artifacts | both | https://modrinth.com/mod/P0Mu4wcQ |
| Balm | both | https://modrinth.com/mod/MBAkmtvl |
| Better Combat | both | https://modrinth.com/mod/5sy6g3kz |
| Born in Chaos | both | https://modrinth.com/mod/1kcHy4de |
| Bosses of Mass Destruction Forge | both | https://modrinth.com/mod/hFUzfDsn |
| Caelus API | both | https://modrinth.com/mod/40FYwb4z |
| Catalogue | client | https://www.curseforge.com/projects/459701 |
| Cave Dweller Reimagined | both | https://www.curseforge.com/projects/921557 |
| CERBON's API | both | https://modrinth.com/mod/GkIc6rRo |
| ChoiceTheorem's Overhauled Village | both | https://modrinth.com/mod/fgmhI8kH |
| Citadel | both | https://modrinth.com/mod/jJfV67b1 |
| Cloth Config API | both | https://modrinth.com/mod/9s6osm5g |
| Clumps | both | https://modrinth.com/mod/Wnxd13zP |
| Colorwheel | client | https://modrinth.com/mod/BzHgFoGz |
| Colorwheel Patcher | client | https://modrinth.com/mod/KPsw5jDu |
| Configured | both | https://www.curseforge.com/projects/457570 |
| Controlling | client | https://modrinth.com/mod/xv94TkTM |
| CorgiLib | both | https://modrinth.com/mod/ziOp6EO8 |
| Corpse | both | https://modrinth.com/mod/WrpuIfhw |
| Create | both | https://modrinth.com/mod/LNytGWDc |
| Create Crafts & Additions | both | https://modrinth.com/mod/kU1G12Nn |
| CreativeCore | both | https://modrinth.com/mod/OsZiaDHq |
| Curios API | both | https://modrinth.com/mod/vvuO3ImH |
| Data Anchor | both | https://modrinth.com/mod/z2XEADmE |
| Deeper and Darker | both | https://modrinth.com/mod/fnAffV0n |
| Doctor Who: Weeping Angels | both | https://modrinth.com/mod/TEzJJY7H |
| Dungeons and Taverns | both | https://modrinth.com/mod/tpehi7ww |
| Dynamic FPS | client | https://modrinth.com/mod/LQ3K71Q1 |
| Embeddium | client | https://modrinth.com/mod/sk9rgfiA |
| Enhanced Celestials | both | https://modrinth.com/mod/2rL16t1O |
| Entity Culling | client | https://modrinth.com/mod/NNAgCjsB |
| FerriteCore | both | https://modrinth.com/mod/uXXizFIs |
| Fragmentum | both | https://modrinth.com/mod/49C5QgTK |
| FTB Library (Forge) | both | https://www.curseforge.com/projects/404465 |
| FTB Quests (Forge) | both | https://www.curseforge.com/projects/289412 |
| FTB Teams (Forge) | both | https://www.curseforge.com/projects/404468 |
| FTB XMod Compat | both | https://www.curseforge.com/projects/889915 |
| Geckolib | both | https://modrinth.com/mod/8BmcQJ2H |
| ImmediatelyFast | client | https://modrinth.com/mod/5ZwdcRci |
| Iron's Lib | both | https://modrinth.com/mod/9nfaJPtX |
| Iron's Spells 'n Spellbooks | both | https://modrinth.com/mod/s4OWxYQQ |
| Jade | both | https://modrinth.com/mod/nvQzSEkH |
| Just Enough Items (JEI) | both | https://modrinth.com/mod/u6dRKJwZ |
| KubeJS | both | https://modrinth.com/mod/umyGl7zF |
| L_Ender's Cataclysm | both | https://modrinth.com/mod/46KJle7n |
| Let Me Despawn | both | https://modrinth.com/mod/vE2FN5qn |
| Lionfish-API | both | https://modrinth.com/mod/FoVacERa |
| Lithostitched | both | https://modrinth.com/mod/XaDC71GB |
| LootJS: KubeJS Addon | both | https://modrinth.com/mod/fJFETWDN |
| MCA Reborn | both | https://modrinth.com/mod/1W98a849 |
| Memory Leak Fix | both | https://modrinth.com/mod/NRjRiSSD |
| MezzConfig | both | https://modrinth.com/mod/7tEfOcA7 |
| ModernFix | both | https://modrinth.com/mod/nmDcB62a |
| Mouse Tweaks | client | https://modrinth.com/mod/aC3cM3Vq |
| Mowzie's Mobs | both | https://modrinth.com/mod/BFbX9xcm |
| Noisium | both | https://modrinth.com/mod/KuNKN7d2 |
| Nyf's Spiders | both | https://modrinth.com/mod/dOGM7ccu |
| Oculus | client | https://modrinth.com/mod/GchcoXML |
| Patchouli | both | https://modrinth.com/mod/nU0bVIaL |
| Placebo | both | https://modrinth.com/mod/tCkE8p2N |
| playerAnimator | both | https://modrinth.com/mod/gedNE4y2 |
| Rhino | both | https://modrinth.com/mod/sk9knFPE |
| Sanity: Descent Into Madness | both | https://modrinth.com/mod/8EwpjZay |
| Searchables | client | https://modrinth.com/mod/fuuu3xnx |
| Smooth Boot (Reloaded) | both | https://modrinth.com/mod/z53V2L4P |
| Sophisticated Backpacks | both | https://modrinth.com/mod/TyCTlI4b |
| Sophisticated Core | both | https://modrinth.com/mod/nmoqTijg |
| Sound Physics Remastered | client | https://modrinth.com/mod/qyVF9oeo |
| The Graveyard (Forge) | both | https://modrinth.com/mod/U1jdQuSf |
| The Man From The Fog | both | https://modrinth.com/mod/hIZHlLOF |
| VillagersTradingPlus | both | https://modrinth.com/mod/DhOXUfnP |
| Waystones | both | https://modrinth.com/mod/LOpKHB2A |
| Xaero's World Map | client | https://modrinth.com/mod/NcUtCpym |
| YUNG's API | both | https://modrinth.com/mod/Ua7DFN59 |
| YUNG's Better Desert Temples | both | https://modrinth.com/mod/XNlO7sBv |
| YUNG's Better Dungeons | both | https://modrinth.com/mod/o1C1Dkj5 |
| YUNG's Better Jungle Temples | both | https://modrinth.com/mod/z9Ve58Ih |
| YUNG's Better Mineshafts | both | https://modrinth.com/mod/HjmxVlSr |
| YUNG's Better Nether Fortresses | both | https://modrinth.com/mod/Z2mXHnxP |
| YUNG's Better Ocean Monuments | both | https://modrinth.com/mod/3dT9sgt4 |
| YUNG's Better Strongholds | both | https://modrinth.com/mod/kidLKymU |
| YUNG's Better Witch Huts | both | https://modrinth.com/mod/t5FRdP87 |

---

## Giấy Phép (License)

- **Mã nguồn, script KubeJS, cấu hình & công cụ build (`tools/`, `pack/config/`, `pack/defaultconfigs/`, `pack/kubejs/` scripts):** phát hành theo **MIT License**.
- **Nghệ thuật gốc, font Vaelith, âm thanh, shader `AbyssalVeil`, cốt truyện, lore & nhiệm vụ (`docs/`, `design/`, `AbyssalCovenantRP/`, `AbyssalVeil/`, `kubejs/assets/`, `kubejs/data/`, `config/ftbquests/`):** phát hành theo **CC BY-NC-SA 4.0**.
- Chi tiết xem tại [LICENSE](./LICENSE).
