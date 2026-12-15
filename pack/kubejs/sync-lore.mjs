#!/usr/bin/env node
// Syncs R/design/lore-data/*.json into R/pack/kubejs/abyssal_data/*.json
// and generates mirror advancements + localized lang files (UTF-8 without BOM).

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename); // .../pack/kubejs
const PACK_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACK_ROOT, '..');
const LORE_DATA_DIR = path.join(REPO_ROOT, 'design', 'lore-data');
const OUT_DATA_DIR = path.join(__dirname, 'abyssal_data');
const ADV_DIR = path.join(__dirname, 'data', 'abyssal', 'advancements');
const ASSETS_DIR = path.join(__dirname, 'assets');

function writeJsonNoBom(filePath, obj) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const text = JSON.stringify(obj, null, 2) + '\n';
  fs.writeFileSync(filePath, text, { encoding: 'utf8' });
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

// 1. Canonical lists from CONTRACT v1.0.0
const DEMONS = [
  { key: 'bael', entity: 'cataclysm:ignis', name: 'Bael', viTitle: 'Bael — Vua Tro Tàn (Ignis)', enTitle: 'Bael — Ash King (Ignis)' },
  { key: 'belial', entity: 'cataclysm:netherite_monstrosity', name: 'Belial', viTitle: 'Belial — Quái Vật Lò Rèn (Netherite Monstrosity)', enTitle: 'Belial — Forge Abomination (Netherite Monstrosity)' },
  { key: 'malphas', entity: 'cataclysm:the_harbinger', name: 'Malphas', viTitle: 'Malphas — Sứ Giả Cơ Giới (The Harbinger)', enTitle: 'Malphas — Clockwork Herald (The Harbinger)' },
  { key: 'forneus', entity: 'cataclysm:the_leviathan', name: 'Forneus', viTitle: 'Forneus — Hải Thú Vực Sâu (The Leviathan)', enTitle: 'Forneus — Abyssal Scholar (The Leviathan)' },
  { key: 'asmoday', entity: 'cataclysm:ancient_remnant', name: 'Asmoday', viTitle: 'Asmoday — Di Tích Phán Xét (Ancient Remnant)', enTitle: 'Asmoday — Bone-Contract Judge (Ancient Remnant)' },
  { key: 'paimon', entity: 'cataclysm:ender_guardian', name: 'Paimon', viTitle: 'Paimon — Vệ Thần Hư Không (Ender Guardian)', enTitle: 'Paimon — Void Warden (Ender Guardian)' },
  { key: 'amon', entity: 'cataclysm:maledictus', name: 'Amon', viTitle: 'Amon — Kỵ Sĩ Lời Thề (Maledictus)', enTitle: 'Amon — Oath-Cursed Knight (Maledictus)' },
  { key: 'sitri', entity: 'cataclysm:scylla', name: 'Sitri', viTitle: 'Sitri — Bão Tố Vực Thẳm (Scylla)', enTitle: 'Sitri — Storm-Vault Duelist (Scylla)' },
  { key: 'buer', entity: 'mowziesmobs:ferrous_wroughtnaut', name: 'Buer', viTitle: 'Buer — Hộ Vệ Thép Cổ (Ferrous Wroughtnaut)', enTitle: 'Buer — Iron Vigilant (Ferrous Wroughtnaut)' },
  { key: 'vassago', entity: 'mowziesmobs:frostmaw', name: 'Vassago', viTitle: 'Vassago — Hàm Băng Ai Oán (Frostmaw)', enTitle: 'Vassago — Mourning Frost (Frostmaw)' },
  { key: 'phenex', entity: 'mowziesmobs:umvuthi', name: 'Phenex', viTitle: 'Phenex — Chim Mặt Trời Tro (Umvuthi)', enTitle: 'Phenex — Ashen Sunbird (Umvuthi)' },
  { key: 'vepar', entity: 'aquamirae:captain_cornelia', name: 'Vepar', viTitle: 'Vepar — Thuyền Trưởng Cornelia', enTitle: 'Vepar — Captain Cornelia' },
  { key: 'stolas', entity: 'irons_spellbooks:dead_king', name: 'Stolas', viTitle: 'Stolas — Vua Tử Vong (Dead King)', enTitle: 'Stolas — Scholar of Ash (Dead King)' },
  { key: 'andras', entity: 'deeperdarker:stalker', name: 'Andras', viTitle: 'Andras — Kẻ Rình Rập (Stalker)', enTitle: 'Andras — The Stalker' },
  { key: 'bifrons', entity: 'alexscaves:forsaken', name: 'Bifrons', viTitle: 'Bifrons — Kẻ Bị Ruồng Bỏ (Forsaken)', enTitle: 'Bifrons — Grave-Blind (Forsaken)' },
  { key: 'focalor', entity: 'alexscaves:hullbreaker', name: 'Focalor', viTitle: 'Focalor — Kẻ Nghiền Thân Tàu (Hullbreaker)', enTitle: 'Focalor — Hullbreaker' },
  { key: 'gremory', entity: 'born_in_chaos_v1:lord_pumpkinhead', name: 'Gremory', viTitle: 'Gremory — Chúa Tể Bí Ngô (Lord Pumpkinhead)', enTitle: 'Gremory — Harvest Jester (Lord Pumpkinhead)' },
  { key: 'furcas', entity: 'minecraft:warden', name: 'Furcas', viTitle: 'Furcas — Cai Ngục Thành Cổ (Warden)', enTitle: 'Furcas — Silence Jailer (Warden)' },
  { key: 'astaroth', entity: 'minecraft:wither', name: 'Astaroth', viTitle: 'Astaroth — Tam Đầu Tro Tàn (Wither)', enTitle: 'Astaroth — Tri-Voiced Ash (Wither)' },
  { key: 'orobas', entity: 'minecraft:ender_dragon', name: 'Orobas', viTitle: 'Orobas — Chứng Nhân Bầu Trời (Ender Dragon)', enTitle: 'Orobas — Last Sky-Witness (Ender Dragon)' },
  { key: 'dantalion', entity: 'minecraft:elder_guardian', name: 'Dantalion', viTitle: 'Dantalion — Nhãn Thần Ký Ức (Elder Guardian)', enTitle: 'Dantalion — Mind-Gazer (Elder Guardian)' }
];

