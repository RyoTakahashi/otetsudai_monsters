using System;
using System.Collections.Generic;

// 保存するデータ。Unity の JsonUtility でそのまま保存できる形（フィールド・List・配列のみ）。
namespace Otetsudai.Core
{
    [Serializable]
    public class GameState
    {
        public int version = Rules.StateVersion;
        public List<ChildState> children = new List<ChildState>();
        public string activeChildId;

        public ChildState Active
        {
            get
            {
                foreach (var c in children) if (c.id == activeChildId) return c;
                if (children.Count == 0) throw new GameException("こどもが いないよ");
                return children[0];
            }
        }
    }

    [Serializable]
    public class AvatarLook
    {
        // どれも色や形の一覧（Look.cs）の番号
        public int hairStyle;
        public int hair;
        public int skin;
        /// <summary>0 Tシャツ／1 ワンピース／2 オーバーオール</summary>
        public int outfit;
        public int shirt;
        public int pants;
        public int shoes;
        /// <summary>0 なし／1 キャップ／2 リボン／3 めがね／4 おはな／5 ニットぼう</summary>
        public int hat;

        public AvatarLook Clone() => (AvatarLook)MemberwiseClone();
    }

    [Serializable]
    public class ChildState
    {
        public string id;
        public string name;
        public int age;
        /// <summary>いまいる島（Islands.All の番号）</summary>
        public int island;
        /// <summary>きいた おねがいの合計（めずらしい家具が出る目安。減らない）</summary>
        public int total;
        public AvatarLook avatar = new AvatarLook();
        public List<Resident> residents = new List<Resident>();
        public List<RecordEntry> records = new List<RecordEntry>();
        /// <summary>保護者が非表示にした行動</summary>
        public List<string> hiddenActions = new List<string>();
        /// <summary>かばんの中身</summary>
        public List<GoodsStack> bag = new List<GoodsStack>();
        /// <summary>島に置いたもの</summary>
        public List<PlacedGoods> placed = new List<PlacedGoods>();
        /// <summary>きょうのおねがい（その日の最初に決めて、日が変わるまで変えない）</summary>
        public DayPlan today = new DayPlan();

        public Resident FindResident(string characterId)
        {
            foreach (var r in residents) if (r.characterId == characterId) return r;
            return null;
        }

        /// <summary>かばんにある数</summary>
        public int BagCount(string goodsId, int color)
        {
            foreach (var s in bag) if (s.goodsId == goodsId && s.color == color) return s.count;
            return 0;
        }

        /// <summary>かばん＋島に置いた数。color が -1 なら全部の色</summary>
        public int OwnedCount(string goodsId, int color)
        {
            int n = 0;
            foreach (var s in bag) if (s.goodsId == goodsId && (color < 0 || s.color == color)) n += s.count;
            foreach (var p in placed) if (p.goodsId == goodsId && (color < 0 || p.color == color)) n++;
            return n;
        }

        public void AddGoods(string goodsId, int color, int count = 1)
        {
            foreach (var s in bag) if (s.goodsId == goodsId && s.color == color) { s.count += count; return; }
            bag.Add(new GoodsStack { goodsId = goodsId, color = color, count = count });
        }

        public bool TakeGoods(string goodsId, int color)
        {
            for (int i = 0; i < bag.Count; i++)
            {
                if (bag[i].goodsId != goodsId || bag[i].color != color || bag[i].count <= 0) continue;
                if (--bag[i].count == 0) bag.RemoveAt(i);
                return true;
            }
            return false;
        }
    }

    /// <summary>島に住んでいる仲間</summary>
    [Serializable]
    public class Resident
    {
        public string characterId;
        public string movedInDate;
        /// <summary>なかよし（おねがいをきくと 1 増える。見た目の飾りも、これで決まる）</summary>
        public int affection;
    }

    /// <summary>かばんの中の1種類（色ごと）と数</summary>
    [Serializable]
    public class GoodsStack
    {
        public string goodsId;
        public int color;
        public int count;
    }

    /// <summary>島に置いたもの1つ</summary>
    [Serializable]
    public class PlacedGoods
    {
        public string goodsId;
        public int color;
        public float x;
        public float z;
        public float yaw;
        public int island;
    }

    [Serializable]
    public class RecordEntry
    {
        public string actionId;
        public int choice;
        public string date;
        /// <summary>ISO 8601</summary>
        public string at;
        /// <summary>おねがいをした仲間（けいじばんなら空）</summary>
        public string requesterId;
    }

    [Serializable]
    public class DayPlan
    {
        public string date;
        public List<DailyRequest> requests = new List<DailyRequest>();
    }

    /// <summary>きょうのおねがいの1つ。ごほうびも最初に決まっていて、先に見せる</summary>
    [Serializable]
    public class DailyRequest
    {
        public string actionId;
        /// <summary>頼んだ仲間。空なら けいじばん</summary>
        public string requesterId;
        /// <summary>ごほうびの仲間。空なら goodsId がごほうび</summary>
        public string friendId;
        public string goodsId;
        public int color;
        public int count;
        public bool done;

        public bool IsBoard => string.IsNullOrEmpty(requesterId);
        public bool IsFriend => !string.IsNullOrEmpty(friendId);
    }

    /// <summary>画面に伝える出来事（演出のきっかけ）</summary>
    public class GameEvent
    {
        /// <summary>仲間が引っ越してきた</summary>
        public const string MoveIn = "moveIn";
        /// <summary>家具・小物をもらった（value＝数）</summary>
        public const string Got = "got";
        /// <summary>なかよしの段階が上がった（value＝段階）</summary>
        public const string Nakayoshi = "nakayoshi";
        /// <summary>めずらしい家具が出るようになった（value＝Goods.TierNames の番号）</summary>
        public const string Tier = "tier";

        public string type;
        public string characterId;
        public string goodsId;
        public int color;
        public int value;
    }
}
