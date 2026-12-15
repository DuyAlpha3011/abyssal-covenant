// priority: 50
// Abyssal Covenant — Client Tooltips (CONTRACT v2.0.0 — Vietnamese)

ItemEvents.tooltip(function (event) {
  var tooltips = {
    // 14 Kept v2 Items
    'abyssal:lore_tablet_fragment': '§7Chuột phải để giải mã một mảnh ghi chép cổ.',
    'abyssal:covenant_codex': '§6Kinh Thư Giáo Hội — Chuột phải để xem Chu Kỳ, Hồi, Pha Trăng và chỉ số.',
    'abyssal:true_lexicon': '§bTừ Điển Thật Vaelith — Chuột phải để mở khóa nghĩa gốc của chữ cổ (+5 Điểm Ác Quỷ lần đầu).',
    'abyssal:vessel_zero_tag': '§7Tấm thẻ đồng rỉ sét khắc một vòng tròn rỗng. Giáo Hội gọi nó là "thẻ số 0".',
    'abyssal:ash_cog_offering': '§6Lễ vật dâng Đền Veyra (-3 Điểm Ác Quỷ, 1 lần/ngày).',
    'abyssal:memory_vial': '§3Lễ vật dâng Đền Malyth (-3 Điểm Ác Quỷ, 1 lần/ngày).',
    'abyssal:blood_seal_wax': '§4Lễ vật dâng Đền Sereth (-3 Điểm Ác Quỷ, 1 lần/ngày).',
    'abyssal:abyssal_pearl_offering': '§bLễ vật dâng Đền Thalor (-3 Điểm Ác Quỷ, 1 lần/ngày).',
    'abyssal:solar_cinder': '§eLễ vật dâng Đền Aureth (-3 Điểm Ác Quỷ, 1 lần/ngày).',
    'abyssal:frost_marrow_offering': '§9Lễ vật dâng Đền Nyxar (-3 Điểm Ác Quỷ, 1 lần/ngày).',
    'abyssal:dream_incense': '§dLễ vật dâng Đền Kaelen (-3 Điểm Ác Quỷ, 1 lần/ngày).',
    'abyssal:hearth_charm': '§eChuột phải để giảm Kinh Hoàng (-25), hoặc tặng dân làng.',
    'abyssal:sculk_antidote': '§aDùng lên dân làng nhiễm Dịch Rỗng Tim để chữa trị, hoặc tự uống thanh tẩy.',
    'abyssal:lantern_oil_mute': '§7Chuột phải để giảm một nửa tốc độ tích tụ Kinh Hoàng trong 5 phút.',

    // 9 Added v2 Items
    'abyssal:cycle5_note': '§3Mảnh giấy viết bằng Vaelith gốc giấu trong Ổ Trục Thứ Tám. Cần Từ Điển Thật để đọc.',
    'abyssal:old_almanac': '§eChuột phải để đọc: "Mỗi pha trăng dài 9 đêm..."',
    'abyssal:brass_compass_blueprint': '§6Bản vẽ của Wren — Dùng với Create Mechanical Crafting để chế La Bàn Đồng.',
    'abyssal:brass_compass': '§6Chuột phải để định hướng về Lõi Cỗ Máy dưới Thành Cổ.',
    'abyssal:ines_mercy_cup': '§9Chén thuốc "ra đi êm" của Ines. Uống sẽ khép lại chu kỳ này.',
    'abyssal:ines_frost_needle': '§bDụng cụ của Ines. Dùng lên cô sau khi đã đọc Sổ Chu Kỳ.',
    'abyssal:core_extractor': '§4Dụng cụ từ Đền Veyra — Dùng lên dân làng nhiễm Dịch Rỗng Tim để rút lõi.',
    'abyssal:sky_memory': '§bKý ức về bầu trời thật từ Orobas. Cần mang theo khi phá Lõi Cỗ Máy.',
    'abyssal:boss_core': '§3Lõi Tinh Linh lơ lửng tại chỗ boss ngã xuống.',

    // Key v2 Blocks
    'abyssal:ledger_table': '§3Chuột phải để đọc Sổ Chu Kỳ.',
    'abyssal:eighth_axle': '§6Ổ trục trống — Lần đầu lấy Ghi Chú Chu Kỳ 5; sau khi đọc Sổ có thể ngồi vào 10 giây.',
    'abyssal:machine_core': '§bLõi Cỗ Máy Vael-Khor — Cần cắt đủ 7 sợi dây, 9 Tinh Linh thức và Ký Ức Bầu Trời.',
    'abyssal:heart_lever': '§6Cần Gạt Tim của Wren — Chuột phải để kéo.',
    'abyssal:relic_chest': '§7Rương di vật lưu giữ hành trang từ chu kỳ trước.'
  };

  var keys = Object.keys(tooltips);
  for (var i = 0; i < keys.length; i++) {
    event.add(keys[i], Text.of(tooltips[keys[i]]));
  }

  event.addAdvanced('minecraft:written_book', function (item, advanced, text) {
    if (item.nbt && item.nbt.contains('abyssal_frag_id')) {
      text.add(Text.of('§3[Mảnh Ghi Chép: ' + item.nbt.getString('abyssal_frag_id') + ']'));
    } else if (item.nbt && item.nbt.contains('abyssal_ledger_book')) {
      text.add(Text.of('§8[Sổ Chu Kỳ — Nét chữ của Người Trông Mộ]'));
    }
  });
});
