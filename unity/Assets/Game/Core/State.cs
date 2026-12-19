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
        public AvatarLook avatar = new AvatarLook();
        public List<Resident> residents = new List<Resident>();
        public List<Footprint> footprints = new List<Footprint>();
        public List<RecordEntry> records = new List<RecordEntry>();
        /// <summary>保護者が非表示にした行動</summary>
        public List<string> hiddenActions = new List<string>();
        /// <summary>かばんの中身（おみやげの そざい）。古いセーブには無いので null のこともある</summary>
        public List<ItemStack> items = new List<ItemStack>();

        public int ItemCount(int material)
        {
            if (items == null) return 0;
            foreach (var i in items) if (i.material == material) return i.count;
            return 0;
        }

        public void AddItem(int material, int count = 1)
        {
            if (items == null) items = new List<ItemStack>();
            foreach (var i in items) if (i.material == material) { i.count += count; return; }
            items.Add(new ItemStack { material = material, count = count });
        }

        public Resident FindResident(string characterId)
        {
            foreach (var r in residents) if (r.characterId == characterId) return r;
            return null;
        }

        public int FootprintsOf(string actionId)
        {
            foreach (var f in footprints) if (f.actionId == actionId) return f.points;
            return 0;
        }
    }

    /// <summary>むらに住んでいる仲間</summary>
    [Serializable]
    public class Resident
    {
        public string characterId;
        public string movedInDate;
        public int affection;
        /// <summary>おねがいの重みの合計（いきかわりに使う）</summary>
        public int growth;
        /// <summary>いきかわりの段階（0 から）</summary>
        public int stage;
    }

    /// <summary>かばんの そざい（Rules.MaterialNames の番号）と数</summary>
    [Serializable]
    public class ItemStack
    {
        public int material;
        public int count;
    }

    /// <summary>まだ住んでいない仲間への足あと</summary>
    [Serializable]
    public class Footprint
    {
        public string actionId;
        public int points;
    }

    [Serializable]
    public class RecordEntry
    {
        public string actionId;
        public int choice;
        public string date;
        /// <summary>ISO 8601</summary>
        public string at;
        /// <summary>おねがいをした仲間</summary>
        public string requesterId;
    }

    /// <summary>画面に伝える出来事（演出のきっかけ）</summary>
    [Serializable]
    public class GameEvent
    {
        public const string Thanks = "thanks";
        public const string Footprint = "footprint";
        public const string MoveIn = "moveIn";
        public const string Grow = "grow";
        public const string Nakayoshi = "nakayoshi";
        /// <summary>おねがいに合う色の仲間が、いっしょに来てくれた（value＝増えた なかよし）</summary>
        public const string Helper = "helper";
        /// <summary>そのおかげで、主役の足あとが余分に進んだ（value＞0：進んだ数）／主役と もっと なかよしに なった（value＝0）</summary>
        public const string Boost = "boost";
        /// <summary>連れていった仲間からの おみやげ（value＝そざいの番号）</summary>
        public const string Gift = "gift";

        public string type;
        public string characterId;
        public int value;

        public GameEvent(string type, string characterId, int value = 0)
        {
            this.type = type;
            this.characterId = characterId;
            this.value = value;
        }
    }

    /// <summary>きょうのおねがい（けいじばん）の1つ</summary>
    public class DailyRequest
    {
        public int slot;
        public string actionId;
        public string requesterId;
        public bool done;
    }
}
