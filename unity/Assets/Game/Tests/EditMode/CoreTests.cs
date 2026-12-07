using System;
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

        [Test]
        public void ContentHasCategoriesAndOneCharacterPerAction()
        {
            Assert.AreEqual(6, content.actions.Count(a => a.category == "help" && a.id.StartsWith("H")));
            Assert.AreEqual(6, content.actions.Count(a => a.category == "kindness"));
            Assert.AreEqual(content.actions.Length, content.characters.Length);
            foreach (var a in content.actions) Assert.AreEqual(a.id, content.CharacterForAction(a.id).actionId);
            Assert.AreEqual(7, content.domains.Length);
        }

        [Test]
        public void NewGameStartsWithOneResident()
        {
            var s = Engine.NewGame("テスト", 5, Day1);
            Assert.AreEqual(1, s.Active.residents.Count);
            Assert.AreEqual(Rules.StarterCharacterId, s.Active.residents[0].characterId);
        }

        [Test]
        public void FiveDailyRequestsInSlotOrderAndDeterministic()
        {
            var s = Engine.NewGame("テスト", 5, Day1);
            var date = Rules.DateKey(Day1);
            var reqs = Engine.DailyRequests(content, s.Active, date);
            Assert.AreEqual(Rules.DailyRequestCount, reqs.Count);
            Assert.AreEqual(reqs.Count, reqs.Select(r => r.actionId).Distinct().Count());
            Assert.AreEqual("sustainability", content.Action(reqs[0].actionId).category);
            Assert.AreEqual("sustainability", content.Action(reqs[1].actionId).category);
            Assert.AreEqual("X01", reqs[2].actionId, "枠3は住んでいる仲間の行動");
            Assert.AreEqual("help", content.Action(reqs[3].actionId).category);
            Assert.AreEqual("kindness", content.Action(reqs[4].actionId).category);
            CollectionAssert.AreEqual(reqs.Select(r => r.actionId).ToList(), Engine.DailyRequests(content, s.Active, date).Select(r => r.actionId).ToList());
            var other = Engine.DailyRequests(content, s.Active, Rules.DateKey(Day1.AddDays(1)));
            Assert.AreNotEqual(string.Join(",", reqs.Select(r => r.actionId)), string.Join(",", other.Select(r => r.actionId)), "日がかわると変わる");
            foreach (var r in reqs) Assert.IsNotNull(s.Active.FindResident(r.requesterId), "頼むのは住んでいる仲間");
        }

        [Test]
        public void AgeFiltersRequests()
        {
            var s = Engine.NewGame("テスト", 3, Day1);
            foreach (var r in Engine.DailyRequests(content, s.Active, Rules.DateKey(Day1)))
                Assert.LessOrEqual(content.Action(r.actionId).ageMin, 3);
        }

        [Test]
        public void RecordThanksAndFootprintsThenMoveIn()
        {
            var s = Engine.NewGame("テスト", 5, Day1);
            var target = content.actions.First(a => a.category == "kindness" && a.frequency == "daily");
            GameEventsAssert(Engine.Record(content, s, target.id, 0, Rules.StarterCharacterId, Day1), GameEvent.Thanks, GameEvent.Footprint);
            Assert.Throws<GameException>(() => Engine.Record(content, s, target.id, 0, Rules.StarterCharacterId, Day1.AddHours(1)), "同じ日に2回はできない");
            Engine.Record(content, s, target.id, 0, Rules.StarterCharacterId, Day1.AddDays(1));
            var ev = Engine.Record(content, s, target.id, 0, Rules.StarterCharacterId, Day1.AddDays(2));
            Assert.IsTrue(ev.Any(e => e.type == GameEvent.MoveIn && e.characterId == "c_" + target.id));
            Assert.IsNotNull(s.Active.FindResident("c_" + target.id));
            Assert.AreEqual(0, s.Active.FootprintsOf(target.id));
            Assert.AreEqual(3, s.Active.FindResident(Rules.StarterCharacterId).affection);
        }

        [Test]
        public void RequesterGrowsThroughStages()
        {
            var s = Engine.NewGame("テスト", 5, Day1);
            var daily = content.actions.Where(a => a.frequency == "daily" && a.ageMin <= 5).ToList();
            bool grew = false;
            for (int i = 0; i < daily.Count && !grew; i++)
                grew = Engine.Record(content, s, daily[i].id, 0, Rules.StarterCharacterId, Day1).Any(e => e.type == GameEvent.Grow);
            Assert.IsTrue(grew);
            Assert.AreEqual(1, s.Active.FindResident(Rules.StarterCharacterId).stage);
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