const CHOICES = {
  covenant_oath: ['sworn', 'skeptic', 'profane'],
  hollow_village: ['purge', 'shelter', 'harvest'],
  true_lexicon: ['burn', 'publish', 'hoard'],
  architect_engine: ['fuel', 'sabotage', 'hijack'],
  beloved_fate: ['protect', 'sacrifice', 'bind'],
  orobas_verdict: ['seal', 'unmake', 'ascend']
};

const ENDINGS = [
  'covenant_warden',
  'unbinding_dawn',
  'eighth_architect',
  'hollow_symphony',
  'silent_hearth'
];

// 2. Generate mirror advancements (invisible, Patchouli-compatible)
const advIds = [
  'act_1', 'act_2', 'act_3', 'act_4',
  'lexicon_unlocked',
  ...DEMONS.map(d => `boss_${d.key}_slain`),
  'boss_orobas_spared', 'boss_stolas_spared', 'boss_vassago_spared',
  ...Object.entries(CHOICES).flatMap(([cid, opts]) => opts.map(o => `choice_${cid}_${o}`)),
  ...ENDINGS.map(e => `ending_${e}`)
];

for (const adv of advIds) {
  writeJsonNoBom(path.join(ADV_DIR, `${adv}.json`), {
    criteria: {
      abyssal_trigger: {
        trigger: 'minecraft:impossible'
      }
    }
  });
}

