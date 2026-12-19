using System;
using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Otetsudai.Village
{
    /// <summary>
    /// 画面の部品。むらの上には最小限（時間帯・けいじばん）だけを置き、話す・スタンプ・ありがとうは開いたときだけ出す。
    /// </summary>
    public class VillageUi : MonoBehaviour
    {
        Canvas canvas;
        RectTransform root;
        RectTransform modal;
        Text phaseText;
        Text boardBadge;
        RectTransform boardButton;
        RectTransform stickBase, stickKnob;
        Text toast;
        float toastUntil;
        readonly List<RectTransform> hudHits = new List<RectTransform>();

        public bool IsModalOpen => modal != null;

        public void Build(Action openBoard, Action openDressUp, Action openBag)
        {
            var go = new GameObject("UI", typeof(RectTransform), typeof(Canvas), typeof(CanvasScaler), typeof(GraphicRaycaster));
            go.transform.SetParent(transform, false);
            canvas = go.GetComponent<Canvas>();
            canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            canvas.sortingOrder = 10;
            var scaler = go.GetComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            // 横持ち前提。高さを基準にすると、どの端末でも文字とボタンの大きさがそろう
            scaler.referenceResolution = new Vector2(1920f, 1080f);
            scaler.matchWidthOrHeight = 1f;
            root = (RectTransform)go.transform;
            EnsureEventSystem();

            var safe = UiKit.Stretch(UiKit.Rect("Safe", root));
            safe.gameObject.AddComponent<SafeArea>();

            // 時間帯（左上）
            var chip = UiKit.Box("Phase", safe, new Color(1f, 1f, 1f, 0.85f));
            UiKit.Place(chip.rectTransform, new Vector2(0f, 1f), new Vector2(220f, 96f), new Vector2(32f, -32f));
            phaseText = UiKit.Label(chip.transform, "", 44, UiKit.Ink);

            // けいじばん（右上）
            var b = UiKit.Button(safe, "けいじばん", UiKit.Accent, () => openBoard(), 40);
            boardButton = UiKit.Place((RectTransform)b.transform, new Vector2(1f, 1f), new Vector2(280f, 110f), new Vector2(-32f, -32f));
            var badge = UiKit.Box("Badge", b.transform, new Color(0.9f, 0.25f, 0.25f), UiKit.Circle);
            UiKit.Place(badge.rectTransform, new Vector2(0f, 1f), new Vector2(64f, 64f), new Vector2(-20f, 20f));
            boardBadge = UiKit.Label(badge.transform, "", 38, Color.white);
            hudHits.Add(boardButton);
            hudHits.Add(chip.rectTransform);

            // きせかえ（けいじばんの下）
            var d = UiKit.Button(safe, "きせかえ", new Color(0.55f, 0.62f, 0.95f), () => openDressUp(), 40);
            hudHits.Add(UiKit.Place((RectTransform)d.transform, new Vector2(1f, 1f), new Vector2(280f, 110f), new Vector2(-32f, -162f)));

            // かばん（きせかえの下）
            var bag = UiKit.Button(safe, "かばん", new Color(0.85f, 0.62f, 0.4f), () => openBag(), 40);
            hudHits.Add(UiKit.Place((RectTransform)bag.transform, new Vector2(1f, 1f), new Vector2(280f, 110f), new Vector2(-32f, -292f)));

            // おしらせ（場所の名前など）
            var t = UiKit.Box("Toast", safe, new Color(1f, 1f, 1f, 0.9f));
            UiKit.Place(t.rectTransform, new Vector2(0.5f, 1f), new Vector2(560f, 100f), new Vector2(0f, -170f));
            toast = UiKit.Label(t.transform, "", 46, UiKit.Ink);
            t.gameObject.SetActive(false);

            // 押したまま動かすときのスティック
            stickBase = UiKit.Box("StickBase", root, new Color(1f, 1f, 1f, 0.35f), UiKit.Ring).rectTransform;
            stickBase.sizeDelta = new Vector2(240f, 240f);
            stickKnob = UiKit.Box("StickKnob", root, new Color(1f, 1f, 1f, 0.8f), UiKit.Circle).rectTransform;
            stickKnob.sizeDelta = new Vector2(110f, 110f);
            foreach (var g in new[] { stickBase, stickKnob })
            {
                g.anchorMin = g.anchorMax = Vector2.zero;
                g.GetComponent<Image>().raycastTarget = false;
                g.gameObject.SetActive(false);
            }
        }

        static void EnsureEventSystem()
        {
            if (EventSystem.current != null) return;
            var es = new GameObject("EventSystem", typeof(EventSystem));
#if ENABLE_INPUT_SYSTEM && OTETSUDAI_INPUT_SYSTEM
            es.AddComponent<UnityEngine.InputSystem.UI.InputSystemUIInputModule>();
#elif ENABLE_LEGACY_INPUT_MANAGER
            es.AddComponent<StandaloneInputModule>();
#else
            Debug.LogError("ボタンが押せません。Package Manager で「Input System」を入れてください（unity/README.md）");
#endif
        }

        void Update()
        {
            if (toast != null && toast.transform.parent.gameObject.activeSelf && Time.unscaledTime > toastUntil)
                toast.transform.parent.gameObject.SetActive(false);
        }

        // ---------- むらの上の表示 ----------

        public void SetPhase(DayPhase phase) => phaseText.text = Clock.PhaseName(phase);

        public void SetOpenRequests(int count)
        {
            boardBadge.text = count.ToString();
            boardBadge.transform.parent.gameObject.SetActive(count > 0);
        }

        public void Toast(string text, float seconds = 2f)
        {
            toast.text = text;
            toast.transform.parent.gameObject.SetActive(true);
            toastUntil = Time.unscaledTime + seconds;
        }

        public bool IsOverHud(Vector2 screen)
        {
            if (IsModalOpen) return true;
            foreach (var rt in hudHits) if (rt.gameObject.activeInHierarchy && RectTransformUtility.RectangleContainsScreenPoint(rt, screen, null)) return true;
            return false;
        }

        public void ShowStick(Vector2 center, Vector2 finger, bool show)
        {
            stickBase.gameObject.SetActive(show);
            stickKnob.gameObject.SetActive(show);
            if (!show) return;
            float k = 1f / canvas.scaleFactor;
            stickBase.anchoredPosition = center * k;
            stickKnob.anchoredPosition = finger * k;
        }

        // ---------- 開く画面（モーダル） ----------

        RectTransform OpenModal(float dim = 0.35f, bool closeOnBackground = false)
        {
            Close();
            var bg = UiKit.Box("Modal", root, new Color(0.1f, 0.08f, 0.15f, dim), UiKit.Circle);
            bg.type = Image.Type.Simple;
            bg.sprite = null;
            if (closeOnBackground) bg.gameObject.AddComponent<Button>().onClick.AddListener(Close);
            modal = UiKit.Stretch(bg.rectTransform);
            var safe = UiKit.Stretch(UiKit.Rect("Safe", modal));
            safe.gameObject.AddComponent<SafeArea>();
            return safe;
        }

        public void Close()
        {
            if (modal != null) Destroy(modal.gameObject);
            modal = null;
        }

        /// <summary>画面の下に出るカード（横持ち：まん中に、幅は決まった大きさ）</summary>
        RectTransform Card(RectTransform parent, float height, Color color, float width = 1300f)
        {
            var card = UiKit.Box("Card", parent, color);
            var rt = card.rectTransform;
            rt.anchorMin = rt.anchorMax = new Vector2(0.5f, 0f);
            rt.pivot = new Vector2(0.5f, 0f);
            rt.sizeDelta = new Vector2(width, height);
            rt.anchoredPosition = new Vector2(0f, 30f);
            card.gameObject.AddComponent<PopIn>();
            return rt;
        }

        static RectTransform Row(RectTransform parent, float y, float h, float inset = 40f)
        {
            var rt = UiKit.Rect("Row", parent);
            rt.anchorMin = new Vector2(0f, 1f);
            rt.anchorMax = new Vector2(1f, 1f);
            rt.pivot = new Vector2(0.5f, 1f);
            rt.offsetMin = new Vector2(inset, -y - h);
            rt.offsetMax = new Vector2(-inset, -y);
            return rt;
        }

        /// <summary>行を横に分けたマス（from〜to は 0〜1 の割合）</summary>
        static RectTransform Cell(RectTransform row, float from, float to, float gap = 12f)
        {
            var rt = UiKit.Rect("Cell", row);
            rt.anchorMin = new Vector2(from, 0f);
            rt.anchorMax = new Vector2(to, 1f);
            rt.offsetMin = new Vector2(gap, 0f);
            rt.offsetMax = new Vector2(-gap, 0f);
            return rt;
        }

        /// <summary>はじめて：なんさい？（このあと、きせかえで じぶんを つくる）</summary>
        public void ShowSetup(Action<int> done)
        {
            var safe = OpenModal(0.25f);
            var card = Card(safe, 460f, UiKit.Paper);
            UiKit.Label(Row(card, 50f, 110f), "なんさい？", 64, UiKit.Ink);
            var ages = Row(card, 200f, 200f, 60f);
            for (int i = 0; i < 4; i++)
            {
                int age = 3 + i;
                UiKit.FillButton(Cell(ages, i / 4f, (i + 1) / 4f), age + "さい", new Color(0.45f, 0.7f, 0.95f), () => { Close(); done(age); }, 60);
            }
        }

        // ---------- きせかえ ----------

        static readonly string[] DressTabs = { "かみ", "はだ", "ふく", "くつ", "ぼうし" };

        /// <summary>
        /// じぶんの きせかえ。右に板、左に大きく映った分身。えらぶたびに changed で作り直す。
        /// 「できた！」で done（はじめての時は「もどる」は出さない）
        /// </summary>
        public void ShowDressUp(AvatarLook start, bool firstTime, Action<AvatarLook> changed, Action<AvatarLook> done, Action cancel, Action tick)
        {
            var look = start.Clone();
            var safe = OpenModal(0f);
            var panel = UiKit.Box("DressUp", safe, UiKit.Paper);
            var prt = panel.rectTransform;
            prt.anchorMin = new Vector2(0.5f, 0.03f);
            prt.anchorMax = new Vector2(0.985f, 0.97f);
            prt.offsetMin = prt.offsetMax = Vector2.zero;
            panel.gameObject.AddComponent<PopIn>();

            UiKit.Label(Band(prt, 0.02f, 0.12f, 40f), firstTime ? "じぶんを つくろう！" : "きせかえ", 56, UiKit.Ink);
            var tabs = Band(prt, 0.13f, 0.24f, 30f);
            var content = Band(prt, 0.26f, 0.84f, 40f);
            var bottom = Band(prt, 0.86f, 0.97f, 40f);
            int tab = 0;

            void Changed()
            {
                tick();
                changed(look.Clone());
                Fill();
            }

            void Fill()
            {
                foreach (Transform c in tabs) Destroy(c.gameObject);
                foreach (Transform c in content) Destroy(c.gameObject);
                for (int i = 0; i < DressTabs.Length; i++)
                {
                    int k = i;
                    UiKit.FillButton(Cell(tabs, i / (float)DressTabs.Length, (i + 1) / (float)DressTabs.Length, 8f), DressTabs[i],
                        i == tab ? new Color(0.55f, 0.62f, 0.95f) : UiKit.Soft, () => { tick(); tab = k; Fill(); }, 38, i == tab ? Color.white : UiKit.Ink);
                }
                switch (tab)
                {
                    case 0:
                        Heading(content, 0f, 0.12f, "かたち");
                        Options(content, 0.13f, 0.53f, Look.HairStyleNames, look.hairStyle, 3, v => { look.hairStyle = v; Changed(); });
                        Heading(content, 0.58f, 0.7f, "いろ");
                        Swatches(content, 0.72f, 0.95f, Look.Hairs, look.hair, v => { look.hair = v; Changed(); });
                        break;
                    case 1:
                        Heading(content, 0.15f, 0.3f, "はだの いろ");
                        Swatches(content, 0.35f, 0.62f, Look.Skins, look.skin, v => { look.skin = v; Changed(); });
                        break;
                    case 2:
                        Heading(content, 0f, 0.1f, "かたち");
                        Options(content, 0.11f, 0.3f, Look.OutfitNames, look.outfit, 3, v => { look.outfit = v; Changed(); });
                        Heading(content, 0.34f, 0.44f, look.outfit == 1 ? "ワンピースの いろ" : "うわぎの いろ");
                        Swatches(content, 0.45f, 0.63f, Look.Shirts, look.shirt, v => { look.shirt = v; Changed(); });
                        if (look.outfit != 1)
                        {
                            Heading(content, 0.68f, 0.78f, look.outfit == 2 ? "オーバーオールの いろ" : "ズボンの いろ");
                            Swatches(content, 0.79f, 0.97f, Look.Pants, look.pants, v => { look.pants = v; Changed(); });
                        }
                        break;
                    case 3:
                        Heading(content, 0.15f, 0.3f, "くつの いろ");
                        Swatches(content, 0.35f, 0.62f, Look.Shoes, look.shoes, v => { look.shoes = v; Changed(); });
                        break;
                    default:
                        Heading(content, 0.05f, 0.18f, "ぼうし・かざり");
                        Options(content, 0.22f, 0.7f, Look.HatNames, look.hat, 3, v => { look.hat = v; Changed(); });
                        break;
                }
            }

            // おまかせ：ぜんぶ ランダム
            UiKit.FillButton(Cell(bottom, 0f, firstTime ? 0.45f : 0.3f), "おまかせ", new Color(0.4f, 0.72f, 0.45f), () =>
            {
                look.hairStyle = UnityEngine.Random.Range(0, Look.HairStyleNames.Length);
                look.hair = UnityEngine.Random.Range(0, Look.Hairs.Length);
                look.skin = UnityEngine.Random.Range(0, Look.Skins.Length);
                look.outfit = UnityEngine.Random.Range(0, Look.OutfitNames.Length);
                look.shirt = UnityEngine.Random.Range(0, Look.Shirts.Length);
                look.pants = UnityEngine.Random.Range(0, Look.Pants.Length);
                look.shoes = UnityEngine.Random.Range(0, Look.Shoes.Length);
                look.hat = UnityEngine.Random.Range(0, Look.HatNames.Length);
                Changed();
            }, 42);
            if (!firstTime)
                UiKit.FillButton(Cell(bottom, 0.3f, 0.6f), "もどる", UiKit.Soft, () => { Close(); cancel(); }, 42, UiKit.Ink);
            UiKit.FillButton(Cell(bottom, firstTime ? 0.45f : 0.6f, 1f), "できた！", UiKit.Accent, () => { Close(); done(look.Clone()); }, 48);
            Fill();
        }

        static void Heading(RectTransform parent, float top, float bottom, string text) =>
            UiKit.Label(Band(parent, top, bottom, 0f), text, 40, UiKit.Ink, TextAnchor.MiddleLeft);

        /// <summary>ことばの えらぶボタン（perRow こずつ並べる）</summary>
        static void Options(RectTransform parent, float top, float bottom, string[] names, int selected, int perRow, Action<int> pick)
        {
            int rows = (names.Length + perRow - 1) / perRow;
            float h = (bottom - top) / rows;
            for (int i = 0; i < names.Length; i++)
            {
                int k = i;
                int r = i / perRow, c = i % perRow;
                var band = Band(parent, top + r * h, top + (r + 1) * h, 0f);
                var cell = Cell(band, c / (float)perRow, (c + 1) / (float)perRow, 8f);
                cell.offsetMin += new Vector2(0f, 6f);
                cell.offsetMax -= new Vector2(0f, 6f);
                bool on = i == selected;
                UiKit.FillButton(cell, names[i], on ? UiKit.Accent : Color.white, () => pick(k), 38, on ? Color.white : UiKit.Ink);
            }
        }

        /// <summary>いろの まる（えらんでいる色には わっか）</summary>
        static void Swatches(RectTransform parent, float top, float bottom, Color[] colors, int selected, Action<int> pick)
        {
            var band = Band(parent, top, bottom, 0f);
            for (int i = 0; i < colors.Length; i++)
            {
                int k = i;
                var cell = Cell(band, i / (float)colors.Length, (i + 1) / (float)colors.Length, 6f);
                if (i == selected)
                {
                    var ring = UiKit.Box("Ring", cell, UiKit.Accent, UiKit.Ring);
                    UiKit.Stretch(ring.rectTransform);
                    ring.preserveAspect = true;
                    ring.raycastTarget = false;
                }
                var sw = UiKit.Box("Swatch", cell, colors[i], UiKit.Circle);
                UiKit.Stretch(sw.rectTransform, 14f);
                sw.preserveAspect = true;
                var edge = UiKit.Box("Edge", sw.transform, new Color(0f, 0f, 0f, 0.12f), UiKit.Ring);
                UiKit.Stretch(edge.rectTransform, -2f);
                edge.preserveAspect = true;
                edge.raycastTarget = false;
                sw.gameObject.AddComponent<Button>().onClick.AddListener(() => pick(k));
                sw.gameObject.AddComponent<PressBounce>();
            }
        }

        /// <summary>
        /// 仲間が話す。おねがいがあれば「やってみる」（選択肢があれば2列で並べる）。
        /// walkTogether があれば「いっしょに あるこう」（仲間が分身についてくる）
        /// </summary>
        public void ShowTalk(string name, Color color, string line, DailyRequest request, ActionDef action, Action<int> accept, Action close, Action walkTogether, string statLabel = null, string helperLine = null)
        {
            var safe = OpenModal(0.1f);
            int n = request == null ? 0 : action.choices.Length;
            int gridRows = n > 1 ? (n + 1) / 2 : n;
            float mainH = n > 1 ? gridRows * 125f : n == 1 ? 140f : 0f;
            float y = 250f;
            float h = y + (mainH > 0f ? mainH + 20f : 0f) + 110f + 40f;
            var card = Card(safe, h, UiKit.Paper);
            var tag = UiKit.Box("Name", card, color);
            UiKit.Place(tag.rectTransform, new Vector2(0f, 1f), new Vector2(340f, 90f), new Vector2(40f, 45f));
            UiKit.Label(tag.transform, name, 44, Color.white);
            if (request != null) StatChip(card, action.stat, statLabel);
            UiKit.Label(Row(card, 70f, 160f, 60f), line, 54, UiKit.Ink, TextAnchor.MiddleLeft);
            if (request != null && helperLine != null)
            {
                UiKit.Label(Row(card, 200f, 44f, 60f), helperLine, 36, UiKit.Ink, TextAnchor.MiddleLeft);
            }

            if (n > 1)
            {
                for (int i = 0; i < n; i++)
                {
                    int k = i;
                    var row = Row(card, y + (i / 2) * 125f, 112f, 48f);
                    var cell = n % 2 == 1 && i == n - 1 ? Cell(row, 0.25f, 0.75f) : Cell(row, (i % 2) * 0.5f, (i % 2) * 0.5f + 0.5f);
                    UiKit.FillButton(cell, action.choices[i], UiKit.Accent, () => accept(k), 46);
                }
                y += mainH + 20f;
            }
            else if (n == 1)
            {
                UiKit.FillButton(Row(card, y, 140f, 260f), "やってみる！", UiKit.Accent, () => accept(0), 62);
                y += mainH + 20f;
            }

            var bottom = Row(card, y, 100f, 160f);
            string closeLabel = request == null ? "またね" : "あとで";
            if (walkTogether != null)
            {
                UiKit.FillButton(Cell(bottom, 0f, 0.5f), closeLabel, UiKit.Soft, () => { Close(); close(); }, 44, UiKit.Ink);
                UiKit.FillButton(Cell(bottom, 0.5f, 1f), "いっしょに あるこう", new Color(0.4f, 0.72f, 0.45f), () => { Close(); walkTogether(); }, 44);
            }
            else UiKit.FillButton(Cell(bottom, 0.25f, 0.75f), closeLabel, UiKit.Soft, () => { Close(); close(); }, 44, UiKit.Ink);
        }

        /// <summary>おねがいの色（ステータス）。名札の右に、色の丸と、5さい以上なら名前</summary>
        void StatChip(RectTransform card, int stat, string label)
        {
            var col = Look.StatColor(stat);
            var chip = UiKit.Box("Stat", card, Color.white);
            UiKit.Place(chip.rectTransform, new Vector2(0f, 1f), new Vector2(label != null ? 250f : 110f, 90f), new Vector2(400f, 45f));
            var dot = UiKit.Box("Dot", chip.transform, col, UiKit.Circle);
            UiKit.Place(dot.rectTransform, new Vector2(0f, 0.5f), new Vector2(64f, 64f), new Vector2(22f, 0f));
            if (label != null)
            {
                var t = UiKit.Rect("Text", chip.transform);
                t.anchorMin = Vector2.zero; t.anchorMax = Vector2.one;
                t.offsetMin = new Vector2(96f, 0f); t.offsetMax = new Vector2(-10f, 0f);
                UiKit.Label(t, label, 38, UiKit.Ink, TextAnchor.MiddleLeft);
            }
        }

        /// <summary>ぎゅっと おす（やったあとに押す）。横持ち：左に言葉、右にスタンプ</summary>
        public void ShowStamp(ActionDef action, string choice, Color color, Action began, Action stamped, Action cancel)
        {
            var safe = OpenModal(0.55f);
            var title = UiKit.Label(UiKit.Center(UiKit.Rect("Title", safe), new Vector2(0.3f, 0.5f), new Vector2(820f, 200f), new Vector2(0f, 150f)), "できたら\nぎゅっと おしてね", 60, Color.white);
            UiKit.Label(UiKit.Center(UiKit.Rect("Choice", safe), new Vector2(0.3f, 0.5f), new Vector2(820f, 140f), new Vector2(0f, -40f)), choice, 50, Color.white);
            var wrap = UiKit.Center(UiKit.Rect("Stamp", safe), new Vector2(0.7f, 0.5f), new Vector2(560f, 560f));
            var ringBg = UiKit.Box("RingBg", wrap, new Color(1f, 1f, 1f, 0.25f), UiKit.Ring);
            UiKit.Stretch(ringBg.rectTransform);
            var fill = UiKit.Box("RingFill", wrap, color, UiKit.Ring);
            UiKit.Stretch(fill.rectTransform);
            fill.type = Image.Type.Filled;
            fill.fillMethod = Image.FillMethod.Radial360;
            fill.fillOrigin = (int)Image.Origin360.Top;
            fill.fillAmount = 0f;
            fill.raycastTarget = false;
            var btn = UiKit.Box("Button", wrap, color, UiKit.Circle);
            UiKit.Center(btn.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(410f, 410f));
            var label = UiKit.Label(btn.transform, "ぎゅっ", 84, Color.white);
            var hold = btn.gameObject.AddComponent<HoldButton>();
            hold.Fill = fill;
            hold.OnBegin = began;
            hold.OnComplete = () =>
            {
                title.text = "できた！";
                label.text = "できた";
                btn.color = Color.Lerp(color, Color.white, 0.25f);
                btn.gameObject.AddComponent<PopIn>();
                stamped();
            };
            var back = UiKit.Center(UiKit.Rect("Back", safe), new Vector2(0.3f, 0f), new Vector2(320f, 110f), new Vector2(0f, 150f));
            UiKit.FillButton(back, "もどる", new Color(1f, 1f, 1f, 0.25f), () => { Close(); cancel(); }, 42);
        }

        /// <summary>なかよしのゲージ（ありがとうの画面で、from から to へ伸びる。0〜1）</summary>
        public class Gauge
        {
            public string Name;
            public Color Color;
            public float From;
            public float To;
            public string Level;
        }

        /// <summary>ありがとう＋できごと。gauges＝なかよしが伸びた仲間、gifts＝もらった おみやげ（そざいの番号）</summary>
        public void ShowThanks(string name, Color color, List<string> lines, Action close, List<Gauge> gauges = null, List<int> gifts = null)
        {
            gauges = gauges ?? new List<Gauge>();
            gifts = gifts ?? new List<int>();
            var safe = OpenModal(0.15f);
            float y = 185f;
            float h = y + 80f * lines.Count + 90f * gauges.Count + (gifts.Count > 0 ? 100f : 0f) + 150f;
            var card = Card(safe, h, UiKit.Paper);
            var tag = UiKit.Box("Name", card, color);
            UiKit.Place(tag.rectTransform, new Vector2(0f, 1f), new Vector2(340f, 90f), new Vector2(40f, 45f));
            UiKit.Label(tag.transform, name, 44, Color.white);
            UiKit.Label(Row(card, 70f, 110f, 60f), "ありがとう！", 66, UiKit.Ink, TextAnchor.MiddleLeft);
            foreach (var line in lines)
            {
                UiKit.Label(Row(card, y, 80f, 60f), line, 44, UiKit.Ink, TextAnchor.MiddleLeft);
                y += 80f;
            }
            for (int i = 0; i < gauges.Count; i++)
            {
                var g = gauges[i];
                var row = Row(card, y + 10f, 70f, 60f);
                UiKit.Label(Cell(row, 0f, 0.3f, 0f), g.Name, 40, UiKit.Ink, TextAnchor.MiddleLeft);
                var bgBar = UiKit.Box("Bar", Cell(row, 0.3f, 0.78f, 6f), UiKit.Soft);
                UiKit.Stretch(bgBar.rectTransform, 10f);
                var fill = UiKit.Box("Fill", bgBar.transform, new Color(0.98f, 0.5f, 0.62f));
                UiKit.Stretch(fill.rectTransform, 4f);
                fill.type = Image.Type.Filled;
                fill.fillMethod = Image.FillMethod.Horizontal;
                fill.fillAmount = g.From;
                var anim = fill.gameObject.AddComponent<GaugeFill>();
                anim.From = g.From;
                anim.To = g.To;
                anim.Delay = 0.4f + i * 0.3f;
                UiKit.Label(Cell(row, 0.78f, 1f, 0f), g.Level, 36, new Color(0.85f, 0.35f, 0.5f), TextAnchor.MiddleLeft);
                y += 90f;
            }
            if (gifts.Count > 0)
            {
                var row = Row(card, y + 10f, 80f, 60f);
                UiKit.Label(Cell(row, 0f, 0.3f, 0f), "おみやげ", 40, UiKit.Ink, TextAnchor.MiddleLeft);
                for (int i = 0; i < gifts.Count && i < 3; i++)
                {
                    var cell = Cell(row, 0.3f + i * 0.23f, 0.3f + (i + 1) * 0.23f, 6f);
                    ItemChip(cell, gifts[i], 1);
                }
                y += 100f;
            }
            UiKit.FillButton(Row(card, y + 10f, 110f, 420f), "うん！", UiKit.Accent, () => { Close(); close(); }, 50);
        }

        /// <summary>そざい1つ分の札（色の丸＋名前＋数）</summary>
        static void ItemChip(RectTransform cell, int material, int count, bool alwaysCount = false)
        {
            var bg = UiKit.Box("Item", cell, Color.white);
            UiKit.Stretch(bg.rectTransform);
            var dot = UiKit.Box("Dot", bg.transform, Look.MaterialColors[material % Look.MaterialColors.Length], UiKit.Circle);
            var drt = dot.rectTransform;
            drt.anchorMin = new Vector2(0f, 0.12f);
            drt.anchorMax = new Vector2(0f, 0.88f);
            drt.pivot = new Vector2(0f, 0.5f);
            drt.anchoredPosition = new Vector2(12f, 0f);
            drt.sizeDelta = new Vector2(70f, 0f);
            dot.preserveAspect = true;
            var t = UiKit.Rect("Text", bg.transform);
            t.anchorMin = Vector2.zero;
            t.anchorMax = Vector2.one;
            t.offsetMin = new Vector2(90f, 0f);
            t.offsetMax = new Vector2(-8f, 0f);
            var label = UiKit.Label(t, Rules.MaterialNames[material % Rules.MaterialNames.Length] + (alwaysCount || count > 1 ? " ×" + count : ""), 36, UiKit.Ink, TextAnchor.MiddleLeft);
            label.resizeTextForBestFit = true;
            label.resizeTextMinSize = 22;
            label.resizeTextMaxSize = 36;
        }

        /// <summary>かばん：もらった そざいの数。むらづくり（あとで作る）の材料になる</summary>
        public void ShowBag(Func<int, int> countOf)
        {
            var safe = OpenModal(0.35f, closeOnBackground: true);
            var card = Card(safe, 640f, UiKit.Paper, 1200f);
            UiKit.Label(Row(card, 30f, 100f), "かばん", 60, UiKit.Ink);
            int n = Rules.MaterialNames.Length;
            int perRow = 4;
            int total = 0;
            for (int i = 0; i < n; i++)
            {
                int r = i / perRow, c = i % perRow;
                var row = Row(card, 150f + r * 120f, 100f, 50f);
                ItemChip(Cell(row, c / (float)perRow, (c + 1) / (float)perRow, 8f), i, countOf(i), true);
                total += countOf(i);
            }
            UiKit.Label(Row(card, 400f, 70f, 60f), total == 0 ? "あう いろの なかまと いっしょに おねがいを すると、おみやげを もらえるよ" : "いつか むらづくりに つかえるよ", 34, UiKit.Ink);
            UiKit.FillButton(Row(card, 490f, 110f, 420f), "とじる", UiKit.Soft, Close, 44, UiKit.Ink);
        }

        /// <summary>けいじばん：きょうのおねがい（5つ）。触ると、その仲間のところへ歩いていく</summary>
        public void ShowBoard(List<(DailyRequest req, ActionDef action, string requester, Color color)> rows, Action<DailyRequest> pick)
        {
            // 画面の向きや大きさに関係なく収まるよう、高さは割合で決める。まわりの暗いところを触っても閉じる
            var safe = OpenModal(0.4f, closeOnBackground: true);
            var card = UiKit.Box("Board", safe, new Color(0.96f, 0.88f, 0.72f));
            var crt = card.rectTransform;
            crt.anchorMin = new Vector2(0.5f, 0.04f);
            crt.anchorMax = new Vector2(0.5f, 0.96f);
            crt.pivot = new Vector2(0.5f, 0.5f);
            crt.sizeDelta = new Vector2(980f, 0f);
            card.gameObject.AddComponent<PopIn>();

            const float titleH = 0.13f, closeH = 0.12f;
            UiKit.Label(Band(crt, 0f, titleH, 120f), "きょうの おねがい", 58, UiKit.Ink);
            var x = UiKit.FillButton(UiKit.Place(UiKit.Rect("X", crt), new Vector2(1f, 1f), new Vector2(100f, 100f), new Vector2(-16f, -16f)), "×", UiKit.Soft, Close, 56, UiKit.Ink);
            _ = x;

            float rowH = (1f - titleH - closeH) / Mathf.Max(1, rows.Count);
            for (int i = 0; i < rows.Count; i++)
            {
                var r = rows[i];
                var row = Band(crt, titleH + i * rowH, titleH + (i + 1) * rowH, 30f);
                var bg = UiKit.Box("Note", row, r.req.done ? new Color(0.85f, 0.95f, 0.85f) : Color.white);
                UiKit.Stretch(bg.rectTransform, 6f);
                var dot = UiKit.Box("Who", bg.transform, r.color, UiKit.Circle);
                var drt = dot.rectTransform;
                drt.anchorMin = new Vector2(0f, 0.1f);
                drt.anchorMax = new Vector2(0f, 0.9f);
                drt.pivot = new Vector2(0f, 0.5f);
                drt.anchoredPosition = new Vector2(20f, 0f);
                drt.sizeDelta = new Vector2(110f, 0f);
                dot.preserveAspect = true;
                UiKit.Label(dot.transform, r.requester.Substring(0, 1), 50, Color.white);
                var text = UiKit.Rect("Text", bg.transform);
                text.anchorMin = new Vector2(0f, 0f);
                text.anchorMax = new Vector2(1f, 1f);
                text.offsetMin = new Vector2(150f, 4f);
                text.offsetMax = new Vector2(-150f, -4f);
                var label = UiKit.Label(text, r.requester + "\n" + r.action.subcategory, 42, UiKit.Ink, TextAnchor.MiddleLeft);
                label.resizeTextForBestFit = true;
                label.resizeTextMinSize = 24;
                label.resizeTextMaxSize = 42;
                label.verticalOverflow = VerticalWrapMode.Truncate;
                if (r.req.done)
                {
                    var stamp = UiKit.Box("Done", bg.transform, new Color(0.9f, 0.35f, 0.3f), UiKit.Ring);
                    var srt = stamp.rectTransform;
                    srt.anchorMin = new Vector2(1f, 0.08f);
                    srt.anchorMax = new Vector2(1f, 0.92f);
                    srt.pivot = new Vector2(1f, 0.5f);
                    srt.anchoredPosition = new Vector2(-16f, 0f);
                    srt.sizeDelta = new Vector2(120f, 0f);
                    stamp.preserveAspect = true;
                    UiKit.Label(stamp.transform, "できた", 30, new Color(0.9f, 0.35f, 0.3f));
                }
                else
                {
                    var sdot = UiKit.Box("Stat", bg.transform, Look.StatColor(r.action.stat), UiKit.Circle);
                    var sdrt = sdot.rectTransform;
                    sdrt.anchorMin = new Vector2(1f, 0.3f);
                    sdrt.anchorMax = new Vector2(1f, 0.7f);
                    sdrt.pivot = new Vector2(1f, 0.5f);
                    sdrt.anchoredPosition = new Vector2(-40f, 0f);
                    sdrt.sizeDelta = new Vector2(60f, 0f);
                    sdot.preserveAspect = true;
                    sdot.raycastTarget = false;
                    var b = bg.gameObject.AddComponent<Button>();
                    bg.gameObject.AddComponent<PressBounce>();
                    var req = r.req;
                    b.onClick.AddListener(() => { Close(); pick(req); });
                }
            }
            var close = Band(crt, 1f - closeH, 1f, 300f);
            UiKit.FillButton(close, "とじる", UiKit.Soft, Close, 44, UiKit.Ink);
            close.offsetMin += new Vector2(0f, 18f);
            close.offsetMax -= new Vector2(0f, 10f);
        }

        /// <summary>親の上から top〜bottom（0〜1 の割合）の帯</summary>
        static RectTransform Band(RectTransform parent, float top, float bottom, float insetX)
        {
            var rt = UiKit.Rect("Band", parent);
            rt.anchorMin = new Vector2(0f, 1f - bottom);
            rt.anchorMax = new Vector2(1f, 1f - top);
            rt.offsetMin = new Vector2(insetX, 0f);
            rt.offsetMax = new Vector2(-insetX, 0f);
            return rt;
        }
    }

    /// <summary>ゲージを from から to へ、少し待ってから伸ばす</summary>
    public class GaugeFill : MonoBehaviour
    {
        public float From, To, Delay;
        float t;
        Image image;

        void Start() => image = GetComponent<Image>();

        void Update()
        {
            if (Delay > 0f) { Delay -= Time.unscaledDeltaTime; return; }
            if (t >= 1f) return;
            t = Mathf.Min(1f, t + Time.unscaledDeltaTime / 0.8f);
            image.fillAmount = Mathf.Lerp(From, To, 1f - (1f - t) * (1f - t));
            float pulse = 1f + Mathf.Sin(t * Mathf.PI) * 0.06f;
            transform.parent.localScale = new Vector3(pulse, pulse, 1f);
        }
    }

    /// <summary>出てくるときに、ぽんと弾む</summary>
    public class PopIn : MonoBehaviour
    {
        float t;
        void OnEnable() { t = 0f; transform.localScale = Vector3.one * 0.85f; }
        void Update()
        {
            if (t >= 1f) return;
            t = Mathf.Min(1f, t + Time.unscaledDeltaTime / 0.25f);
            float s = 1f + Mathf.Sin(t * Mathf.PI) * 0.08f - (1f - t) * 0.15f;
            transform.localScale = new Vector3(s, s, 1f);
        }
    }

    /// <summary>ノッチや角の丸い画面でも、部品が隠れないようにする</summary>
    public class SafeArea : MonoBehaviour
    {
        Rect last;
        void Update()
        {
            var area = Screen.safeArea;
            if (area == last || Screen.width == 0) return;
            last = area;
            var rt = (RectTransform)transform;
            rt.anchorMin = new Vector2(area.xMin / Screen.width, area.yMin / Screen.height);
            rt.anchorMax = new Vector2(area.xMax / Screen.width, area.yMax / Screen.height);
            rt.offsetMin = rt.offsetMax = Vector2.zero;
        }
    }
}
