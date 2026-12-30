import * as Blockly from 'blockly/core';
import * as En from 'blockly/msg/en';
import * as Vi from 'blockly/msg/vi';

export type BlocklyLang = 'vi' | 'en';

let lastAppliedLocale: BlocklyLang | null = null;

/**
 * Khởi tạo / chuyển đổi từ điển Blockly giữa Tiếng Việt và Tiếng Anh.
 * Luôn nạp nền tiếng Anh trước để đảm bảo không khóa nào bị undefined.
 */
export function ensureBlocklyLocale(lang: BlocklyLang = 'vi'): void {
  if (lastAppliedLocale === lang && Blockly.Msg.WORKSPACE_LABEL_MANY_STACKS) return;
  lastAppliedLocale = lang;

  // Nạp nền tiếng Anh trước để đảm bảo không thiếu khóa ARIA/thông báo nào
  Blockly.setLocale(En as unknown as Record<string, string>);
  if (lang === 'vi') {
    Blockly.setLocale(Vi as unknown as Record<string, string>);
  }

  // Chốt an toàn các nhãn ARIA bắt buộc của Blockly theo ngôn ngữ hiện tại
  if (lang === 'en') {
    Blockly.Msg.WORKSPACE_ROLEDESCRIPTION = 'Blockly workspace';
    Blockly.Msg.WORKSPACE_LABEL_1_STACK = '1 block stack';
    Blockly.Msg.WORKSPACE_LABEL_MANY_STACKS = '%1 block stacks';
  } else {
    if (!Blockly.Msg.WORKSPACE_ROLEDESCRIPTION) {
      Blockly.Msg.WORKSPACE_ROLEDESCRIPTION = 'Vùng lập trình khối';
    }
    if (!Blockly.Msg.WORKSPACE_LABEL_1_STACK) {
      Blockly.Msg.WORKSPACE_LABEL_1_STACK = '1 nhóm khối';
    }
    if (!Blockly.Msg.WORKSPACE_LABEL_MANY_STACKS) {
      Blockly.Msg.WORKSPACE_LABEL_MANY_STACKS = '%1 nhóm khối';
    }
  }
}
