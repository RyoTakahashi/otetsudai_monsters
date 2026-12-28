using System;
using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Otetsudai.Village
{
    /// <summary>
    /// 画面の部品。島の上には最小限（時間帯・けいじばん）だけを置き、話す・スタンプ・ありがとうは開いたときだけ出す。
    /// </summary>
    public class VillageUi : MonoBehaviour
    {
        Canvas canvas;
        RectTransform root;
        RectTransform modal;
        Text phaseText;
        Text boardBadge;
        RectTransform boardButton;
        GameObject hud;
        GameObject placeBar;
        Action placeTurn, placeOk, placeCancel;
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
            var screen = safe;
            safe = UiKit.Stretch(UiKit.Rect("Hud", screen));
            hud = safe.gameObject;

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
            var t = UiKit.Box("Toast", screen, new Color(1f, 1f, 1f, 0.9f));
            UiKit.Place(t.rectTransform, new Vector2(0.5f, 1f), new Vector2(560f, 100f), new Vector2(0f, -170f));
            toast = UiKit.Label(t.transform, "", 46, UiKit.Ink);
            t.gameObject.SetActive(false);

            BuildPlaceBar(screen);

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

        // ---------- 島の上の表示 ----------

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

        // ---------- おく モードの下のボタン ----------

        void BuildPlaceBar(RectTransform parent)
        {
            var bar = UiKit.Box("PlaceBar", parent, new Color(1f, 1f, 1f, 0.92f));
            var rt = UiKit.Place(bar.rectTransform, new Vector2(0.5f, 0f), new Vector2(1000f, 170f), new Vector2(0f, 30f));
            var row = Row(rt, 22f, 126f, 24f);
            UiKit.FillButton(Cell(row, 0f, 0.29f), "おわる", UiKit.Soft, () => placeCancel?.Invoke(), 46, UiKit.Ink);
            UiKit.FillButton(Cell(row, 0.29f, 0.6f), "まわす", new Color(0.55f, 0.62f, 0.95f), () => placeTurn?.Invoke(), 46);
            UiKit.FillButton(Cell(row, 0.6f, 1f), "おく！", UiKit.Accent, () => placeOk?.Invoke(), 60);
            placeBar = bar.gameObject;
            placeBar.SetActive(false);
            hudHits.Add(rt);
        }

        /// <summary>おく モード：ふだんのボタンを隠して、まわす・おく・おわる を出す</summary>
        public void ShowPlaceBar(Action turn, Action ok, Action cancel)
        {
            placeTurn = turn;
            placeOk = ok;
            placeCancel = cancel;
            hud.SetActive(false);
            placeBar.SetActive(true);
        }

        public void HidePlaceBar()
        {
            placeBar.SetActive(false);
            hud.SetActive(true);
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

        /// <summary>話す・けいじばんの紙 の中身</summary>
        public class TalkCard
        {
            public string Name;
            public Color Color;
            public string Line;
            public int LineSize = 54;
            /// <summary>おねがいの選択肢（おねがいが無ければ null）。1つなら「やってみる！」になる</summary>
            public string[] Choices;
            /// <summary>先に見せる ごほうびの絵と名前</summary>
            public Texture Reward;
            public string RewardLabel;
            public bool WithParent;
            public Action<int> Accept;
            public Action Close;
            /// <summary>「いっしょに あるこう」（出さないなら null）</summary>
            public Action WalkTogether;
        }

        public void ShowTalk(TalkCard c)
        {
            var safe = OpenModal(0.1f);
            int n = c.Choices == null ? 0 : c.Choices.Length;
            int gridRows = n > 1 ? (n + 1) / 2 : n;
            float mainH = n > 1 ? gridRows * 125f : n == 1 ? 140f : 0f;
            float y = c.Reward != null ? 290f : 250f;
            float h = y + (mainH > 0f ? mainH + 20f : 0f) + 110f + 40f;
            var card = Card(safe, h, UiKit.Paper);
            var tag = UiKit.Box("Name", card, c.Color);
            UiKit.Place(tag.rectTransform, new Vector2(0f, 1f), new Vector2(340f, 90f), new Vector2(40f, 45f));
            UiKit.Label(tag.transform, c.Name, 44, Color.white);
            if (c.WithParent)
            {
                var pt = UiKit.Box("Parent", card, Color.white);
                UiKit.Place(pt.rectTransform, new Vector2(0f, 1f), new Vector2(430f, 80f), new Vector2(400f, 40f));
                UiKit.Label(pt.transform, "おうちの ひとと いっしょに", 32, UiKit.Ink);
            }
            var lineRow = Row(card, 70f, y - 90f, 60f);
            if (c.Reward != null)
            {
                lineRow.offsetMax -= new Vector2(290f, 0f);
                var box = UiKit.Box("Reward", card, Color.white);
                UiKit.Place(box.rectTransform, new Vector2(1f, 1f), new Vector2(270f, 260f), new Vector2(-40f, -20f));
                Picture(box.transform, c.Reward, 200f, 20f);
                Fit(UiKit.Label(Row(box.rectTransform, 205f, 50f, 8f), c.RewardLabel, 30, UiKit.Ink), 18);
            }
            Fit(UiKit.Label(lineRow, c.Line, c.LineSize, UiKit.Ink, TextAnchor.MiddleLeft), 28);

            if (n > 1)
            {
                for (int i = 0; i < n; i++)
                {
                    int k = i;
                    var row = Row(card, y + (i / 2) * 125f, 112f, 48f);
                    var cell = n % 2 == 1 && i == n - 1 ? Cell(row, 0.25f, 0.75f) : Cell(row, (i % 2) * 0.5f, (i % 2) * 0.5f + 0.5f);
                    var b = UiKit.FillButton(cell, c.Choices[i], UiKit.Accent, () => c.Accept(k), 46);
                    Fit(b.GetComponentInChildren<Text>(), 26);
                }
                y += mainH + 20f;
            }
            else if (n == 1)
            {
                UiKit.FillButton(Row(card, y, 140f, 260f), "やってみる！", UiKit.Accent, () => c.Accept(0), 62);
                y += mainH + 20f;
            }

            var bottom = Row(card, y, 100f, 160f);
            string closeLabel = n == 0 ? "またね" : "あとで";
            if (c.WalkTogether != null)
            {
                UiKit.FillButton(Cell(bottom, 0f, 0.5f), closeLabel, UiKit.Soft, () => { Close(); c.Close?.Invoke(); }, 44, UiKit.Ink);
                UiKit.FillButton(Cell(bottom, 0.5f, 1f), "いっしょに あるこう", new Color(0.4f, 0.72f, 0.45f), () => { Close(); c.WalkTogether(); }, 44);
            }
            else UiKit.FillButton(Cell(bottom, 0.25f, 0.75f), closeLabel, UiKit.Soft, () => { Close(); c.Close?.Invoke(); }, 44, UiKit.Ink);
        }

        /// <summary>仲間や家具の絵（Studio で撮ったもの）。lift：まん中から上へずらす量</summary>
        static RawImage Picture(Transform parent, Texture tex, float size, float lift = 0f)
        {
            var rt = UiKit.Center(UiKit.Rect("Picture", parent), new Vector2(0.5f, 0.5f), new Vector2(size, size), new Vector2(0f, lift));
            var img = rt.gameObject.AddComponent<RawImage>();
            img.texture = tex;
            img.raycastTarget = false;
            return img;
        }

        /// <summary>枠に入りきらない文字は小さくする</summary>
        static Text Fit(Text t, int min)
        {
            t.resizeTextMaxSize = t.fontSize;
            t.resizeTextMinSize = min;
            t.resizeTextForBestFit = true;
            t.verticalOverflow = VerticalWrapMode.Truncate;
            return t;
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

        /// <summary>なかよしのゲージ（from から to へ伸びる。0〜1）</summary>
        public class Gauge
        {
            public float From;
            public float To;
            public string Level;
        }

        /// <summary>できた！のあとの画面の中身</summary>
        public class ResultCard
        {
            public string Name;
            public Color Color;
            public string Title;
            public Texture Picture;
            public string PictureLabel;
            public List<string> Lines = new List<string>();
            public Gauge Gauge;
            public string MainLabel;
            public Action Main;
            /// <summary>2つ目のボタン（出さないなら null）</summary>
            public string SubLabel;
            public Action Sub;
        }

        /// <summary>もらったもの・来た仲間を大きく見せる</summary>
        public void ShowResult(ResultCard c)
        {
            var safe = OpenModal(0.15f);
            var card = Card(safe, 650f, UiKit.Paper);
            var tag = UiKit.Box("Name", card, c.Color);
            UiKit.Place(tag.rectTransform, new Vector2(0f, 1f), new Vector2(340f, 90f), new Vector2(40f, 45f));
            UiKit.Label(tag.transform, c.Name, 44, Color.white);

            var box = UiKit.Box("Picture", card, Color.white);
            UiKit.Place(box.rectTransform, new Vector2(0f, 1f), new Vector2(420f, 420f), new Vector2(50f, -70f));
            box.gameObject.AddComponent<PopIn>();
            Picture(box.transform, c.Picture, 330f, 30f);
            Fit(UiKit.Label(Row(box.rectTransform, 345f, 66f, 10f), c.PictureLabel, 40, UiKit.Ink), 22);

            RectTransform Right(float y, float h)
            {
                var r = Row(card, y, h, 50f);
                r.offsetMin += new Vector2(460f, 0f);
                return r;
            }
            UiKit.Label(Right(70f, 100f), c.Title, 64, UiKit.Ink, TextAnchor.MiddleLeft);
            float yy = 180f;
            float lineH = Mathf.Min(110f, 225f / Mathf.Max(1, c.Lines.Count));
            foreach (var line in c.Lines)
            {
                Fit(UiKit.Label(Right(yy, lineH), line, 42, UiKit.Ink, TextAnchor.MiddleLeft), 24);
                yy += lineH;
            }
            if (c.Gauge != null)
            {
                var row = Right(410f, 70f);
                UiKit.Label(Cell(row, 0f, 0.25f, 0f), "なかよし", 38, UiKit.Ink, TextAnchor.MiddleLeft);
                var bgBar = UiKit.Box("Bar", Cell(row, 0.25f, 0.72f, 6f), UiKit.Soft);
                UiKit.Stretch(bgBar.rectTransform, 10f);
                var fill = UiKit.Box("Fill", bgBar.transform, new Color(0.98f, 0.5f, 0.62f));
                UiKit.Stretch(fill.rectTransform, 4f);
                fill.type = Image.Type.Filled;
                fill.fillMethod = Image.FillMethod.Horizontal;
                fill.fillAmount = c.Gauge.From;
                var anim = fill.gameObject.AddComponent<GaugeFill>();
                anim.From = c.Gauge.From;
                anim.To = c.Gauge.To;
                anim.Delay = 0.4f;
                Fit(UiKit.Label(Cell(row, 0.72f, 1f, 0f), c.Gauge.Level, 34, new Color(0.85f, 0.35f, 0.5f), TextAnchor.MiddleLeft), 20);
            }
            var buttons = Row(card, 515f, 110f, 50f);
            if (c.SubLabel != null)
            {
                UiKit.FillButton(Cell(buttons, 0f, 0.42f), c.SubLabel, UiKit.Soft, () => { Close(); c.Sub?.Invoke(); }, 44, UiKit.Ink);
                UiKit.FillButton(Cell(buttons, 0.42f, 1f), c.MainLabel, UiKit.Accent, () => { Close(); c.Main?.Invoke(); }, 54);
            }
            else UiKit.FillButton(Cell(buttons, 0.25f, 0.75f), c.MainLabel, UiKit.Accent, () => { Close(); c.Main?.Invoke(); }, 54);
        }

        /// <summary>置いてあるものをさわったとき：うごかす・しまう</summary>
        public void ShowPlaced(string name, Texture picture, Action move, Action putAway)
        {
            var safe = OpenModal(0.1f, closeOnBackground: true);
            var card = Card(safe, 300f, UiKit.Paper, 1200f);
            var box = UiKit.Box("Picture", card, Color.white);
            UiKit.Place(box.rectTransform, new Vector2(0f, 0.5f), new Vector2(240f, 240f), new Vector2(30f, 0f));
            Picture(box.transform, picture, 210f);
            var title = Row(card, 30f, 90f, 40f);
            title.offsetMin += new Vector2(260f, 0f);
            UiKit.Label(title, name, 50, UiKit.Ink, TextAnchor.MiddleLeft);
            var row = Row(card, 145f, 120f, 40f);
            row.offsetMin += new Vector2(250f, 0f);
            UiKit.FillButton(Cell(row, 0f, 0.4f), "うごかす", UiKit.Accent, () => { Close(); move(); }, 48);
            UiKit.FillButton(Cell(row, 0.4f, 0.75f), "しまう", new Color(0.85f, 0.62f, 0.4f), () => { Close(); putAway(); }, 48);
            UiKit.FillButton(Cell(row, 0.75f, 1f), "とじる", UiKit.Soft, Close, 40, UiKit.Ink);
        }

        /// <summary>画面いっぱいに近い板（けいじばん・かばん）。高さは割合なので、どの端末でも「とじる」まで収まる</summary>
        RectTransform Panel(string title, Color color, float width)
        {
            var safe = OpenModal(0.4f, closeOnBackground: true);
            var panel = UiKit.Box("Panel", safe, color);
            var rt = panel.rectTransform;
            rt.anchorMin = new Vector2(0.5f, 0.03f);
            rt.anchorMax = new Vector2(0.5f, 0.97f);
            rt.pivot = new Vector2(0.5f, 0.5f);
            rt.sizeDelta = new Vector2(width, 0f);
            panel.gameObject.AddComponent<PopIn>();
            UiKit.Label(Band(rt, 0.01f, 0.115f, 130f), title, 56, UiKit.Ink);
            UiKit.FillButton(UiKit.Place(UiKit.Rect("X", rt), new Vector2(1f, 1f), new Vector2(96f, 96f), new Vector2(-16f, -14f)), "×", UiKit.Soft, Close, 56, UiKit.Ink);
            var close = Band(rt, 0.895f, 0.98f, 450f);
            UiKit.FillButton(close, "とじる", UiKit.Soft, Close, 42, UiKit.Ink);
            return rt;
        }

        // ---------- かばん ----------

        const int BagColumns = 5;
        const int BagRows = 2;

        /// <summary>かばん：持っている家具・小物。さわると島に置ける。nextLeft は つぎの段の家具が出るまでの回数（無ければ 0）</summary>
        public void ShowBag(List<GoodsStack> bag, int nextTier, int nextLeft, Action<GoodsStack> pick, Action tick)
        {
            var panel = Panel("かばん", UiKit.Paper, 1360f);
            var tabs = Band(panel, 0.125f, 0.215f, 60f);
            var grid = Band(panel, 0.23f, 0.755f, 100f);
            var foot = Band(panel, 0.77f, 0.88f, 60f);
            bool small = !bag.Exists(s => !IsSmall(s)) && bag.Count > 0;
            int page = 0;

            void Fill()
            {
                foreach (Transform t in tabs) Destroy(t.gameObject);
                foreach (Transform t in grid) Destroy(t.gameObject);
                for (int i = 0; i < 2; i++)
                {
                    bool k = i == 1;
                    UiKit.FillButton(Cell(tabs, 0.15f + i * 0.35f, 0.5f + i * 0.35f), k ? "こもの" : "かぐ", small == k ? new Color(0.85f, 0.62f, 0.4f) : UiKit.Soft,
                        () => { tick(); small = k; page = 0; Fill(); }, 42, small == k ? Color.white : UiKit.Ink);
                }
                var list = bag.FindAll(s => Goods.Find(s.goodsId) != null && IsSmall(s) == small);
                int perPage = BagColumns * BagRows;
                int pages = Mathf.Max(1, (list.Count + perPage - 1) / perPage);
                if (list.Count == 0)
                    UiKit.Label(grid, small ? "あたまに「！」が ある なかまの\nおねがいを きくと もらえるよ" : "けいじばんの おねがいを すると\nもらえるよ", 44, UiKit.Ink);
                for (int i = 0; i < perPage && page * perPage + i < list.Count; i++)
                {
                    var s = list[page * perPage + i];
                    int r = i / BagColumns, c = i % BagColumns;
                    var cell = Cell(Band(grid, r / (float)BagRows, (r + 1) / (float)BagRows, 0f), c / (float)BagColumns, (c + 1) / (float)BagColumns, 8f);
                    var bg = UiKit.Box("Item", cell, Color.white);
                    UiKit.Stretch(bg.rectTransform);
                    bg.rectTransform.offsetMin = new Vector2(0f, 8f);
                    bg.rectTransform.offsetMax = new Vector2(0f, -8f);
                    Picture(bg.transform, Studio.OfGoods(s.goodsId, s.color), 170f, 22f);
                    Fit(UiKit.Label(Band(bg.rectTransform, 0.78f, 0.98f, 8f), Goods.Find(s.goodsId).name, 32, UiKit.Ink), 18);
                    if (s.count > 1)
                    {
                        var badge = UiKit.Box("Count", bg.transform, UiKit.Accent, UiKit.Circle);
                        UiKit.Place(badge.rectTransform, new Vector2(1f, 1f), new Vector2(64f, 64f), new Vector2(-6f, -6f));
                        Fit(UiKit.Label(badge.transform, s.count.ToString(), 34, Color.white), 18);
                    }
                    bg.gameObject.AddComponent<Button>().onClick.AddListener(() => { Close(); pick(s); });
                    bg.gameObject.AddComponent<PressBounce>();
                }
                if (pages > 1)
                {
                    if (page > 0) Arrow(grid, 0f, "＜", () => { tick(); page--; Fill(); });
                    if (page < pages - 1) Arrow(grid, 1f, "＞", () => { tick(); page++; Fill(); });
                }
            }

            void Arrow(RectTransform parent, float side, string label, Action go)
            {
                var rt = UiKit.Place(UiKit.Rect("Page", parent), new Vector2(side, 0.5f), new Vector2(80f, 180f), new Vector2(side < 0.5f ? -88f : 88f, 0f));
                UiKit.FillButton(rt, label, UiKit.Accent, () => go(), 50);
            }

            if (nextTier > 0)
            {
                // つぎに出る家具：影絵で見せる
                int k = 0;
                foreach (var g in Goods.All)
                {
                    if (g.tier != nextTier || k >= 4) continue;
                    var cell = Cell(foot, k * 0.09f, (k + 1) * 0.09f, 2f);
                    Picture(cell, Studio.OfGoods(g.id, 0), 100f).color = new Color(0.25f, 0.2f, 0.25f, 0.8f);
                    k++;
                }
                Fit(UiKit.Label(Cell(foot, 0.38f, 1f), "あと " + nextLeft + "かい おねがいを きくと「" + Goods.TierNames[nextTier] + "」な かぐが でるよ", 36, UiKit.Ink, TextAnchor.MiddleLeft), 22);
            }
            else UiKit.Label(foot, "さわると、しまに おけるよ", 36, UiKit.Ink);
            Fill();
        }

        static bool IsSmall(GoodsStack s)
        {
            var g = Goods.Find(s.goodsId);
            return g != null && g.small;
        }

        // ---------- けいじばん ----------

        public class BoardCard
        {
            public string Action;
            public Texture Picture;
            public string Reward;
            public bool Friend;
            public bool Done;
            public Action Pick;
        }

        public class AskerChip
        {
            public string Name;
            public Color Color;
            public Texture Picture;
            public Action Pick;
        }

        /// <summary>けいじばん：3まいの紙（ごほうびの絵が先に見える）。下に、おねがいを待っている仲間</summary>
        public void ShowBoard(List<BoardCard> cards, List<AskerChip> askers)
        {
            var panel = Panel("きょうの けいじばん", new Color(0.96f, 0.88f, 0.72f), 1380f);
            var area = Band(panel, 0.125f, 0.735f, 40f);
            for (int i = 0; i < cards.Count; i++)
            {
                var c = cards[i];
                var bg = UiKit.Box("Note", Cell(area, i / (float)cards.Count, (i + 1) / (float)cards.Count, 14f), c.Done ? new Color(0.87f, 0.95f, 0.86f) : Color.white);
                UiKit.Stretch(bg.rectTransform);
                var top = Band(bg.rectTransform, 0.02f, 0.53f, 10f);
                Picture(top, c.Picture, 290f).color = c.Done ? new Color(1f, 1f, 1f, 0.45f) : Color.white;
                var ribbon = UiKit.Box("Ribbon", Band(bg.rectTransform, 0.54f, 0.67f, 24f), c.Friend ? new Color(0.98f, 0.5f, 0.62f) : new Color(0.45f, 0.7f, 0.95f));
                UiKit.Stretch(ribbon.rectTransform);
                Fit(UiKit.Label(ribbon.transform, c.Reward, 36, Color.white), 20);
                Fit(UiKit.Label(Band(bg.rectTransform, 0.69f, 0.97f, 22f), c.Action, 42, UiKit.Ink), 26);
                if (c.Done)
                {
                    var stamp = UiKit.Box("Done", top, new Color(0.9f, 0.35f, 0.3f), UiKit.Ring);
                    UiKit.Center(stamp.rectTransform, new Vector2(0.5f, 0.5f), new Vector2(220f, 220f));
                    UiKit.Label(stamp.transform, "できた", 54, new Color(0.9f, 0.35f, 0.3f));
                    continue;
                }
                bg.gameObject.AddComponent<Button>().onClick.AddListener(() => { Close(); c.Pick(); });
                bg.gameObject.AddComponent<PressBounce>();
            }

            var foot = Band(panel, 0.75f, 0.88f, 54f);
            if (askers.Count == 0) UiKit.Label(foot, "なかまの おねがいは ぜんぶ きいたよ！", 38, UiKit.Ink);
            else
            {
                UiKit.Label(Cell(foot, 0f, 0.34f), "まってる なかま", 40, UiKit.Ink);
                for (int i = 0; i < askers.Count && i < 2; i++)
                {
                    var a = askers[i];
                    var chip = UiKit.Box("Asker", Cell(foot, 0.34f + i * 0.33f, 0.67f + i * 0.33f, 8f), a.Color);
                    UiKit.Stretch(chip.rectTransform);
                    var pic = UiKit.Center(UiKit.Rect("Face", chip.transform), new Vector2(0f, 0.5f), new Vector2(110f, 110f), new Vector2(66f, 0f));
                    Picture(pic, a.Picture, 110f);
                    var text = UiKit.Rect("Text", chip.transform);
                    UiKit.Stretch(text);
                    text.offsetMin = new Vector2(124f, 0f);
                    text.offsetMax = new Vector2(-12f, 0f);
                    Fit(UiKit.Label(text, a.Name, 40, Color.white, TextAnchor.MiddleLeft), 22);
                    chip.gameObject.AddComponent<Button>().onClick.AddListener(() => { Close(); a.Pick(); });
                    chip.gameObject.AddComponent<PressBounce>();
                }
            }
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
