using System;
using System.Collections.Generic;
using System.Linq;

// 島に置けるもの（家具・小物）の一覧と、もらえるもの・置ける場所の決まり。ランダムは使わない。
namespace Otetsudai.Core
{
    public class GoodsDef
    {
        public readonly string id;
        public readonly string name;
        /// <summary>true＝小物（モンスターのおねがいでもらう。たくさん並べて楽しい）／false＝家具</summary>
        public readonly bool small;
        /// <summary>めずらしさ（Goods.TierNames の番号）</summary>
        public readonly int tier;
        /// <summary>場所をとる大きさ（半径）</summary>
        public readonly float radius;
        /// <summary>色ちがいの数</summary>
        public readonly int colors;

        public GoodsDef(string id, string name, bool small, int tier, float radius, int colors)
        {
            this.id = id;
            this.name = name;
            this.small = small;
            this.tier = tier;
            this.radius = radius;
            this.colors = colors;
        }
    }

    public static class Goods
    {
        public static readonly string[] TierNames = { "ふつう", "すてき", "とくべつ", "でんせつ" };

        /// <summary>おねがいを合計で何回きいたら出るか</summary>
        public static readonly int[] TierTotals = { 0, 30, 100, 250 };

        public static readonly string[] ColorNames = { "ももいろ", "そらいろ", "きいろ", "みどり" };

        /// <summary>モンスターのおねがい1回でもらえる小物の数</summary>
        public const int SmallCount = 3;

        public static readonly GoodsDef[] All =
        {
            new GoodsDef("chair", "いす", false, 0, 0.55f, 4),
            new GoodsDef("table", "つくえ", false, 0, 0.8f, 4),
            new GoodsDef("bench", "ベンチ", false, 0, 0.9f, 4),
            new GoodsDef("flowerbed", "はなだん", false, 0, 0.9f, 4),
            new GoodsDef("lamp", "あかり", false, 0, 0.4f, 4),
            new GoodsDef("mailbox", "ポスト", false, 0, 0.45f, 4),
            new GoodsDef("swing", "ブランコ", false, 1, 1.3f, 4),
            new GoodsDef("fountain", "ふんすい", false, 1, 1.4f, 4),
            new GoodsDef("tent", "テント", false, 1, 1.3f, 4),
            new GoodsDef("seesaw", "シーソー", false, 1, 1.3f, 4),

            new GoodsDef("flower", "おはな", true, 0, 0.25f, 4),
            new GoodsDef("tulip", "チューリップ", true, 0, 0.25f, 4),
            new GoodsDef("mushroom", "きのこ", true, 0, 0.25f, 4),
            new GoodsDef("fence", "さく", true, 0, 0.3f, 4),
            new GoodsDef("shell", "かいがら", true, 0, 0.25f, 4),
            new GoodsDef("stone", "いし", true, 0, 0.3f, 1),
            new GoodsDef("step", "とびいし", true, 0, 0.35f, 1),
            new GoodsDef("bush", "しげみ", true, 0, 0.45f, 1),
            new GoodsDef("stump", "きりかぶ", true, 0, 0.4f, 1),
            new GoodsDef("pumpkin", "かぼちゃ", true, 0, 0.35f, 1),
        };

        public static GoodsDef Find(string id) => All.FirstOrDefault(g => g.id == id);

        public static string FullName(GoodsDef g, int color) => g.colors > 1 ? ColorNames[color % ColorNames.Length] + "の " + g.name : g.name;

        /// <summary>いま出るいちばん上のめずらしさ（品物がまだ無い段は出ない）</summary>
        public static int UnlockedTier(int total)
        {
            int tier = 0;
            for (int i = 1; i < TierTotals.Length; i++) if (total >= TierTotals[i] && All.Any(g => g.tier == i)) tier = i;
            return tier;
        }

        /// <summary>つぎに出るめずらしさ。無ければ -1</summary>
        public static int NextTier(int total)
        {
            int next = UnlockedTier(total) + 1;
            return next < TierTotals.Length && All.Any(g => g.tier == next) ? next : -1;
        }

