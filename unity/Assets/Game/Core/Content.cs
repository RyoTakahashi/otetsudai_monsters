using System;
using System.Collections.Generic;

// ゲームの中身（シート＋extras から書き出した content.json）。UnityEngine に依存しない。
// 正本はスプレッドシート。更新手順は unity/README.md を参照。
namespace Otetsudai.Core
{
    [Serializable]
    public class DomainDef
    {
        public string id;
        public string kidName;
        public string emoji;
        public string color;
    }

    [Serializable]
    public class ActionDef
    {
        public string id;
        public string domain;
        /// <summary>sustainability / help / kindness（シートの「区分」列）</summary>
        public string category;
        public string subcategory;
        public string emoji;
        /// <summary>子ども向けの行動名（「／」区切りの選択肢）</summary>
        public string[] choices;
        /// <summary>daily / occasion / weekly / monthly / once</summary>
        public string frequency;
        public int weight;
        public int ageMin;
        public int ageMax;
        public bool withParent;
        public string kid;
        public string talk;
        /// <summary>おねがいに合うステータス（主役の主ステータス。Rules.StatNames の番号）</summary>
        public int stat;
    }

    [Serializable]
    public class CharacterDef
    {
        public string id;
        public string actionId;
        public string domain;
        public string name;
        public string description;
        /// <summary>round / drop / sprout / tall / wide / star</summary>
        public string shape;
        public string favorite;
        /// <summary>lead（主役）/ friend（なかよし）/ trouble（こまりごと）/ link（つなぎ）/ secret（ひみつ）</summary>
        public string role;
        /// <summary>主・副のステータス（Rules.StatNames の番号）</summary>
        public int stat;
        public int stat2;
        /// <summary>出会いの条件コード（シート「ファミリー骨格」の S 列。書き方は Encounter.cs）</summary>
        public string condition;
        /// <summary>図鑑の予告（影絵の一言）</summary>
        public string hint;
        /// <summary>こまりごと：助けたあとの一言</summary>
        public string helped;

        public bool IsLead => string.IsNullOrEmpty(role) || role == "lead";
    }

    [Serializable]
    public class GiftDef
    {
        public string id;
        public string emoji;
        public string name;
    }

    [Serializable]
    public class ContentData
    {
        public int version;
        public DomainDef[] domains;
        public ActionDef[] actions;
        public CharacterDef[] characters;
        public GiftDef[] gifts;

        [NonSerialized] Dictionary<string, ActionDef> actionById;
        [NonSerialized] Dictionary<string, CharacterDef> charById;

        void Index()
        {
            if (actionById != null) return;
            actionById = new Dictionary<string, ActionDef>();
            foreach (var a in actions) actionById[a.id] = a;
            charById = new Dictionary<string, CharacterDef>();
            foreach (var c in characters) charById[c.id] = c;
        }

        public ActionDef Action(string id)
        {
            Index();
            if (!actionById.TryGetValue(id, out var a)) throw new GameException("unknown action " + id);
            return a;
        }

        public CharacterDef Character(string id)
        {
            Index();
            if (!charById.TryGetValue(id, out var c)) throw new GameException("unknown character " + id);
            return c;
        }

        public CharacterDef CharacterForAction(string actionId) => Character("c_" + actionId);

        public DomainDef Domain(string id)
        {
            foreach (var d in domains) if (d.id == id) return d;
            throw new GameException("unknown domain " + id);
        }

        public int DomainIndex(string id)
        {
            for (int i = 0; i < domains.Length; i++) if (domains[i].id == id) return i;
            return -1;
        }
    }

    public static class ContentJson
    {
        public static ContentData Parse(string json)
        {
#if UNITY_5_3_OR_NEWER
            var data = UnityEngine.JsonUtility.FromJson<ContentData>(json);
#else
            var data = System.Text.Json.JsonSerializer.Deserialize<ContentData>(json, new System.Text.Json.JsonSerializerOptions { IncludeFields = true });
#endif
            if (data == null || data.actions == null || data.actions.Length == 0) throw new GameException("content.json が読めません");
            return data;
        }
    }

    public class GameException : Exception
    {
        public GameException(string message) : base(message) { }
    }
}
