using System;
using System.Collections.Generic;
using System.Linq;

// むらのルール。UnityEngine に依存しない（テストは tools/core-tests と Unity の EditMode の両方で動く）。
// 時刻は引数でもらう（DateTime.Now を直接見ない）。ランダムは使わず、日付と ID のハッシュで決める。
namespace Otetsudai.Core
{
    public static class Engine
    {
        public static GameState NewGame(string childName, int age, DateTime now)
        {
            var child = new ChildState { id = "child-1", name = childName, age = age };
            child.residents.Add(new Resident { characterId = Rules.StarterCharacterId, movedInDate = Rules.DateKey(now) });
            return new GameState { children = { child }, activeChildId = child.id };
        }

        public static bool IsVisible(ChildState child, ActionDef a) =>
            child.age >= a.ageMin && child.age <= a.ageMax && !child.hiddenActions.Contains(a.id);

        public static bool IsDoneOn(ChildState child, string actionId, string date) =>
            child.records.Any(r => r.actionId == actionId && r.date == date);

        static bool IsBoardFrequency(ActionDef a) => a.frequency == "daily" || a.frequency == "occasion";

        static IEnumerable<ActionDef> Seeded(IEnumerable<ActionDef> list, string seed) =>
            list.OrderBy(a => Rules.Hash(seed + a.id)).ThenBy(a => a.id, StringComparer.Ordinal);

        /// <summary>
        /// きょうのおねがい（5つ）。日付で決まる。
        /// 枠1・2＝コア習慣（サステナの毎日の行動）、枠3＝むらの仲間の小分類、枠4＝お手伝い、枠5＝やさしさ。
        /// </summary>
        public static List<DailyRequest> DailyRequests(ContentData content, ChildState child, string date)
        {
            string seed = child.id + ":" + date + ":";
            var pool = content.actions.Where(a => IsVisible(child, a) && IsBoardFrequency(a)).ToList();
            var chosen = new List<ActionDef>();

            void Take(IEnumerable<ActionDef> candidates, string slotSeed, int count)
            {
                foreach (var a in Seeded(candidates.Where(x => !chosen.Contains(x)), seed + slotSeed).Take(count)) chosen.Add(a);
            }

            Take(pool.Where(a => a.category == "sustainability" && a.frequency == "daily"), "core", 2);
            var residentActions = new HashSet<string>(child.residents.Select(r => content.Character(r.characterId).actionId).Where(id => !string.IsNullOrEmpty(id)));
            int before = chosen.Count;
            Take(pool.Where(a => residentActions.Contains(a.id)), "resident", 1);
            if (chosen.Count == before) Take(pool.Where(a => a.category == "sustainability"), "resident", 1);
            Take(pool.Where(a => a.category == "help"), "help", 1);
            Take(pool.Where(a => a.category == "kindness"), "kindness", 1);

            var list = new List<DailyRequest>();
            for (int i = 0; i < chosen.Count; i++)
            {
                list.Add(new DailyRequest
                {
                    slot = i + 1,
                    actionId = chosen[i].id,
                    requesterId = RequesterFor(content, child, chosen[i], seed),
                    done = IsDoneOn(child, chosen[i].id, date),
                });
            }
            return list;
        }

        /// <summary>おねがいをする仲間：その行動の仲間が住んでいれば本人、いなければ同じ領域の仲間、それもいなければだれか</summary>
        static string RequesterFor(ContentData content, ChildState child, ActionDef a, string seed)
        {
            string own = content.CharacterForAction(a.id).id;
            if (child.FindResident(own) != null) return own;
            var ordered = child.residents.OrderBy(r => Rules.Hash(seed + a.id + r.characterId)).ThenBy(r => r.characterId, StringComparer.Ordinal).ToList();
            var sameDomain = ordered.FirstOrDefault(r => content.Character(r.characterId).domain == a.domain);
            return (sameDomain ?? ordered.First()).characterId;
        }

        /// <summary>おねがいを持っている仲間（頭に「！」）</summary>
        public static HashSet<string> RequestersWithOpenRequests(ContentData content, ChildState child, string date) =>
            new HashSet<string>(DailyRequests(content, child, date).Where(r => !r.done).Select(r => r.requesterId));

