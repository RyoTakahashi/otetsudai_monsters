// このファイルは scripts/import_actions.py が自動生成します。直接編集しないでください。
// 元データ: sustainability_action_list.xlsx
import type { SheetAction, ExpertCategory } from '../types';

export const SHEET_ACTIONS: SheetAction[] = [
  {
    "id": "A01",
    "domain": "eat",
    "subcategory": "たべきる",
    "theme": "ごはんはどこから来た？",
    "habit": "食前に今日の食材を1つ言う／ごちそうさままで食べる",
    "choices": [
      "食前に今日の食材を1つ言う",
      "ごちそうさままで食べる"
    ],
    "gameReturn": "キャラが元気になる",
    "lifeReturn": "食べ残しが減る、食育",
    "expertCode": "E6",
    "expertSecondary": [
      "F1",
      "X2"
    ],
    "concepts": "バリューチェーン、食品ロス",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "1分",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A02",
    "domain": "eat",
    "subcategory": "しゅんをたべる",
    "theme": "しゅんのたべもの",
    "habit": "週1で旬のものを一緒に選ぶ",
    "choices": [
      "週1で旬のものを一緒に選ぶ"
    ],
    "gameReturn": "旬図鑑が埋まる",
    "lifeReturn": "家計・栄養の幅（目安）",
    "expertCode": "F1",
    "expertSecondary": [
      "S1",
      "E1"
    ],
    "concepts": "地産地消、輸送と季節",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "週1",
    "frequency": "weekly",
    "withParent": true
  },
  {
    "id": "A03",
    "domain": "eat",
    "subcategory": "ちょうどいいりょう",
    "theme": "ちょうどいい",
    "habit": "自分で盛る量を決める",
    "choices": [
      "自分で盛る量を決める"
    ],
    "gameReturn": "「ぺろり」バッジ",
    "lifeReturn": "食品ロスが減る",
    "expertCode": "E6",
    "expertSecondary": [
      "S1"
    ],
    "concepts": "ロス削減、足りる感覚",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎食",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A04",
    "domain": "eat",
    "subcategory": "はしっこもたべもの",
    "theme": "皮や端っこも食べ物",
    "habit": "親子でひと品作る",
    "choices": [
      "親子でひと品作る"
    ],
    "gameReturn": "料理キャラ解放",
    "lifeReturn": "節約・料理体験",
    "expertCode": "E6",
    "expertSecondary": [
      "F1"
    ],
    "concepts": "資源の有効利用",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "週1",
    "frequency": "weekly",
    "withParent": true
  },
  {
    "id": "A05",
    "domain": "eat",
    "subcategory": "いろいろたべる",
    "theme": "いろんな食べ物",
    "habit": "週1で「はじめての食材」に挑戦",
    "choices": [
      "週1で「はじめての食材」に挑戦"
    ],
    "gameReturn": "食材図鑑",
    "lifeReturn": "食の幅が広がる",
    "expertCode": "S1",
    "expertSecondary": [
      "F1",
      "E5"
    ],
    "concepts": "食の多様性、作物の多様性",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "週1",
    "frequency": "weekly",
    "withParent": false
  },
  {
    "id": "A06",
    "domain": "water_energy",
    "subcategory": "みずをたいせつに",
    "theme": "水の旅",
    "habit": "歯みがき中は水を止める",
    "choices": [
      "歯みがき中は水を止める"
    ],
    "gameReturn": "水の妖精が登場",
    "lifeReturn": "水道代の節約（目安）",
    "expertCode": "E4",
    "expertSecondary": [
      "E1",
      "X2"
    ],
    "concepts": "水資源、自然への依存",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A07",
    "domain": "water_energy",
    "subcategory": "でんきをけす",
    "theme": "電気の見えない旅",
    "habit": "部屋を出るとき電気を消す係",
    "choices": [
      "部屋を出るとき電気を消す係"
    ],
    "gameReturn": "夜空に星が増える",
    "lifeReturn": "電気代の節約（目安）",
    "expertCode": "E1",
    "expertSecondary": [
      "X2"
    ],
    "concepts": "電力と排出のつながり(間接排出)",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A08",
    "domain": "water_energy",
    "subcategory": "ちょうどいいすずしさ",
    "theme": "季節の過ごし方",
    "habit": "「ちょうどいい」を探す（1枚着る・脱ぐ）",
    "choices": [
      "「ちょうどいい」を探す（1枚着る・脱ぐ）"
    ],
    "gameReturn": "季節キャラが仲間に",
    "lifeReturn": "冷暖房の使い方の見直し",
    "expertCode": "E1",
    "expertSecondary": [
      "S1",
      "E2"
    ],
    "concepts": "エネルギー利用、体感温度",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A09",
    "domain": "water_energy",
    "subcategory": "まっているでんき",
    "theme": "待機している電気",
    "habit": "親と待機電力のプラグを探す",
    "choices": [
      "親と待機電力のプラグを探す"
    ],
    "gameReturn": "探検家バッジ",
    "lifeReturn": "電気代の節約（目安）",
    "expertCode": "E1",
    "expertSecondary": [
      "X1"
    ],
    "concepts": "待機電力、見える化",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "1回",
    "frequency": "once",
    "withParent": true
  },
  {
    "id": "A10",
    "domain": "water_energy",
    "subcategory": "みずのゆくえ",
    "theme": "使った水はどこへ？",
    "habit": "洗剤を使いすぎない／油を流さない（親と）",
    "choices": [
      "洗剤を使いすぎない",
      "油を流さない（親と）"
    ],
    "gameReturn": "川の妖精",
    "lifeReturn": "洗剤の節約、排水への配慮",
    "expertCode": "E3",
    "expertSecondary": [
      "E4"
    ],
    "concepts": "水質汚染、水循環",
    "ageMin": 5,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": true
  },
  {
    "id": "A11",
    "domain": "things",
    "subcategory": "ごみのいきさき",
    "theme": "ごみの行き先",
    "habit": "分別を1つ担当する",
    "choices": [
      "分別を1つ担当する"
    ],
    "gameReturn": "ごみ分け隊の称号",
    "lifeReturn": "家庭のごみ減、片付け習慣",
    "expertCode": "E6",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "廃棄物の階層（減らす→再利用→再生）",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A12",
    "domain": "things",
    "subcategory": "モノのたび",
    "theme": "モノのたび",
    "habit": "月1の「おもちゃ会議」で次の人へ／直す",
    "choices": [
      "月1の「おもちゃ会議」で次の人へ",
      "直す"
    ],
    "gameReturn": "旅するキャラが届く",
    "lifeReturn": "片付け、買い替え費の削減",
    "expertCode": "E6",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "ライフサイクル、リユース",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "月1",
    "frequency": "monthly",
    "withParent": false
  },
  {
    "id": "A13",
    "domain": "things",
    "subcategory": "つかいすてへらす",
    "theme": "使い捨て",
    "habit": "水筒や自分のお箸を持つ",
    "choices": [
      "水筒や自分のお箸を持つ"
    ],
    "gameReturn": "道具キャラ解放",
    "lifeReturn": "飲み物代の節約（目安）",
    "expertCode": "E6",
    "expertSecondary": [
      "E3"
    ],
    "concepts": "使い捨て削減",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A14",
    "domain": "things",
    "subcategory": "つつみのそうだん",
    "theme": "包装の層",
    "habit": "買い物で包装の多さを探す",
    "choices": [
      "買い物で包装の多さを探す"
    ],
    "gameReturn": "探偵バッジ",
    "lifeReturn": "買い物の見直し",
    "expertCode": "E6",
    "expertSecondary": [
      "S4"
    ],
    "concepts": "過剰包装、資源効率",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "買い物時",
    "frequency": "occasion",
    "withParent": false
  },
  {
    "id": "A15",
    "domain": "things",
    "subcategory": "かみときのたび",
    "theme": "紙と木",
    "habit": "紙を両面使う／大事に使う",
    "choices": [
      "紙を両面使う",
      "大事に使う"
    ],
    "gameReturn": "森のキャラが元気に",
    "lifeReturn": "紙の節約",
    "expertCode": "E5",
    "expertSecondary": [
      "E6"
    ],
    "concepts": "土地利用、森林資源",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A16",
    "domain": "things",
    "subcategory": "ほしいとひつよう",
    "theme": "ほしいと必要のちがい",
    "habit": "「ほしいリスト」に書いて3日待つ",
    "choices": [
      "「ほしいリスト」に書いて3日待つ"
    ],
    "gameReturn": "まてたバッジ",
    "lifeReturn": "衝動買いの減少",
    "expertCode": "S4",
    "expertSecondary": [
      "E6"
    ],
    "concepts": "消費行動、必要と欲求",
    "ageMin": 5,
    "ageMax": 6,
    "timeLabel": "随時",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A17",
    "domain": "nature",
    "subcategory": "いきものさがし",
    "theme": "近所の生き物",
    "habit": "週1の散歩で1種見つける",
    "choices": [
      "週1の散歩で1種見つける"
    ],
    "gameReturn": "図鑑登録＋キャラ仲間入り",
    "lifeReturn": "運動、外遊び",
    "expertCode": "E5",
    "expertSecondary": [
      "S1",
      "X2"
    ],
    "concepts": "生息地、生物多様性",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "週1",
    "frequency": "weekly",
    "withParent": false
  },
  {
    "id": "A18",
    "domain": "nature",
    "subcategory": "すみかをつくる",
    "theme": "すみか（土・水・植物）",
    "habit": "窓辺で植物を育てる",
    "choices": [
      "窓辺で植物を育てる"
    ],
    "gameReturn": "緑のキャラが成長",
    "lifeReturn": "食育、情緒",
    "expertCode": "E5",
    "expertSecondary": [
      "F1"
    ],
    "concepts": "生息地、自然への依存",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A19",
    "domain": "nature",
    "subcategory": "かわるきせつ",
    "theme": "季節の変化",
    "habit": "同じ場所を撮って比べる",
    "choices": [
      "同じ場所を撮って比べる"
    ],
    "gameReturn": "変化図鑑",
    "lifeReturn": "思い出、観察力",
    "expertCode": "X1",
    "expertSecondary": [
      "E5",
      "E2"
    ],
    "concepts": "変化の観察、気候への気づき",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "月1",
    "frequency": "monthly",
    "withParent": false
  },
  {
    "id": "A20",
    "domain": "nature",
    "subcategory": "いきものをまもる",
    "theme": "生き物を守るルール",
    "habit": "取りすぎない／ごみを持ち帰る",
    "choices": [
      "取りすぎない",
      "ごみを持ち帰る"
    ],
    "gameReturn": "守りびとの称号",
    "lifeReturn": "公園でのマナー",
    "expertCode": "E5",
    "expertSecondary": [
      "E3",
      "S3"
    ],
    "concepts": "生息地保全",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "外出時",
    "frequency": "occasion",
    "withParent": false
  },
  {
    "id": "A21",
    "domain": "nature",
    "subcategory": "おうちのいきもの",
    "theme": "飼っている生き物・外から来た生き物",
    "habit": "飼っている生き物を野外に放さない約束",
    "choices": [
      "飼っている生き物を野外に放さない約束"
    ],
    "gameReturn": "やくそくバッジ",
    "lifeReturn": "トラブルの予防",
    "expertCode": "E5",
    "expertSecondary": [
      "S4"
    ],
    "concepts": "外来種(TNFD)",
    "ageMin": 5,
    "ageMax": 6,
    "timeLabel": "1回",
    "frequency": "once",
    "withParent": false
  },
  {
    "id": "A22",
    "domain": "nature",
    "subcategory": "あめのたび",
    "theme": "雨のゆくえ",
    "habit": "雨の日に水のゆくえを観察",
    "choices": [
      "雨の日に水のゆくえを観察"
    ],
    "gameReturn": "雨の妖精",
    "lifeReturn": "親子の観察",
    "expertCode": "E4",
    "expertSecondary": [
      "X2",
      "E2"
    ],
    "concepts": "水循環",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "雨の日",
    "frequency": "occasion",
    "withParent": false
  },
  {
    "id": "A23",
    "domain": "outing",
    "subcategory": "のりものえらび",
    "theme": "乗り物のちがい",
    "habit": "近場は歩く・電車に乗る",
    "choices": [
      "近場は歩く・電車に乗る"
    ],
    "gameReturn": "乗り物キャラ",
    "lifeReturn": "交通費、運動",
    "expertCode": "E1",
    "expertSecondary": [
      "S1"
    ],
    "concepts": "移動手段と排出",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "外出時",
    "frequency": "occasion",
    "withParent": false
  },
  {
    "id": "A24",
    "domain": "outing",
    "subcategory": "ちかくのおみせ",
    "theme": "地元のお店",
    "habit": "産直や商店街を見に行く",
    "choices": [
      "産直や商店街を見に行く"
    ],
    "gameReturn": "地域図鑑",
    "lifeReturn": "地域とのふれあい",
    "expertCode": "S3",
    "expertSecondary": [
      "F1",
      "E1"
    ],
    "concepts": "地産地消、地域経済",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "月1",
    "frequency": "monthly",
    "withParent": false
  },
  {
    "id": "A25",
    "domain": "outing",
    "subcategory": "もちものじゅんび",
    "theme": "持ち物の準備",
    "habit": "水筒やエコバッグを自分で用意",
    "choices": [
      "水筒やエコバッグを自分で用意"
    ],
    "gameReturn": "準備隊バッジ",
    "lifeReturn": "購入費の削減、自立",
    "expertCode": "E6",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "使い捨て削減",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "外出時",
    "frequency": "occasion",
    "withParent": false
  },
  {
    "id": "A26",
    "domain": "outing",
    "subcategory": "しぜんスポットへ",
    "theme": "自然スポット",
    "habit": "公園・川・海を訪ねる",
    "choices": [
      "公園・川・海を訪ねる"
    ],
    "gameReturn": "ステージ解放",
    "lifeReturn": "家族の外出",
    "expertCode": "E5",
    "expertSecondary": [
      "S1",
      "S3"
    ],
    "concepts": "自然との接点",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "月1",
    "frequency": "monthly",
    "withParent": false
  },
  {
    "id": "A27",
    "domain": "protect",
    "subcategory": "からだをまもる",
    "theme": "暑さ・寒さ",
    "habit": "帽子・水分・服の調整",
    "choices": [
      "帽子・水分・服の調整"
    ],
    "gameReturn": "からだキャラ",
    "lifeReturn": "体調管理",
    "expertCode": "E2",
    "expertSecondary": [
      "S1"
    ],
    "concepts": "物理的リスク、適応",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A28",
    "domain": "protect",
    "subcategory": "もしものとき",
    "theme": "もしものとき",
    "habit": "家族で「もしものばしょ」を話す",
    "choices": [
      "家族で「もしものばしょ」を話す"
    ],
    "gameReturn": "防災キャラ",
    "lifeReturn": "備えの確認",
    "expertCode": "E2",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "レジリエンス、災害への備え",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "年数回",
    "frequency": "monthly",
    "withParent": true
  },
  {
    "id": "A29",
    "domain": "protect",
    "subcategory": "うみ・かわのごみ",
    "theme": "海や川のごみ",
    "habit": "見つけたごみを大人と一緒に拾う",
    "choices": [
      "見つけたごみを大人と一緒に拾う"
    ],
    "gameReturn": "海のキャラ",
    "lifeReturn": "清掃体験",
    "expertCode": "E3",
    "expertSecondary": [
      "E4",
      "E5"
    ],
    "concepts": "海洋ごみ、水質汚染",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "外出時",
    "frequency": "occasion",
    "withParent": true
  },
  {
    "id": "A30",
    "domain": "family",
    "subcategory": "ひとにおしえる",
    "theme": "図鑑を親に教える",
    "habit": "「おしえて」カードを見せる",
    "choices": [
      "「おしえて」カードを見せる"
    ],
    "gameReturn": "先生バッジ",
    "lifeReturn": "会話、親の学び",
    "expertCode": "X2",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "理解の共有",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "随時",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A31",
    "domain": "family",
    "subcategory": "おやこクイズ",
    "theme": "親子クイズ",
    "habit": "週末に出題し合う",
    "choices": [
      "週末に出題し合う"
    ],
    "gameReturn": "親子の称号",
    "lifeReturn": "会話",
    "expertCode": "X1",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "理解の確認",
    "ageMin": 4,
    "ageMax": 6,
    "timeLabel": "週1",
    "frequency": "weekly",
    "withParent": false
  },
  {
    "id": "A32",
    "domain": "family",
    "subcategory": "ありがとうのわ",
    "theme": "作る人・運ぶ人",
    "habit": "感謝の言葉を言う",
    "choices": [
      "感謝の言葉を言う"
    ],
    "gameReturn": "絆のキャラ",
    "lifeReturn": "感謝の習慣",
    "expertCode": "S2",
    "expertSecondary": [
      "S3",
      "X2"
    ],
    "concepts": "バリューチェーンで働く人",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A33",
    "domain": "family",
    "subcategory": "かぞくのやくそく",
    "theme": "みんなで決める",
    "habit": "今週の「やくそく」を1つ決める",
    "choices": [
      "今週の「やくそく」を1つ決める"
    ],
    "gameReturn": "家族の旗が立つ",
    "lifeReturn": "合意形成の体験",
    "expertCode": "G1",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "ガバナンスの原点",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "週1",
    "frequency": "weekly",
    "withParent": false
  },
  {
    "id": "A34",
    "domain": "family",
    "subcategory": "みんなのぶん",
    "theme": "分け合い",
    "habit": "おやつや道具を分ける・順番を守る",
    "choices": [
      "おやつや道具を分ける・順番を守る"
    ],
    "gameReturn": "なかよしキャラ",
    "lifeReturn": "公平感",
    "expertCode": "S2",
    "expertSecondary": [
      "S3"
    ],
    "concepts": "公平、分配",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "随時",
    "frequency": "daily",
    "withParent": false
  },
  {
    "id": "A35",
    "domain": "family",
    "subcategory": "ほんとかな",
    "theme": "ことばと中身",
    "habit": "パッケージのことばを探し「どういう意味？」と聞く",
    "choices": [
      "パッケージのことばを探し「どういう意味？」と聞く"
    ],
    "gameReturn": "ことば探偵",
    "lifeReturn": "誤認に気づく力",
    "expertCode": "S4",
    "expertSecondary": [
      "X1"
    ],
    "concepts": "環境主張の読み解き",
    "ageMin": 5,
    "ageMax": 6,
    "timeLabel": "買い物時",
    "frequency": "occasion",
    "withParent": false
  },
  {
    "id": "A36",
    "domain": "family",
    "subcategory": "かぞえたいけん",
    "theme": "数える・見える化",
    "habit": "1日のごみ袋の数や電気の使い方を数える",
    "choices": [
      "1日のごみ袋の数や電気の使い方を数える"
    ],
    "gameReturn": "かぞえ隊",
    "lifeReturn": "家計・見える化",
    "expertCode": "X1",
    "expertSecondary": [
      "E6",
      "E1"
    ],
    "concepts": "指標と目標",
    "ageMin": 5,
    "ageMax": 6,
    "timeLabel": "週1",
    "frequency": "weekly",
    "withParent": false
  },
  {
    "id": "A37",
    "domain": "family",
    "subcategory": "つながりのえ",
    "theme": "つながりマップ",
    "habit": "1つのモノの「どこから来て、どこへ行く？」を絵に描く",
    "choices": [
      "1つのモノの「どこから来て、どこへ行く？」を絵に描く"
    ],
    "gameReturn": "つながり博士",
    "lifeReturn": "理解の定着",
    "expertCode": "X2",
    "expertSecondary": [
      "E6"
    ],
    "concepts": "バリューチェーン、依存と影響",
    "ageMin": 5,
    "ageMax": 6,
    "timeLabel": "月1",
    "frequency": "monthly",
    "withParent": false
  },
  {
    "id": "A38",
    "domain": "family",
    "subcategory": "しぜんにありがとう",
    "theme": "自然に助けてもらっていること",
    "habit": "寝る前に自然に助けてもらったことを3つ言う",
    "choices": [
      "寝る前に自然に助けてもらったことを3つ言う"
    ],
    "gameReturn": "感謝のキャラ",
    "lifeReturn": "情緒、感謝",
    "expertCode": "X2",
    "expertSecondary": [
      "E5"
    ],
    "concepts": "自然への依存",
    "ageMin": 3,
    "ageMax": 6,
    "timeLabel": "毎日",
    "frequency": "daily",
    "withParent": false
  }
];

