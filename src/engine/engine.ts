import {
  AXES,
  type Analysis,
  type Axis,
  type CharacterPick,
  type Content,
  type Influence,
  type NormalizeResult,
  type PairEntry,
  type PairResult,
  type PhoneErrorCode,
  type Rank,
  type Status,
  type Topic,
  type TopicParagraph,
  type Zone,
} from './types';

/**
 * เครื่องคำนวณ NUMEN — ฟังก์ชันล้วน
 * - เบอร์เดิมได้ผลเดิมทุกตัวอักษร: ห้ามใช้ Math.random / Date / เครือข่าย / LLM ในไฟล์นี้
 * - ตัวเลข ข้อความ และน้ำหนักทั้งหมดมาจาก Content (src/content/*.json)
 * - สูตรคะแนนต้องตรงกับ scripts/calibrate_rank.py (มีเทสต์เทียบ vectors.json)
 */

export class PhoneError extends Error {
  constructor(public readonly code: PhoneErrorCode) {
    super(code);
    this.name = 'PhoneError';
  }
}

export function normalizePhone(raw: string): NormalizeResult {
  const stripped = raw.replace(/[\s\-.()]/g, '');
  if (stripped === '') return { ok: false, code: 'empty' };
  if (!/^[0-9]+$/.test(stripped)) return { ok: false, code: 'not_digits' };
  if (stripped.length !== 10) return { ok: false, code: 'length' };
  if (!/^0[689]/.test(stripped)) return { ok: false, code: 'prefix' };
  return { ok: true, digits: stripped };
}

const DIGIT_POSITION_LABELS = ['4', '5', '6', '7', '8', '9', '0'];

export function pairKey(a: number, b: number): string {
  return a <= b ? `${a}${b}` : `${b}${a}`;
}

const lookupCache = new WeakMap<Content, Map<string, PairEntry>>();

function pairLookup(content: Content): Map<string, PairEntry> {
  let map = lookupCache.get(content);
  if (!map) {
    map = new Map();
    for (const [key, entry] of Object.entries(content.pairs)) {
      map.set(key, entry);
      for (const alias of entry.same_as ?? []) map.set(alias, entry);
    }
    lookupCache.set(content, map);
  }
  return map;
}

function entryOf(content: Content, key: string): PairEntry {
  const entry = pairLookup(content).get(key);
  if (!entry) throw new Error(`ไม่พบคู่เลข ${key} ในคลัง pairs.json`);
  return entry;
}

function zoneOfIndex(content: Content, index: number): Zone {
  for (const zone of ['outer', 'work', 'inner'] as const) {
    if (content.config.zones[zone].includes(index)) return zone;
  }
  throw new Error(`ตำแหน่งคู่ ${index} ไม่อยู่ในโซนใดใน config.zones`);
}

/** คะแนนรายด้าน 0–100 จากคะแนนคู่ (−2…+2) ถ่วงน้ำหนักตามโซน — ลำดับการคำนวณต้องตรงกับ calibrate_rank.py */
export function axisRaw(scores: number[], weights: number[]): number {
  let s = 0;
  let w = 0;
  for (let i = 0; i < scores.length; i++) {
    s += (scores[i] as number) * (weights[i] as number);
    w += weights[i] as number;
  }
  const r = 2 * w;
  if (r === 0) return 50;
  return ((s + r) / (2 * r)) * 100;
}

export function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

export function rankOf(score: number, cutoffs: Content['config']['rankCutoffs']): Rank {
  for (const r of ['S', 'A', 'B', 'C', 'D'] as const) {
    if (score >= cutoffs[r]) return r;
  }
  return 'E';
}

function levelOf(value: number, thresholds: number[]): number {
  let level = 1;
  for (const t of thresholds) if (value >= t) level++;
  return level;
}

interface Contribution {
  pair: PairResult;
  value: number;
}

function contributions(pairs: PairResult[], axis: Axis, content: Content): Contribution[] {
  return pairs
    .map((pair) => ({ pair, weight: content.config.zoneWeights[axis][pair.zone] }))
    .filter((x) => x.weight > 0)
    .map((x) => ({ pair: x.pair, value: x.pair.scores[axis] * x.weight }));
}

/** ป้าย "เลขที่มีอิทธิพล" — คู่เดียวกันที่โผล่หลายตำแหน่งต้องระบุโซนของแต่ละตำแหน่งให้ถูก (อาจคนละโซน) */
function influenceOf(pair: PairResult, content: Content, occurrences: PairResult[] = [pair]): Influence {
  const zoneNames = content.tiers.labels.zone_names;
  const parts = occurrences.map((o) => `ตำแหน่ง ${o.positions} · ${zoneNames[o.zone]}`);
  return {
    kind: 'pair',
    pair: pair.digits,
    zones: occurrences.map((o) => o.zone),
    positions: occurrences.map((o) => o.positions),
    label: `เลข ${pair.digits} (${parts.join(' และ ')})`,
  };
}

