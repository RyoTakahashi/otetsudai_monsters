using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using NUnit.Framework;
using Otetsudai.Core;

// Unity の Test Runner（EditMode）と tools/core-tests（dotnet test）の両方で動く。
namespace Otetsudai.Tests
{
    public class CoreTests
    {
        static ContentData content;

        static string ContentPath()
        {
#if UNITY_5_3_OR_NEWER
            return Path.Combine(UnityEngine.Application.dataPath, "Resources", "content.json");
#else
            var dir = new DirectoryInfo(AppContext.BaseDirectory);
            while (dir != null && !File.Exists(Path.Combine(dir.FullName, "unity", "Assets", "Resources", "content.json"))) dir = dir.Parent;
            if (dir == null) throw new FileNotFoundException("content.json");
            return Path.Combine(dir.FullName, "unity", "Assets", "Resources", "content.json");
#endif
        }

        [OneTimeSetUp]
        public void Load() => content = ContentJson.Parse(File.ReadAllText(ContentPath()));

        static readonly DateTime Day1 = new DateTime(2026, 12, 7, 8, 0, 0);

        static ChildState Child(int age, out GameState state)
        {
            state = Engine.NewGame("テスト", age, Day1);
            return state.Active;
        }

        static List<GameEvent> DoAll(GameState state, DateTime now)
        {
            var events = new List<GameEvent>();
            foreach (var r in Engine.Today(content, state.Active, now).ToList()) events.AddRange(Engine.Complete(content, state, r, 0, now));
            return events;
        }

        [Test]
        public void ContentHasOneCharacterPerAction()
        {
            Assert.AreEqual(content.actions.Length, content.characters.Length);
            foreach (var a in content.actions) Assert.AreEqual(a.id, content.CharacterForAction(a.id).actionId);
            Assert.AreEqual(7, content.domains.Length);
            foreach (var island in Islands.All) CollectionAssert.AllItemsAreUnique(island.actionIds);
            Assert.AreEqual(12, Islands.Actions(content, 0).Count);
        }

        [Test]
        public void GoodsTableIsConsistent()
        {
            CollectionAssert.AllItemsAreUnique(Goods.All.Select(g => g.id));
            Assert.AreEqual(10, Goods.All.Count(g => !g.small));
            Assert.AreEqual(10, Goods.All.Count(g => g.small));
            Assert.IsTrue(Goods.All.All(g => g.colors >= 1 && g.colors <= Goods.ColorNames.Length && g.radius > 0f));
        }

        [Test]
        public void FirstDayHasThreeBoardCardsAndDekitan()
        {
            var child = Child(5, out _);
            var reqs = Engine.Today(content, child, Day1);
            var board = reqs.Where(r => r.IsBoard).ToList();
            Assert.AreEqual(3, board.Count);
            Assert.AreEqual(1, board.Count(r => r.IsFriend));
            Assert.AreEqual(2, board.Where(r => !r.IsFriend).Select(r => r.goodsId).Distinct().Count());
            Assert.IsTrue(board.Where(r => !r.IsFriend).All(r => !Goods.Find(r.goodsId).small));
            var asks = reqs.Where(r => !r.IsBoard).ToList();
            Assert.AreEqual(1, asks.Count);
            Assert.AreEqual(Rules.StarterCharacterId, asks[0].requesterId);
            Assert.IsTrue(Goods.Find(asks[0].goodsId).small);
            Assert.IsFalse(board.Any(r => r.actionId == "X01"));
        }

        [Test]
        public void TodayDoesNotChangeUntilTomorrow()
        {
            var child = Child(5, out var state);
            var a = Engine.Today(content, child, Day1);
            string before = string.Join(",", a.Select(r => r.actionId + r.goodsId + r.color));
            Engine.Complete(content, state, a[0], 0, Day1);
            var b = Engine.Today(content, child, Day1.AddHours(9));
            Assert.AreEqual(before, string.Join(",", b.Select(r => r.actionId + r.goodsId + r.color)));
            Assert.IsTrue(b[0].done);
            // 同じ状態からは、いつも同じおねがいになる
            var c1 = Child(5, out _);
            Assert.AreEqual(before, string.Join(",", Engine.Today(content, c1, Day1).Select(r => r.actionId + r.goodsId + r.color)));
            Assert.AreNotSame(a, Engine.Today(content, child, Day1.AddDays(1)));
        }

