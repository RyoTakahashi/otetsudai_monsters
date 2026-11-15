import type { TaskDef } from './types';

// 標準タスク。tip は完了時に「まめちしきカード」として集まる。
export const DEFAULT_TASKS: TaskDef[] = [
  // ⭐ じぶんで（自立）
  { id: 'brush_teeth', title: 'はみがきを ひとりで しよう', emoji: '🪥', category: 'self', difficulty: 1, tip: 'はみがきは 1かいに 3ぷんくらいが めやす。おくばの うらがわも わすれずに！' },
  { id: 'dress_self', title: 'じぶんで きがえよう', emoji: '👕', category: 'self', difficulty: 1 },
  { id: 'wake_up', title: 'あさ じぶんで おきよう', emoji: '⏰', category: 'self', difficulty: 2, tip: 'あさの ひかりを あびると からだの とけいが リセットされて よるも よく ねむれるよ。' },
  { id: 'prepare_bag', title: 'あしたの じゅんびを しよう', emoji: '🎒', category: 'self', difficulty: 2 },
  { id: 'homework', title: 'しゅくだいを さいごまで やろう', emoji: '✏️', category: 'self', difficulty: 3 },
  { id: 'shoes', title: 'くつを そろえよう', emoji: '👟', category: 'self', difficulty: 1 },
  { id: 'greeting', title: '「おはよう」を じぶんから いおう', emoji: '☀️', category: 'self', difficulty: 1 },

  // 💗 おてつだい
  { id: 'tidy_up', title: 'おかたづけを てつだおう', emoji: '🧸', category: 'help', difficulty: 2 },
  { id: 'carry_dishes', title: 'しょっきを はこぼう', emoji: '🍽️', category: 'help', difficulty: 1 },
  { id: 'fold_laundry', title: 'せんたくものを たたもう', emoji: '👚', category: 'help', difficulty: 2 },
  { id: 'wipe_table', title: 'テーブルを ふこう', emoji: '🧽', category: 'help', difficulty: 1 },
  { id: 'bath_clean', title: 'おふろそうじを しよう', emoji: '🛁', category: 'help', difficulty: 3 },
  { id: 'cook_help', title: 'ごはんづくりを てつだおう', emoji: '🍳', category: 'help', difficulty: 3 },
  { id: 'water_plants', title: 'おはなに みずを あげよう', emoji: '🪴', category: 'help', difficulty: 1, tip: 'しょくぶつは ねっこから みずを すって、はっぱで くうきを きれいに してくれるよ。' },

  // 🌱 エコ（サステナビリティ）
  { id: 'lights_off', title: 'つかっていない でんきを けそう', emoji: '💡', category: 'eco', difficulty: 1, tip: 'でんきの おおくは せきたんや ガスを もやして つくられる。こまめに けすと ちきゅうが あつくなるのを ふせげるよ。' },
  { id: 'finish_meal', title: 'ごはんを のこさず たべよう', emoji: '🍚', category: 'eco', difficulty: 2, tip: 'まだ たべられるのに すてられる たべものを「フードロス」と いうよ。のこさず たべるのも エコなんだ。' },
  { id: 'save_water', title: 'みずを だしっぱなしに しない', emoji: '🚰', category: 'eco', difficulty: 1, tip: 'はみがきの あいだ みずを とめるだけで、コップ なんばいぶんもの みずを せつやく できるよ。' },
  { id: 'sort_trash', title: 'ゴミを ぶんべつしよう', emoji: '♻️', category: 'eco', difficulty: 2, tip: 'ペットボトルは リサイクルすると あたらしい ペットボトルや ふくに うまれかわるよ。' },
  { id: 'my_bag', title: 'マイバッグを もっていこう', emoji: '🛍️', category: 'eco', difficulty: 2, tip: 'うみに ながれた プラスチックごみは、さかなや ウミガメが まちがえて たべてしまう ことが あるんだ。' },
  { id: 'clothes_temp', title: 'ふくで あつさ さむさを ちょうせつしよう', emoji: '🧥', category: 'eco', difficulty: 2, tip: 'エアコンの おんどを 1どかえるだけでも、つかう でんきが へるよ。ふくで くふうしてみよう。' },
  { id: 'pick_litter', title: 'おそとで ゴミを ひろおう', emoji: '🚮', category: 'eco', difficulty: 3, tip: 'みちに おちた ゴミは かぜや あめで かわに ながれて、やがて うみに たどりつくんだ。' },
  { id: 'reuse_paper', title: 'かみの うらも つかおう', emoji: '📝', category: 'eco', difficulty: 1, tip: 'かみは きから つくられる。だいじに つかうと もりを まもることに つながるよ。' },
];

/** 新しい子どもを登録したときに最初からオンになっているタスク */
export const STARTER_TASK_IDS = [
  'brush_teeth',
  'dress_self',
  'shoes',
  'tidy_up',
  'carry_dishes',
  'lights_off',
  'finish_meal',
  'save_water',
];
