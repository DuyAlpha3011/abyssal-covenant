// priority: 50
// Abyssal Covenant — Client Tooltips (CONTRACT v2.0.0 — Vietnamese)

ItemEvents.tooltip(function (event) {
  var tooltips = {
    // 14 Kept v2 Items — Evocative Dark Souls / Elden Ring diegetic tooltips
    'abyssal:lore_tablet_fragment': [
      '§7Mảnh đá khắc chữ cổ bị xé khỏi những trang Kinh Thư cũ.',
      '§8§oĐưa lên gần ánh sáng để lần đọc vết khắc.'
    ],
    'abyssal:covenant_codex': [
      '§6Kinh Thư Giáo Hội — gáy sách mòn vẹt vì nhiều lần đóng mở.',
      '§8§oLật trang để soi Chu Kỳ, Pha Trăng và những dấu vết trên người ngươi.'
    ],
    'abyssal:true_lexicon': [
      '§bBản cổ ngữ Vaelith chưa bị bôi xóa.',
      '§8§oKẻ mở nó sẽ nhìn thấu những dòng chữ vốn bị che mắt.'
    ],
    'abyssal:vessel_zero_tag': [
      '§7Tấm thẻ đồng gỉ sét khắc một vòng tròn rỗng, đeo trên cổ từ lúc tỉnh dậy.',
      '§8§oCó kẻ ngoài rìa đêm biết rõ ý nghĩa của hình tròn này.'
    ],
    'abyssal:ash_cog_offering': [
      '§6Bánh răng phủ tro — lễ vật dâng lên bàn thờ Veyra.'
    ],
    'abyssal:memory_vial': [
      '§3Lọ thủy tinh lạnh lẽo chứa một hơi thở cũ — lễ vật dâng Đền Malyth.'
    ],
    'abyssal:blood_seal_wax': [
      '§4Sáp đỏ đóng dấu — lễ vật dâng Đền Sereth.'
    ],
    'abyssal:abyssal_pearl_offering': [
      '§bNgọc biển mặn chát — lễ vật dâng Đền Thalor.'
    ],
    'abyssal:solar_cinder': [
      '§eThan hồng chưa tắt — lễ vật dâng Đền Aureth.'
    ],
    'abyssal:frost_marrow_offering': [
      '§9Tủy băng trong suốt — lễ vật dâng Đền Nyxar.'
    ],
    'abyssal:dream_incense': [
      '§dNén hương mơ — lễ vật dâng Đền Kaelen.'
    ],
    'abyssal:hearth_charm': [
      '§eBùa bếp lửa của Rosa — còn vương hơi ấm than hồng.',
      '§8§oNắm chặt trong tay để đẩy lùi bóng tối đang bóp nghẹt tâm trí.'
    ],
    'abyssal:sculk_antidote': [
      '§aLọ thuốc đắng mùi thảo mộc băng — xua đi bụi sculk trong lồng ngực.'
    ],
    'abyssal:lantern_oil_mute': [
      '§7Dầu đèn câm lặng — làm dịu đi những tiếng thì thầm dai dẳng trong đêm.'
    ],

    // 9 Added v2 Items
    'abyssal:cycle5_note': [
      '§3Mảnh giấy nhàu nát giấu trong khe Ổ Trục Thứ Tám.',
      '§8§oNét chữ Vaelith cổ gấp gáp, như viết ngay trước khi bị xóa sổ.'
    ],
    'abyssal:old_almanac': [
      '§eCuốn niên giám ố vàng ghi chép nhịp trăng qua những chu kỳ cũ.'
    ],
    'abyssal:brass_compass_blueprint': [
      '§6Bản phác thảo bằng mực đồng của Wren — vẽ sơ đồ một chiếc la bàn cộng hưởng.'
    ],
    'abyssal:brass_compass': [
      '§6La Bàn Đồng của Wren — kim rung khẽ theo nhịp trục quay sâu dưới lòng đất.'
    ],
    'abyssal:ines_mercy_cup': [
      '§9Chén thuốc ngủ sâu của Ines — mặt nước phẳng lặng không gợn sóng.',
      '§8§oChỉ kẻ cúi mình §7[Shift]§8§o rồi nhấp môi mới khép lại chu kỳ này.'
    ],
    'abyssal:ines_frost_needle': [
      '§bĐầu kim đóng sương của Ines — lạnh đến mức có thể cắt đứt một sợi chỉ vô hình.',
      '§8§oChỉ kẻ cúi mình §7[Shift]§8§o mới dám chạm nó lên chủ nhân của nó.'
    ],
    'abyssal:core_extractor': [
      '§4Dụng cụ sắc lạnh từ Đền Veyra — dùng để rút thứ còn đập trong lồng ngực kẻ nhiễm dịch.'
    ],
    'abyssal:sky_memory': [
      '§bMảnh ký ức trong vắt về bầu trời sao thật — rơi lại từ Orobas.'
    ],
    'abyssal:boss_core': [
      '§3Lõi sức mạnh còn ấm của kẻ vừa ngã xuống.',
      '§8§oGiữ lấy để nuôi bóng tối trong người, hoặc cúi mình §7[Shift]§8§o để trả nó về đền.'
    ],

    // Key v2 Blocks
    'abyssal:ledger_table': [
      '§3Bàn đá đặt cuốn Sổ Chu Kỳ — mực trên giấy vẫn chưa khô hẳn.'
    ],
    'abyssal:eighth_axle': [
      '§6Ổ trục trống thứ tám — lạnh lẽo, vừa vặn cho một bóng người.'
    ],
    'abyssal:machine_core': [
      '§bTrái tim bằng đồng và sculk của Vael-Khor, vẫn đập đều giữa lòng đất.'
    ],
    'abyssal:heart_lever': [
      '§6Cần gạt nối thẳng vào nhịp tim cơ khí của Wren.'
    ],
    'abyssal:relic_chest': [
      '§7Chiếc rương đá cũ — lưu giữ hành trang xuyên qua những lần bầu trời khởi động lại.'
    ]
  };

  var keys = Object.keys(tooltips);
  for (var i = 0; i < keys.length; i++) {
    var lines = tooltips[keys[i]];
    if (Array.isArray(lines)) {
      for (var l = 0; l < lines.length; l++) {
        event.add(keys[i], Text.of(lines[l]));
      }
    } else {
      event.add(keys[i], Text.of(lines));
    }
  }

  event.addAdvanced('minecraft:compass', function (item, advanced, text) {
    if (item.nbt && item.nbt.contains('abyssal_wayfinder')) {
      text.add(Text.of('§6Chiếc la bàn cũ — kim vẫn khẽ rung về phía ánh đèn giữa sương mù.'));
    }
  });

  event.addAdvanced('minecraft:written_book', function (item, advanced, text) {
    if (item.nbt && item.nbt.contains('abyssal_frag_id')) {
      text.add(Text.of('§3[Mảnh Ghi Chép: ' + item.nbt.getString('abyssal_frag_id') + ']'));
    } else if (item.nbt && item.nbt.contains('abyssal_ledger_book')) {
      text.add(Text.of('§8[Sổ Chu Kỳ — Nét chữ của Người Trông Mộ]'));
    }
  });
});