export const EXPERT_CATEGORIES: ExpertCategory[] = [
  {
    "code": "E1",
    "name": "気候変動の緩和（温室効果ガス・エネルギー）",
    "axis": "環境課題"
  },
  {
    "code": "E2",
    "name": "気候変動への適応・レジリエンス（暑さ・豪雨・災害への備え）",
    "axis": "環境課題"
  },
  {
    "code": "E3",
    "name": "汚染（大気・水・土壌・化学物質）",
    "axis": "環境課題"
  },
  {
    "code": "E4",
    "name": "水・海洋資源",
    "axis": "環境課題"
  },
  {
    "code": "E5",
    "name": "生物多様性・生態系（生息地・種・外来種・土地利用）",
    "axis": "環境課題"
  },
  {
    "code": "E6",
    "name": "資源利用・循環経済（資源・廃棄物・ライフサイクル）",
    "axis": "環境課題"
  },
  {
    "code": "F1",
    "name": "食と農（フードシステム）",
    "axis": "横断（環境×社会）"
  },
  {
    "code": "S1",
    "name": "健康・ウェルビーイング",
    "axis": "社会課題"
  },
  {
    "code": "S2",
    "name": "公正・人権（作る人への配慮・分け合い）",
    "axis": "社会課題"
  },
  {
    "code": "S3",
    "name": "地域・コミュニティ・つながり",
    "axis": "社会課題"
  },
  {
    "code": "S4",
    "name": "消費者としての選択・情報リテラシー（誤認・グリーンウォッシュ含む）",
    "axis": "社会課題"
  },
  {
    "code": "G1",
    "name": "ルール・意思決定・合意形成",
    "axis": "ガバナンス"
  },
  {
    "code": "X1",
    "name": "ものさし（測る・見える化・目標）",
    "axis": "横断（認知・行動）"
  },
  {
    "code": "X2",
    "name": "つながり・依存と影響の認識",
    "axis": "横断（認知・行動）"
  }
];
