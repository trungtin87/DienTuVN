import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPONENT_DEFS, PALETTE_GROUPS } from '../engine/componentMeta';
import { CIRCUIT_PRESETS } from '../engine/presets';
import { PRESET_TEXT_EN, getPresetDescription, getPresetName } from './presetTranslations';
import { getComponentWikiGuide } from './wikiGuides';
import { getArduinoToolboxConfig } from '../engine/arduinoBlockly';
import { getPlcToolboxConfig } from '../engine/plcBlockly';
import { ARDUINO_BLOCK_EN, PLC_BLOCK_EN, PLC_IO_LABEL_EN, localizeBlockDefinitions } from '../engine/blocklyI18n';
import {
  CATEGORY_TITLES_EN,
  COMPONENT_SHORT_NAMES_EN,
  UI_TEXT,
  getCategoryTitle,
  getComponentShortName,
  getUiText,
} from './translations';

test('i18n: bo tu dien vi va en co day du tat ca khoa giong nhau', () => {
  const sections = ['topBar', 'rightPanel', 'quickFinder', 'exportModal'] as const;
  for (const section of sections) {
    const viKeys = Object.keys(UI_TEXT.vi[section]).sort();
    const enKeys = Object.keys(UI_TEXT.en[section]).sort();
    assert.deepEqual(enKeys, viKeys, `Lệch khóa dịch ở mục ${section}`);
  }
});

test('i18n: getUiText tra ve vi mac dinh va en khi chuyen ngon ngu', () => {
  assert.equal(getUiText('vi').topBar.start, 'Bắt đầu');
  assert.equal(getUiText('en').topBar.start, 'Start');
  assert.equal(getUiText('vi').rightPanel.tabComponents, 'Linh kiện');
  assert.equal(getUiText('en').rightPanel.tabComponents, 'Parts');
});

test('i18n: tat ca danh muc trong PALETTE_GROUPS deu co ban dich tieng Anh', () => {
  for (const group of PALETTE_GROUPS) {
    const enTitle = CATEGORY_TITLES_EN[group.id];
    assert.ok(enTitle && enTitle.trim().length > 0, `Thiếu dịch danh mục: ${group.id}`);
    assert.equal(getCategoryTitle(group.id, group.title, 'vi'), group.title);
    assert.equal(getCategoryTitle(group.id, group.title, 'en'), enTitle);
  }
});

test('i18n: tat ca linh kien trong PALETTE_GROUPS deu co ten ngan tieng Anh hop le', () => {
  for (const group of PALETTE_GROUPS) {
    for (const type of group.items) {
      const def = COMPONENT_DEFS[type];
      assert.ok(def, `Thiếu COMPONENT_DEFS cho ${type}`);
      const enName = COMPONENT_SHORT_NAMES_EN[type];
      assert.ok(enName && enName.trim().length > 0, `Thiếu dịch tiếng Anh cho ${type}`);
      assert.equal(getComponentShortName(type, def.shortName, 'vi'), def.shortName);
      assert.equal(getComponentShortName(type, def.shortName, 'en'), enName);
    }
  }
});

test('i18n: tat ca mach mau CIRCUIT_PRESETS deu co ban dich tieng Anh', () => {
  for (const preset of CIRCUIT_PRESETS) {
    assert.ok(PRESET_TEXT_EN[preset.id]?.name, `Thiếu tên tiếng Anh cho preset ${preset.id}`);
    assert.ok(PRESET_TEXT_EN[preset.id]?.description, `Thiếu mô tả tiếng Anh cho preset ${preset.id}`);
    assert.equal(getPresetName(preset, 'vi'), preset.name);
    assert.equal(getPresetName(preset, 'en'), PRESET_TEXT_EN[preset.id].name);
    assert.equal(getPresetDescription(preset, 'en'), PRESET_TEXT_EN[preset.id].description);
  }
});

