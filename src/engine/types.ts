export type Axis = 'finance' | 'health' | 'work' | 'love';
export const AXES: readonly Axis[] = ['finance', 'health', 'work', 'love'];
export type Zone = 'outer' | 'work' | 'inner';
export type Status = 'single' | 'couple';
export type SumLevel = 'excellent' | 'good' | 'neutral' | 'caution';
export type Rank = 'S' | 'A' | 'B' | 'C' | 'D' | 'E';
export type PhoneErrorCode = 'empty' | 'not_digits' | 'length' | 'prefix';
export type UiKey =
  | 'app_name' | 'tagline' | 'input_label' | 'input_placeholder' | 'status_label' | 'submit'
  | 'privacy_line' | 'back_button' | 'front_label' | 'back_label' | 'badge_label' | 'rank_label'
  | 'score_label' | 'axes_title' | 'summary_title' | 'summary_pairs' | 'summary_sum'
  | 'predictions_title' | 'footer_note' | 'phone_label' | 'cast_title' | 'cast_note'
  | 'flip_to_back' | 'flip_to_front' | 'flip_hint' | 'intro_title' | 'skip_intro' | 'about_link' | 'about_back';

// ---------- คลังเนื้อหา (src/content/*.json) ----------

export interface PairEntry {
  same_as?: string[];
  keyword: string;
  polarity: number;
  scores: Record<Axis, number>;
  zone_outer: string;
  zone_work: string;
  zone_inner: string;
  finance: string;
  health: string;
  work: string;
  love: string;
  caution: string | null;
  remedy: string | null;
  seek?: string[];
}

export interface SumEntry {
  level: SumLevel;
  meaning: string;
}

export interface Planet {
  name: string;
  symbol: string;
  essence: string;
  overflow_caution: string;
  overflow_remedy: string;
}

export interface Character {
  name: string;
  class: string;
  gender: string;
  traits: string;
  outer_text: string;
  inner_text: string;
  colors: string[];
  image: string;
  background: string;
  thumb: string;
}

export interface Tiers {
  labels: {
    topic_names: string[];
    axis_names: Record<Axis, string>;
    zone_names: Record<Zone, string>;
    status_names: Record<Status, string>;
    outer_heading: string;
    inner_heading: string;
    influence_prefix: string;
    remedy_label: string;
    bad_pair_title: string;
    repeat_title: string;
    lowest_title: string;
    same_character: string;
    disclaimer_health: string;
    disclaimer_general: string;
    closing_no_change: string;
    closing_seek_prefix: string;
    rank_meanings: Record<Rank, string>;
    ui: Record<UiKey, string>;
    errors: Record<PhoneErrorCode, string>;
  };
  levels: Record<'finance' | 'health' | 'work', string[]>;
  love: Record<Status, string[]>;
  lowest_tips: Record<Axis, string>;
}

export interface Config {
  version: string;
  zones: Record<Zone, number[]>;
  positionLabels: string[];
  zoneWeights: Record<Axis, Record<Zone, number>>;
  axisWeight: number;
  sumWeight: number;
  sumScores: Record<SumLevel, number>;
  penalties: { zerosOverLimit: number; zeroLimit: number; lastPairWorst: number };
  levelThresholds: number[];
  rankCutoffs: Record<'S' | 'A' | 'B' | 'C' | 'D', number>;
  rankTargets: Record<Rank, number>;
  repeatThreshold: number;
  caution: { min: number; max: number };
}

// ---------- หน้า "เกี่ยวกับ NUMEN" (src/content/about.json) — สาธารณะ ----------

export interface AboutSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  note?: string;
  qa?: { q: string; a: string }[];
}

export interface AboutContent {
  title: string;
  subtitle: string;
  version_note: string;
  toc_title: string;
  labels: {
    table_rank: string;
    table_frame: string;
    table_meaning: string;
    table_share: string;
    rank_frames: Record<Rank, string>;
    back_to_top: string;
  };
  sections: AboutSection[];
}

// ---------- เอกสารกฎของระบบ (src/content/about-internal.json) — แสดงเฉพาะตอนพัฒนา ไม่ถูกบรรจุในเว็บจริง ----------

export interface InternalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  zones_table?: string[][];
  note?: string;
}

export interface InternalContent {
  title: string;
  banner: string;
  labels: {
    table_digit: string; table_star: string; table_meaning: string; table_zone: string; table_positions: string;
    table_topic: string; table_axis: string; table_rank: string; table_cutoff: string; table_target: string;
    table_frame: string; table_character: string; table_traits: string; below: string;
    pair_levels: Record<'2' | '1' | '-1' | '-2', string>;
    sum_levels: Record<SumLevel, string>;
    rank_frames: Record<Rank, string>;
    formula_title: string; formula: string; penalty_zero: string; penalty_last: string;
    sum_scores_title: string; points: string; values: string; source_open: string; back_to_top: string;
  };
  sections: InternalSection[];
  sources: { name: string; url: string; note: string }[];
}

export interface Content {
  pairs: Record<string, PairEntry>;
  sums: Record<string, SumEntry>;
  planets: Record<string, Planet>;
  tiers: Tiers;
  characters: Record<string, Character>;
  config: Config;
}

// ---------- ผลวิเคราะห์ ----------

export interface PairResult {
  index: number;
  /** เลขสองตัวตามที่ปรากฏในเบอร์ เช่น "65" */
  digits: string;
  /** คีย์ในคลัง (เรียงน้อยไปมาก) เช่น "56" */
  key: string;
  positions: string;
  zone: Zone;
  polarity: number;
  keyword: string;
  scores: Record<Axis, number>;
}

export interface Influence {
  kind: 'pair' | 'digit';
  label: string;
  pair?: string;
  digit?: number;
  /** โซนของแต่ละตำแหน่ง (ขนานกับ positions) — คู่เดียวกันอาจโผล่คนละโซนได้ */
  zones?: Zone[];
  positions: string[];
}

export interface TopicParagraph {
  heading?: string;
  text: string;
  remedy?: string;
}

export interface Topic {
  id: 'personality' | 'finance' | 'health' | 'workstyle' | 'love' | 'caution';
  title: string;
  paragraphs: TopicParagraph[];
  influence: Influence[];
  disclaimer?: string;
  closing?: string | null;
}

export interface CharacterPick {
  digit: number;
  name: string;
  class: string;
  gender: string;
  image: string;
  background: string;
  planet: string;
}

export interface Analysis {
  phone: string;
  status: Status;
  digits: number[];
  last7: number[];
  pairs: PairResult[];
  sum: number;
  sumLevel: SumLevel;
  sumMeaning: string;
  axes: Record<Axis, number>;
  axisLevels: Record<Axis, number>;
  penalty: number;
  score: number;
  rank: Rank;
  character: {
    front: CharacterPick;
    back: CharacterPick;
    badge: { digit: number; planet: string; symbol: string };
    frontRule: 'repeat' | 'position6';
    sameFrontBack: boolean;
    sameMessage: string | null;
  };
  topics: Topic[];
  disclaimer: string;
}

export type NormalizeResult = { ok: true; digits: string } | { ok: false; code: PhoneErrorCode };
