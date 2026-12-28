import * as Blockly from 'blockly/core';
import * as En from 'blockly/msg/en';
import * as Vi from 'blockly/msg/vi';

let localeInitialized = false;

/**
 * Khởi tạo từ điển tiếng Việt (có dự phòng tiếng Anh) đúng một lần trước mọi lệnh Blockly.inject().
 * Tránh lỗi `Cannot read properties of undefined (reading 'replace')` khi mở thẳng tab PLC trước tab Khối.
 */
export function ensureBlocklyLocale(): void {
  if (localeInitialized && Blockly.Msg.WORKSPACE_LABEL_MANY_STACKS) return;
  localeInitialized = true;

  // Nạp nền tiếng Anh trước để đảm bảo không khóa nào bị undefined ở bản Blockly mới
  Blockly.setLocale(En as unknown as Record<string, string>);
  Blockly.setLocale(Vi as unknown as Record<string, string>);

  // Chốt an toàn các nhãn ARIA bắt buộc của Blockly khi khởi tạo workspace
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