test('blockly i18n: danh muc toolbox Arduino va PLC chuyen hoan toan sang tieng Anh', () => {
  const vnAccentRe = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  const ardEn = getArduinoToolboxConfig('en');
  const ardCategories = ardEn.contents.filter((c) => c.kind === 'category');
  assert.ok(ardCategories.length >= 8);
  for (const cat of ardCategories) {
    assert.equal(vnAccentRe.test(cat.name), false, `Danh mục Arduino còn dấu tiếng Việt: ${cat.name}`);
  }
  const plcEn = getPlcToolboxConfig('en');
  const plcCategories = plcEn.contents.filter((c) => c.kind === 'category' && 'name' in c);
  assert.ok(plcCategories.length >= 4);
  for (const cat of plcCategories) {
    if ('name' in cat) {
      assert.equal(vnAccentRe.test(cat.name), false, `Danh mục PLC còn dấu tiếng Việt: ${cat.name}`);
    }
  }
});

test('blockly i18n: localizeBlockDefinitions dich nhan nhung giu nguyen gia tri noi bo', () => {
  const sampleArduino = [
    { type: 'mcu_on_start', message0: 'Khi bắt đầu (setup) %1 %2', tooltip: 'Khởi tạo' },
    { type: 'mcu_forever', message0: 'Lặp mãi mãi (loop) %1 %2', tooltip: 'Lặp' },
  ];
  const localizedArd = localizeBlockDefinitions(sampleArduino, 'en', ARDUINO_BLOCK_EN);
  assert.equal(localizedArd[0].message0, 'On start (setup) %1 %2');
  assert.equal(localizedArd[1].message0, 'Forever (loop) %1 %2');

  const samplePlc = [
    {
      type: 'plc_coil',
      message0: 'Cuộn dây %1',
      args0: [
        {
          type: 'field_dropdown',
          name: 'ADDR',
          options: [
            ['Ngõ ra Q0.0', '%QX0.0'],
            ['Ngõ ra Q0.1', '%QX0.1'],
          ],
        },
      ],
    },
  ];
  const localizedPlc = localizeBlockDefinitions(samplePlc, 'en', PLC_BLOCK_EN, PLC_IO_LABEL_EN);
  assert.equal(localizedPlc[0].message0, PLC_BLOCK_EN.plc_coil.message0);
  const args = localizedPlc[0].args0 as Array<{ options: string[][] }>;
  assert.equal(args[0].options[0][0], PLC_IO_LABEL_EN['%QX0.0']);
  assert.equal(args[0].options[0][1], '%QX0.0');
});

test('wiki: tat ca linh kien deu co cam nang chi tiet song ngu va 23 linh kien nang cao co bai viet rieng', () => {
  for (const def of Object.values(COMPONENT_DEFS)) {
    for (const lang of ['vi', 'en'] as const) {
      const guide = getComponentWikiGuide(def, lang);
      assert.ok(guide.analogy.trim().length > 10, `Thiếu ví dụ đời thường ${lang} cho ${def.type}`);
      assert.ok(guide.summary.trim().length > 5, `Thiếu mô tả ${lang} cho ${def.type}`);
      assert.ok(guide.howItWorks.trim().length > 10, `Thiếu nguyên lý ${lang} cho ${def.type}`);
      assert.ok(guide.wiringSteps.length >= 2, `Thiếu bước đấu nối ${lang} cho ${def.type}`);
      assert.ok(guide.commonMistakes.length >= 1, `Thiếu lưu ý lỗi hay gặp ${lang} cho ${def.type}`);
    }
  }

  const advancedKeys = [
    'ic_555',
    'opamp_lm358',
    'comparator_lm393',
    'driver_l298n',
    'ic_74hc595',
    'ic_cd4017',
    'ic_cd4511',
    'reg_78xx',
    'reg_3v3',
    'optocoupler',
    'mosfet_n',
    'mosfet_p',
    'scr',
    'triac',
    'bridge_rectifier',
    'ac_plug_1p',
    'ac_socket_1p',
    'ac_plug_3p',
    'ac_socket_3p',
    'usb_type_c',
    'rj45_jack',
    'pin_header',
    'terminal_block',
  ] as const;

  for (const key of advancedKeys) {
    const def = COMPONENT_DEFS[key];
    const vi = getComponentWikiGuide(def, 'vi');
    const en = getComponentWikiGuide(def, 'en');
    assert.ok(vi.summary !== def.function, `Wiki VI cho ${key} chưa dùng bài viết riêng chi tiết`);
    assert.ok(en.wiringSteps.length >= 2 && en.application.length > 10, `Wiki EN cho ${key} chưa đầy đủ`);
  }
});
