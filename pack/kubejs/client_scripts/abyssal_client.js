// priority: 50
// Abyssal Covenant — Client Tooltips (Vietnamese)

ItemEvents.tooltip(event => {
  const tooltips = {
    'abyssal:lore_tablet_fragment': '§7Chuột phải để giải mã một mảnh ký ức Vaelith bị thất lạc.',
    'abyssal:covenant_codex': '§6Chuột phải để xem Giao Ước, Hồi hiện tại và chỉ số tâm trí.',
    'abyssal:true_lexicon': '§bChuột phải để mở khóa Chân Tự Điển Vaelith — nhìn thấu sự thật.',
    'abyssal:vessel_zero_tag': '§7Tấm thẻ đồng rỉ sét khắc mã hiệu: "Vật Chứa Số 0".',
    'abyssal:ash_memory_scroll': '§7Tro giấy còn ấm, lưu giữ lời thú tội của một Kiến Tạo Sư.',
    'abyssal:sculk_ward_key': '§3Chìa khóa mở phong ấn Thành Cổ Deep Dark.',
    'abyssal:brass_resonance_key': '§6Chìa đồng thau cộng hưởng dành cho Cỗ Máy Thực Tại.',
    'abyssal:abyssal_seal_shard': '§5Mảnh ấn rơi từ Ma Vương Goetia.',
    'abyssal:unbinding_key': '§bDi vật giải phóng Giao Ước tại đỉnh Hư Không.',
    'abyssal:architect_signet': '§5Ấn tín chiếm quyền Cỗ Máy Thực Tại.',
    'abyssal:ash_cog_offering': '§6Lễ vật dâng lên Điện Thờ Veyra (Khối Đồng Thau + Bánh Răng).',
    'abyssal:memory_vial': '§3Lễ vật dâng lên Điện Thờ Malyth (Đá Deepslate Chạm + Đèn Linh Hồn).',
    'abyssal:blood_seal_wax': '§4Lễ vật dâng lên Điện Thờ Sereth (Đá Đen Mạ Vàng + Chuông).',
    'abyssal:abyssal_pearl_offering': '§bLễ vật dâng lên Điện Thờ Thalor (Lăng Kính Tối + Đèn Biển).',
    'abyssal:solar_cinder': '§eLễ vật dâng lên Điện Thờ Aureth (Khối Vàng + Đá Phát Sáng).',
    'abyssal:frost_marrow_offering': '§9Lễ vật dâng lên Điện Thờ Nyxar (Băng Nén + Khối Xương).',
    'abyssal:dream_incense': '§dLễ vật dâng lên Điện Thờ Kaelen (Hắc Diện Thạch Khóc + Thạch Anh Tím).',
    'abyssal:goetia_sigil_blank': '§7Phiến ấn trống để khắc triệu hồi Ma Vương.',
    'abyssal:sigil_of_bael': '§4Chuột phải ở Hồi III+ để triệu hồi Bael (Ignis).',
    'abyssal:sigil_of_malphas': '§cChuột phải ở Hồi III+ để triệu hồi Malphas (The Harbinger).',
    'abyssal:sigil_of_stolas': '§5Chuột phải ở Hồi III+ để triệu hồi Stolas (Dead King).',
    'abyssal:sigil_of_andras': '§3Chuột phải ở Hồi III+ để triệu hồi Andras (Stalker).',
    'abyssal:sigil_of_orobas': '§dChuột phải ở Hồi IV để đưa ra Phán Quyết Cuối Cùng.',
    'abyssal:hearth_charm': '§eChuột phải để giảm Kinh Hoàng (-25), hoặc tặng dân làng để trấn an.',
    'abyssal:sculk_antidote': '§aChuột phải để thanh tẩy Tha Hóa (-5), hoặc chữa trị dân làng.',
    'abyssal:oath_ring': '§dDùng lên người thương/dân làng để gắn kết ngoài vòng Cỗ Máy.',
    'abyssal:lantern_oil_mute': '§7Chuột phải để giảm một nửa tốc độ tích tụ Kinh Hoàng trong 5 phút.'
  };

  for (const [itemId, line] of Object.entries(tooltips)) {
    event.add(itemId, Text.of(line));
  }

  event.addAdvanced('minecraft:written_book', (item, advanced, text) => {
    if (item.nbt && item.nbt.contains('abyssal_frag_id')) {
      text.add(Text.of('§3[Mảnh Lore: ' + item.nbt.getString('abyssal_frag_id') + ']'));
    }
  });
});
