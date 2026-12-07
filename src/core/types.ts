// ===== ゲームコアの型定義 =====
// src/core は React / DOM 非依存の純粋 TypeScript（ネイティブ移植でそのまま使う）。

/** サステナ7領域（＝キャラのステータス軸） */
export type DomainId = 'eat' | 'water_energy' | 'things' | 'nature' | 'outing' | 'protect' | 'family';

/** 記録できる間隔 */
/** 区分（シートの「区分」列）：サステナ／お手伝い／やさしさ */
export type ActionCategory = 'sustainability' | 'help' | 'kindness';

export type Frequency = 'daily' | 'occasion' | 'weekly' | 'monthly' | 'once';

/** スプレッドシート「アクション一覧」の1行（自動生成） */
export interface SheetAction {
  id: string;
  domain: DomainId;
  category: ActionCategory;
  /** 小分類＝キャラと出会う単位 */
  subcategory: string;
  /** 図鑑で学ぶテーマ */
  theme: string;
  habit: string;
  /** 習慣が「／」区切りで複数あるとき、それぞれ */
  choices: string[];
  gameReturn: string;
  lifeReturn: string;
  expertCode: string;
  expertSecondary: string[];
  concepts: string;
  ageMin: number;
  ageMax: number;
  timeLabel: string;
  frequency: Frequency;
  withParent: boolean;
}

export interface ExpertCategory {
  code: string;
  name: string;
  axis: string;
}

/** シートにない情報（カード文言・出典・SDGs・キャラ）。src/core/data/extras.ts で管理 */
export interface ActionExtras {
  emoji: string;
  /** 子ども向けの短い行動名（画面表示用。省略時は choices をそのまま使う） */
  choiceLabels?: string[];
  card: {
    /** 子ども向け（図鑑・カード表面） */
    kid: string;
    /** 保護者向け一口メモ */
    parent: string;
    /** 親子の会話のきっかけ */
    talk: string;
    /** 出典（数値を含む場合は必須） */
    sources: string[];
  };
  /** 省略時は専門分類コードから自動で決める */
  sdgs?: number[];
  character: { name: string; description: string; shape: BodyShape; favorite: GiftId };
  /** 自動判定を上書きする（親と一緒にやる行動か） */
  withParent?: boolean;
  /** 安全上の注意（保護者向け） */
  safety?: string;
  /** 内容が未確認の下書きであることを示す */
  draft?: boolean;
}

export type BodyShape = 'round' | 'drop' | 'sprout' | 'tall' | 'wide' | 'star';
export type GiftId = 'berry' | 'leaf' | 'water' | 'sun' | 'seed';

/** シート＋extras を合わせた、ゲームで使うアクション */
export interface ActionDef extends SheetAction, Omit<ActionExtras, 'sdgs' | 'withParent'> {
  weight: number;
  sdgs: number[];
  /** シートにない、アプリ側で追加したアクション */
  appOnly?: boolean;
}

export interface CharacterDef {
  id: string;
  actionId: string;
  domain: DomainId;
  name: string;
  description: string;
  shape: BodyShape;
  favorite: GiftId;
}

/** 出会った仲間（個体）。同じ種類でも子どもごとに育ち方が違う */
export interface Companion {
  characterId: string;
  metAt: string;
  /** なかよし度 */
  affection: number;
  /** なかよしの段階をどこまで演出で見せたか */
  nakayoshiShown: number;
  /** 7領域ステータス（パーティにいる間の行動で伸びる） */
  stats: Record<DomainId, number>;
  /** 各領域のいきかわり段階 0〜3 */
  stages: Record<DomainId, number>;
  /** 最後にお世話した日 */
  lastCaredDate?: string;
  /** しきい値を越えて、つぎの「きょうのひとつ」で解放されるいきかわり（予告中） */
  pendingIkikawari: PendingIkikawari[];
  /** いまの段階のあいだに、領域ごとにどの行動を何回記録したか（生える形を決める） */
  stageTally: Partial<Record<DomainId, Record<string, number>>>;
  /** 生えたしるし。actionId はその段階で一番多く記録した行動（形の分岐） */
  marks: Mark[];
  /** かけらをもらった日と数（ちょうどいい：1日に上限まで） */
  kakeraFed?: { date: string; count: number };
  /** C2 すきなもの さがし：見つけたか、試したもの、最後に試した日 */
  favorite: { found: boolean; tried: GiftId[]; lastTriedDate?: string };
}

export interface PendingIkikawari {
  domain: DomainId;
  stage: number;
  /** 予告した日。この日より後の「きょうのひとつ」で解放する */
  since: string;
}

