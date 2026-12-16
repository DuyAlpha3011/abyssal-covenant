#!/usr/bin/env node
// Syncs R/design/lore-data/*.json (v2.0.0) into R/pack/kubejs/abyssal_data/*.json,
// emits CONTRACT v2 §18 structured placeholders for any lore-data still awaiting v2 rewrite,
// cleans obsolete v1.1 advancements, generates 44 v2 mirror advancements,
// and writes UTF-8 (no BOM) lang files for `abyssal` + 8 boss namespaces.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename); // .../pack/kubejs
const PACK_ROOT = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(PACK_ROOT, '..');
const LORE_DATA_DIR = path.join(REPO_ROOT, 'design', 'lore-data');
const MANIFESTS_DIR = path.join(REPO_ROOT, 'tools', 'structures', 'manifests');
const STRUCTURES_DIR = path.join(__dirname, 'data', 'abyssal', 'structures');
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

// 1. Canonical lists from CONTRACT v2.0.0
const DEMONS = [
  // Aureth (Trăng tròn)
  { key: 'phenex', entity: 'mowziesmobs:umvuthi', god: 'aureth', name: 'Phenex', viTitle: 'Phenex — Chim Mặt Trời Giả (Umvuthi)', enTitle: 'Phenex — False Sunbird (Umvuthi)' },
  { key: 'asmoday', entity: 'cataclysm:ancient_remnant', god: 'aureth', name: 'Asmoday', viTitle: 'Asmoday — Di Tích Sa Mạc Trắng (Ancient Remnant)', enTitle: 'Asmoday — White-Desert Remnant (Ancient Remnant)' },
  { key: 'orobas', entity: 'minecraft:ender_dragon', god: 'aureth', name: 'Orobas', viTitle: 'Orobas — Chứng Nhân Bầu Trời (Ender Dragon)', enTitle: 'Orobas — Sky Witness (Ender Dragon)' },
  // Thalor (Khuyết dần)
  { key: 'forneus', entity: 'cataclysm:the_leviathan', god: 'thalor', name: 'Forneus', viTitle: 'Forneus — Hải Thú Vực Sâu (The Leviathan)', enTitle: 'Forneus — Deep Leviathan (The Leviathan)' },
  { key: 'vepar', entity: 'aquamirae:captain_cornelia', god: 'thalor', name: 'Vepar', viTitle: 'Vepar — Thuyền Trưởng Cornelia', enTitle: 'Vepar — Captain Cornelia' },
  { key: 'sitri', entity: 'cataclysm:scylla', god: 'thalor', name: 'Sitri', viTitle: 'Sitri — Bão Tố Thủy Triều (Scylla)', enTitle: 'Sitri — Tide Storm (Scylla)' },
  // Veyra (Hạ huyền)
  { key: 'bael', entity: 'cataclysm:ignis', god: 'veyra', name: 'Bael', viTitle: 'Bael — Vua Lò Tro (Ignis)', enTitle: 'Bael — Ash-Forge King (Ignis)' },
  { key: 'belial', entity: 'cataclysm:netherite_monstrosity', god: 'veyra', name: 'Belial', viTitle: 'Belial — Quái Vật Lò Rèn (Netherite Monstrosity)', enTitle: 'Belial — Forge Monstrosity (Netherite Monstrosity)' },
  { key: 'malphas', entity: 'cataclysm:the_harbinger', god: 'veyra', name: 'Malphas', viTitle: 'Malphas — Sứ Giả Cơ Giới (The Harbinger)', enTitle: 'Malphas — Clockwork Harbinger (The Harbinger)' },
  // Nyxar (Trăng tàn)
  { key: 'vassago', entity: 'mowziesmobs:frostmaw', god: 'nyxar', name: 'Vassago', viTitle: 'Vassago — Hàm Băng Đói Khát (Frostmaw)', enTitle: 'Vassago — Hungering Frost (Frostmaw)' },
  { key: 'astaroth', entity: 'minecraft:wither', god: 'nyxar', name: 'Astaroth', viTitle: 'Astaroth — Tam Đầu Tro Lạnh (Wither)', enTitle: 'Astaroth — Cold-Ash Wither (Wither)' },
  { key: 'focalor', entity: 'alexscaves:hullbreaker', god: 'nyxar', name: 'Focalor', viTitle: 'Focalor — Kẻ Nghiền Thân Tàu (Hullbreaker)', enTitle: 'Focalor — Hullbreaker' },
  // Kaelen (Lưỡi liềm đầu)
  { key: 'stolas', entity: 'irons_spellbooks:dead_king', god: 'kaelen', name: 'Stolas', viTitle: 'Stolas — Kẻ Giữ Từ Điển Thật (Dead King)', enTitle: 'Stolas — Keeper of the True Lexicon (Dead King)' },
  { key: 'dantalion', entity: 'minecraft:elder_guardian', god: 'kaelen', name: 'Dantalion', viTitle: 'Dantalion — Nhãn Thần Ký Ức (Elder Guardian)', enTitle: 'Dantalion — Memory Gazer (Elder Guardian)' },
  { key: 'paimon', entity: 'cataclysm:ender_guardian', god: 'kaelen', name: 'Paimon', viTitle: 'Paimon — Kẻ Gác Cổng Hư Không (Ender Guardian)', enTitle: 'Paimon — Gatekeeper of the End (Ender Guardian)' },
  // Sereth (Thượng huyền)
  { key: 'amon', entity: 'cataclysm:maledictus', god: 'sereth', name: 'Amon', viTitle: 'Amon — Hiệp Sĩ Lời Thề (Maledictus)', enTitle: 'Amon — Oath-Bound Knight (Maledictus)' },
  { key: 'gremory', entity: 'born_in_chaos_v1:lord_pumpkinhead', god: 'sereth', name: 'Gremory', viTitle: 'Gremory — Chúa Tể Mùa Gặt (Lord Pumpkinhead)', enTitle: 'Gremory — Harvest Lord (Lord Pumpkinhead)' },
  { key: 'buer', entity: 'mowziesmobs:ferrous_wroughtnaut', god: 'sereth', name: 'Buer', viTitle: 'Buer — Lính Gác Nghìn Năm (Ferrous Wroughtnaut)', enTitle: 'Buer — Thousand-Year Guard (Ferrous Wroughtnaut)' },
  // Malyth (Gần tròn)
  { key: 'furcas', entity: 'minecraft:warden', god: 'malyth', name: 'Furcas', viTitle: 'Furcas — An Ninh Lõi Cỗ Máy (Warden)', enTitle: 'Furcas — Core Warden (Warden)' },
  { key: 'andras', entity: 'deeperdarker:stalker', god: 'malyth', name: 'Andras', viTitle: 'Andras — Ký Ức Bị Cắt (Stalker)', enTitle: 'Andras — Severed Memory (Stalker)' },
  { key: 'bifrons', entity: 'alexscaves:forsaken', god: 'malyth', name: 'Bifrons', viTitle: 'Bifrons — Kẻ Canh Hang Xương (Forsaken)', enTitle: 'Bifrons — Ossuary Keeper (Forsaken)' }
];