// 3. Fallback lore-data (replaced automatically whenever design/lore-data/*.json exists)
const FALLBACK_DATA = {
  fragments: {
    version: 'fallback-1.0',
    fragments: [
      {
        id: 'frag_001',
        title: 'Biên Niên Tro Tàn I',
        author: 'Kinh Sư Đền Aureth',
        act: 1,
        location_hint: 'overworld_village',
        pages: [
          {
            text_vi: 'Ngày đầu tiên ngọn đèn cổ sáng lại, Thất Thần đã giáng lời thề bảo vệ nhân gian khỏi bảy mươi hai bóng ma dưới đáy sâu.',
            vaelith_line: 'ael-seth vael-khor'
          },
          {
            text_vi: 'Hãy tin ánh sáng. Đừng đếm những tiếng gõ dưới nền đá vào lúc nửa đêm.',
            true_translation_after_lexicon: 'Ghi chú thật: Lời thề không bảo vệ con người — nó khóa nhịp tim của họ vào bánh răng.'
          }
        ]
      },
      {
        id: 'frag_002',
        title: 'Sổ Tay Thợ Rèn Vô Danh',
        author: 'Thợ Rèn Lò Số 4',
        act: 1,
        location_hint: 'mineshaft',
        pages: [
          {
            text_vi: 'Đồng thau không tự quay. Thứ làm bánh răng nóng lên mỗi đêm không phải than đá, mà là tên của những người mới mất tích.',
            vaelith_line: 'veyra-khor ash-nai'
          }
        ]
      },
      {
        id: 'frag_003',
        title: 'Bức Thư Chưa Gửi',
        author: 'Sứ Giả Sereth',
        act: 2,
        location_hint: 'dungeon',
        pages: [
          {
            text_vi: 'Nếu người chơi hỏi vì sao dân làng không nhớ mặt cha mẹ mình, hãy đưa họ đọc lại bản Giao Ước.',
            vaelith_line: 'sereth-nai mir-oth'
          }
        ]
      },
      {
        id: 'frag_004',
        title: 'Hồ Sơ Vật Chứa Số 0',
        author: 'Malphas (Bị Xóa Tên)',
        act: 3,
        location_hint: 'ancient_city',
        pages: [
          {
            text_vi: 'Ngươi không phải người ngoài bước vào thế giới này. Ngươi là Vật Chứa Số 0 — bản sao thứ bảy được đánh thức khi Cỗ Máy thiếu nhiên liệu.',
            vaelith_line: 'vael-zero khor-thal',
            true_translation_after_lexicon: 'Thất Thần là Bảy Kiến Tạo Sư. Bảy Mươi Hai Ác Quỷ từng là những người từ chối ký tên.'
          }
        ]
      },
      {
        id: 'frag_005',
        title: 'Khúc Tụng Cuối Trước Bầu Trời',
        author: 'Orobas',
        act: 4,
        location_hint: 'end_city',
        pages: [
          {
            text_vi: 'Chìa khóa không nằm trong máu của ta. Nó nằm trong tên thật của chữ rune mà các ngươi gọi là Giao Ước.',
            vaelith_line: 'orobas-vael ael-mir'
          }
        ]
      }
    ]
  },
  whispers: {
    version: 'fallback-1.0',
    whispers: [
      { act: 1, min_dread: 0, vi: 'Có ai đó vừa gọi tên ngươi sau bức tường đá.', vaelith: "seth'nai vael-oth..." },
      { act: 1, min_dread: 20, vi: 'Ngọn đuốc vừa chớp tắt, nhưng không có gió.', vaelith: 'sol-mir... khor.' },
      { act: 2, min_dread: 30, vi: 'Ngươi có chắc dân làng kia vừa mỉm cười với ngươi không?', vaelith: 'mir-seth nai-oth.' },
      { act: 2, min_dread: 40, vi: 'Dưới lớp đất này từng có một ngôi làng giống hệt nơi ngươi ngủ.', vaelith: 'ash-vael, thal-ael.' },
      { act: 3, min_dread: 50, vi: 'Nhịp tim của ngươi đang trùng với tiếng bánh răng của Veyra.', vaelith: 'veyra-khor... vael-zero.' },
      { act: 4, min_dread: 60, vi: 'Cỗ Máy Thực Tại sắp hoàn tất chu kỳ. Đừng nhắm mắt.', vaelith: 'khor-thal seth-ael!' }
    ]
  },
  boss_lines: {
    version: 'fallback-1.0',
    bosses: Object.fromEntries(DEMONS.map(d => [d.key, {
      entity: d.entity,
      name: d.name,
      intro_vi: `${d.name} tỉnh giấc: "Ngươi mang dấu ấn của Giao Ước. Hãy thử bước qua ta!"`,
      intro_vaelith: `${d.key}-khor, vael-oth!`,
      taunt_vi: `${d.name} gầm vang: "Mỗi lời cầu nguyện của ngươi chỉ làm xiềng xích nặng thêm!"`,
      taunt_vaelith: 'khor-nai seth-mir.',
      death_vi: `${d.name} tan rã: "Ấn ký vỡ rồi... nhưng cỗ máy vẫn nhớ tên ngươi..."`,
      death_vaelith: 'sol-mir... vael.'
    }]))
  },
  npc_dialogue: {
    version: 'fallback-1.0',
    gods: {
      veyra: {
        greeting_early: 'Lò rèn không nhận lời cầu xin, chỉ nhận đồng thau và tro sạch.',
        greeting_lexicon: 'Ngươi đã thấy bản vẽ thật của Cỗ Máy? Vậy ngươi hiểu vì sao bánh răng cần linh hồn.',
        accept: 'Bánh răng khớp nhịp. Tro tàn của ngươi được ghi nhận.',
        reject: 'Tạp chất phản bội không xứng chạm vào đe của ta.'
      },
      malyth: {
        greeting_early: 'Ký ức là gánh nặng. Hãy để màn sương sculk giữ giùm ngươi.',
        greeting_lexicon: 'Ta xóa tên ngươi để ngươi không phát điên trong chu kỳ trước.',
        accept: 'Một giọt ký ức nữa trở về đúng ngăn khóa.',
        reject: 'Bóng tối quay lưng với kẻ tìm cách mở hòm cũ.'
      },
      sereth: {
        greeting_early: 'Mọi lời thề đều có giá. Hãy giữ người thân cận bên lò sưởi.',
        greeting_lexicon: 'Không có bản khế ước nào là công bằng. Nhưng nó là thứ duy nhất giữ thế giới khỏi sụp.',
        accept: 'Sáp đỏ đã đóng dấu. Giao ước thêm bền.',
        reject: 'Kẻ phá thề không có chỗ trước điện thờ.'
      },
      thalor: {
        greeting_early: 'Biển sâu câm lặng vì nó nuốt mọi lời nói dối.',
        greeting_lexicon: 'Dưới đáy đại dương, những bia đá cổ vẫn khắc tên thật của bảy chúng ta.',
        accept: 'Thủy triều rút xuống một tấc để nhường đường cho ngươi.',
        reject: 'Nước lạnh không dung thứ kẻ nông nổi.'
      },
      aureth: {
        greeting_early: 'Ánh sáng không thỏa hiệp với bóng tối. Hãy săn lùng bảy mươi hai con quỷ.',
        greeting_lexicon: 'Nếu ngươi biết sự thật mà vẫn chùn tay, ngươi cũng là nhiên liệu thôi.',
        accept: 'Ngọn lửa trắng bùng lên trên lưỡi kiếm của ngươi.',
        reject: 'Ánh mắt ô uế không thể nhìn thẳng mặt trời.'
      },
      nyxar: {
        greeting_early: 'Cái lạnh sẽ làm dịu cơn đau mà ngươi không dám nhớ.',
        greeting_lexicon: 'Dừng Cỗ Máy lại, tất cả chỉ còn băng tĩnh lặng. Đó mới là nhân từ.',
        accept: 'Tuyết phủ kín vết thương. Ngủ yên thêm chút nữa.',
        reject: 'Ngọn lửa giả tạo của ngươi làm băng nứt vỡ.'
      },
      kaelen: {
        greeting_early: 'Giấc mơ đêm qua có nói cho ngươi biết mình là ai chưa?',
        greeting_lexicon: 'Tuyệt vời! Con rối đã đọc được kịch bản. Giờ ngươi định diễn tiếp hay đốt sân khấu?',
        accept: 'Màn sương tím khẽ rung. Một bí mật vừa đổi chủ.',
        reject: 'Kẻ thiếu trí tưởng tượng chẳng đáng xem vở kịch này.'
      }
    }
  },
  monster_lines: {
    version: 'fallback-1.0',
    temperaments: {
      cowardly: ['Đừng lại gần... ta không muốn quay lại lò rèn!', 'Chạy đi... nó đang nhìn từ trên cao!'],
      vengeful: ['Ngươi cũng mang mùi của bảy kẻ đó!', 'Trả lại tên cho chúng ta!'],
      curious_stalker: ['...nhịp tim ngươi nghe quen lắm...', 'Đứng yên chút nữa đi, ta chỉ muốn nhìn mặt ngươi...'],
      mournful: ['Lạnh quá... ngôi làng trước kia đâu rồi?', 'Ta từng có một gia đình trước ngày Giao Ước...'],
      zealot: ['Vinh quang cho Ánh Sáng Mù!', 'Kẻ phản thề phải bị nghiền thành tro!'],
      hollow: ['...cỗ máy đói...', '...vael... khor...']
    }
  }
};

