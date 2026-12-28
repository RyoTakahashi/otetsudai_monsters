using System;
using System.Collections.Generic;
using System.Linq;

// ゲームのルール。UnityEngine に依存しない（テストは tools/core-tests と Unity の EditMode の両方で動く）。
// 時刻は引数でもらう（DateTime.Now を直接見ない）。ランダムは使わず、日付と ID のハッシュで決める。
//
// あそびの輪：
//   けいじばん（新しいことに挑戦）→ 仲間 か 家具
//   モンスター（続ける）          → なかよし ＋ 小物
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

        /// <summary>古い版のセーブ：年齢と きせかえ だけ引き継いで、島は最初から</summary>
        public static GameState Upgrade(GameState old, DateTime now)
        {
            var c = old.Active;
            var s = NewGame(c.name, c.age, now);
            if (c.avatar != null) s.Active.avatar = c.avatar;
            return s;
        }

        public static bool IsVisible(ChildState child, ActionDef a) =>
            child.age >= a.ageMin && child.age <= a.ageMax && !child.hiddenActions.Contains(a.id);

        public static bool IsDoneOn(ChildState child, string actionId, string date) =>
            child.records.Any(r => r.actionId == actionId && r.date == date);

        /// <summary>毎日でなくてよい行動（週・月）を、前にしてから日が浅いうちに また頼まないようにする</summary>
        static bool IsResting(ChildState child, ActionDef a, DateTime day)
        {
            int days = a.frequency == "weekly" ? 7 : a.frequency == "monthly" ? 28 : 1;
            for (int i = 1; i < days; i++) if (IsDoneOn(child, a.id, Rules.DateKey(day.AddDays(-i)))) return true;
            return false;
        }

        /// <summary>
        /// きょうのおねがい。日が変わったら作り直して child.today に入れる（呼んだ側で保存する）。
        /// けいじばん3つ（仲間1＋家具2。会える仲間がいなければ家具3）＋ モンスター2つまで。同じ行動は重ならない。
        /// </summary>
        public static List<DailyRequest> Today(ContentData content, ChildState child, DateTime now)
        {
            string date = Rules.DateKey(now);
            if (child.today == null || child.today.date != date)
                child.today = new DayPlan { date = date, requests = MakePlan(content, child, now.Date) };
            return child.today.requests;
        }

        static List<DailyRequest> MakePlan(ContentData content, ChildState child, DateTime day)
        {
            string seed = child.id + ":" + Rules.DateKey(day) + ":";
            var list = new List<DailyRequest>();
            var used = new HashSet<string>();
            var given = new HashSet<string>();
            var pool = Islands.Actions(content, child.island).Where(a => IsVisible(child, a))
                .OrderBy(a => Rules.Hash(seed + a.id)).ThenBy(a => a.id, StringComparer.Ordinal).ToList();
            Resident Of(ActionDef a) => child.FindResident(content.CharacterForAction(a.id).id);

            // モンスター：まだ頼んだことのない（来たばかりの）仲間が先
            var askers = pool.Where(a => Of(a) != null && !IsResting(child, a, day))
                .OrderBy(a => Of(a).affection == 0 ? 0 : 1).Take(Rules.MonsterRequestCount).ToList();
            foreach (var a in askers)
            {
                used.Add(a.id);
                var (goods, color) = Goods.Pick(child, true, -1, seed + a.id, given);
                given.Add(goods.id);
                list.Add(new DailyRequest { actionId = a.id, requesterId = Of(a).characterId, goodsId = goods.id, color = color, count = Goods.SmallCount });
            }

            // けいじばん1枚目：まだ会っていない仲間
            var board = new List<DailyRequest>();
            var friend = pool.FirstOrDefault(a => Of(a) == null && !IsResting(child, a, day)) ?? pool.FirstOrDefault(a => Of(a) == null);
            if (friend != null)
            {
                used.Add(friend.id);
                board.Add(new DailyRequest { actionId = friend.id, friendId = content.CharacterForAction(friend.id).id, count = 1 });
            }

            // 残り：家具。まだ仲間のいない行動が先。1枚は、いま出るいちばん めずらしい段から
            var rest = pool.Where(a => !used.Contains(a.id))
                .OrderBy(a => IsResting(child, a, day) ? 1 : 0).ThenBy(a => Of(a) == null ? 0 : 1).ToList();
            bool best = true;
            foreach (var a in rest)
            {
                if (board.Count >= Rules.BoardRequestCount) break;
                var (goods, color) = Goods.Pick(child, false, best ? Goods.UnlockedTier(child.total) : -1, seed + a.id, given);
                best = false;
                given.Add(goods.id);
                board.Add(new DailyRequest { actionId = a.id, goodsId = goods.id, color = color, count = 1 });
            }
            board.AddRange(list);
            return board;
        }

        /// <summary>「できた」を記録して、決まっていたごほうびを渡す。state を直接書きかえる（保存は呼び出し側）</summary>
        public static List<GameEvent> Complete(ContentData content, GameState state, DailyRequest req, int choice, DateTime now)
        {
            var child = state.Active;
            var a = content.Action(req.actionId);
            string date = Rules.DateKey(now);
            if (child.today == null || child.today.date != date || !child.today.requests.Contains(req)) throw new GameException("あたらしい おねがいが きたよ");
            if (!IsVisible(child, a)) throw new GameException("いまは できない おねがいだよ");
            if (req.done || IsDoneOn(child, a.id, date)) throw new GameException("きょうは もう できたよ");
            if (choice < 0 || choice >= Math.Max(1, a.choices.Length)) choice = 0;

            var events = new List<GameEvent>();
            req.done = true;
            child.records.Add(new RecordEntry { actionId = a.id, choice = choice, date = date, at = now.ToString("o"), requesterId = req.requesterId });
            int tierBefore = Goods.UnlockedTier(child.total);
            child.total++;

            if (req.IsFriend)
            {
                if (child.FindResident(req.friendId) == null)
                {
                    child.residents.Add(new Resident { characterId = req.friendId, movedInDate = date });
                    events.Add(new GameEvent { type = GameEvent.MoveIn, characterId = req.friendId });
                }
            }
            else
            {
                child.AddGoods(req.goodsId, req.color, req.count);
                events.Add(new GameEvent { type = GameEvent.Got, goodsId = req.goodsId, color = req.color, value = req.count });
            }

            var requester = req.IsBoard ? null : child.FindResident(req.requesterId);
            if (requester != null)
            {
                int before = NakayoshiLevel(requester.affection);
                requester.affection++;
                int after = NakayoshiLevel(requester.affection);
                if (after > before) events.Add(new GameEvent { type = GameEvent.Nakayoshi, characterId = requester.characterId, value = after });
            }

            int tier = Goods.UnlockedTier(child.total);
            if (tier > tierBefore) events.Add(new GameEvent { type = GameEvent.Tier, value = tier });
            return events;
        }

        /// <summary>なかよしの段階（0〜3）。仲間の見た目の飾りも同じ段階</summary>
        public static int NakayoshiLevel(int affection)
        {
            int level = 0;
            for (int i = 0; i < Rules.NakayoshiThresholds.Length; i++) if (affection >= Rules.NakayoshiThresholds[i]) level = i;
            return level;
        }

        /// <summary>モンスターのセリフ（仮）。前にもしたことがあれば「きょうも」</summary>
        public static string RequestLine(ChildState child, ActionDef a)
        {
            string head = child.records.Any(r => r.actionId == a.id) ? "きょうも " : "";
            return head + (a.choices.Length > 1 ? a.subcategory + "、どれか ひとつ やってくれる？" : a.choices[0] + "、やってくれる？");
        }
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