const SPIRITS = ['uun', 'sael', 'tiir', 'wyth', 'oru', 'lhen', 'vosk', 'imre', 'zhaal'];

const ENDINGS = [
  'mercy',
  'sea',
  'eighth_seat',
  'name',
  'six_strings',
  'hollow_symphony',
  'warden',
  'forty_one_days'
];

// 2. Clean obsolete v1.1 advancements & generate 44 v2 mirror advancements
const advIds = [
  'act_1', 'act_2', 'act_3', 'act_4',
  'lexicon_unlocked',
  'ledger_seen',
  ...SPIRITS.map(s => `spirit_${s}`),
  ...DEMONS.map(d => `boss_${d.key}_slain`),
  ...ENDINGS.map(e => `ending_${e}`)
];

const advSet = new Set(advIds.map(id => `${id}.json`));
if (fs.existsSync(ADV_DIR)) {
  for (const fname of fs.readdirSync(ADV_DIR)) {
    if (fname.endsWith('.json') && !advSet.has(fname)) {
      fs.unlinkSync(path.join(ADV_DIR, fname));
    }
  }
}

for (const adv of advIds) {
  writeJsonNoBom(path.join(ADV_DIR, `${adv}.json`), {
    criteria: {
      abyssal_trigger: {
        trigger: 'minecraft:impossible'
      }
    }
  });
}