const DATA_FILES = ['fragments.json', 'whispers.json', 'boss_lines.json', 'npc_dialogue.json', 'monster_lines.json'];
const syncedStatus = [];

for (const fileName of DATA_FILES) {
  const srcPath = path.join(LORE_DATA_DIR, fileName);
  const dstPath = path.join(OUT_DATA_DIR, fileName);
  const loaded = readJsonIfExists(srcPath);
  if (loaded) {
    writeJsonNoBom(dstPath, loaded);
    syncedStatus.push(`${fileName}: synced from design/lore-data`);
  } else {
    const key = fileName.replace('.json', '');
    writeJsonNoBom(dstPath, FALLBACK_DATA[key]);
    syncedStatus.push(`${fileName}: generated fallback (awaiting lore-data)`);
  }
}

// 4. Generate Lang files: abyssal (vi_vn & en_us) + mod entity overrides
const abyssalVi = {
  // Items
  'item.abyssal.lore_tablet_fragment': 'Mảnh Bia Cổ Vaelith',
  'item.abyssal.covenant_codex': 'Kinh Thư Giao Ước',
  'item.abyssal.true_lexicon': 'Chân Tự Điển Vaelith',
  'item.abyssal.vessel_zero_tag': 'Thẻ Đồng "Vật Chứa Số 0"',
  'item.abyssal.ash_memory_scroll': 'Cuộn Tro Ký Ức',
  'item.abyssal.sculk_ward_key': 'Chìa Khóa Ấn Sculk',
  'item.abyssal.brass_resonance_key': 'Chìa Cộng Hưởng Đồng Thau',
  'item.abyssal.abyssal_seal_shard': 'Mảnh Ấn Vực Thẳm',
  'item.abyssal.unbinding_key': 'Chìa Khóa Giải Ấn',
  'item.abyssal.architect_signet': 'Ấn Tín Kiến Tạo Sư',
  'item.abyssal.ash_cog_offering': 'Bánh Răng Tro Tàn (Lễ Vật Veyra)',
  'item.abyssal.memory_vial': 'Lọ Nước Mắt Vọng Âm (Lễ Vật Malyth)',
  'item.abyssal.blood_seal_wax': 'Sáp Huyết Thệ (Lễ Vật Sereth)',
  'item.abyssal.abyssal_pearl_offering': 'Ngọc Thủy Triều Câm (Lễ Vật Thalor)',
  'item.abyssal.solar_cinder': 'Than Hồng Chói Lòa (Lễ Vật Aureth)',
  'item.abyssal.frost_marrow_offering': 'Tủy Băng Hư Vô (Lễ Vật Nyxar)',
  'item.abyssal.dream_incense': 'Hương Mộng Ảo (Lễ Vật Kaelen)',
  'item.abyssal.goetia_sigil_blank': 'Phiến Ấn Goetia Trống',
  'item.abyssal.sigil_of_bael': 'Ấn Triệu Hồi Bael',
  'item.abyssal.sigil_of_malphas': 'Ấn Triệu Hồi Malphas',
  'item.abyssal.sigil_of_stolas': 'Ấn Triệu Hồi Stolas',
  'item.abyssal.sigil_of_andras': 'Ấn Triệu Hồi Andras',
  'item.abyssal.sigil_of_orobas': 'Ấn Triệu Hồi Orobas',
  'item.abyssal.hearth_charm': 'Bùa Lò Sưởi Ấm',
  'item.abyssal.sculk_antidote': 'Thuốc Giải Độc Sculk',
  'item.abyssal.oath_ring': 'Nhẫn Giao Ước Vĩnh Cửu',
  'item.abyssal.lantern_oil_mute': 'Dầu Đèn Tĩnh Mịch',

  // Sound subtitles
  'subtitles.abyssal.whisper_act1': 'Tiếng thì thầm mờ nhạt sau lưng',
  'subtitles.abyssal.whisper_act2': 'Tiếng thì thầm rạn nứt',
  'subtitles.abyssal.whisper_act3': 'Âm vang Vaelith trầm đục',
  'subtitles.abyssal.whisper_act4': 'Hợp xướng rỗng và tiếng bánh răng',
  'subtitles.abyssal.dread_heartbeat': 'Nhịp tim hoảng loạn dồn dập',
  'subtitles.abyssal.dread_sting': 'Âm thanh rợn gáy',
  'subtitles.abyssal.vaelith_chant_short': 'Lời tụng Vaelith cổ',
  'subtitles.abyssal.shrine_accept': 'Điện thờ đáp lời',
  'subtitles.abyssal.shrine_reject': 'Điện thờ từ chối lễ vật',
  'subtitles.abyssal.covenant_seal': 'Dấu ấn Giao Ước đóng xuống',
  'subtitles.abyssal.engine_tick': 'Tiếng bánh răng Cỗ Máy Thực Tại',
  'subtitles.abyssal.engine_overload': 'Cỗ Máy Thực Tại quá tải',
  'subtitles.abyssal.boss_awaken_fire': 'Ác quỷ hỏa ngục thức tỉnh',
  'subtitles.abyssal.boss_awaken_void': 'Ác quỷ hư không thức tỉnh',
  'subtitles.abyssal.boss_awaken_tide': 'Ác quỷ biển sâu thức tỉnh',
  'subtitles.abyssal.boss_awaken_frost': 'Ác quỷ băng giá thức tỉnh',
  'subtitles.abyssal.lexicon_unlock': 'Chân tự điển Vaelith khai mở',
  'subtitles.abyssal.ending_requiem': 'Khúc cầu hồn Giao Ước vang lên',
  'subtitles.abyssal.ambient_footstep': 'Tiếng bước chân lén lút sau lưng',
  'subtitles.abyssal.ambient_breathing': 'Hơi thở lạnh sát sau gáy',
  'subtitles.abyssal.distant_bell': 'Tiếng chuông đồng vang vọng từ xa'
};

