using System;
using UnityEngine;
using UnityEngine.Events;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace Otetsudai.Village
{
    /// <summary>画面の部品を作る道具。仮の見た目（角丸・丸）は実行時に絵を作る</summary>
    public static class UiKit
    {
        static Font font;
        static Sprite rounded, circle, ring;

        /// <summary>
        /// 日本語が出る端末のフォントを使う（仮）。正式版ではライセンスの合うフォント（丸ゴシック）を同梱する。
        /// </summary>
        public static Font Font
        {
            get
            {
                if (font != null) return font;
                try
                {
                    font = Font.CreateDynamicFontFromOSFont(new[] { "Hiragino Maru Gothic ProN", "Hiragino Sans", "Noto Sans CJK JP", "Noto Sans JP", "Yu Gothic UI", "Meiryo" }, 48);
                }
                catch (Exception)
                {
                    font = null;
                }
                if (font == null) font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");
                return font;
            }
        }

        public static Sprite Rounded => rounded != null ? rounded : (rounded = MakeSprite(96, 40f, 0f, true));
        public static Sprite Circle => circle != null ? circle : (circle = MakeSprite(256, 128f, 0f, false));
        public static Sprite Ring => ring != null ? ring : (ring = MakeSprite(256, 128f, 22f, false));

        /// <summary>角丸（9スライス）・丸・輪の絵をなめらかな縁で作る</summary>
        static Sprite MakeSprite(int size, float radius, float ringWidth, bool sliced)
        {
            var tex = new Texture2D(size, size, TextureFormat.RGBA32, false) { wrapMode = TextureWrapMode.Clamp, filterMode = FilterMode.Bilinear };
            var px = new Color32[size * size];
            float c = size / 2f;
            for (int y = 0; y < size; y++)
                for (int x = 0; x < size; x++)
                {
                    float fx = x + 0.5f, fy = y + 0.5f;
                    float d;
                    if (sliced)
                    {
                        // 角丸四角：中心からの距離（角の円）
                        float qx = Mathf.Max(Mathf.Abs(fx - c) - (c - radius), 0f);
                        float qy = Mathf.Max(Mathf.Abs(fy - c) - (c - radius), 0f);
                        d = Mathf.Sqrt(qx * qx + qy * qy) - radius;
                    }
                    else d = Mathf.Sqrt((fx - c) * (fx - c) + (fy - c) * (fy - c)) - radius;
                    float a = Mathf.Clamp01(0.5f - d);
                    if (ringWidth > 0f) a *= Mathf.Clamp01(d + ringWidth + 0.5f);
                    px[y * size + x] = new Color32(255, 255, 255, (byte)(a * 255));
                }
            tex.SetPixels32(px);
            tex.Apply();
            var border = sliced ? new Vector4(radius, radius, radius, radius) : Vector4.zero;
            return Sprite.Create(tex, new Rect(0, 0, size, size), new Vector2(0.5f, 0.5f), 100f, 0, SpriteMeshType.FullRect, border);
        }

        public static RectTransform Rect(string name, Transform parent)
        {
            var go = new GameObject(name, typeof(RectTransform));
            go.transform.SetParent(parent, false);
            return (RectTransform)go.transform;
        }

        public static RectTransform Stretch(RectTransform rt, float inset = 0f)
        {
            rt.anchorMin = Vector2.zero;
            rt.anchorMax = Vector2.one;
            rt.offsetMin = new Vector2(inset, inset);
            rt.offsetMax = new Vector2(-inset, -inset);
            return rt;
        }

        /// <summary>アンカー（0〜1）と大きさ・ずれで置く</summary>
        public static RectTransform Place(RectTransform rt, Vector2 anchor, Vector2 size, Vector2 offset = default)
        {
            rt.anchorMin = anchor;
            rt.anchorMax = anchor;
            rt.pivot = anchor;
            rt.sizeDelta = size;
            rt.anchoredPosition = offset;
            return rt;
        }

        /// <summary>アンカー（0〜1）の点を中心に置く</summary>
        public static RectTransform Center(RectTransform rt, Vector2 anchor, Vector2 size, Vector2 offset = default)
        {
            Place(rt, anchor, size, offset);
            rt.pivot = new Vector2(0.5f, 0.5f);
            return rt;
        }

        public static Image Box(string name, Transform parent, Color color, Sprite sprite = null)
        {
            var rt = Rect(name, parent);
            var img = rt.gameObject.AddComponent<Image>();
            img.sprite = sprite != null ? sprite : Rounded;
            img.type = img.sprite == Rounded ? Image.Type.Sliced : Image.Type.Simple;
            img.color = color;
            return img;
        }

        public static Text Label(Transform parent, string text, int size, Color color, TextAnchor align = TextAnchor.MiddleCenter)
        {
            var rt = Rect("Label", parent);
            Stretch(rt);
            var t = rt.gameObject.AddComponent<Text>();
            t.font = Font;
            t.text = text;
            t.fontSize = size;
            t.color = color;
            t.alignment = align;
            t.horizontalOverflow = HorizontalWrapMode.Wrap;
            t.verticalOverflow = VerticalWrapMode.Overflow;
            t.raycastTarget = false;
            t.lineSpacing = 1.1f;
            return t;
        }

        public static Button Button(Transform parent, string label, Color color, UnityAction onClick, int fontSize = 52, Color? textColor = null)
        {
            var img = Box("Button:" + label, parent, color);
            var b = img.gameObject.AddComponent<Button>();
            var colors = b.colors;
            colors.pressedColor = new Color(0.85f, 0.85f, 0.85f);
            b.colors = colors;
            b.onClick.AddListener(onClick);
            img.gameObject.AddComponent<PressBounce>();
            Label(img.transform, label, fontSize, textColor ?? Color.white);
            return b;
        }

        /// <summary>親（行や枠）いっぱいに広がるボタン</summary>
        public static Button FillButton(Transform parent, string label, Color color, UnityAction onClick, int fontSize = 52, Color? textColor = null)
        {
            var b = Button(parent, label, color, onClick, fontSize, textColor);
            Stretch((RectTransform)b.transform);
            return b;
        }

        public static readonly Color Ink = new Color(0.27f, 0.22f, 0.2f);
        public static readonly Color Paper = new Color(1f, 0.98f, 0.93f);
        public static readonly Color Accent = new Color(0.98f, 0.55f, 0.3f);
        public static readonly Color Soft = new Color(0.93f, 0.9f, 0.84f);
    }

    /// <summary>押すと少しへこんで、はなすと戻る（さわった感じ）</summary>
    public class PressBounce : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        float target = 1f;
        public void OnPointerDown(PointerEventData e) => target = 0.92f;
        public void OnPointerUp(PointerEventData e) => target = 1f;
        public void OnPointerExit(PointerEventData e) => target = 1f;
        void Update()
        {
            float s = Mathf.Lerp(transform.localScale.x, target, Time.unscaledDeltaTime * 18f);
            transform.localScale = new Vector3(s, s, 1f);
        }
    }

    /// <summary>ぎゅっと押しつづけると輪が満ちて、満ちたら完了。途中で離すと戻る（まちがいタップで記録しない）</summary>
    public class HoldButton : MonoBehaviour, IPointerDownHandler, IPointerUpHandler, IPointerExitHandler
    {
        public float Seconds = 0.7f;
        public Image Fill;
        public Action OnComplete;
        public Action OnBegin;

        bool holding;
        bool done;
        float progress;

        public void OnPointerDown(PointerEventData e)
        {
            if (done) return;
            holding = true;
            OnBegin?.Invoke();
        }

        public void OnPointerUp(PointerEventData e) => holding = false;
        public void OnPointerExit(PointerEventData e) => holding = false;

        void Update()
        {
            if (done) return;
            progress = holding ? progress + Time.unscaledDeltaTime / Seconds : Mathf.Max(0f, progress - Time.unscaledDeltaTime * 3f);
            Fill.fillAmount = Mathf.Clamp01(progress);
            float s = 1f - 0.08f * Mathf.Clamp01(progress) * (holding ? 1f : 0f);
            transform.localScale = new Vector3(s, s, 1f);
            if (progress >= 1f)
            {
                done = true;
                transform.localScale = Vector3.one;
                OnComplete?.Invoke();
            }
        }
    }
}