// 3. CONTRACT v2 §18 structured placeholders (used ONLY when design/lore-data/<file> is missing or still v1.0)
const FALLBACK_V2 = {
  fragments: {
    version: '2.0.0-placeholder',
    fragments: [
      {
        id: 'old_almanac',
        title: 'Lịch Nông Cũ',
        author: 'Sổ Gieo Hạt Vô Danh',
        true_author: 'Người Nhà Trăng Cũ',
        act: 1,
        location_hint: 'village',
        pages: [
          {
            text_vi: 'Một tháng trăng dài bảy mươi hai đêm: tám pha, mỗi pha chín đêm. Gieo hạt ở đêm đầu pha lưỡi liềm, gặt ở đêm cuối thượng huyền.',
            vaelith: 'ael-mir seth-khor',
            vaelith_surface_gloss: 'Bình minh giữ nhịp mùa màng',
            vaelith_true_meaning: 'Ael thức suốt bảy mươi hai đêm. Mặt trăng ngoài kia đổi pha mỗi đêm — cỗ máy đang quay bầu trời nhanh gấp chín lần.'
          }
        ]
      },
      {
        id: 'frag_001',
        title: 'Khải Huyền Ánh Sáng I',
        author: 'Cha Sở Hollis',
        true_author: 'Giáo Hội Aureth',
        act: 1,
        location_hint: 'village_church',
        pages: [
          {
            text_vi: 'Thất Thần đã thắp mặt trời để cứu nhân gian khỏi mùa đông vĩnh cửu. Bảy mươi hai ác quỷ bị khóa trong lồng; kẻ từ mộ lên có bổn phận dọn sạch chúng.',
            vaelith: 'aureth-sol ael-reth',
            vaelith_surface_gloss: 'Aureth ban bình minh bất diệt',
            vaelith_true_meaning: 'Ael-reth: kẻ khoác ánh sáng của Ael. Mặt trời kia không phải mặt trời thật.'
          }
        ]
      },
      {
        id: 'frag_002',
        title: 'Sổ Gác Giếng Làng',
        author: 'Thợ Đào Giếng',
        true_author: 'Dân Làng Chu Kỳ 7',
        act: 1,
        location_hint: 'village_well',
        pages: [
          {
            text_vi: 'Đào xuống bảy thước thì chạm thành giếng đá cũ hơn. Dưới nữa lại có thêm một miệng giếng nữa. Ta chỉ dám đào tới lớp thứ ba rồi lấp lại.',
            vaelith: 'veyra-khor ash-nai',
            vaelith_surface_gloss: 'Nền đá của Veyra vững bền',
            vaelith_true_meaning: 'Mỗi chu kỳ, sân khấu làng được dựng đè lên xương của chu kỳ trước.'
          }
        ]
      },
      {
        id: 'frag_003',
        title: 'Ghi Chép Lò Rèn Đồng',
        author: 'Wren',
        true_author: 'Wren',
        act: 2,
        location_hint: 'wren_workshop',
        pages: [
          {
            text_vi: 'Cỗ máy dưới lòng đất lúc nào cũng lệch một nhịp. Đồng thau đúc từ cùng lò với trục quay sẽ tự rung hướng về lõi.',
            vaelith: 'veyra-khor oth-mir',
            vaelith_surface_gloss: 'Bánh răng tuân lệnh lò rèn',
            vaelith_true_meaning: 'Trục thứ tám đang trống; cỗ máy nóng dần và rò rỉ sculk.'
          }
        ]
      },
      {
        id: 'frag_004',
        title: 'Hồ Sơ Thẻ Vòng Rỗng',
        author: 'Thư Lại Giáo Hội',
        true_author: 'Kaelen (ẩn danh)',
        act: 3,
        location_hint: 'ancient_city',
        pages: [
          {
            text_vi: 'Giáo Hội gọi tấm thẻ đồng là "Vật Chứa Số 0". Thực ra đó là hình vòng tròn rỗng — ký hiệu của Đêm Trăng Non.',
            vaelith: 'vael-oth na-ael',
            vaelith_surface_gloss: 'Vật chứa vô danh chờ lệnh',
            vaelith_true_meaning: 'Mảnh thứ tám của Ael nằm trong ngươi. Chỉ Trăng Non mới nuốt được bảy pha còn lại.'
          }
        ]
      },
      {
        id: 'frag_005',
        title: 'Bản Tính Hao Hụt Của Malphas',
        author: 'Malphas',
        true_author: 'Malphas (Tinh Linh trụ cuối của Veyra)',
        act: 3,
        location_hint: 'nether',
        pages: [
          {
            text_vi: 'Mỗi thế kỷ cỗ máy mất mười bốn phần trăm hiệu suất. Chu kỳ tám là lượt của Malyth; sau bà là vòng hai của Aureth, và thế giới không chịu nổi vòng hai.',
            vaelith: 'khor-thal seth-ael',
            vaelith_surface_gloss: 'Lò rèn đòi thêm nhiên liệu',
            vaelith_true_meaning: 'Phá lõi cần đủ chín Tinh Linh Trăng Non và bảy pha tối cùng lúc.'
          }
        ]
      }
    ]
  },
  whispers: {
    version: '2.0.0-placeholder',
    whispers: [
      { act: 1, min_dread: 0, min_tier: 0, vaelith: "seth'nai vael-oth", text_vi: '{name_cut}... cổ họng ngươi bị khóa rồi phải không?' },
      { act: 1, min_dread: 15, min_tier: 1, vaelith: 'ael-mir na-khor', text_vi: 'Bảy mươi hai cái tên đang nghe tiếng bước chân ngươi, {name_cut}.' },
      { act: 2, min_dread: 25, min_tier: 2, vaelith: 'veyra-khor oth-nai', text_vi: 'Nhìn lên trăng đi, {name_cut}. Bánh răng đang quay nhanh gấp chín lần.' },
      { act: 2, min_dread: 35, min_tier: 2, vaelith: 'malyth-vael na-mir', text_vi: 'Bảy lần chuông, bảy lần đổi tên. Đây là lần thứ tám.' },
      { act: 3, min_dread: 40, min_tier: 4, vaelith: 'khor-thal seth-ael', text_vi: 'Họ chặt nàng làm tám mảnh để thắp một mặt trời giả.' },
      { act: 3, min_dread: 50, min_tier: 6, vaelith: 'vael-ael zhaal-oth', text_vi: 'Đừng trả lõi về đền nữa, {name_cut}. Chúng ta muốn được gọi đúng tên.' },
      { act: 4, min_dread: 50, min_tier: 6, vaelith: 'zhaal-ael na-sol', text_vi: 'Đêm Trăng Non đang tới. Tắt mặt trời giả đi, {name_cut}.' }
    ]
  },
  boss_lines: {
    version: '2.0.0-placeholder',
    bosses: Object.fromEntries(DEMONS.map(d => [d.key, {
      entity: d.entity,
      god: d.god,
      name: d.name,
      intro: { text_vi: `${d.name}: "Lại là bàn tay của người vẽ lồng. Ngươi tới thay pin cho ${d.god} sao?"`, vaelith: `${d.key}-khor vael-oth` },
      taunt: { text_vi: `${d.name}: "Đập vỡ thân xác này thì lõi ta lại bay về đền thôi!"`, vaelith: 'khor-nai seth-mir' },
      plea: { text_vi: `${d.name}: "Ngươi mang giọng của Lhen rồi... xin đừng trả ta về đền nữa. Giữ ta lại trong bóng tối của ngươi đi."`, vaelith: 'lhen-vael na-khor' },
      death: { text_vi: `${d.name}: "Lồng nứt rồi... ngươi sẽ giữ ta, hay trả ta lại cho chúng?"`, vaelith: 'sol-mir vael' },
      core_taken: { text_vi: `Lõi của ${d.name} tan vào bóng tối trong ngực ngươi. Một tiếng thở phào vang khẽ.`, vaelith: 'vael-oth mir' },
      core_returned: { text_vi: `Lõi của ${d.name} bay chậm về phía đền thờ ${d.god}, để lại vệt sáng lạnh ngắt.`, vaelith: 'khor-seth oth' }
    }]))
  },
  npc_dialogue: {
    version: '2.0.0-placeholder',
    hollis: {
      act1_intro: 'Ta là Cha Sở Hollis. Kẻ từ mộ lên phải chứng tỏ mình thuộc về Ánh Sáng: hãy hạ ba con ác quỷ ngoài kia.',
      act2_sendoff: 'Ngươi đã hoàn thành ba cuộc thánh chiến đầu. Hãy ra khỏi làng: biển của Oda và vùng tuyết của Ines đang có vết nứt.',
      lexicon_confess: '...Ngươi đọc được chữ gốc rồi. Đúng, ta biết về mùa thu hoạch mỗi chu kỳ. Ta từng nộp cả con gái mình. Đó là thuế để loài người sống thêm vài thế kỷ!',
      exile: 'Kẻ mang chín bóng tối! Đóng hết cửa lại! Làng này không chứa quỷ!'
    },
    gods: {
      aureth: {
        greeting: 'Ánh sáng của ta giữ cho bầu trời khỏi đóng băng. Hãy làm tròn bổn phận bảo trì.',
        accept: 'Lễ vật trong sạch. Ánh sáng giả lại sáng thêm một đêm.',
        reject: 'Bóng tối trong ngươi quá dày. Điện thờ Aureth từ chối ngươi.',
        dark: 'Điện thờ Aureth lạnh ngắt. Mặt trời giả trên cao mờ xám.'
      },
      thalor: {
        greeting: 'Biển sâu giữ mọi con tàu và mọi lời hứa. Đừng đi quá xa bờ.',
        accept: 'Thủy triều lặng lại. Lễ vật của ngươi đã chìm xuống đáy.',
        reject: 'Nước biển sôi lạnh. Thalor không nhận lễ từ kẻ mang quá nhiều Tinh Linh.',
        dark: 'Điện thờ Thalor câm bặt. Ngoài khơi không còn một cơn bão nào.'
      },
      veyra: {
        greeting: 'Bánh răng cần dầu và tro sạch. Nếu dịch bệnh lan tới làng, lấy Dụng Cụ Rút Lõi trên bệ này.',
        accept: 'Bánh răng khớp nhịp. Tro tàn của ngươi được ghi nhận.',
        reject: 'Lò rèn từ chối ngươi. Tay ngươi đang làm lệch trục quay.',
        dark: 'Điện thờ Veyra nguội lạnh. Tiếng bánh răng dưới lòng đất đã im bặt.'
      },
      nyxar: {
        greeting: 'Cái lạnh là nhân từ duy nhất còn sót lại. Đừng cố chống lại kết thúc.',
        accept: 'Tuyết nhận lấy lễ vật. Đêm nay ngươi được yên ổn thêm một chút.',
        reject: 'Băng giá nứt rạn trước bước chân ngươi. Nyxar quay mặt đi.',
        dark: 'Điện thờ Nyxar tắt lịm. Tuyết không còn rơi quanh đây nữa.'
      },
      kaelen: {
        greeting: 'Đừng tin những gì họ dịch cho ngươi. Tìm Stolas, lấy Từ Điển Thật.',
        accept: 'Màn sương tím khẽ rung. Kaelen giữ giùm ngươi một giấc mơ.',
        reject: 'Ngươi đã thức quá sâu rồi. Đền không còn ru được ngươi nữa.',
        dark: 'Điện thờ Kaelen trống không. Không còn giấc mơ, không còn tiếng thì thầm.'
      },
      sereth: {
        greeting: 'Mọi bữa cơm và mái nhà đều có khế ước. Hãy nhớ ai đang đợi ngươi trong làng.',
        accept: 'Sáp đỏ đóng dấu. Giao ước lại thêm một ngày.',
        reject: 'Kẻ mang mùi quỷ không được chạm vào bệ thờ huyết thệ.',
        dark: 'Điện thờ Sereth tắt ánh đèn. Sáp đỏ nứt vỡ thành bụi.'
      },
      malyth: {
        greeting: 'Ký ức là lưỡi dao. Hãy để ta giữ giùm ngươi trong bóng tối lặng.',
        accept: 'Một giọt ký ức nữa quay về ngăn khóa của Malyth.',
        reject: 'Ngươi sắp nhớ ra rồi. Đền Malyth không nhận lễ từ ngươi nữa.',
        dark: 'Điện thờ Malyth vỡ vụn. Khóa giọng không còn tồn tại.'
      }
    }
  }
};