const abyssalEn = {
  'item.abyssal.lore_tablet_fragment': 'Vaelith Tablet Fragment',
  'item.abyssal.covenant_codex': 'Covenant Codex',
  'item.abyssal.true_lexicon': 'True Lexicon of Vaelith',
  'item.abyssal.vessel_zero_tag': 'Brass Tag "Vessel #0"',
  'item.abyssal.ash_memory_scroll': 'Ash Memory Scroll',
  'item.abyssal.sculk_ward_key': 'Sculk Ward Key',
  'item.abyssal.brass_resonance_key': 'Brass Resonance Key',
  'item.abyssal.abyssal_seal_shard': 'Abyssal Seal Shard',
  'item.abyssal.unbinding_key': 'Unbinding Key',
  'item.abyssal.architect_signet': 'Architect Signet',
  'item.abyssal.ash_cog_offering': 'Ash Cog Offering (Veyra)',
  'item.abyssal.memory_vial': 'Echo Memory Vial (Malyth)',
  'item.abyssal.blood_seal_wax': 'Blood Seal Wax (Sereth)',
  'item.abyssal.abyssal_pearl_offering': 'Silent Tide Pearl (Thalor)',
  'item.abyssal.solar_cinder': 'Blinding Solar Cinder (Aureth)',
  'item.abyssal.frost_marrow_offering': 'Void Frost Marrow (Nyxar)',
  'item.abyssal.dream_incense': 'Veiled Dream Incense (Kaelen)',
  'item.abyssal.goetia_sigil_blank': 'Blank Goetia Sigil Plate',
  'item.abyssal.sigil_of_bael': 'Sigil of Bael',
  'item.abyssal.sigil_of_malphas': 'Sigil of Malphas',
  'item.abyssal.sigil_of_stolas': 'Sigil of Stolas',
  'item.abyssal.sigil_of_andras': 'Sigil of Andras',
  'item.abyssal.sigil_of_orobas': 'Sigil of Orobas',
  'item.abyssal.hearth_charm': 'Hearth Charm',
  'item.abyssal.sculk_antidote': 'Sculk Antidote',
  'item.abyssal.oath_ring': 'Eternal Oath Ring',
  'item.abyssal.lantern_oil_mute': 'Muted Lantern Oil',

  'subtitles.abyssal.whisper_act1': 'Faint whisper behind you',
  'subtitles.abyssal.whisper_act2': 'Fractured whisper',
  'subtitles.abyssal.whisper_act3': 'Deep Vaelith resonance',
  'subtitles.abyssal.whisper_act4': 'Hollow choir and clockwork',
  'subtitles.abyssal.dread_heartbeat': 'Heavy racing heartbeat',
  'subtitles.abyssal.dread_sting': 'Chilling sting',
  'subtitles.abyssal.vaelith_chant_short': 'Vaelith ceremonial syllable',
  'subtitles.abyssal.shrine_accept': 'Shrine accepts offering',
  'subtitles.abyssal.shrine_reject': 'Shrine rejects offering',
  'subtitles.abyssal.covenant_seal': 'Covenant seal stamped',
  'subtitles.abyssal.engine_tick': 'Colossal brass gear ticks',
  'subtitles.abyssal.engine_overload': 'Reality Engine overloads',
  'subtitles.abyssal.boss_awaken_fire': 'Infernal demon awakens',
  'subtitles.abyssal.boss_awaken_void': 'Void demon awakens',
  'subtitles.abyssal.boss_awaken_tide': 'Abyssal tide demon awakens',
  'subtitles.abyssal.boss_awaken_frost': 'Frost demon awakens',
  'subtitles.abyssal.lexicon_unlock': 'True Lexicon unlocked',
  'subtitles.abyssal.ending_requiem': 'Abyssal Requiem tolls',
  'subtitles.abyssal.ambient_footstep': 'Eerie footsteps behind you',
  'subtitles.abyssal.ambient_breathing': 'Cold breathing behind your neck',
  'subtitles.abyssal.distant_bell': 'Distant brass bell tolls'
};

