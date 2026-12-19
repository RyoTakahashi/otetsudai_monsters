using System;
using System.Globalization;

// 数値の決まり。調整はここだけで行う。
namespace Otetsudai.Core
{
    public static class Rules
    {
        public const int StateVersion = 6;

        /// <summary>出会いに必要な足あと（同じ行動を何回やると引っ越してくるか）</summary>
        public const int EncounterPoints = 3;

        /// <summary>きょうのおねがいの数</summary>
        public const int DailyRequestCount = 5;

        /// <summary>いきかわり（育ち）の段階の境目。おねがいの重みの合計</summary>
        public static readonly int[] IkikawariThresholds = { 6, 20, 45 };

        /// <summary>なかよしの段階の境目（おねがいを聞いた回数など）</summary>
        public static readonly int[] NakayoshiThresholds = { 0, 3, 8, 15 };
        public static readonly string[] NakayoshiNames = { "はじめまして", "きづく", "ちかづく", "ぎゅっ" };

        /// <summary>最初からむらに住んでいる仲間</summary>
        public const string StarterCharacterId = "c_X01";

        /// <summary>むらの場所（領域の順：eat, water_energy, things, nature, outing, protect, family）</summary>
        public static readonly string[] PlaceNames = { "はたけ", "いずみと かざぐるま", "なおしや", "もり", "みち と バスてい", "みはりだい", "ひろば" };
        public const int PlazaIndex = 6;

        /// <summary>ステータス（6つ）。番号はシートの並び</summary>
        public static readonly string[] StatNames = { "たりる", "めぐる", "まもる", "つながる", "たのしむ", "たしかめる" };

        /// <summary>3〜4歳向けに3色にまとめる：0 みどり（たりる・めぐる）／1 あお（まもる・たしかめる）／2 ももいろ（つながる・たのしむ）</summary>
        public static int StatGroup(int stat)
        {
            switch (stat)
            {
                case 0: case 1: return 0;
                case 2: case 5: return 1;
                default: return 2;
            }
        }
        public static readonly string[] StatGroupNames = { "みどり", "あお", "ももいろ" };

        /// <summary>おねがいに合う色の仲間を連れていったときのおまけ：連れていった仲間の なかよし・育ち</summary>
        public const int HelperBonus = 2;

        /// <summary>同じおまけ：まだ会っていない主役なら足あとが余分に進む。もう住んでいれば、主役の なかよしが余分に増える</summary>
        public const int HelperExtraSteps = 1;

        /// <summary>おみやげ（そざい）。連れていった仲間の領域で決まる（領域の順：eat, water_energy, things, nature, outing, protect, family）</summary>
        public static readonly string[] MaterialNames = { "きのみ", "しずく", "ぬのきれ", "はっぱ", "こいし", "どんぐり", "リボン" };

        /// <summary>季節（日本の暦）：spring 3〜5月／rainy 6月／summer 7〜8月／autumn 9〜11月／winter 12〜2月</summary>
        public static string Season(DateTime t)
        {
            int m = t.Month;
            if (m >= 3 && m <= 5) return "spring";
            if (m == 6) return "rainy";
            if (m <= 8 && m >= 7) return "summer";
            if (m >= 9 && m <= 11) return "autumn";
            return "winter";
        }

        public static string DateKey(DateTime t) => t.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

        /// <summary>FNV-1a。日付や ID から決まる並び替えに使う（ランダムは使わない）</summary>
        public static uint Hash(string s)
        {
            unchecked
            {
                uint h = 2166136261;
                foreach (char ch in s) h = (h ^ ch) * 16777619;
                return h;
            }
        }
    }

    public enum DayPhase { Morning, Day, Evening, Night }

    public static class Clock
    {
        /// <summary>実際の時刻 → 朝・昼・夕・夜</summary>
        public static DayPhase PhaseOf(DateTime t)
        {
            int h = t.Hour;
            if (h >= 5 && h < 10) return DayPhase.Morning;
            if (h >= 10 && h < 16) return DayPhase.Day;
            if (h >= 16 && h < 19) return DayPhase.Evening;
            return DayPhase.Night;
        }

        public static string PhaseName(DayPhase p)
        {
            switch (p)
            {
                case DayPhase.Morning: return "あさ";
                case DayPhase.Day: return "ひる";
                case DayPhase.Evening: return "ゆうがた";
                default: return "よる";
            }
        }
    }
}
