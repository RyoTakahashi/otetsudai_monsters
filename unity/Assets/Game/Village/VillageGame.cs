using System.Collections;
using System.Collections.Generic;
using System.Linq;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// 島の全体をつなぐ。シーンに何も置かなくても、再生すると自動で作られる（GameBoot）。
    /// ルールは Otetsudai.Core（Engine）に任せ、ここは見せ方と流れだけを受け持つ。
    /// </summary>
    public class VillageGame : MonoBehaviour
    {
        public ContentData Content { get; private set; }
        public GameState State { get; private set; }

        WorldBuilder world;
        VillageUi ui;
        Sfx sfx;
        DayCycle day;
        CameraRig rig;
        Camera cam;
        PlayerController player;
        GameObject targetMarker;
        Decorator decor;
        readonly Dictionary<string, ResidentAgent> agents = new Dictionary<string, ResidentAgent>();
        readonly Dictionary<string, int> agentStage = new Dictionary<string, int>();

        string lastDate;
        DayPhase lastPhase;
        int lastPlace = -2;
        float nextCheck;

        void Awake()
        {
            Application.targetFrameRate = 60;
            // 横持ちで固定（左右どちらに傾けてもよい）
            Screen.autorotateToPortrait = false;
            Screen.autorotateToPortraitUpsideDown = false;
            Screen.autorotateToLandscapeLeft = true;
            Screen.autorotateToLandscapeRight = true;
            Screen.orientation = ScreenOrientation.AutoRotation;
            var asset = Resources.Load<TextAsset>("content");
            Content = ContentJson.Parse(asset.text);

            world = new GameObject("World").AddComponent<WorldBuilder>();
            world.Build();

            cam = Camera.main;
            if (cam == null)
            {
                cam = new GameObject("Main Camera").AddComponent<Camera>();
                cam.tag = "MainCamera";
                cam.gameObject.AddComponent<AudioListener>();
            }
            cam.fieldOfView = 32f;
            cam.nearClipPlane = 0.3f;
            cam.farClipPlane = 200f;
            rig = cam.gameObject.AddComponent<CameraRig>();
            var focus = new GameObject("Focus").transform;
            rig.Target = focus;
            rig.Snap();

            var sun = FindSun();
            QualitySettings.shadowDistance = 45f;
            day = gameObject.AddComponent<DayCycle>();
            day.Sun = sun;
            day.Cam = cam;
            day.Lamps.AddRange(world.Lamps);

            sfx = gameObject.AddComponent<Sfx>();
            ui = gameObject.AddComponent<VillageUi>();
            ui.Build(OpenBoard, () => OpenDressUp(false), OpenBag);

            targetMarker = Look.Prim(PrimitiveType.Cylinder, transform, Vector3.zero, new Vector3(0.9f, 0.01f, 0.9f), new Color(1f, 0.85f, 0.3f));
            targetMarker.SetActive(false);

            State = SaveStore.Load();
            if (State == null)
            {
                ui.ShowSetup(age =>
                {
                    State = Engine.NewGame("じぶん", age, DayCycle.Now());
                    SaveStore.Save(State);
                    StartVillage();
                    // はじめては、まず じぶんを つくる
                    OpenDressUp(true);
                });
            }
            else StartVillage();
        }

        static Light FindSun()
        {
            if (RenderSettings.sun != null) return RenderSettings.sun;
            foreach (var l in FindObjectsByType<Light>(FindObjectsSortMode.None)) if (l.type == LightType.Directional) { RenderSettings.sun = l; return l; }
            var sun = new GameObject("Sun").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.shadows = LightShadows.Soft;
            sun.shadowStrength = 0.55f;
            RenderSettings.sun = sun;
            return sun;
        }

        void StartVillage()
        {
            var go = new GameObject("Player");
            go.transform.position = new Vector3(0f, 0f, -3f);
            player = go.AddComponent<PlayerController>();
            player.Cam = cam;
            player.Rig = CharacterFactory.BuildAvatar(State.Active.avatar, go.transform);
            player.IsLocked = () => ui.IsModalOpen || decor.IsPlacing;
            player.IsOverUi = ui.IsOverHud;
            player.OnTap = OnTap;
            player.OnStick = ui.ShowStick;
            player.OnTargetMarker = (p, show) =>
            {
                targetMarker.SetActive(show);
                if (show) targetMarker.transform.position = p + Vector3.up * 0.03f;
            };
            rig.Target = go.transform;
            rig.Snap();
            ResidentAgent.Player = go.transform;

            decor = new GameObject("おいたもの").AddComponent<Decorator>();
            decor.World = world;
            decor.Day = day;
            decor.Rig = rig;
            decor.Player = go.transform;
            decor.IsOverUi = ui.IsOverHud;
            decor.Changed = () => SaveStore.Save(State);
            decor.Init(State.Active);

            lastDate = Rules.DateKey(DayCycle.Now());
            lastPhase = Clock.PhaseOf(DayCycle.Now());
            SyncResidents(true);
            RefreshMarks();
            ui.SetPhase(lastPhase);
            ui.Toast(GreetingFor(lastPhase) + " " + Islands.Get(State.Active.island).name, 2.5f);
        }

        static string GreetingFor(DayPhase p)
        {
            switch (p)
            {
                case DayPhase.Morning: return "おはよう！";
                case DayPhase.Day: return "こんにちは！";
                case DayPhase.Evening: return "ゆうがただよ";
                default: return "みんな ねてるよ";
            }
        }

        void Update()
        {
            if (player == null) return;
            int place = WorldBuilder.PlaceAt(player.transform.position);
            if (place != lastPlace)
            {
                if (place >= 0 && lastPlace != -2 && !decor.IsPlacing) ui.Toast(Rules.PlaceNames[place]);
                lastPlace = place;
            }
            if (Time.unscaledTime < nextCheck) return;
            nextCheck = Time.unscaledTime + 2f;
            var now = DayCycle.Now();
            var phase = Clock.PhaseOf(now);
            var date = Rules.DateKey(now);
            if (phase != lastPhase || date != lastDate)
            {
                bool newDay = date != lastDate;
                lastPhase = phase;
                lastDate = date;
                if (newDay && !ui.IsModalOpen && !decor.IsPlacing) ui.Toast("あたらしい おねがいが きたよ！", 3f);
                ui.SetPhase(phase);
                SyncResidents(false);
                RefreshMarks();
            }
        }

        // ---------- 仲間 ----------

        Color ColorOf(string characterId) => Look.Hex(Content.Domain(Content.Character(characterId).domain).color);

        void SyncResidents(bool teleport)
        {
            var parent = world.transform;
            foreach (var r in State.Active.residents)
            {
                int stage = Engine.NakayoshiLevel(r.affection);
                if (agents.TryGetValue(r.characterId, out var existing) && agentStage[r.characterId] != stage)
                {
                    // なかよしが上がると、飾りが増える：見た目を作り直す
                    Destroy(existing.Rig.gameObject);
                    existing.Rig = CharacterFactory.BuildResident(Content.Character(r.characterId), ColorOf(r.characterId), stage, existing.transform);
                    existing.Rig.Hop();
                    agentStage[r.characterId] = stage;
                }
                if (!agents.TryGetValue(r.characterId, out var agent))
                {
                    var go = new GameObject("仲間:" + r.characterId);
                    go.transform.SetParent(parent, false);
                    agent = go.AddComponent<ResidentAgent>();
                    agent.CharacterId = r.characterId;
                    agent.Rig = CharacterFactory.BuildResident(Content.Character(r.characterId), ColorOf(r.characterId), stage, go.transform);
                    agents[r.characterId] = agent;
                    agentStage[r.characterId] = stage;
                    teleportOne(agent);
                }
                var place = Schedule.PlaceFor(Content, r.characterId, lastDate, lastPhase);
                agent.SetPlace(place, Schedule.IsAsleep(lastPhase), teleport);
            }

            void teleportOne(ResidentAgent a)
            {
                var place = Schedule.PlaceFor(Content, a.CharacterId, lastDate, lastPhase);
                a.SetPlace(place, Schedule.IsAsleep(lastPhase), true);
            }
        }

        /// <summary>きょうのおねがい（日が変わっていたら、ここで新しくなる）</summary>
        List<DailyRequest> Today()
        {
            string before = State.Active.today?.date;
            var list = Engine.Today(Content, State.Active, DayCycle.Now());
            if (State.Active.today.date != before) SaveStore.Save(State);
            return list;
        }

        void RefreshMarks()
        {
            var reqs = Today();
            var open = new HashSet<string>(reqs.Where(r => !r.done && !r.IsBoard).Select(r => r.requesterId));
            foreach (var kv in agents) kv.Value.Rig.ShowMark(open.Contains(kv.Key));
            ui.SetOpenRequests(reqs.Count(r => !r.done && r.IsBoard));
        }

        // ---------- さわる ----------

        float PickRadius => 100f * Mathf.Max(1f, Screen.height / 1500f);

        bool OnTap(Vector2 screen)
        {
            ResidentAgent best = null;
            float bestD = PickRadius;
            foreach (var a in agents.Values)
            {
                var sp = cam.WorldToScreenPoint(CurvedWorld.Visual(a.transform.position + Vector3.up * 0.7f));
                if (sp.z < 0f) continue;
                float d = Vector2.Distance(screen, sp);
                if (d < bestD) { bestD = d; best = a; }
            }
            if (best != null)
            {
                sfx.Tap();
                best.Rig.Hop();
                var target = best;
                player.WalkTo(target.transform, () => Talk(target));
                return true;
            }
            var board = world.BoardTransform;
            var bp = cam.WorldToScreenPoint(CurvedWorld.Visual(board.position + Vector3.up * 1.3f));
            if (bp.z > 0f && Vector2.Distance(screen, bp) < PickRadius * 1.2f)
            {
                sfx.Tap();
                player.WalkTo(board.position - board.forward * 1.6f, OpenBoard);
                return true;
            }
            var thing = decor.Pick(cam, screen, PickRadius);
            if (thing != null)
            {
                sfx.Tap();
                decor.BounceOf(thing);
                player.Stop();
                ui.ShowPlaced(Goods.FullName(Goods.Find(thing.goodsId), thing.color), Studio.OfGoods(thing.goodsId, thing.color),
                    () => { decor.BeginMove(thing); ShowPlaceBar(); },
                    () => { decor.PutAway(thing); sfx.Tap(); ui.Toast("かばんに しまったよ"); });
                return true;
            }
            return false;
        }

        void Talk(ResidentAgent agent)
        {
            var def = Content.Character(agent.CharacterId);
            agent.Talking = true;
            agent.FacePlayer(player.transform.position);
            player.Face(agent.transform.position);
            var req = Today().FirstOrDefault(r => r.requesterId == agent.CharacterId && !r.done);
            var action = req != null ? Content.Action(req.actionId) : null;
            string line = req != null ? Engine.RequestLine(State.Active, action) : agent.Asleep ? "むにゃむにゃ… すやすや…" : def.description;
            if (req != null && agent.Asleep) line = "ねむいけど… " + line;
            var card = new VillageUi.TalkCard
            {
                Name = def.name,
                Color = ColorOf(def.id),
                Line = line,
                Close = () => agent.Talking = false,
            };
            if (req != null) FillRequest(card, req, action, agent);
            if (!agent.Asleep && !agent.IsFollowing)
                card.WalkTogether = () =>
                {
                    agent.Talking = false;
                    agent.StartFollowing(player.transform);
                    sfx.Thanks();
                    ui.Toast(def.name + "が ついてくるよ！");
                };
            ui.ShowTalk(card);
        }

        void FillRequest(VillageUi.TalkCard card, DailyRequest req, ActionDef action, ResidentAgent agent)
        {
            card.Choices = action.choices;
            card.WithParent = action.withParent;
            card.Reward = RewardPicture(req);
            card.RewardLabel = RewardLabel(req);
            card.Accept = choice => StartStamp(agent, req, action, choice);
        }

        Texture RewardPicture(DailyRequest req) => req.IsFriend
            ? Studio.OfCharacter(Content.Character(req.friendId), ColorOf(req.friendId), 0)
            : Studio.OfGoods(req.goodsId, req.color);

        string RewardLabel(DailyRequest req)
        {
            if (req.IsFriend) return Content.Character(req.friendId).name + "が くる！";
            var g = Goods.Find(req.goodsId);
            return Goods.FullName(g, req.color) + (req.count > 1 ? " ×" + req.count : "");
        }

        /// <summary>agent＝頼んだ仲間（けいじばんなら null）</summary>
        void StartStamp(ResidentAgent agent, DailyRequest req, ActionDef action, int choice)
        {
            string label = action.choices.Length > 0 ? action.choices[Mathf.Clamp(choice, 0, action.choices.Length - 1)] : action.subcategory;
            var color = agent != null ? ColorOf(agent.CharacterId) : UiKit.Accent;
            ui.ShowStamp(action, label, color, sfx.Tap,
                () =>
                {
                    sfx.Stamp();
                    Sfx.Buzz();
                    StartCoroutine(AfterStamp(agent, req, choice));
                },
                () => { if (agent != null) agent.Talking = false; });
        }

        IEnumerator AfterStamp(ResidentAgent agent, DailyRequest req, int choice)
        {
            yield return new WaitForSecondsRealtime(0.9f);
            var asker = agent != null ? State.Active.FindResident(agent.CharacterId) : null;
            int affectionBefore = asker != null ? asker.affection : 0;
            List<GameEvent> events = null;
            string error = null;
            try
            {
                events = Engine.Complete(Content, State, req, choice, DayCycle.Now());
            }
            catch (GameException e)
            {
                error = e.Message;
            }
            if (error != null)
            {
                ui.Close();
                ui.Toast(error);
                if (agent != null) agent.Talking = false;
                RefreshMarks();
                yield break;
            }
            SaveStore.Save(State);
            sfx.Thanks();
            player.Rig.Hop();

            var card = new VillageUi.ResultCard
            {
                Name = agent != null ? Content.Character(agent.CharacterId).name : "けいじばん",
                Color = agent != null ? ColorOf(agent.CharacterId) : UiKit.Accent,
                Title = agent != null ? "ありがとう！" : "できたね！",
                Picture = RewardPicture(req),
                PictureLabel = req.IsFriend ? Content.Character(req.friendId).name : RewardLabel(req),
                MainLabel = "うん！",
            };
            void done()
            {
                if (agent != null) agent.Talking = false;
                SyncResidents(false);
                RefreshMarks();
            }
            card.Main = done;

            if (agent != null)
            {
                agent.Rig.Hop();
                Effects.Hearts(agent.transform.position + Vector3.up * 1.4f);
                card.Gauge = new VillageUi.Gauge
                {
                    From = NakayoshiFraction(affectionBefore),
                    To = NakayoshiFraction(asker.affection),
                    Level = Rules.NakayoshiNames[Engine.NakayoshiLevel(asker.affection)],
                };
            }
            foreach (var e in events)
            {
                switch (e.type)
                {
                    case GameEvent.MoveIn:
                    {
                        var who = Content.Character(e.characterId);
                        card.Title = who.name + "が きた！";
                        card.Lines.Add(who.description);
                        card.Lines.Add("あしたも いっしょに やろうね");
                        card.MainLabel = "よろしくね！";
                        card.Main = () => { done(); Welcome(e.characterId); };
                        break;
                    }
                    case GameEvent.Got:
                    {
                        card.Lines.Add(Goods.FullName(Goods.Find(e.goodsId), e.color) + "を もらったよ");
                        card.MainLabel = "おいてみる！";
                        card.Main = () => { done(); StartPlacing(e.goodsId, e.color); };
                        card.SubLabel = "あとで";
                        card.Sub = done;
                        break;
                    }
                    case GameEvent.Nakayoshi:
                        card.Lines.Add("もっと なかよしに なって、おしゃれに なった！");
                        break;
                    case GameEvent.Tier:
                        card.Lines.Add("「" + Goods.TierNames[e.value] + "」な かぐが でるように なったよ！");
                        break;
                }
            }
            ui.ShowResult(card);
        }

        /// <summary>引っ越してきた仲間が、分身のそばに来てあいさつ</summary>
        void Welcome(string characterId)
        {
            sfx.MoveIn();
            if (!agents.TryGetValue(characterId, out var a)) return;
            a.Showcase(player.transform.position + new Vector3(1.4f, 0f, 0.9f), 5f);
            player.Face(a.transform.position);
            Effects.Hearts(a.transform.position + Vector3.up * 1.2f);
        }

        /// <summary>なかよしを 0〜1 のゲージにする（段階の境目で区切った、ならした値）</summary>
        static float NakayoshiFraction(int affection)
        {
            var t = Rules.NakayoshiThresholds;
            int last = t.Length - 1;
            if (affection >= t[last]) return 1f;
            for (int i = 0; i < last; i++)
                if (affection < t[i + 1]) return (i + (affection - t[i]) / (float)(t[i + 1] - t[i])) / last;
            return 1f;
        }

        // ---------- きせかえ ----------

        void SetAvatar(AvatarLook look)
        {
            if (player.Rig != null) Destroy(player.Rig.gameObject);
            player.Rig = CharacterFactory.BuildAvatar(look, player.transform);
        }

        void OpenDressUp(bool firstTime)
        {
            if (player == null || ui.IsModalOpen || decor.IsPlacing) return;
            player.Stop();
            // カメラのほうを向いて、少しななめに
            player.transform.rotation = Quaternion.Euler(0f, -20f, 0f);
            rig.CloseUp = true;
            var before = State.Active.avatar.Clone();
            void finish()
            {
                rig.CloseUp = false;
                player.Rig.Hop();
            }
            ui.ShowDressUp(before, firstTime,
                look => { SetAvatar(look); player.Rig.Hop(); },
                look =>
                {
                    State.Active.avatar = look;
                    SaveStore.Save(State);
                    sfx.Thanks();
                    finish();
                    if (firstTime) ui.Toast(GreetingFor(lastPhase), 2.5f);
                },
                () =>
                {
                    SetAvatar(before);
                    finish();
                },
                sfx.Tap);
        }

        // ---------- かばん・おく ----------

        void OpenBag()
        {
            if (player == null || ui.IsModalOpen || decor.IsPlacing) return;
            var child = State.Active;
            int next = Goods.NextTier(child.total);
            ui.ShowBag(child.bag, next, next > 0 ? Goods.TierTotals[next] - child.total : 0, s => StartPlacing(s.goodsId, s.color), sfx.Tap);
        }

        void StartPlacing(string goodsId, int color)
        {
            player.Stop();
            decor.BeginNew(Goods.Find(goodsId), color);
            ShowPlaceBar();
            ui.Toast("おきたい ところを さわってね", 3f);
        }

        void ShowPlaceBar()
        {
            ui.ShowPlaceBar(
                () => { sfx.Tap(); decor.Turn(); },
                () =>
                {
                    var def = decor.Current;
                    int color = decor.CurrentColor;
                    if (!decor.Confirm(out bool more))
                    {
                        sfx.Tap();
                        ui.Toast("そこには おけないよ");
                        return;
                    }
                    sfx.Stamp();
                    Sfx.Buzz();
                    if (more) ui.Toast("あと " + State.Active.BagCount(def.id, color) + "こ あるよ");
                    else ui.HidePlaceBar();
                },
                () =>
                {
                    sfx.Tap();
                    decor.Cancel();
                    ui.HidePlaceBar();
                });
        }

        // ---------- けいじばん ----------

        void OpenBoard()
        {
            if (player == null || ui.IsModalOpen || decor.IsPlacing) return;
            var reqs = Today();
            var cards = reqs.Where(r => r.IsBoard).Select(r => new VillageUi.BoardCard
            {
                Action = CardText(Content.Action(r.actionId)),
                Picture = RewardPicture(r),
                Reward = RewardLabel(r),
                Friend = r.IsFriend,
                Done = r.done,
                Pick = () => OpenCard(r),
            }).ToList();
            var askers = reqs.Where(r => !r.IsBoard && !r.done && agents.ContainsKey(r.requesterId)).Select(r => new VillageUi.AskerChip
            {
                Name = Content.Character(r.requesterId).name,
                Color = ColorOf(r.requesterId),
                Picture = Studio.OfCharacter(Content.Character(r.requesterId), ColorOf(r.requesterId), Engine.NakayoshiLevel(State.Active.FindResident(r.requesterId).affection)),
                Pick = () => { var agent = agents[r.requesterId]; player.WalkTo(agent.transform, () => Talk(agent)); },
            }).ToList();
            ui.ShowBoard(cards, askers);
        }

        static string CardText(ActionDef a) => a.choices.Length == 1 ? a.choices[0] : a.subcategory;

        /// <summary>けいじばんの紙を1まい ひらく：どうしてするのかの一言と、やってみる</summary>
        void OpenCard(DailyRequest req)
        {
            var action = Content.Action(req.actionId);
            var card = new VillageUi.TalkCard { Name = "けいじばん", Color = UiKit.Accent, Line = CardText(action) + "\n" + action.kid, LineSize = 42 };
            FillRequest(card, req, action, null);
            ui.ShowTalk(card);
        }

        // ---------- 確認用（エディタのメニューから呼ぶ） ----------

        bool DebugBusy => State == null || player == null || ui.IsModalOpen || decor.IsPlacing;

        /// <summary>この島の仲間を全員呼ぶ</summary>
        public string DebugInviteAll()
        {
            if (DebugBusy) return null;
            var child = State.Active;
            int added = 0;
            foreach (var a in Islands.Actions(Content, child.island))
            {
                var id = Content.CharacterForAction(a.id).id;
                if (child.FindResident(id) != null) continue;
                child.residents.Add(new Resident { characterId = id, movedInDate = Rules.DateKey(DayCycle.Now()) });
                added++;
            }
            SaveStore.Save(State);
            SyncResidents(true);
            RefreshMarks();
            ui.Toast(added + "たいの なかまが きたよ！", 3f);
            return added + " 体の仲間を呼びました";
        }

        /// <summary>家具と小物を、ぜんぶの種類・色 かばんに入れる</summary>
        public string DebugGiveGoods()
        {
            if (DebugBusy) return null;
            foreach (var g in Goods.All)
                for (int c = 0; c < g.colors; c++) State.Active.AddGoods(g.id, c, g.small ? 5 : 1);
            SaveStore.Save(State);
            ui.Toast("かばんが いっぱいに なったよ！", 3f);
            return "家具と小物を全種類かばんに入れました";
        }

        /// <summary>つぎの日にする（おねがいが新しくなる）</summary>
        public string DebugNextDay()
        {
            if (DebugBusy) return null;
            PlayerPrefs.SetInt(DayCycle.DebugDayKey, PlayerPrefs.GetInt(DayCycle.DebugDayKey, 0) + 1);
            PlayerPrefs.Save();
            nextCheck = 0f;
            return "つぎの日にしました: " + Rules.DateKey(DayCycle.Now());
        }

        /// <summary>おねがいをきいた回数を 29 にする（あと1回で「すてき」が出る）</summary>
        public string DebugAlmostNextTier()
        {
            if (DebugBusy) return null;
            State.Active.total = Goods.TierTotals[1] - 1;
            SaveStore.Save(State);
            ui.Toast("あと 1かいで「" + Goods.TierNames[1] + "」な かぐが でるよ", 3f);
            return "おねがいをきいた回数を " + State.Active.total + " にしました";
        }
    }

    /// <summary>シーンに何も置かなくても、再生したら島を作る</summary>
    public static class GameBoot
    {
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if (Object.FindAnyObjectByType<VillageGame>() != null) return;
            new GameObject("Otetsudai").AddComponent<VillageGame>();
        }
    }
}