/** เลือกคู่ที่มีอิทธิพลต่อด้านนั้นมากสุด 1–2 คู่ (ตัวหนุนสูงสุด + ตัวฉุดสูงสุดถ้ามี) */
function pickInfluencers(pairs: PairResult[], axis: Axis, content: Content): PairResult[] {
  const all = contributions(pairs, axis, content);
  const pos = all.filter((c) => c.value > 0).sort((a, b) => b.value - a.value || a.pair.index - b.pair.index);
  const neg = all.filter((c) => c.value < 0).sort((a, b) => a.value - b.value || a.pair.index - b.pair.index);
  const zero = all.filter((c) => c.value === 0).sort((a, b) => a.pair.index - b.pair.index);
  const primary = pos[0] ?? neg[0] ?? zero[0];
  if (!primary) throw new Error(`ไม่มีคู่ที่นับในด้าน ${axis}`);
  const differs = (c: Contribution) => c.pair.key !== primary.pair.key;
  const secondary =
    pos[0] === primary
      ? (neg.find(differs) ?? pos.find(differs) ?? zero.find(differs))
      : neg[0] === primary
        ? (neg.find(differs) ?? zero.find(differs))
        : zero.find(differs);
  return secondary ? [primary.pair, secondary.pair] : [primary.pair];
}

function joinSentences(parts: Array<string | undefined | null>): string {
  return parts.filter((p): p is string => Boolean(p)).join(' ');
}

function axisTopic(
  id: 'finance' | 'health' | 'love',
  axis: Axis,
  titleIndex: number,
  pairs: PairResult[],
  axisLevels: Record<Axis, number>,
  status: Status,
  content: Content,
): Topic {
  const { tiers } = content;
  const level = axisLevels[axis];
  const opening = axis === 'love' ? tiers.love[status][level - 1] : tiers.levels[axis as 'finance' | 'health'][level - 1];
  const picks = pickInfluencers(pairs, axis, content);
  const sentences = picks.map((p) => entryOf(content, p.key)[axis]);
  return {
    id,
    title: tiers.labels.topic_names[titleIndex] as string,
    paragraphs: [{ text: joinSentences([opening, ...sentences]) }],
    influence: picks.map((p) => influenceOf(p, content)),
    ...(axis === 'health' ? { disclaimer: tiers.labels.disclaimer_health } : {}),
  };
}

function strongest(pairs: PairResult[]): PairResult[] {
  return [...pairs].sort((a, b) => Math.abs(b.polarity) - Math.abs(a.polarity) || a.index - b.index);
}

function distinctByKey(pairs: PairResult[]): PairResult[] {
  const seen = new Set<string>();
  return pairs.filter((p) => (seen.has(p.key) ? false : (seen.add(p.key), true)));
}

function pickCharacter(content: Content, digit: number): CharacterPick {
  const ch = content.characters[String(digit)];
  const planet = content.planets[String(digit)];
  if (!ch || !planet) throw new Error(`ไม่พบตัวละคร/ดาวของเลข ${digit}`);
  return { digit, name: ch.name, class: ch.class, gender: ch.gender, image: ch.image, background: ch.background, planet: planet.name };
}

