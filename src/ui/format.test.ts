import { describe, expect, it } from 'vitest';
import { formatPhoneInput, levelColor, pairColor } from './format';

describe('formatPhoneInput', () => {
  it('จัดรูปแบบทีละหลัก', () => {
    expect(formatPhoneInput('')).toBe('');
    expect(formatPhoneInput('08')).toBe('08');
    expect(formatPhoneInput('0805')).toBe('080-5');
    expect(formatPhoneInput('0805654')).toBe('080-565-4');
    expect(formatPhoneInput('0805654594')).toBe('080-565-4594');
  });
  it('รับขีด/ช่องว่างที่พิมพ์เองและจัดใหม่', () => {
    expect(formatPhoneInput('080 565 4594')).toBe('080-565-4594');
    expect(formatPhoneInput('080-565-4594')).toBe('080-565-4594');
  });
  it('ตัดเกิน 10 หลัก', () => {
    expect(formatPhoneInput('080565459477')).toBe('080-565-4594');
  });
  it('ไม่แปลงเงียบๆ เมื่อมีตัวอักษรอื่น ปล่อยให้ตัวตรวจแจ้ง error', () => {
    expect(formatPhoneInput('+66812345678')).toBe('+66812345678');
    expect(formatPhoneInput('08abc')).toBe('08abc');
  });
});

describe('สี', () => {
  it('ระดับ 1–5 และขั้วคู่', () => {
    expect(levelColor(1)).toContain('rank-e');
    expect(levelColor(5)).toContain('rank-s');
    expect(pairColor(2)).toContain('good');
    expect(pairColor(0)).toContain('mid');
    expect(pairColor(-1)).toContain('bad');
  });
});
