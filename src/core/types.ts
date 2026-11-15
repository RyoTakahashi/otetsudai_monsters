// ===== ゲームコアの型定義 =====
// このディレクトリ(src/core)は React / DOM に依存しない純粋な TypeScript。
// ネイティブアプリ(React Native等)へそのまま移植できるようにしておく。

/** 成長パラメータ（タスクのカテゴリと1:1対応） */
export type ElementId = 'courage' | 'kindness' | 'nature';

/** タスクカテゴリ */
export type TaskCategory = 'self' | 'help' | 'eco';

export type Difficulty = 1 | 2 | 3;

export interface TaskDef {
  id: string;
  title: string;
  emoji: string;
  category: TaskCategory;
  difficulty: Difficulty;
  /** 完了時に表示する「まめちしき」（エコ教育・生活の知恵） */
  tip?: string;
  /** まめちしきカードの裏面：保護者向けの解説 */
  parentNote?: string;
  /** まめちしきカードの裏面：親子の会話のきっかけ */
  talkPrompt?: string;
  /** 関連する SDGs の目標番号 (1〜17) */
  sdgs?: number[];
  /** 親が追加したタスク */
  custom?: boolean;
}

/** 進化段階 */
export type Stage = 'egg' | 'baby' | 'child' | 'adult';

/** 大人に進化するときの分岐 */
export type Branch = ElementId | 'balance';

export interface SpeciesDef {
  id: string;
  lineId: string;
  name: string;
  stage: Stage;
  branch?: Branch;
  description: string;
  /** 仮デザイン用の色（本デザイン差し替えまでの placeholder） */
  palette: { body: string; accent: string };
  /** 本デザインの画像。未設定なら placeholder を描画 */
  artUrl?: string;
}

export interface LineDef {
  id: string;
  name: string;
  eggDescription: string;
}

export interface MonsterInstance {
  uid: string;
  lineId: string;
  speciesId: string;
  xp: number;
  elements: Record<ElementId, number>;
  bornAt: string; // ISO
}

export type CompletionStatus = 'pending' | 'approved' | 'rejected';

export interface Completion {
  id: string;
  childId: string;
  taskId: string;
  /** タスクを実施した日 (YYYY-MM-DD, ローカル時刻) */
  date: string;
  status: CompletionStatus;
  createdAt: string;
  resolvedAt?: string;
  /** 承認時に付与された報酬 */
  reward?: { xp: number; element: ElementId; elementPoints: number };
}

/** 子どもが画面を見たときに演出する出来事 */
export type GameEvent =
  | { type: 'reward'; taskId: string; xp: number; element: ElementId }
  | { type: 'levelUp'; level: number }
  | { type: 'hatch'; speciesId: string }
  | { type: 'evolve'; fromSpeciesId: string; toSpeciesId: string }
  | { type: 'tip'; taskId: string }
  | { type: 'rejected'; taskId: string };

export interface ChildStats {
  totalCompleted: number;
  byCategory: Record<TaskCategory, number>;
  streak: number;
  longestStreak: number;
  lastActiveDate?: string;
}

export interface GraduatedMonster {
  speciesId: string;
  level: number;
  graduatedAt: string;
}

export interface Child {
  id: string;
  name: string;
  createdAt: string;
  activeTaskIds: string[];
  monster: MonsterInstance;
  /** ずかん：一度でも出会った種族 */
  seenSpeciesIds: string[];
  /** 旅立った（卒業した）モンスター */
  graduated: GraduatedMonster[];
  /** 集めたまめちしき（タスクID） */
  tipTaskIds: string[];
  stats: ChildStats;
  /** 未演出のイベント（親が承認→子どもが次に開いたときに演出） */
  unseenEvents: GameEvent[];
}

export interface Settings {
  /** 親の確認を必須にするか */
  requireApproval: boolean;
  /** 保護者メニューの暗証番号(4桁)。未設定なら undefined */
  parentPin?: string;
}

export interface GameState {
  version: number;
  children: Child[];
  customTasks: TaskDef[];
  completions: Completion[];
  settings: Settings;
}