export function analyze(raw: string, status: Status, content: Content): Analysis {
  const norm = normalizePhone(raw);
  if (!norm.ok) throw new PhoneError(norm.code);
  const { config, tiers } = content;

  const digits = norm.digits.split('').map(Number);
  const last7 = digits.slice(3);

  // --- คู่ + โซน ---
  const pairs: PairResult[] = [];
  for (let i = 0; i < 6; i++) {
    const a = last7[i] as number;
    const b = last7[i + 1] as number;
    const key = pairKey(a, b);
    const entry = entryOf(content, key);
    pairs.push({
      index: i,
      digits: `${a}${b}`,
      key,
      positions: config.positionLabels[i] as string,
      zone: zoneOfIndex(content, i),
      polarity: entry.polarity,
      keyword: entry.keyword,
      scores: entry.scores,
    });
  }

  // --- ผลรวม ---
  const sum = digits.reduce((acc, d) => acc + d, 0);
  const sumEntry = content.sums[String(sum)];
  if (!sumEntry) throw new Error(`ไม่พบผลรวม ${sum} ใน sums.json`);

  // --- คะแนน 4 ด้าน ---
  const rawAxes = {} as Record<Axis, number>;
  for (const axis of AXES) {
    rawAxes[axis] = axisRaw(
      pairs.map((p) => p.scores[axis]),
      pairs.map((p) => config.zoneWeights[axis][p.zone]),
    );
  }
  const axes = {} as Record<Axis, number>;
  const axisLevels = {} as Record<Axis, number>;
  for (const axis of AXES) {
    axes[axis] = round1(rawAxes[axis]);
    axisLevels[axis] = levelOf(axes[axis], config.levelThresholds);
  }

  // --- ค่าหัก + คะแนนรวม + แรงค์ ---
  const zeros = last7.filter((d) => d === 0).length;
  let penalty = 0;
  if (zeros > config.penalties.zeroLimit) penalty += config.penalties.zerosOverLimit;
  if ((pairs[5] as PairResult).polarity === -2) penalty += config.penalties.lastPairWorst;

  const avg = (((rawAxes.finance + rawAxes.health) + rawAxes.work) + rawAxes.love) / 4;
  const total = config.axisWeight * avg + config.sumWeight * config.sumScores[sumEntry.level] - penalty;
  const score = round1(Math.min(100, Math.max(0, total)));
  const rank = rankOf(score, config.rankCutoffs);

  // --- ตัวละคร ---
  const outerDigits = last7.slice(0, 3);
  const counts = new Map<number, number>();
  for (const d of outerDigits) counts.set(d, (counts.get(d) ?? 0) + 1);
  let frontDigit = last7[2] as number;
  let frontRule: 'repeat' | 'position6' = 'position6';
  for (const [d, c] of counts) {
    if (c >= 2) {
      frontDigit = d;
      frontRule = 'repeat';
    }
  }
  const backDigit = last7[6] as number;
  const badgeDigit = last7[5] as number;
  const sameFrontBack = frontDigit === backDigit;
  const badgePlanet = content.planets[String(badgeDigit)];
  if (!badgePlanet) throw new Error(`ไม่พบดาวของเลข ${badgeDigit}`);
  const front = pickCharacter(content, frontDigit);
  const back = pickCharacter(content, backDigit);

  // --- คำทำนาย 6 หัวข้อ ---
  const topics: Topic[] = [];

  // 1) นิสัย
  {
    const outerPair = strongest(pairs.filter((p) => p.zone === 'outer'))[0] as PairResult;
    const innerPair = pairs[5] as PairResult;
    const paragraphs: TopicParagraph[] = [
      {
        heading: tiers.labels.outer_heading,
        text: joinSentences([content.characters[String(frontDigit)]?.outer_text, entryOf(content, outerPair.key).zone_outer]),
      },
      {
        heading: tiers.labels.inner_heading,
        text: joinSentences([content.characters[String(backDigit)]?.inner_text, entryOf(content, innerPair.key).zone_inner]),
      },
    ];
    if (sameFrontBack) paragraphs.push({ text: tiers.labels.same_character });
    topics.push({
      id: 'personality',
      title: tiers.labels.topic_names[0] as string,
      paragraphs,
      influence: [influenceOf(outerPair, content), influenceOf(innerPair, content)],
    });
  }

  // 2) การเงิน  3) สุขภาพ
  topics.push(axisTopic('finance', 'finance', 1, pairs, axisLevels, status, content));
  topics.push(axisTopic('health', 'health', 2, pairs, axisLevels, status, content));

  // 4) นิสัยการทำงาน (โซนงานเท่านั้น)
  {
    const workPicks = distinctByKey(strongest(pairs.filter((p) => p.zone === 'work'))).slice(0, 2);
    const opening = tiers.levels.work[axisLevels.work - 1];
    topics.push({
      id: 'workstyle',
      title: tiers.labels.topic_names[3] as string,
      paragraphs: [{ text: joinSentences([opening, ...workPicks.map((p) => entryOf(content, p.key).zone_work)]) }],
      influence: workPicks.map((p) => influenceOf(p, content)),
    });
  }

  // 5) ความรัก (โสด / มีคู่)
  topics.push(axisTopic('love', 'love', 4, pairs, axisLevels, status, content));

  // 6) ระวัง + แนวทางแก้
  topics.push(buildCautionTopic(pairs, last7, rawAxes, content));

  return {
    phone: norm.digits,
    status,
    digits,
    last7,
    pairs,
    sum,
    sumLevel: sumEntry.level,
    sumMeaning: sumEntry.meaning,
    axes,
    axisLevels,
    penalty,
    score,
    rank,
    character: {
      front,
      back,
      badge: { digit: badgeDigit, planet: badgePlanet.name, symbol: badgePlanet.symbol },
      frontRule,
      sameFrontBack,
      sameMessage: sameFrontBack ? tiers.labels.same_character : null,
    },
    topics,
    disclaimer: tiers.labels.disclaimer_general,
  };
}