// Sync 7 lore-data files: accept v2.x files directly (plus monster_lines.json which is kept per CONTRACT §18)
const DATA_FILES = [
  'fragments.json',
  'whispers.json',
  'boss_lines.json',
  'vessel_dialogue.json',
  'ledger.json',
  'npc_dialogue.json',
  'monster_lines.json'
];

const syncedStatus = [];
for (const fileName of DATA_FILES) {
  const srcPath = path.join(LORE_DATA_DIR, fileName);
  const dstPath = path.join(OUT_DATA_DIR, fileName);
  const loaded = readJsonIfExists(srcPath);
  const isKeptV1 = fileName === 'monster_lines.json';
  const isV2 = loaded && typeof loaded.version === 'string' && loaded.version.startsWith('2.');

  if (loaded && (isV2 || isKeptV1)) {
    writeJsonNoBom(dstPath, loaded);
    syncedStatus.push(`${fileName}: synced (${loaded.version})`);
  } else {
    const key = fileName.replace('.json', '');
    if (FALLBACK_V2[key]) {
      writeJsonNoBom(dstPath, FALLBACK_V2[key]);
      syncedStatus.push(`${fileName}: v2 placeholder (design/lore-data is ${loaded ? loaded.version : 'missing'})`);
    } else if (loaded) {
      writeJsonNoBom(dstPath, loaded);
      syncedStatus.push(`${fileName}: synced fallback`);
    }
  }
}

