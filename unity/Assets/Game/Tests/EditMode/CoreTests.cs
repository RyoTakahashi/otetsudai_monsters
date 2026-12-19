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
        public void ContentHasCategoriesAndOneLeadPerAction()
        {
            Assert.AreEqual(6, content.actions.Count(a => a.category == "help" && a.id.StartsWith("H")));
            Assert.AreEqual(6, content.actions.Count(a => a.category == "kindness"));
            Assert.AreEqual(content.actions.Length, content.characters.Count(c => c.IsLead));
            foreach (var a in content.actions)
            {
                var lead = content.CharacterForAction(a.id);
                Assert.AreEqual(a.id, lead.actionId);
                Assert.IsTrue(lead.IsLead);
                Assert.AreEqual(lead.stat, a.stat, "おねがいの色は主役の主ステータス");
            }
            Assert.AreEqual(7, content.domains.Length);
        }

        [Test]
        public void FamilyConditionsPointAtRealThings()
        {
            var ids = new System.Collections.Generic.HashSet<string>(content.characters.Select(c => c.id));
            var actionIds = new System.Collections.Generic.HashSet<string>(content.actions.Select(a => a.id));
            var seasons = new[] { "spring", "rainy", "summer", "autumn", "winter" };
            foreach (var c in content.characters.Where(c => !c.IsLead))
            {
                Assert.IsFalse(string.IsNullOrEmpty(c.condition), c.id);
                Assert.That(c.stat, Is.InRange(0, 5));
                Assert.GreaterOrEqual(content.DomainIndex(c.domain), 0, c.id);
                foreach (var part in c.condition.Split(';'))
                {
                    var bits = part.Split(':');
                    switch (bits[0])
                    {
                        case "resident": foreach (var x in bits[1].Split(',')) Assert.IsTrue(ids.Contains(x), c.id + " " + x); break;
                        case "nakayoshi": Assert.IsTrue(ids.Contains(bits[1]), c.id); break;
                        case "season": foreach (var x in bits[1].Split(',')) CollectionAssert.Contains(seasons, x, c.id); break;
                        case "did": case "count": case "days": Assert.IsTrue(actionIds.Contains(bits[1]), c.id); break;
                        case "sameday": foreach (var x in bits[1].Split(',')) Assert.IsTrue(actionIds.Contains(x), c.id + " " + x); break;
                        case "domaincount": Assert.GreaterOrEqual(content.DomainIndex(bits[1]), 0, c.id); break;
                        case "manual": break;
                        default: Assert.Fail(c.id + " の条件コード「" + part + "」"); break;
                    }
                }
            }
        }

        static GameState WithResidents(params string[] ids)
        {
            var s = Engine.NewGame("テスト", 6, Day1);
            foreach (var id in ids) s.Active.residents.Add(new Resident { characterId = id, movedInDate = "2026-12-01" });
            return s;
        }

        [Test]
        public void FriendComesWhenLeadBecomesNakayoshi()
        {
            var s = WithResidents("c_A01");
            s.Active.FindResident("c_A01").affection = Rules.NakayoshiThresholds[1] - 1;
            var ev = Engine.Record(content, s, "A01", 0, "c_A01", Day1);
            Assert.IsTrue(ev.Any(e => e.type == GameEvent.MoveIn && e.characterId == "c_A01_2"));
        }

        [Test]
        public void TroubleComesOnlyInItsSeason()
        {
            var cond = content.Character("c_A07_3").condition;
            StringAssert.Contains("winter", cond);
            var summer = WithResidents("c_A07");
            Assert.IsFalse(Engine.Record(content, summer, "A07", 0, "c_A07", new DateTime(2026, 7, 10, 8, 0, 0)).Any(e => e.characterId == "c_A07_3"));
            var winter = WithResidents("c_A07");
            Assert.IsTrue(Engine.Record(content, winter, "A07", 0, "c_A07", Day1).Any(e => e.type == GameEvent.MoveIn && e.characterId == "c_A07_3"));
        }

        [Test]
        public void TroubleWaitsUntilAfterLeadMovesIn()
        {
            var s = Engine.NewGame("テスト", 6, Day1);
            s.Active.footprints.Add(new Footprint { actionId = "A07", points = Rules.EncounterPoints - 1 });
            var ev = Engine.Record(content, s, "A07", 0, Rules.StarterCharacterId, Day1);
            Assert.IsTrue(ev.Any(e => e.type == GameEvent.MoveIn && e.characterId == "c_A07"));
            Assert.IsFalse(ev.Any(e => e.characterId == "c_A07_3"), "主役と同じ記録では来ない");
            Assert.IsTrue(Engine.Record(content, s, "A07", 0, "c_A07", Day1.AddDays(1)).Any(e => e.characterId == "c_A07_3"));
        }

        [Test]
        public void LinkComesWhenBothDoneSameDay()
        {
            Assert.AreEqual("sameday:A01,A11", content.Character("c_A01_4").condition);
            var s = Engine.NewGame("テスト", 6, Day1);
            Assert.IsFalse(Engine.Record(content, s, "A01", 0, Rules.StarterCharacterId, Day1).Any(e => e.characterId == "c_A01_4"));
            Assert.IsFalse(Engine.Record(content, s, "A11", 0, Rules.StarterCharacterId, Day1.AddDays(1)).Any(e => e.characterId == "c_A01_4"), "別の日はだめ");
            Assert.IsTrue(Engine.Record(content, s, "A01", 0, Rules.StarterCharacterId, Day1.AddDays(1)).Any(e => e.type == GameEvent.MoveIn && e.characterId == "c_A01_4"));
        }

        [Test]
        public void ManualConditionsNeverTriggerAlone()
        {
            var s = Engine.NewGame("テスト", 6, Day1);
            Assert.IsFalse(Encounter.Met(content, s.Active, "manual:local", null, Day1));
            Assert.IsFalse(Encounter.Met(content, s.Active, "", null, Day1));
            Assert.IsFalse(Encounter.Met(content, s.Active, "steps:3", null, Day1));
        }

        [Test]
        public void HelperWithMatchingColorGetsBonusButRecordAlwaysWorks()
        {
            var action = content.Action("A01");
            var match = content.characters.First(c => c.id != "c_A01" && Engine.Matches(c, action));
            var other = content.characters.First(c => !Engine.Matches(c, action));
            var s = WithResidents(match.id, other.id);
            var ev = Engine.Record(content, s, "A01", 0, Rules.StarterCharacterId, Day1, match.id);
            Assert.IsTrue(ev.Any(e => e.type == GameEvent.Helper && e.characterId == match.id));
            Assert.AreEqual(Rules.HelperBonus, s.Active.FindResident(match.id).affection);
            var ev2 = Engine.Record(content, s, "A03", 0, Rules.StarterCharacterId, Day1, other.id);
            Assert.AreEqual(Engine.Matches(other, content.Action("A03")), ev2.Any(e => e.type == GameEvent.Helper));
            Assert.IsTrue(ev2.Any(e => e.type == GameEvent.Thanks), "合わなくても記録できる");
        }

        [Test]
        public void MatchingHelperSpeedsUpFootprintsAndBringsAGift()
        {
            var action = content.Action("A02");
            var match = content.characters.First(c => !c.IsLead && c.actionId != "A02" && Engine.Matches(c, action));
            var s = WithResidents(match.id);
            var ev = Engine.Record(content, s, "A02", 0, Rules.StarterCharacterId, Day1, match.id);
            Assert.AreEqual(1 + Rules.HelperExtraSteps, s.Active.FootprintsOf("A02"), "足あとが余分に進む");
            Assert.IsTrue(ev.Any(e => e.type == GameEvent.Boost && e.characterId == "c_A02" && e.value == Rules.HelperExtraSteps));
            var gift = ev.Single(e => e.type == GameEvent.Gift);
            Assert.AreEqual(content.DomainIndex(match.domain), gift.value);
            Assert.AreEqual(1, s.Active.ItemCount(gift.value));

            // 2回目で主役がくる（3つ目の足あと）
            var ev2 = Engine.Record(content, s, "A02", 0, Rules.StarterCharacterId, Day1.AddDays(1), match.id);
            Assert.IsTrue(ev2.Any(e => e.type == GameEvent.MoveIn && e.characterId == "c_A02"));

            // 主役がいるときは、主役との なかよしが余分に増える
            int before = s.Active.FindResident("c_A02").affection;
            var ev3 = Engine.Record(content, s, "A02", 0, "c_A02", Day1.AddDays(2), match.id);
            Assert.AreEqual(before + 1 + Rules.HelperExtraSteps, s.Active.FindResident("c_A02").affection);
            Assert.IsTrue(ev3.Any(e => e.type == GameEvent.Boost && e.value == 0));
        }

        [Test]
        public void NonMatchingHelperChangesNothing()
        {
            var action = content.Action("A02");
            var other = content.characters.First(c => c.id != Rules.StarterCharacterId && !Engine.Matches(c, action));
            var s = WithResidents(other.id);
            var ev = Engine.Record(content, s, "A02", 0, Rules.StarterCharacterId, Day1, other.id);
            Assert.AreEqual(1, s.Active.FootprintsOf("A02"));
            Assert.IsFalse(ev.Any(e => e.type == GameEvent.Gift || e.type == GameEvent.Helper || e.type == GameEvent.Boost));
            Assert.AreEqual(0, s.Active.FindResident(other.id).affection);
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