function buildCautionTopic(
  pairs: PairResult[],
  last7: number[],
  rawAxes: Record<Axis, number>,
  content: Content,
): Topic {
  const { tiers, config } = content;
  const items: TopicParagraph[] = [];
  const itemInfluence: Influence[][] = [];

  // 1) คู่เสีย — รุนแรงสุดก่อน แล้วตามลำดับตำแหน่ง รวมคู่เดียวกันที่โผล่หลายตำแหน่ง
  const negatives = pairs.filter((p) => p.polarity < 0).sort((a, b) => a.polarity - b.polarity || a.index - b.index);
  const seenKeys = new Set<string>();
  for (const p of negatives) {
    if (seenKeys.has(p.key)) continue;
    seenKeys.add(p.key);
    const same = pairs.filter((q) => q.key === p.key);
    const zoneNames = [...new Set(same.map((q) => q.zone))].map((z) => tiers.labels.zone_names[z]);
    const entry = entryOf(content, p.key);
    items.push({
      heading: `${tiers.labels.bad_pair_title}: ${p.digits} ใน${zoneNames.join(' และ')}`,
      text: entry.caution as string,
      remedy: entry.remedy as string,
    });
    itemInfluence.push([influenceOf(p, content, same)]);
  }

  // 2) พลังซ้ำ — เลขเดียวกันตั้งแต่ threshold ตัวขึ้นไปใน 7 ตัวท้าย
  const digitCounts = new Map<number, number[]>();
  last7.forEach((d, i) => digitCounts.set(d, [...(digitCounts.get(d) ?? []), i]));
  const repeats = [...digitCounts.entries()]
    .filter(([, idx]) => idx.length >= config.repeatThreshold)
    .sort((a, b) => b[1].length - a[1].length || a[0] - b[0]);
  for (const [digit, idx] of repeats) {
    const planet = content.planets[String(digit)];
    if (!planet) throw new Error(`ไม่พบดาวของเลข ${digit}`);
    const positions = idx.map((i) => DIGIT_POSITION_LABELS[i] as string);
    items.push({
      heading: `${tiers.labels.repeat_title}: เลข ${digit} (${planet.name}) ${idx.length} ตัว`,
      text: planet.overflow_caution,
      remedy: planet.overflow_remedy,
    });
    itemInfluence.push([
      {
        kind: 'digit',
        digit,
        positions,
        label: `เลข ${digit} ซ้ำ ${idx.length} ตัว (ตำแหน่ง ${positions.join(', ')})`,
      },
    ]);
  }

  // 3) ด้านที่คะแนนต่ำสุด — เรียงจากต่ำสุดขึ้นไป (เสมอ = ตามลำดับ การเงิน สุขภาพ การงาน ความรัก)
  const lowestOrder = AXES.map((axis, i) => ({ axis, i, value: rawAxes[axis] })).sort(
    (a, b) => a.value - b.value || a.i - b.i,
  );
  const lowestItem = (axis: Axis): { item: TopicParagraph; influence: Influence[] } => {
    const all = contributions(pairs, axis, content).sort((a, b) => a.value - b.value || a.pair.index - b.pair.index);
    const worst = (all[0] as Contribution).pair;
    return {
      item: { heading: `${tiers.labels.lowest_title}: ${tiers.labels.axis_names[axis]}`, text: tiers.lowest_tips[axis] },
      influence: [influenceOf(worst, content)],
    };
  };
  const first = lowestItem((lowestOrder[0] as { axis: Axis }).axis);
  items.push(first.item);
  itemInfluence.push(first.influence);

  // ให้ครบอย่างน้อย min ข้อ: เติมด้านต่ำสุดอันดับถัดไป
  let next = 1;
  while (items.length < config.caution.min && next < lowestOrder.length) {
    const extra = lowestItem((lowestOrder[next] as { axis: Axis }).axis);
    items.push(extra.item);
    itemInfluence.push(extra.influence);
    next++;
  }

  const kept = items.slice(0, config.caution.max);
  const influence: Influence[] = [];
  const seenLabels = new Set<string>();
  itemInfluence.slice(0, config.caution.max).forEach((group) =>
    group.forEach((inf) => {
      if (!seenLabels.has(inf.label)) {
        seenLabels.add(inf.label);
        influence.push(inf);
      }
    }),
  );

  // ปิดท้าย: ไม่มีคู่เสียเลย -> "เปลี่ยนเบอร์ไหม: ไม่จำเป็น" · คู่สุดท้ายเป็นคู่เสีย -> คู่เลขที่ควรมองหา
  let closing: string | null = null;
  const lastPair = pairs[5] as PairResult;
  if (negatives.length === 0) {
    closing = tiers.labels.closing_no_change;
  } else if (lastPair.polarity < 0) {
    const seek = entryOf(content, lastPair.key).seek ?? [];
    if (seek.length > 0) closing = `${tiers.labels.closing_seek_prefix} ${seek.join(' · ')}`;
  }

  return {
    id: 'caution',
    title: tiers.labels.topic_names[5] as string,
    paragraphs: kept,
    influence,
    closing,
  };
}
