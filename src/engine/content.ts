import pairs from '../content/pairs.json';
import sums from '../content/sums.json';
import planets from '../content/planets.json';
import tiers from '../content/tiers.json';
import characters from '../content/characters.json';
import config from '../content/config.json';
import about from '../content/about.json';
import type { AboutContent, Content } from './types';

/** คลังเนื้อหาทั้งหมด — แก้ไฟล์ใน src/content/*.json ได้โดยไม่แตะโค้ด */
export const content = { pairs, sums, planets, tiers, characters, config } as unknown as Content;

/** เนื้อหาหน้า "เกี่ยวกับ NUMEN" (สาธารณะ) — แยกจาก engine (engine ไม่ใช้) */
export const aboutContent = about as unknown as AboutContent;