        /// <summary>
        /// もらえるものを決める。まだ持っていない種類 → まだ持っていない色 → 日付のハッシュ の順。
        /// tier が -1 なら、出ているめずらしさのどれでもよい
        /// </summary>
        public static (GoodsDef goods, int color) Pick(ChildState child, bool small, int tier, string seed, ICollection<string> exclude)
        {
            int unlocked = UnlockedTier(child.total);
            var candidates = All.Where(g => g.small == small && !exclude.Contains(g.id) && (tier < 0 ? g.tier <= unlocked : g.tier == tier));
            return candidates
                .SelectMany(g => Enumerable.Range(0, g.colors).Select(c => (goods: g, color: c)))
                .OrderBy(x => child.OwnedCount(x.goods.id, -1))
                .ThenBy(x => child.OwnedCount(x.goods.id, x.color))
                .ThenBy(x => Rules.Hash(seed + x.goods.id + x.color))
                .ThenBy(x => x.goods.id, StringComparer.Ordinal).ThenBy(x => x.color)
                .First();
        }
    }

    /// <summary>場所をとっている丸（建物・木・分身など）</summary>
    public struct Circle
    {
        public float x, z, r;
        public Circle(float x, float z, float r) { this.x = x; this.z = z; this.r = r; }
    }

    /// <summary>島に置く・動かす・しまう</summary>
    public static class Placement
    {
        /// <summary>置く位置のきざみ（小さな手でも、きれいに並ぶ）</summary>
        public const float Grid = 0.5f;

        public static float Snap(float v) => (float)Math.Round(v / Grid) * Grid;

        /// <summary>そこに置けるか。ignore は、いま動かしているもの</summary>
        public static bool IsFree(ChildState child, GoodsDef goods, float x, float z, float islandRadius, IEnumerable<Circle> blocked, PlacedGoods ignore = null)
        {
            if (Math.Sqrt(x * x + z * z) + goods.radius > islandRadius) return false;
            foreach (var c in blocked) if (Near(x, z, c.x, c.z, goods.radius + c.r)) return false;
            foreach (var p in child.placed)
            {
                if (p == ignore || p.island != child.island) continue;
                var other = Goods.Find(p.goodsId);
                if (other != null && Near(x, z, p.x, p.z, goods.radius + other.radius)) return false;
            }
            return true;
        }

        static bool Near(float ax, float az, float bx, float bz, float r)
        {
            float dx = ax - bx, dz = az - bz;
            return dx * dx + dz * dz < r * r - 0.0001f;
        }

        /// <summary>(x, z) からいちばん近い、置ける所をさがす。無ければ false（そのときは元の位置のまま）</summary>
        public static bool FindFree(ChildState child, GoodsDef goods, ref float x, ref float z, float islandRadius, List<Circle> blocked, float maxDistance = 8f)
        {
            float cx = Snap(x), cz = Snap(z);
            int n = (int)(maxDistance / Grid);
            float best = float.MaxValue, bx = cx, bz = cz;
            for (int i = -n; i <= n; i++)
                for (int j = -n; j <= n; j++)
                {
                    float px = cx + i * Grid, pz = cz + j * Grid;
                    float d = i * i + j * j;
                    if (d < best && IsFree(child, goods, px, pz, islandRadius, blocked)) { best = d; bx = px; bz = pz; }
                }
            x = bx;
            z = bz;
            return best < float.MaxValue;
        }

        /// <summary>かばんから出して置く</summary>
        public static PlacedGoods Place(ChildState child, string goodsId, int color, float x, float z, float yaw)
        {
            if (!child.TakeGoods(goodsId, color)) throw new GameException("かばんに ないよ");
            var p = new PlacedGoods { goodsId = goodsId, color = color, x = x, z = z, yaw = yaw, island = child.island };
            child.placed.Add(p);
            return p;
        }

        /// <summary>しまう（かばんに戻る。なくならない）</summary>
        public static void PutAway(ChildState child, PlacedGoods p)
        {
            if (child.placed.Remove(p)) child.AddGoods(p.goodsId, p.color);
        }
    }
}