// 3b. Merge tools/structures/manifests/*.json into abyssal_data/structure_manifests.json
const mergedManifests = { version: '2.0.0', templates: {} };
if (fs.existsSync(MANIFESTS_DIR)) {
  for (const fname of fs.readdirSync(MANIFESTS_DIR)) {
    if (!fname.endsWith('.json')) continue;
    const m = readJsonIfExists(path.join(MANIFESTS_DIR, fname));
    if (!m) continue;
    const baseName = fname.replace(/\.json$/, '');
    const tName = m.structure_id || m.name || m.template || baseName;
    const cleanId = String(tName).replace(/^abyssal:/, '');
    const hasNbt = fs.existsSync(path.join(STRUCTURES_DIR, `${cleanId}.nbt`));
    mergedManifests.templates[cleanId] = { ...m, name: cleanId, has_nbt: hasNbt };
  }
}
writeJsonNoBom(path.join(OUT_DATA_DIR, 'structure_manifests.json'), mergedManifests);
syncedStatus.push(`structure_manifests.json: ${Object.keys(mergedManifests.templates).length} templates`);

// 4. Generate Lang files: abyssal (vi_vn & en_us) + 8 boss namespaces
const abyssalVi = {
  // 23 Items (CONTRACT v2 §12.1 & §12.3)
  'item.abyssal.lore_tablet_fragment': 'Mảnh Bia Cổ Vaelith',
  'item.abyssal.covenant_codex': 'Kinh Thư Giáo Hội',
  'item.abyssal.true_lexicon': 'Từ Điển Thật Vaelith',
  'item.abyssal.vessel_zero_tag': 'Thẻ Đồng Khắc Vòng Rỗng',
  'item.abyssal.ash_cog_offering': 'Bánh Răng Tro Tàn (Lễ Vật Veyra)',
  'item.abyssal.memory_vial': 'Lọ Ký Ức (Lễ Vật Malyth)',
  'item.abyssal.blood_seal_wax': 'Sáp Huyết Thệ (Lễ Vật Sereth)',
  'item.abyssal.abyssal_pearl_offering': 'Ngọc Thủy Triều Câm (Lễ Vật Thalor)',
  'item.abyssal.solar_cinder': 'Than Hồng Chói Lòa (Lễ Vật Aureth)',
  'item.abyssal.frost_marrow_offering': 'Tủy Băng Hư Vô (Lễ Vật Nyxar)',
  'item.abyssal.dream_incense': 'Hương Mộng Ảo (Lễ Vật Kaelen)',
  'item.abyssal.hearth_charm': 'Bùa Lò Sưởi Ấm',
  'item.abyssal.sculk_antidote': 'Thuốc Giải Rỗng Tim',
  'item.abyssal.lantern_oil_mute': 'Dầu Đèn Tĩnh Mịch',
  'item.abyssal.cycle5_note': 'Ghi Chú Chu Kỳ 5',
  'item.abyssal.old_almanac': 'Lịch Nông Cũ',
  'item.abyssal.brass_compass_blueprint': 'Bản Vẽ La Bàn Đồng',
  'item.abyssal.brass_compass': 'La Bàn Đồng',
  'item.abyssal.ines_mercy_cup': 'Chén Thuốc Của Ines',
  'item.abyssal.ines_frost_needle': 'Kim Băng',
  'item.abyssal.core_extractor': 'Dụng Cụ Rút Lõi',
  'item.abyssal.sky_memory': 'Ký Ức Bầu Trời',
  'item.abyssal.boss_core': 'Lõi Tinh Linh',

  // 22 Blocks (CONTRACT v2 §12.4)
  'block.abyssal.coffin_full': 'Quan Tài Trăng Tròn',
  'block.abyssal.coffin_waning_gibbous': 'Quan Tài Trăng Khuyết Dần',
  'block.abyssal.coffin_third_quarter': 'Quan Tài Trăng Hạ Huyền',
  'block.abyssal.coffin_waning_crescent': 'Quan Tài Trăng Tàn',
  'block.abyssal.coffin_waxing_crescent': 'Quan Tài Trăng Lưỡi Liềm Đầu',
  'block.abyssal.coffin_first_quarter': 'Quan Tài Trăng Thượng Huyền',
  'block.abyssal.coffin_waxing_gibbous': 'Quan Tài Trăng Gần Tròn',
  'block.abyssal.coffin_new': 'Quan Tài Vòng Tròn Rỗng',
  'block.abyssal.tally_wall': 'Tường Khắc Vạch Chu Kỳ',
  'block.abyssal.seal_door': 'Cửa Ấn Hầm Mộ',
  'block.abyssal.seal_aureth': 'Ấn Niêm Phong Aureth',
  'block.abyssal.seal_thalor': 'Ấn Niêm Phong Thalor',
  'block.abyssal.seal_veyra': 'Ấn Niêm Phong Veyra',
  'block.abyssal.seal_nyxar': 'Ấn Niêm Phong Nyxar',
  'block.abyssal.seal_kaelen': 'Ấn Niêm Phong Kaelen',
  'block.abyssal.seal_sereth': 'Ấn Niêm Phong Sereth',
  'block.abyssal.heart_lever': 'Cần Gạt Tim',
  'block.abyssal.ledger_table': 'Bàn Đá Sổ Chu Kỳ',
  'block.abyssal.eighth_axle': 'Ổ Trục Thứ Tám',
  'block.abyssal.machine_core': 'Lõi Cỗ Máy Vael-Khor',
  'block.abyssal.memory_vial_chest': 'Rương Lọ Ký Ức Của Elin',
  'block.abyssal.relic_chest': 'Rương Di Vật Chu Kỳ Trước',

  // 30 Sound subtitles (CONTRACT v2 §12.6)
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
  'subtitles.abyssal.engine_tick': 'Tiếng bánh răng Cỗ Máy dưới lòng đất',
  'subtitles.abyssal.engine_overload': 'Cỗ Máy Vael-Khor quá tải',
  'subtitles.abyssal.boss_awaken_fire': 'Tinh Linh lồng lửa thức tỉnh',
  'subtitles.abyssal.boss_awaken_void': 'Tinh Linh hư không thức tỉnh',
  'subtitles.abyssal.boss_awaken_tide': 'Tinh Linh biển sâu thức tỉnh',
  'subtitles.abyssal.boss_awaken_frost': 'Tinh Linh băng giá thức tỉnh',
  'subtitles.abyssal.lexicon_unlock': 'Từ Điển Thật Vaelith khai mở',
  'subtitles.abyssal.ending_requiem': 'Khúc cầu hồn khép chu kỳ vang lên',
  'subtitles.abyssal.ambient_footstep': 'Tiếng bước chân lén lút sau lưng',
  'subtitles.abyssal.ambient_breathing': 'Hơi thở lạnh sát sau gáy',
  'subtitles.abyssal.distant_bell': 'Tiếng chuông đồng vang vọng từ xa',
  'subtitles.abyssal.bell_opening': 'Tám tiếng chuông mở đầu chu kỳ',
  'subtitles.abyssal.bell_self_toll': 'Chuông làng tự điểm',
  'subtitles.abyssal.bell_heat_toll': 'Chuông báo Nhiệt Cỗ Máy lúc bình minh',
  'subtitles.abyssal.bell_reset': 'Tám tiếng chuông khép lại chu kỳ',
  'subtitles.abyssal.string_snap': 'Một sợi chỉ đứt phựt',
  'subtitles.abyssal.seal_crack': 'Một ấn niêm phong nứt vỡ',
  'subtitles.abyssal.spirit_wake': 'Tinh Linh Đêm Trăng Non thức giấc',
  'subtitles.abyssal.memory_flood': 'Rương lọ ký ức vỡ tan',
  'subtitles.abyssal.true_moon_rise': 'Vầng trăng thật mọc lên',
  'subtitles.abyssal.mimic_creak': 'Nắp rương khẽ cọt kẹt trong bóng tối',
  'subtitles.abyssal.mimic_ambush': 'Hàm rương quái giả bật mở tấn công'
};