        [Test]
        public void NewFriendComesAtOnceAndAsksTomorrow()
        {
            var child = Child(5, out var state);
            var card = Engine.Today(content, child, Day1).First(r => r.IsFriend);
            var ev = Engine.Complete(content, state, card, 0, Day1);
            Assert.AreEqual(GameEvent.MoveIn, ev.Single().type);
            Assert.IsNotNull(child.FindResident(card.friendId));
            Assert.IsTrue(Engine.Today(content, child, Day1).Count(r => r.IsFriend) == 1, "仲間は1日1体まで");
            var next = Engine.Today(content, child, Day1.AddDays(1));
            Assert.AreEqual(card.friendId, next.First(r => !r.IsBoard).requesterId);
            Assert.AreEqual(card.actionId, next.First(r => !r.IsBoard).actionId);
        }

        [Test]
        public void MonsterRequestRaisesNakayoshiAndGivesSmallGoods()
        {
            var child = Child(5, out var state);
            for (int d = 0; d < 3; d++)
            {
                var now = Day1.AddDays(d);
                var ask = Engine.Today(content, child, now).First(r => r.requesterId == Rules.StarterCharacterId);
                int had = child.BagCount(ask.goodsId, ask.color);
                var ev = Engine.Complete(content, state, ask, 0, now);
                Assert.AreEqual(had + Goods.SmallCount, child.BagCount(ask.goodsId, ask.color));
                Assert.AreEqual(d == 2, ev.Any(e => e.type == GameEvent.Nakayoshi));
            }
            Assert.AreEqual(3, child.FindResident(Rules.StarterCharacterId).affection);
        }

        [Test]
        public void CannotDoTheSameRequestTwice()
        {
            var child = Child(5, out var state);
            var r = Engine.Today(content, child, Day1)[0];
            Engine.Complete(content, state, r, 0, Day1);
            Assert.Throws<GameException>(() => Engine.Complete(content, state, r, 0, Day1));
            Assert.AreEqual(1, child.total);
            var stale = Engine.Today(content, child, Day1)[1];
            Assert.Throws<GameException>(() => Engine.Complete(content, state, stale, 0, Day1.AddDays(1)), "日が変わったら古いおねがいは使えない");
        }

        [TestCase(3)]
        [TestCase(4)]
        [TestCase(5)]
        [TestCase(6)]
        public void SixtyDaysOfPlayStaysHealthy(int age)
        {
            var child = Child(age, out var state);
            int visible = Islands.Actions(content, 0).Count(a => Engine.IsVisible(child, a));
            int tierAt = -1;
            for (int d = 0; d < 60; d++)
            {
                var now = Day1.AddDays(d);
                var reqs = Engine.Today(content, child, now);
                Assert.AreEqual(3, reqs.Count(r => r.IsBoard), "day " + d);
                Assert.LessOrEqual(reqs.Count(r => !r.IsBoard), 2);
                if (d > 0) Assert.GreaterOrEqual(reqs.Count(r => !r.IsBoard), 1);
                Assert.LessOrEqual(reqs.Count(r => r.IsFriend), 1);
                CollectionAssert.AllItemsAreUnique(reqs.Select(r => r.actionId));
                CollectionAssert.AllItemsAreUnique(reqs.Where(r => !r.IsFriend).Select(r => r.goodsId));
                foreach (var r in reqs) Assert.IsTrue(Engine.IsVisible(child, content.Action(r.actionId)));
                if (child.total < 30) Assert.IsTrue(reqs.Where(r => !r.IsFriend).All(r => Goods.Find(r.goodsId).tier == 0));
                else Assert.IsTrue(reqs.Any(r => r.IsBoard && !r.IsFriend && Goods.Find(r.goodsId).tier == 1), "すてきが毎日1つは出る");
                if (DoAll(state, now).Any(e => e.type == GameEvent.Tier)) tierAt = d;
            }
            Assert.AreEqual(visible, child.residents.Count, "その年齢で会える仲間は全員来る");
            Assert.That(tierAt, Is.InRange(4, 8));
            Assert.IsTrue(Goods.All.All(g => child.OwnedCount(g.id, -1) > 0), "60日あれば全種類そろう");
        }

        [Test]
        public void SkippedDaysLoseNothing()
        {
            var child = Child(5, out var state);
            DoAll(state, Day1);
            int friends = child.residents.Count, bag = child.bag.Sum(b => b.count), total = child.total;
            Engine.Today(content, child, Day1.AddDays(40));
            Assert.AreEqual(friends, child.residents.Count);
            Assert.AreEqual(bag, child.bag.Sum(b => b.count));
            Assert.AreEqual(total, child.total);
        }

        [Test]
        public void TiersOpenByTotal()
        {
            Assert.AreEqual(0, Goods.UnlockedTier(29));
            Assert.AreEqual(1, Goods.UnlockedTier(30));
            Assert.AreEqual(1, Goods.NextTier(0));
            // とくべつ・でんせつは品物がまだ無いので、出るとは言わない
            Assert.AreEqual(1, Goods.UnlockedTier(500));
            Assert.AreEqual(-1, Goods.NextTier(30));
        }

