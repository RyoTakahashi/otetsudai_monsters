using System;
using System.Collections.Generic;
using System.Linq;

// 出会いの条件（主役以外の仲間）。ランダムは使わず、記録と日付だけで決まる。
// 条件コードは「;」でつなぎ、全部そろったら出会う（シート「ステータス」に書き方の表あり）:
//   steps:N                 主役（足あとのしくみ。ここでは見ない）
//   nakayoshi:キャラID:段階  その仲間と、なかよし段階が それ以上
//   resident:ID,ID          書いた仲間が ぜんぶ むらにいる
//   season:summer,rainy     いまの季節が どれか
//   did:行動ID              いま記録した行動が それ
//   sameday:行動ID,行動ID   同じ日に ぜんぶ記録した
//   count:行動ID:N          その行動を通算 N 回
//   days:行動ID:N           その行動をした日が N 日
//   domaincount:領域ID:N    その領域の行動を通算 N 回
//   manual:...              アプリだけでは判定しない（保護者の確認・地域の QR など。あとで作る）
namespace Otetsudai.Core
{
    public static class Encounter
    {
        /// <summary>条件がそろっているか。わからない書き方や manual は「そろわない」</summary>
        public static bool Met(ContentData content, ChildState child, string code, string didActionId, DateTime now, ICollection<string> justArrived = null)
        {
            // いま引っ越してきたばかりの仲間は、まだ「いない」ものとして見る（同じ記録で続けて出会わない）
            Resident Find(string id) => justArrived != null && justArrived.Contains(id) ? null : child.FindResident(id);
            if (string.IsNullOrEmpty(code)) return false;
            string date = Rules.DateKey(now);
            foreach (var raw in code.Split(';'))
            {
                var part = raw.Trim();
                if (part.Length == 0) continue;
                var bits = part.Split(':');
                string key = bits[0];
                string arg = bits.Length > 1 ? bits[1] : "";
                int n = bits.Length > 2 && int.TryParse(bits[2], out var v) ? v : 1;
                switch (key)
                {
                    case "nakayoshi":
                    {
                        var r = Find(arg);
                        if (r == null || Engine.NakayoshiLevel(r.affection) < n) return false;
                        break;
                    }
                    case "resident":
                        if (List(arg).Any(id => Find(id) == null)) return false;
                        break;
                    case "season":
                        if (!List(arg).Contains(Rules.Season(now))) return false;
                        break;
                    case "did":
                        if (didActionId != arg) return false;
                        break;
                    case "sameday":
                        if (List(arg).Any(a => !Engine.IsDoneOn(child, a, date))) return false;
                        break;
                    case "count":
                        if (child.records.Count(r => r.actionId == arg) < n) return false;
                        break;
                    case "days":
                        if (child.records.Where(r => r.actionId == arg).Select(r => r.date).Distinct().Count() < n) return false;
                        break;
                    case "domaincount":
                        if (child.records.Count(r => DomainOf(content, r.actionId) == arg) < n) return false;
                        break;
                    default: // steps（主役は足あとで出会う）・manual・知らない書き方
                        return false;
                }
            }
            return true;
        }

        /// <summary>いまの記録で出会える、まだ住んでいない仲間（主役以外）</summary>
        public static List<CharacterDef> NewlyMet(ContentData content, ChildState child, string didActionId, DateTime now, ICollection<string> justArrived = null) =>
            content.characters
                .Where(c => !c.IsLead && child.FindResident(c.id) == null && Met(content, child, c.condition, didActionId, now, justArrived))
                .OrderBy(c => c.id, StringComparer.Ordinal)
                .ToList();

        static IEnumerable<string> List(string arg) => arg.Split(',').Select(x => x.Trim()).Where(x => x.Length > 0);

        static string DomainOf(ContentData content, string actionId)
        {
            foreach (var a in content.actions) if (a.id == actionId) return a.domain;
            return null;
        }
    }
}