const abyssalEn = {
  // 23 Items
  'item.abyssal.lore_tablet_fragment': 'Vaelith Tablet Fragment',
  'item.abyssal.covenant_codex': 'Covenant Codex',
  'item.abyssal.true_lexicon': 'True Lexicon of Vaelith',
  'item.abyssal.vessel_zero_tag': 'Hollow-Circle Brass Tag',
  'item.abyssal.ash_cog_offering': 'Ash Cog Offering (Veyra)',
  'item.abyssal.memory_vial': 'Memory Vial (Malyth)',
  'item.abyssal.blood_seal_wax': 'Blood Seal Wax (Sereth)',
  'item.abyssal.abyssal_pearl_offering': 'Silent Tide Pearl (Thalor)',
  'item.abyssal.solar_cinder': 'Blinding Solar Cinder (Aureth)',
  'item.abyssal.frost_marrow_offering': 'Void Frost Marrow (Nyxar)',
  'item.abyssal.dream_incense': 'Veiled Dream Incense (Kaelen)',
  'item.abyssal.hearth_charm': 'Hearth Charm',
  'item.abyssal.sculk_antidote': 'Hollow-Heart Antidote',
  'item.abyssal.lantern_oil_mute': 'Muted Lantern Oil',
  'item.abyssal.cycle5_note': 'Cycle 5 Note',
  'item.abyssal.old_almanac': 'Old Farmers Almanac',
  'item.abyssal.brass_compass_blueprint': 'Brass Compass Blueprint',
  'item.abyssal.brass_compass': 'Brass Compass',
  'item.abyssal.ines_mercy_cup': "Ines's Mercy Cup",
  'item.abyssal.ines_frost_needle': 'Frost Needle',
  'item.abyssal.core_extractor': 'Core Extractor',
  'item.abyssal.sky_memory': 'Sky Memory',
  'item.abyssal.boss_core': 'Spirit Core',

  // 22 Blocks
  'block.abyssal.coffin_full': 'Full Moon Coffin',
  'block.abyssal.coffin_waning_gibbous': 'Waning Gibbous Coffin',
  'block.abyssal.coffin_third_quarter': 'Third Quarter Coffin',
  'block.abyssal.coffin_waning_crescent': 'Waning Crescent Coffin',
  'block.abyssal.coffin_waxing_crescent': 'Waxing Crescent Coffin',
  'block.abyssal.coffin_first_quarter': 'First Quarter Coffin',
  'block.abyssal.coffin_waxing_gibbous': 'Waxing Gibbous Coffin',
  'block.abyssal.coffin_new': 'Hollow Circle Coffin',
  'block.abyssal.tally_wall': 'Cycle Tally Wall',
  'block.abyssal.seal_door': 'Crypt Seal Door',
  'block.abyssal.seal_aureth': 'Seal of Aureth',
  'block.abyssal.seal_thalor': 'Seal of Thalor',
  'block.abyssal.seal_veyra': 'Seal of Veyra',
  'block.abyssal.seal_nyxar': 'Seal of Nyxar',
  'block.abyssal.seal_kaelen': 'Seal of Kaelen',
  'block.abyssal.seal_sereth': 'Seal of Sereth',
  'block.abyssal.heart_lever': 'Heart Lever',
  'block.abyssal.ledger_table': 'Cycle Ledger Table',
  'block.abyssal.eighth_axle': 'Eighth Axle',
  'block.abyssal.machine_core': 'Vael-Khor Machine Core',
  'block.abyssal.memory_vial_chest': "Elin's Memory Vial Chest",
  'block.abyssal.relic_chest': 'Previous Cycle Relic Chest',

  // 30 Sound subtitles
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
  'subtitles.abyssal.engine_overload': 'Vael-Khor engine overloads',
  'subtitles.abyssal.boss_awaken_fire': 'Infernal spirit awakens',
  'subtitles.abyssal.boss_awaken_void': 'Void spirit awakens',
  'subtitles.abyssal.boss_awaken_tide': 'Abyssal tide spirit awakens',
  'subtitles.abyssal.boss_awaken_frost': 'Frost spirit awakens',
  'subtitles.abyssal.lexicon_unlock': 'True Lexicon unlocked',
  'subtitles.abyssal.ending_requiem': 'Cycle Requiem tolls',
  'subtitles.abyssal.ambient_footstep': 'Eerie footsteps behind you',
  'subtitles.abyssal.ambient_breathing': 'Cold breathing behind your neck',
  'subtitles.abyssal.distant_bell': 'Distant brass bell tolls',
  'subtitles.abyssal.bell_opening': 'Eight opening cycle bells toll',
  'subtitles.abyssal.bell_self_toll': 'Village bell tolls by itself',
  'subtitles.abyssal.bell_heat_toll': 'Dawn heat warning bell tolls',
  'subtitles.abyssal.bell_reset': 'Eight closing cycle bells toll',
  'subtitles.abyssal.string_snap': 'A pale thread snaps',
  'subtitles.abyssal.seal_crack': 'A crypt seal cracks open',
  'subtitles.abyssal.spirit_wake': 'A New Moon Spirit awakens',
  'subtitles.abyssal.memory_flood': 'Memory vials shatter and flood back',
  'subtitles.abyssal.true_moon_rise': 'The True Moon rises',
  'subtitles.abyssal.mimic_creak': 'Wooden chest lid creaks eerily',
  'subtitles.abyssal.mimic_ambush': 'Mimic chest snaps open in ambush'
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

console.log(`Generated ${advIds.length} CONTRACT v2 mirror advancements (cleaned stale v1.1 advancements).`);
console.log(`Generated lang files: 23 items + 22 blocks + 32 sounds + ${Object.keys(modLangVi).length} boss namespaces.`);
console.log('Data sync:', syncedStatus.join(' | '));