        /// <summary>
        /// 「できた」を記録する。頼んだ仲間がなかよくなり育つ。まだ住んでいない仲間なら足あとが増え、そろうと引っ越してくる。
        /// helperId：「いっしょに あるこう」で連れてきた仲間。おねがいに合う色（ステータス）なら、おまけで なかよし・育ちが増える。
        /// 合う仲間がいなくても記録はいつもどおり（ステータスで行動を選ばせない。design-v3 8b章）。
        /// 記録のあと、条件がそろった仲間（なかよし・こまりごと・つなぎ・ひみつ）が引っ越してくる。
        /// state を直接書きかえる（保存は呼び出し側）。
        /// </summary>
        public static List<GameEvent> Record(ContentData content, GameState state, string actionId, int choice, string requesterId, DateTime now, string helperId = null)
        {
            var child = state.Active;
            var a = content.Action(actionId);
            string date = Rules.DateKey(now);
            if (!IsVisible(child, a)) throw new GameException("いまは できない おねがいだよ");
            if (IsDoneOn(child, actionId, date)) throw new GameException("きょうは もう できたよ");
            if (choice < 0 || choice >= Math.Max(1, a.choices.Length)) choice = 0;

            var events = new List<GameEvent>();
            child.records.Add(new RecordEntry { actionId = actionId, choice = choice, date = date, at = now.ToString("o"), requesterId = requesterId });

            var requester = requesterId != null ? child.FindResident(requesterId) : null;
            if (requester != null)
            {
                events.Add(new GameEvent(GameEvent.Thanks, requester.characterId));
                int nakayoshiBefore = NakayoshiLevel(requester.affection);
                requester.affection += 1;
                requester.growth += Math.Max(1, a.weight);
                int nakayoshiAfter = NakayoshiLevel(requester.affection);
                if (nakayoshiAfter > nakayoshiBefore) events.Add(new GameEvent(GameEvent.Nakayoshi, requester.characterId, nakayoshiAfter));
                int stage = StageFor(requester.growth);
                if (stage > requester.stage)
                {
                    requester.stage = stage;
                    events.Add(new GameEvent(GameEvent.Grow, requester.characterId, stage));
                }
            }

            var helper = helperId != null && helperId != requesterId ? child.FindResident(helperId) : null;
            if (helper != null && !Matches(content.Character(helperId), a)) helper = null;

            string ownId = content.CharacterForAction(actionId).id;
            if (child.FindResident(ownId) == null)
            {
                var fp = child.footprints.FirstOrDefault(f => f.actionId == actionId);
                if (fp == null) child.footprints.Add(fp = new Footprint { actionId = actionId });
                int steps = 1;
                if (helper != null)
                {
                    steps += Rules.HelperExtraSteps;
                    events.Add(new GameEvent(GameEvent.Boost, ownId, Rules.HelperExtraSteps));
                }
                fp.points = Math.Min(Rules.EncounterPoints, fp.points + steps);
                if (fp.points >= Rules.EncounterPoints)
                {
                    child.footprints.Remove(fp);
                    child.residents.Add(new Resident { characterId = ownId, movedInDate = date });
                    events.Add(new GameEvent(GameEvent.MoveIn, ownId));
                }
                else events.Add(new GameEvent(GameEvent.Footprint, ownId, fp.points));
            }
            else if (helper != null)
            {
                // 主役はもう住んでいる：主役とも もっと なかよしに（ファミリーの「なかよし」に会いやすくなる）
                var lead = child.FindResident(ownId);
                int before = NakayoshiLevel(lead.affection);
                lead.affection += Rules.HelperExtraSteps;
                events.Add(new GameEvent(GameEvent.Boost, ownId, 0));
                if (NakayoshiLevel(lead.affection) > before) events.Add(new GameEvent(GameEvent.Nakayoshi, ownId, NakayoshiLevel(lead.affection)));
            }

            if (helper != null)
            {
                int nakaBefore = NakayoshiLevel(helper.affection);
                helper.affection += Rules.HelperBonus;
                helper.growth += Rules.HelperBonus;
                events.Add(new GameEvent(GameEvent.Helper, helperId, Rules.HelperBonus));
                if (NakayoshiLevel(helper.affection) > nakaBefore) events.Add(new GameEvent(GameEvent.Nakayoshi, helperId, NakayoshiLevel(helper.affection)));
                int material = Math.Max(0, content.DomainIndex(content.Character(helperId).domain)) % Rules.MaterialNames.Length;
                child.AddItem(material);
                events.Add(new GameEvent(GameEvent.Gift, helperId, material));
                int stage = StageFor(helper.growth);
                if (stage > helper.stage)
                {
                    helper.stage = stage;
                    events.Add(new GameEvent(GameEvent.Grow, helperId, stage));
                }
            }

            var arrived = new HashSet<string>(events.Where(e => e.type == GameEvent.MoveIn).Select(e => e.characterId));
            foreach (var c in Encounter.NewlyMet(content, child, actionId, now, arrived))
            {
                child.residents.Add(new Resident { characterId = c.id, movedInDate = date });
                events.Add(new GameEvent(GameEvent.MoveIn, c.id));
            }
            return events;
        }

        /// <summary>仲間が、おねがいに合う色（3色のまとまり）を持っているか</summary>
        public static bool Matches(CharacterDef c, ActionDef a)
        {
            int g = Rules.StatGroup(a.stat);
            return Rules.StatGroup(c.stat) == g || Rules.StatGroup(c.stat2) == g;
        }

        public static int StageFor(int growth) => Rules.IkikawariThresholds.Count(t => growth >= t);

        public static int NakayoshiLevel(int affection)
        {
            int level = 0;
            for (int i = 0; i < Rules.NakayoshiThresholds.Length; i++) if (affection >= Rules.NakayoshiThresholds[i]) level = i;
            return level;
        }

        /// <summary>おねがいのセリフ（仮）。行動名に「〜してくれる？」をつける</summary>
        public static string RequestLine(ActionDef a) => a.choices.Length > 1 ? a.subcategory + "、どれか ひとつ やってくれる？" : a.choices[0] + "、やってくれる？";
    }

    /// <summary>仲間の1日の予定：どの時間にどの場所にいるか（日付で決まる）</summary>
    public static class Schedule
    {
        public static int PlaceFor(ContentData content, string characterId, string date, DayPhase phase)
        {
            int home = Math.Max(0, content.DomainIndex(content.Character(characterId).domain));
            switch (phase)
            {
                case DayPhase.Morning: return home;
                case DayPhase.Day: return (int)(Rules.Hash(characterId + ":" + date) % (uint)Rules.PlaceNames.Length);
                case DayPhase.Evening: return Rules.PlazaIndex;
                default: return home;
            }
        }

        public static bool IsAsleep(DayPhase phase) => phase == DayPhase.Night;
    }
}
