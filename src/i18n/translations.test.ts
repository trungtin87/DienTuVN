import assert from 'node:assert/strict';
import test from 'node:test';
import { COMPONENT_DEFS, PALETTE_GROUPS } from '../engine/componentMeta';
import { CIRCUIT_PRESETS } from '../engine/presets';
import { PRESET_TEXT_EN, getPresetDescription, getPresetName } from './presetTranslations';
import { getComponentWikiGuide } from './wikiGuides';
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

test('wiki: tat ca 124 linh kien deu co cam nang chi tiet song ngu cho nguoi moi', () => {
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
});