        [Test]
        public void PlaceMoveAndPutAway()
        {
            var child = Child(5, out _);
            var chair = Goods.Find("chair");
            var none = new List<Circle>();
            Assert.Throws<GameException>(() => Placement.Place(child, "chair", 1, 0, 0, 0));
            child.AddGoods("chair", 1, 2);
            var p = Placement.Place(child, "chair", 1, 2f, 2f, 45f);
            Assert.AreEqual(1, child.BagCount("chair", 1));
            Assert.AreEqual(2, child.OwnedCount("chair", 1));
            Assert.IsFalse(Placement.IsFree(child, chair, 2.5f, 2f, 25f, none), "重ならない");
            Assert.IsTrue(Placement.IsFree(child, chair, 2.5f, 2f, 25f, none, p), "自分自身とは重ならない");
            Assert.IsFalse(Placement.IsFree(child, chair, 25f, 0f, 25f, none), "島の外には置けない");
            Assert.IsFalse(Placement.IsFree(child, chair, 8f, 0f, 25f, new List<Circle> { new Circle(8f, 1f, 1f) }), "建物の上には置けない");
            float x = 2.1f, z = 2.2f;
            Assert.IsTrue(Placement.FindFree(child, chair, ref x, ref z, 25f, none));
            Assert.IsTrue(Placement.IsFree(child, chair, x, z, 25f, none));
            Placement.PutAway(child, p);
            Assert.AreEqual(2, child.BagCount("chair", 1));
            Assert.AreEqual(0, child.placed.Count);
        }

        [Test]
        public void FencesCanTouchAndTurnCorners()
        {
            var child = Child(5, out _);
            child.AddGoods("fence", 0, 3);
            var fence = Goods.Find("fence");
            Placement.Place(child, "fence", 0, 0f, 0f, 0f);
            Assert.IsTrue(Placement.IsFree(child, fence, 1f, 0f, 25f, new List<Circle>()));
            Assert.IsTrue(Placement.IsFree(child, fence, 0.5f, 0.5f, 25f, new List<Circle>()));
        }

        [Test]
        public void UpgradeKeepsAgeAndDressUp()
        {
            var child = Child(4, out var old);
            child.avatar.hat = 3;
            child.residents.Add(new Resident { characterId = "c_A20" });
            var s = Engine.Upgrade(old, Day1);
            Assert.AreEqual(4, s.Active.age);
            Assert.AreEqual(3, s.Active.avatar.hat);
            Assert.AreEqual(1, s.Active.residents.Count);
        }

        [Test]
        public void SeasonsFollowTheJapaneseCalendar()
        {
            Assert.AreEqual("winter", Rules.Season(new DateTime(2026, 2, 1)));
            Assert.AreEqual("spring", Rules.Season(new DateTime(2026, 4, 1)));
            Assert.AreEqual("rainy", Rules.Season(new DateTime(2026, 6, 15)));
            Assert.AreEqual("summer", Rules.Season(new DateTime(2026, 8, 1)));
            Assert.AreEqual("autumn", Rules.Season(new DateTime(2026, 10, 1)));
            Assert.AreEqual("winter", Rules.Season(new DateTime(2026, 12, 19)));
        }

        [Test]
        public void ClockPhases()
        {
            Assert.AreEqual(DayPhase.Morning, Clock.PhaseOf(new DateTime(2026, 1, 1, 7, 0, 0)));
            Assert.AreEqual(DayPhase.Day, Clock.PhaseOf(new DateTime(2026, 1, 1, 12, 0, 0)));
            Assert.AreEqual(DayPhase.Evening, Clock.PhaseOf(new DateTime(2026, 1, 1, 17, 30, 0)));
            Assert.AreEqual(DayPhase.Night, Clock.PhaseOf(new DateTime(2026, 1, 1, 22, 0, 0)));
            Assert.AreEqual(DayPhase.Night, Clock.PhaseOf(new DateTime(2026, 1, 1, 3, 0, 0)));
        }

        [Test]
        public void ScheduleGoesHomeMorningAndPlazaEvening()
        {
            var id = "c_A01";
            var date = Rules.DateKey(Day1);
            Assert.AreEqual(content.DomainIndex("eat"), Schedule.PlaceFor(content, id, date, DayPhase.Morning));
            Assert.AreEqual(Rules.PlazaIndex, Schedule.PlaceFor(content, id, date, DayPhase.Evening));
            Assert.AreEqual(Schedule.PlaceFor(content, id, date, DayPhase.Day), Schedule.PlaceFor(content, id, date, DayPhase.Day));
        }

        static void GameEventsAssert(System.Collections.Generic.List<GameEvent> events, params string[] types) =>
            CollectionAssert.AreEqual(types, events.Select(e => e.type).ToArray());
    }
}
