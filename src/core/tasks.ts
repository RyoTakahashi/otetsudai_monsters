import type { TaskDef } from './types';

// 標準タスク。
// tip         … 子ども向け「まめちしきカード」（完了時に入手）
// parentNote  … カード裏面：保護者向け解説（親も一緒に学べるように）
// talkPrompt  … カード裏面：親子の会話のきっかけ
// sdgs        … 関連する SDGs の目標番号（保護者画面に表示）
// ※ 数値は公的機関の公表値をもとにした目安。リリース前に最新値を確認すること。
export const DEFAULT_TASKS: TaskDef[] = [
  // ⭐ じぶんで（自立）
  {
    id: 'brush_teeth', title: 'はみがきを ひとりで しよう', emoji: '🪥', category: 'self', difficulty: 1, sdgs: [3],
    tip: 'はみがきは 1かいに 3ぷんくらいが めやす。おくばの うらがわも わすれずに！',
    parentNote: '子どもだけの歯みがきでは磨き残しが出やすいため、小学校中学年ごろまでは保護者の「仕上げみがき」が勧められています。ひとりで磨けたことを認めたうえで、仕上げは一緒に、が理想です。',
    talkPrompt: 'むしばきんは どこに かくれるのが すきだと おもう？',
  },
  { id: 'dress_self', title: 'じぶんで きがえよう', emoji: '👕', category: 'self', difficulty: 1 },
  {
    id: 'wake_up', title: 'あさ じぶんで おきよう', emoji: '⏰', category: 'self', difficulty: 2, sdgs: [3],
    tip: 'あさの ひかりを あびると からだの とけいが リセットされて よるも よく ねむれるよ。',
    parentNote: '小学生に推奨される睡眠時間は9〜12時間が目安とされています。朝に光を浴びると体内時計が整い、夜に眠くなりやすくなります。起きる力は「寝る時間」とセットで考えるのがコツです。',
    talkPrompt: 'きのうは なんじに ねたかな？ きょうは なんじに ねたら げんきに おきられる？',
  },
  { id: 'prepare_bag', title: 'あしたの じゅんびを しよう', emoji: '🎒', category: 'self', difficulty: 2 },
  { id: 'homework', title: 'しゅくだいを さいごまで やろう', emoji: '✏️', category: 'self', difficulty: 3, sdgs: [4] },
  { id: 'shoes', title: 'くつを そろえよう', emoji: '👟', category: 'self', difficulty: 1 },
  { id: 'greeting', title: '「おはよう」を じぶんから いおう', emoji: '☀️', category: 'self', difficulty: 1 },

  // 💗 おてつだい
  { id: 'tidy_up', title: 'おかたづけを てつだおう', emoji: '🧸', category: 'help', difficulty: 2, sdgs: [5] },
  { id: 'carry_dishes', title: 'しょっきを はこぼう', emoji: '🍽️', category: 'help', difficulty: 1, sdgs: [5] },
  { id: 'fold_laundry', title: 'せんたくものを たたもう', emoji: '👚', category: 'help', difficulty: 2, sdgs: [5] },
  { id: 'wipe_table', title: 'テーブルを ふこう', emoji: '🧽', category: 'help', difficulty: 1, sdgs: [5] },
  { id: 'bath_clean', title: 'おふろそうじを しよう', emoji: '🛁', category: 'help', difficulty: 3, sdgs: [5, 6] },
  {
    id: 'cook_help', title: 'ごはんづくりを てつだおう', emoji: '🍳', category: 'help', difficulty: 3, sdgs: [5, 3],
    tip: 'ごはんづくりは だれか ひとりの しごとじゃ ないよ。みんなで やると はやく おわって たのしいね。',
    parentNote: '総務省「社会生活基本調査」では、子育て世帯の家事・育児時間は依然として妻が夫の数倍という結果が出ています。SDGs目標5「ジェンダー平等」は、家の中の役割分担から始まります。子どもが「家事はみんなでするもの」と感じて育つことが大切です。',
    talkPrompt: 'おうちの しごとって ぜんぶで いくつ あるかな？ いっしょに かぞえてみよう',
  },
  {
    id: 'water_plants', title: 'おはなに みずを あげよう', emoji: '🪴', category: 'help', difficulty: 1, sdgs: [15],
    tip: 'しょくぶつは ねっこから みずを すって、はっぱで くうきを きれいに してくれるよ。',
    parentNote: '植物は光合成で二酸化炭素を吸収し、酸素を出します。森林は大量のCO2を蓄える「吸収源」として、気候変動対策でも重要な役割を担っています。',
    talkPrompt: 'この おはなは どこから みずを のんでいると おもう？',
  },

  // 🌱 エコ（サステナビリティ）
  {
    id: 'lights_off', title: 'つかっていない でんきを けそう', emoji: '💡', category: 'eco', difficulty: 1, sdgs: [7, 13],
    tip: 'でんきの おおくは せきたんや ガスを もやして つくられる。こまめに けすと ちきゅうが あつくなるのを ふせげるよ。',
    parentNote: '日本の電気の約7割は、石炭・天然ガス・石油を燃やす火力発電でつくられています（資源エネルギー庁）。家庭では冷蔵庫・照明・テレビ・エアコンが電気を多く使う家電の上位です。照明のLED化や待機電力のカットも効果的です。',
    talkPrompt: 'おうちで いちばん でんきを つかっているのは なにだと おもう？',
  },
  {
    id: 'finish_meal', title: 'ごはんを のこさず たべよう', emoji: '🍚', category: 'eco', difficulty: 2, sdgs: [2, 12],
    tip: 'まだ たべられるのに すてられる たべものを「フードロス」と いうよ。のこさず たべるのも エコなんだ。',
    parentNote: '日本の食品ロスは年間約470万トン（2022年度推計・農林水産省／環境省）。そのうち約半分は家庭から出ており、1人あたり毎日おにぎり1個分ほどを捨てている計算です。買いすぎない・作りすぎない・期限の近いものから使う、が家庭でできる対策です。',
    talkPrompt: 'れいぞうこの なかで、はやく たべたほうが いいものは どれかな？',
  },
  {
    id: 'save_water', title: 'みずを だしっぱなしに しない', emoji: '🚰', category: 'eco', difficulty: 1, sdgs: [6],
    tip: 'はみがきの あいだ みずを とめるだけで、コップ なんばいぶんもの みずを せつやく できるよ。',
    parentNote: '蛇口から水を1分間出しっぱなしにすると約12リットル（東京都水道局の目安）。世界では、安全に管理された飲み水を使えない人がまだ多くいます（WHO／UNICEF）。日本の「蛇口から飲める水」は当たり前ではありません。',
    talkPrompt: 'すいどうの みずは どこから くると おもう？',
  },
  {
    id: 'sort_trash', title: 'ゴミを ぶんべつしよう', emoji: '♻️', category: 'eco', difficulty: 2, sdgs: [12],
    tip: 'ペットボトルは リサイクルすると あたらしい ペットボトルや ふくに うまれかわるよ。',
    parentNote: '日本のペットボトルは8割以上がリサイクルされています（PETボトルリサイクル推進協議会）。ラベルとキャップを外して軽くすすぐと、質の高い「ボトルtoボトル」リサイクルにつながります。',
    talkPrompt: 'このゴミは なにに うまれかわると おもう？',
  },
  {
    id: 'my_bag', title: 'マイバッグを もっていこう', emoji: '🛍️', category: 'eco', difficulty: 2, sdgs: [12, 14],
    tip: 'うみに ながれた プラスチックごみは、さかなや ウミガメが まちがえて たべてしまう ことが あるんだ。',
    parentNote: '世界では毎年数百万トン規模のプラスチックごみが海に流れ込んでいると推計されています。細かく砕けた「マイクロプラスチック」は回収が難しく、生き物の体内からも見つかっています。2020年のレジ袋有料化は、使い捨てを見直すきっかけとして始まりました。',
    talkPrompt: 'おうちに ある プラスチックで、くりかえし つかえる ものは あるかな？',
  },
  {
    id: 'clothes_temp', title: 'ふくで あつさ さむさを ちょうせつしよう', emoji: '🧥', category: 'eco', difficulty: 2, sdgs: [7, 13],
    tip: 'エアコンの おんどを 1どかえるだけでも、つかう でんきが へるよ。ふくで くふうしてみよう。',
    parentNote: 'エアコンの設定温度を1℃控えめにすると、消費電力はおよそ1割減るといわれています。環境省は室温の目安を冷房時28℃・暖房時20℃としています。体調を優先しつつ、服装での工夫を親子で試してみてください。',
    talkPrompt: 'さむいとき、エアコン いがいに あたたかく なる ほうほうは なにかな？',
  },
  {
    id: 'pick_litter', title: 'おそとで ゴミを ひろおう', emoji: '🚮', category: 'eco', difficulty: 3, sdgs: [11, 14],
    tip: 'みちに おちた ゴミは かぜや あめで かわに ながれて、やがて うみに たどりつくんだ。',
    parentNote: '海岸に流れ着くごみの多くは、海ではなく陸（街や川）から来たものです。家の近所のごみ拾いが、遠くの海を守ることにつながっています。拾うときは軍手やトングを使い、危険なものは大人が扱いましょう。',
    talkPrompt: 'この ゴミは どこから きたんだろう？ だれが すてたのかな？',
  },
  {
    id: 'reuse_paper', title: 'かみの うらも つかおう', emoji: '📝', category: 'eco', difficulty: 1, sdgs: [12, 15],
    tip: 'かみは きから つくられる。だいじに つかうと もりを まもることに つながるよ。',
    parentNote: '日本の紙・板紙の原料の6割以上は古紙です。紙を大切に使い、分別して資源回収に出すことが森林資源の節約につながります。お絵かきに裏紙を使うのは、身近で続けやすいエコです。',
    talkPrompt: 'かみは なにから できているか しってる？',
  },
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