export interface Mark {
  domain: DomainId;
  stage: number;
  actionId?: string;
  at: string;
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

export type CompletionStatus = 'pending' | 'approved' | 'rejected';

export interface Completion {
  id: string;
  childId: string;
  actionId: string;
  choiceIndex: number;
  /** 実施日 YYYY-MM-DD */
  date: string;
  /** 記録の単位（日・週・月・1回）。同じ periodKey では1回だけ記録できる */
  periodKey: string;
  status: CompletionStatus;
  createdAt: string;
  resolvedAt?: string;
}

export type GameEvent =
  | { type: 'record'; actionId: string; points: number; partyIds: string[] }
  | { type: 'clue'; actionId: string; progress: number; needed: number }
  | { type: 'encounter'; characterId: string; joinedParty: boolean }
  | { type: 'ikikawari'; characterId: string; domain: DomainId; stage: number; actionId?: string }
  | { type: 'ikikawariSoon'; characterId: string; domain: DomainId; stage: number }
  | { type: 'nakayoshi'; characterId: string; level: number }
  | { type: 'daily'; characterId: string; domain: DomainId; season: Season }
  | { type: 'flag'; actionId: string; weekKey: string }
  | { type: 'pair'; characterIds: [string, string] }
  | { type: 'trouble'; characterId: string; actionId: string }
  | { type: 'omukae'; actionId: string; progress: number; needed: number }
  | { type: 'rejected'; actionId: string };

export interface Child {
  id: string;
  name: string;
  /** 年齢（登録時に入力、保護者メニューで変更可） */
  age: number;
  createdAt: string;
  /** 出会った仲間 */
  companions: Companion[];
  /** パーティ（最大3体の characterId） */
  party: string[];
  /** 出会いまでの進み具合（actionId → 点） */
  encounterProgress: Record<string, number>;
  /** 落ちたかけら（領域ごと） */
  kakera: Record<DomainId, number>;
  /** 保護者が非表示にしたアクション */
  hiddenActionIds: string[];
  /** 表示済みのチュートリアル */
  tutorialsSeen: string[];
  unseenEvents: GameEvent[];
  /** 「きょうのひとつ」を受け取った日 */
  lastDailyDate?: string;
  /** 遊んだ秒数（日付ごと、直近14日） */
  playLog: Record<string, number>;
  /** おやすみした日（その日はもう遊ばない） */
  sleptDate?: string;
  /** 保護者が延長した分（その日だけ有効） */
  extension?: { date: string; minutes: number };
  /** 演出ごとの再生回数（3回目からは短縮版） */
  eventSeen: Record<string, number>;
  /** つながり：'c_A01|c_A07' → 2体が一緒にパーティにいて記録した回数（E3） */
  bonds: Record<string, number>;
  /** その日のこまりごと（B1）。きょうのひとつで決まる */
  trouble?: { date: string; characterId: string; actionId: string; solved: boolean };
  /** ③ すみかに置いたもの */
  sumika: SumikaItem[];
  /** すみかの素材で一度だけ近づけた行動（おむかえ A3） */
  sumikaBoosted: string[];
  /** F2 おやこクイズを出題した回数と、最後にかけらをもらった日 */
  quiz: { rounds: number; lastRewardDate?: string };
  /** 見終えた出来事（F1 みてみて用、新しい順に最大 HISTORY_MAX 件） */
  history: HistoryEntry[];
}

export interface SumikaItem {
  domain: DomainId;
  /** マスの番号（0〜SUMIKA_CELLS-1） */
  cell: number;
  at: string;
}

export interface HistoryEntry {
  at: string;
  date: string;
  event: GameEvent;
}

/** かぞくのやくそく（F3）：週に1つ、家族みんなで取り組む行動 */
export interface FamilyPromise {
  weekKey: string;
  actionId: string;
  /** 旗が立つポイント（行動の重みの合計） */
  target: number;
  setAt: string;
}

export interface FamilyFlag {
  weekKey: string;
  actionId: string;
  at: string;
}

export interface FamilyState {
  promises: FamilyPromise[];
  flags: FamilyFlag[];
}

export interface Settings {
  /** 保護者の承認を必須にするか（初期値：自己申告＝false） */
  requireApproval: boolean;
  parentPin?: string;
  /** 演出を弱める。auto は端末の「視差効果を減らす」に従う */
  reduceMotion: 'auto' | 'on' | 'off';
  /** 1日に遊べる分数（こどもごと）。なしなら上限なし */
  dailyLimitMinutes?: number;
  /** 鳴き声・うた（初期値 ON） */
  sound: boolean;
}

export interface GameState {
  version: number;
  children: Child[];
  completions: Completion[];
  settings: Settings;
  family: FamilyState;
}