writeJsonNoBom(path.join(ASSETS_DIR, 'abyssal', 'lang', 'vi_vn.json'), abyssalVi);
writeJsonNoBom(path.join(ASSETS_DIR, 'abyssal', 'lang', 'en_us.json'), abyssalEn);

// Boss entity name overrides grouped by mod namespace
const modLangVi = {};
const modLangEn = {};
for (const d of DEMONS) {
  const [ns, entName] = d.entity.split(':');
  if (!modLangVi[ns]) modLangVi[ns] = {};
  if (!modLangEn[ns]) modLangEn[ns] = {};
  const key = `entity.${ns}.${entName}`;
  modLangVi[ns][key] = d.viTitle;
  modLangEn[ns][key] = d.enTitle;
}

for (const ns of Object.keys(modLangVi)) {
  writeJsonNoBom(path.join(ASSETS_DIR, ns, 'lang', 'vi_vn.json'), modLangVi[ns]);
  writeJsonNoBom(path.join(ASSETS_DIR, ns, 'lang', 'en_us.json'), modLangEn[ns]);
}

console.log(`Generated ${advIds.length} mirror advancements.`);
console.log(`Generated lang files for abyssal + ${Object.keys(modLangVi).length} entity namespaces.`);
console.log('Data sync:', syncedStatus.join(' | '));
