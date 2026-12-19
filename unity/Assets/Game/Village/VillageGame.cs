using System.Collections;
using System.Collections.Generic;
using System.Linq;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// むらの全体をつなぐ。シーンに何も置かなくても、再生すると自動で作られる（GameBoot）。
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
            ui.Build(OpenBoard, () => OpenDressUp(false), () => { if (State != null && !ui.IsModalOpen) ui.ShowBag(State.Active.ItemCount); });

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
            foreach (var l in FindObjectsByType<Light>(FindObjectsSortMode.None)) if (l.type == LightType.Directional) return l;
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
            player.IsLocked = () => ui.IsModalOpen;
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

            lastDate = Rules.DateKey(DayCycle.Now());
            lastPhase = Clock.PhaseOf(DayCycle.Now());
            SyncResidents(true);
            RefreshMarks();
            ui.SetPhase(lastPhase);
            ui.Toast(GreetingFor(lastPhase), 2.5f);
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
                if (place >= 0 && lastPlace != -2) ui.Toast(Rules.PlaceNames[place]);
                lastPlace = place;
            }
            if (Time.unscaledTime < nextCheck) return;
            nextCheck = Time.unscaledTime + 2f;
            var now = DayCycle.Now();
            var phase = Clock.PhaseOf(now);
            var date = Rules.DateKey(now);
            if (phase != lastPhase || date != lastDate)
            {
                lastPhase = phase;
                lastDate = date;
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
                if (agents.TryGetValue(r.characterId, out var existing) && agentStage[r.characterId] != r.stage)
                {
                    // いきかわり：見た目を作り直す
                    Destroy(existing.Rig.gameObject);
                    existing.Rig = CharacterFactory.BuildResident(Content.Character(r.characterId), ColorOf(r.characterId), r.stage, existing.transform);
                    existing.Rig.Hop();
                    agentStage[r.characterId] = r.stage;
                }
                if (!agents.TryGetValue(r.characterId, out var agent))
                {
                    var go = new GameObject("仲間:" + r.characterId);
                    go.transform.SetParent(parent, false);
                    agent = go.AddComponent<ResidentAgent>();
                    agent.CharacterId = r.characterId;
                    agent.Rig = CharacterFactory.BuildResident(Content.Character(r.characterId), ColorOf(r.characterId), r.stage, go.transform);
                    agents[r.characterId] = agent;
                    agentStage[r.characterId] = r.stage;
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

        void RefreshMarks()
        {
            var reqs = Engine.DailyRequests(Content, State.Active, lastDate);
            var open = new HashSet<string>(reqs.Where(r => !r.done).Select(r => r.requesterId));
            foreach (var kv in agents) kv.Value.Rig.ShowMark(open.Contains(kv.Key));
            ui.SetOpenRequests(reqs.Count(r => !r.done));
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
            return false;
        }

        void Talk(ResidentAgent agent)
        {
            var def = Content.Character(agent.CharacterId);
            agent.Talking = true;
            agent.FacePlayer(player.transform.position);
            player.Face(agent.transform.position);
            var req = Engine.DailyRequests(Content, State.Active, lastDate).FirstOrDefault(r => r.requesterId == agent.CharacterId && !r.done);
            var action = req != null ? Content.Action(req.actionId) : null;
            string line = req != null ? Engine.RequestLine(action) : agent.Asleep ? "むにゃむにゃ… すやすや…" : def.description;
            if (req != null && agent.Asleep) line = "ねむいけど… " + line;
            string statLabel = action != null && State.Active.age >= 5 ? Rules.StatNames[action.stat] : null;
            var helper = action != null ? HelperFor(agent.CharacterId, action) : null;
            // 合う色の仲間を連れているときだけ言う（合わないときに「たりない」とは言わない）
            string helperLine = helper != null && Engine.Matches(Content.Character(helper.CharacterId), action)
                ? Content.Character(helper.CharacterId).name + "も てつだって くれるよ！" : null;
            ui.ShowTalk(def.name, ColorOf(def.id), line, req, action,
                choice => StartStamp(agent, req, action, choice),
                () => agent.Talking = false,
                agent.Asleep || agent.IsFollowing ? null : (System.Action)(() =>
                {
                    agent.Talking = false;
                    agent.StartFollowing(player.transform);
                    sfx.Thanks();
                    ui.Toast(def.name + "が ついてくるよ！");
                }), statLabel, helperLine);
        }

        /// <summary>「いっしょに あるこう」でついてきている仲間（頼んだ本人以外）。おねがいに合う色の仲間を優先</summary>
        ResidentAgent HelperFor(string requesterId, ActionDef action)
        {
            ResidentAgent any = null;
            foreach (var a in agents.Values)
            {
                if (!a.IsFollowing || a.CharacterId == requesterId) continue;
                if (Engine.Matches(Content.Character(a.CharacterId), action)) return a;
                if (any == null) any = a;
            }
            return any;
        }

        void StartStamp(ResidentAgent agent, DailyRequest req, ActionDef action, int choice)
        {
            string label = action.choices.Length > 0 ? action.choices[Mathf.Clamp(choice, 0, action.choices.Length - 1)] : action.subcategory;
            ui.ShowStamp(action, label, ColorOf(agent.CharacterId), sfx.Tap,
                () =>
                {
                    sfx.Stamp();
                    Sfx.Buzz();
                    StartCoroutine(AfterStamp(agent, req, action, choice));
                },
                () => agent.Talking = false);
        }

        IEnumerator AfterStamp(ResidentAgent agent, DailyRequest req, ActionDef action, int choice)
        {
            yield return new WaitForSecondsRealtime(0.9f);
            List<GameEvent> events = null;
            string error = null;
            var helperAgent = HelperFor(req.requesterId, action);
            var helperRes = helperAgent != null ? State.Active.FindResident(helperAgent.CharacterId) : null;
            int helperAffBefore = helperRes != null ? helperRes.affection : 0;
            try
            {
                events = Engine.Record(Content, State, action.id, choice, req.requesterId, DayCycle.Now(), helperAgent?.CharacterId);
            }
            catch (GameException e)
            {
                error = e.Message;
            }
            if (error != null)
            {
                ui.Close();
                ui.Toast(error);
                agent.Talking = false;
                yield break;
            }
            SaveStore.Save(State);
            sfx.Thanks();
            agent.Rig.Hop();

            // 合う色の仲間が いっしょだった：ハートが浮かび、おみやげが飛んでくる
            var gauges = new List<VillageUi.Gauge>();
            var gifts = new List<int>();
            var helped = events.FirstOrDefault(e => e.type == GameEvent.Helper);
            if (helped != null && agents.TryGetValue(helped.characterId, out var ha))
            {
                ha.Rig.Spin();
                Effects.Hearts(ha.transform.position + Vector3.up * 1.4f);
                foreach (var g in events.Where(e => e.type == GameEvent.Gift))
                {
                    gifts.Add(g.value);
                    Effects.Gift(ha.transform.position + Vector3.up * 1.2f, player.transform, Look.MaterialColors[g.value % Look.MaterialColors.Length], () => { sfx.Tap(); player.Rig.Hop(); });
                }
                var hres = State.Active.FindResident(helped.characterId);
                gauges.Add(new VillageUi.Gauge
                {
                    Name = Content.Character(helped.characterId).name,
                    Color = ColorOf(helped.characterId),
                    From = NakayoshiFraction(helperAffBefore),
                    To = NakayoshiFraction(hres.affection),
                    Level = Rules.NakayoshiNames[Engine.NakayoshiLevel(hres.affection)],
                });
                yield return new WaitForSecondsRealtime(1.1f);
            }

            var lines = new List<string>();
            bool movedIn = false;
            foreach (var e in events)
            {
                var name = Content.Character(e.characterId).name;
                switch (e.type)
                {
                    case GameEvent.Footprint:
                        lines.Add("あたらしい なかまの あしあと " + new string('●', e.value) + new string('○', Rules.EncounterPoints - e.value));
                        break;
                    case GameEvent.MoveIn:
                    {
                        var who = Content.Character(e.characterId);
                        if (who.role == "trouble")
                        {
                            lines.Add(name + "を たすけたよ！ なかまに なった");
                            if (!string.IsNullOrEmpty(who.helped)) lines.Add(who.helped);
                        }
                        else if (who.role == "secret") lines.Add("ひみつの なかま " + name + "が きた！");
                        else lines.Add(name + "が むらに ひっこして きた！");
                        movedIn = true;
                        break;
                    }
                    case GameEvent.Helper:
                        lines.Add(name + "も いっしょに よろこんでる！");
                        break;
                    case GameEvent.Boost:
                        lines.Add(e.value > 0
                            ? "いっしょだったから あしあとが " + (1 + e.value) + "つ すすんだ！"
                            : name + "とも もっと なかよしに なった！");
                        break;
                    case GameEvent.Grow:
                        lines.Add(name + "が すこし おおきく なった！");
                        break;
                    case GameEvent.Nakayoshi:
                        lines.Add(name + "と「" + Rules.NakayoshiNames[e.value] + "」に なった");
                        break;
                }
            }
            int maxLines = gauges.Count > 0 ? 4 : 6; // 画面に収まる行数（ゲージ・おみやげの行があると少なめ）
            if (lines.Count > maxLines)
            {
                lines.RemoveRange(maxLines - 1, lines.Count - maxLines + 1);
                lines.Add("ほかにも うれしい ことが あったよ！");
            }
            var def = Content.Character(agent.CharacterId);
            ui.ShowThanks(def.name, ColorOf(def.id), lines, () =>
            {
                agent.Talking = false;
                SyncResidents(false);
                if (movedIn)
                {
                    sfx.MoveIn();
                    // 引っ越してきた仲間は、分身のそばに来てあいさつ（何体でも、まわりに並ぶ）
                    int k = 0;
                    foreach (var e in events.Where(e => e.type == GameEvent.MoveIn))
                    {
                        if (!agents.TryGetValue(e.characterId, out var a)) continue;
                        float ang = (30f + 50f * k++) * Mathf.Deg2Rad;
                        a.transform.position = player.transform.position + new Vector3(Mathf.Cos(ang), 0f, Mathf.Sin(ang)) * 2f;
                        a.Rig.Hop();
                    }
                }
                RefreshMarks();
            }, gauges, gifts);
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
            if (player == null || ui.IsModalOpen) return;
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

        // ---------- 確認用（エディタのメニューから呼ぶ） ----------

        /// <summary>まだ住んでいない仲間を呼ぶ。perPlace が 0 なら全員、1 なら場所（領域）ごとに1体ずつ</summary>
        public int DebugInviteResidents(int perPlace)
        {
            if (State == null) return 0;
            var child = State.Active;
            var date = Rules.DateKey(DayCycle.Now());
            int added = 0;
            var counts = new Dictionary<string, int>();
            foreach (var r in child.residents)
            {
                var dom = Content.Character(r.characterId).domain;
                counts[dom] = counts.TryGetValue(dom, out var n) ? n + 1 : 1;
            }
            foreach (var c in Content.characters)
            {
                if (child.FindResident(c.id) != null) continue;
                if (perPlace > 0 && counts.TryGetValue(c.domain, out var n) && n >= perPlace) continue;
                child.residents.Add(new Resident { characterId = c.id, movedInDate = date });
                counts[c.domain] = (counts.TryGetValue(c.domain, out var m) ? m : 0) + 1;
                added++;
            }
            SaveStore.Save(State);
            SyncResidents(true);
            RefreshMarks();
            ui.Toast(added + "たいの なかまが きたよ！", 3f);
            return added;
        }

        /// <summary>
        /// 確認用：場所（領域）ごとに1つのファミリー（主役・なかよし・こまりごと・つなぎ）と、ひみつの仲間を全員呼び、分身の前に並べる。
        /// もう住んでいる仲間も並べなおす（何度選んでも見える）。たて1列が1つのファミリー、手前から 主役→なかよし→こまりごと→つなぎ。いちばん奥の2列が ひみつ
        /// </summary>
        public int DebugInviteFamilies()
        {
            if (State == null || player == null) return 0;
            string[] roleOrder = { "lead", "friend", "trouble", "link" };
            var families = new List<List<string>>();
            foreach (var d in Content.domains)
            {
                var lead = Content.characters.FirstOrDefault(c => c.IsLead && c.domain == d.id && Content.characters.Any(x => x.role == "friend" && x.actionId == c.actionId));
                if (lead == null) continue;
                families.Add(roleOrder.Select(r => Content.characters.FirstOrDefault(c => c.actionId == lead.actionId && (r == "lead" ? c.IsLead : c.role == r)))
                    .Where(c => c != null).Select(c => c.id).ToList());
            }
            var secrets = Content.characters.Where(c => c.role == "secret").Select(c => c.id).ToList();
            if (families.Count == 0)
            {
                Debug.LogWarning("ファミリーが見つかりません。content.json が古いかもしれません（unity/README.md「シート（正本）を更新したら」）");
                ui.Toast("ファミリーが みつからないよ", 3f);
                return 0;
            }
            int added = AddDebugResidents(families.SelectMany(f => f).Concat(secrets), toast: false);

            var origin = player.transform.position;
            for (int col = 0; col < families.Count; col++)
                for (int row = 0; row < families[col].Count; row++)
                    if (agents.TryGetValue(families[col][row], out var a))
                        a.Showcase(origin + new Vector3((col - (families.Count - 1) / 2f) * 1.7f, 0f, 2.2f + row * 1.4f), 25f);
            for (int i = 0; i < secrets.Count; i++)
                if (agents.TryGetValue(secrets[i], out var a))
                {
                    int perRow = 8;
                    a.Showcase(origin + new Vector3((i % perRow - (perRow - 1) / 2f) * 1.4f, 0f, 2.2f + 4 * 1.4f + 0.4f + i / perRow * 1.4f), 25f);
                }
            player.Face(origin + Vector3.back);
            ui.Toast("ファミリーを よんだよ（あたらしく " + added + "たい）", 4f);
            foreach (var f in families)
                Debug.Log("ファミリー: " + string.Join(" → ", f.Select(id => Content.Character(id).name + "（" + RoleName(Content.Character(id)) + "）")));
            Debug.Log("ひみつ: " + string.Join("、", secrets.Select(id => Content.Character(id).name)));
            return families.Sum(f => f.Count) + secrets.Count;
        }

        static string RoleName(CharacterDef c)
        {
            switch (c.role)
            {
                case "friend": return "なかよし";
                case "trouble": return "こまりごと";
                case "link": return "つなぎ";
                case "secret": return "ひみつ";
                default: return "主役";
            }
        }

        int AddDebugResidents(IEnumerable<string> ids, bool toast = true)
        {
            var child = State.Active;
            var date = Rules.DateKey(DayCycle.Now());
            int added = 0;
            foreach (var id in ids)
            {
                if (child.FindResident(id) != null) continue;
                child.residents.Add(new Resident { characterId = id, movedInDate = date });
                added++;
            }
            SaveStore.Save(State);
            SyncResidents(true);
            RefreshMarks();
            if (toast) ui.Toast(added + "たいの なかまが きたよ！", 3f);
            return added;
        }

        // ---------- けいじばん ----------

        void OpenBoard()
        {
            var rows = Engine.DailyRequests(Content, State.Active, lastDate)
                .Select(r => (r, Content.Action(r.actionId), Content.Character(r.requesterId).name, ColorOf(r.requesterId)))
                .ToList();
            ui.ShowBoard(rows, req =>
            {
                if (agents.TryGetValue(req.requesterId, out var agent)) player.WalkTo(agent.transform, () => Talk(agent));
            });
        }
    }

    /// <summary>シーンに何も置かなくても、再生したらむらを作る</summary>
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
