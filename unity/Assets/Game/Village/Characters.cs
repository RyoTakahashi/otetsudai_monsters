using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// キャラの動き（ぽてぽて歩く・跳ぶ・回る・まばたき・耳と腕としっぽ）。
    /// 見た目は CharacterFactory が作り、ここは役割（Body／Eyes／Ears など）だけを知っている。
    /// </summary>
    public class CharacterRig : MonoBehaviour
    {
        public Transform Body;
        public Transform[] Eyes;
        public Transform[] Feet;
        public Transform[] Ears;
        public Transform[] Arms;
        public Transform Tail;
        public GameObject Mark;
        public GameObject Sleep;

        float walkPhase;
        float hop;
        float spin;
        float baseBodyY;
        float blinkAt;
        float blinkUntil;
        Vector3[] eyeRest;
        Vector3[] feetRest;
        Quaternion[] earRest;
        Quaternion[] armRest;
        Quaternion tailRest;
        float seed;

        public void Init()
        {
            baseBodyY = Body.localPosition.y;
            eyeRest = Rest(Eyes, t => t.localScale);
            feetRest = Rest(Feet, t => t.localPosition);
            earRest = RestRot(Ears);
            armRest = RestRot(Arms);
            if (Tail != null) tailRest = Tail.localRotation;
            seed = Random.value * 10f;
            blinkAt = Time.time + Random.Range(1.5f, 4f);
        }

        static Vector3[] Rest(Transform[] list, System.Func<Transform, Vector3> f)
        {
            if (list == null) return null;
            var r = new Vector3[list.Length];
            for (int i = 0; i < list.Length; i++) r[i] = f(list[i]);
            return r;
        }

        static Quaternion[] RestRot(Transform[] list)
        {
            if (list == null) return null;
            var r = new Quaternion[list.Length];
            for (int i = 0; i < list.Length; i++) r[i] = list[i].localRotation;
            return r;
        }

        /// <summary>歩く速さ（0〜1）に合わせて、ぽてぽて弾む</summary>
        public void Animate(float speed01, bool asleep)
        {
            float t = Time.time + seed;
            walkPhase += Time.deltaTime * Mathf.Lerp(2f, 11f, speed01);
            float bob = asleep ? 0f : Mathf.Abs(Mathf.Sin(walkPhase)) * 0.12f * speed01;
            float breathe = Mathf.Sin(t * (asleep ? 1.2f : 2.2f)) * 0.025f;
            hop = Mathf.MoveTowards(hop, 0f, Time.deltaTime * 2.5f);
            float jump = Mathf.Sin(hop * Mathf.PI) * 0.6f;
            Body.localPosition = new Vector3(0f, baseBodyY + bob + jump - (asleep ? 0.08f : 0f), 0f);
            float squash = asleep ? 0.9f : 1f;
            float landing = hop > 0f && hop < 0.15f ? 0.08f : 0f;
            Body.localScale = new Vector3(1f + breathe + landing, (1f - breathe - landing) * squash, 1f + breathe + landing);
            spin = Mathf.MoveTowards(spin, 0f, Time.deltaTime * 1.4f);
            float yaw = spin > 0f ? (1f - spin) * 360f : 0f;
            Body.localRotation = Quaternion.Euler(0f, yaw, Mathf.Sin(walkPhase) * 6f * speed01);

            // まばたき（眠っているときは閉じたまま）
            if (Time.time > blinkAt)
            {
                blinkUntil = Time.time + 0.12f;
                blinkAt = Time.time + Random.Range(2.5f, 5.5f);
            }
            bool closed = asleep || Time.time < blinkUntil;
            if (Eyes != null)
                for (int i = 0; i < Eyes.Length; i++)
                {
                    var r = eyeRest[i];
                    Eyes[i].localScale = new Vector3(r.x, closed ? r.y * 0.12f : r.y, r.z);
                }

            if (Feet != null)
                for (int i = 0; i < Feet.Length; i++)
                {
                    var p = feetRest[i];
                    float lift = Mathf.Max(0f, Mathf.Sin(walkPhase + i * Mathf.PI)) * 0.15f * speed01;
                    Feet[i].localPosition = new Vector3(p.x, p.y + lift, p.z + Mathf.Sin(walkPhase + i * Mathf.PI) * 0.06f * speed01);
                }

            if (Ears != null)
                for (int i = 0; i < Ears.Length; i++)
                {
                    float side = i % 2 == 0 ? 1f : -1f;
                    float wiggle = Mathf.Sin(t * 3f + i) * 5f + jump * 25f * side + bob * 40f * side;
                    Ears[i].localRotation = earRest[i] * Quaternion.Euler(0f, 0f, asleep ? 18f * side : wiggle);
                }

            if (Arms != null)
                for (int i = 0; i < Arms.Length; i++)
                {
                    float side = i % 2 == 0 ? 1f : -1f;
                    float swing = Mathf.Sin(walkPhase + i * Mathf.PI) * 30f * speed01;
                    float cheer = jump * 70f;
                    Arms[i].localRotation = armRest[i] * Quaternion.Euler(swing, 0f, cheer * side + Mathf.Sin(t * 1.7f) * 3f);
                }

            if (Tail != null)
                Tail.localRotation = tailRest * Quaternion.Euler(0f, Mathf.Sin(t * (asleep ? 1.5f : 7f)) * (asleep ? 4f : 18f + 20f * speed01), 0f);

            if (Sleep != null)
            {
                Sleep.SetActive(asleep);
                if (asleep) Sleep.transform.localPosition = new Vector3(Sleep.transform.localPosition.x, Sleep.transform.localPosition.y, 0f) + Vector3.up * (Mathf.Sin(t * 1.3f) * 0.0015f);
            }
            if (Mark != null && Mark.activeSelf) Mark.transform.localRotation = Quaternion.Euler(0f, Time.time * 90f, 0f);
        }

        /// <summary>うれしいジャンプ</summary>
        public void Hop() => hop = 1f;

        /// <summary>くるっと1回転</summary>
        public void Spin()
        {
            spin = 1f;
            hop = Mathf.Max(hop, 0.5f);
        }

        public void ShowMark(bool on)
        {
            if (Mark != null) Mark.SetActive(on);
        }
    }

    /// <summary>
    /// ぬいぐるみ風のキャラを組み立てる（仮の絵。あとでモデルに差し替えるときの見本にもなる）。
    /// 仲間：体の形（shape）＋領域の色をもとに、耳・しっぽ・模様は ID から決まる（毎回同じ見た目）。領域ごとの小物を1つ持つ。
    /// 分身：AvatarLook（髪型・髪の色・肌・服・くつ・ぼうし）から組み立てる。
    /// </summary>
    public static class CharacterFactory
    {
        static readonly Color EyeColor = new Color(0.17f, 0.13f, 0.12f);
        static readonly Color Blush = new Color(1f, 0.6f, 0.62f);
        static readonly Color EarInner = new Color(1f, 0.78f, 0.8f);

        static Material P(Color c, float gloss = 0f) => Look.Plush(c, gloss);

        static GameObject Ball(string name, Transform parent, Vector3 pos, Vector3 size, Color c, Vector3 euler = default, float flat = 0f, float pear = 0f, float pinch = 0f, float gloss = 0f) =>
            MeshKit.Put(name, MeshKit.Blob(flat, pear, pinch), P(c, gloss), parent, pos, size, euler);

        static Transform Group(string name, Transform parent, Vector3 pos, Vector3 euler = default)
        {
            var g = new GameObject(name).transform;
            g.SetParent(parent, false);
            g.localPosition = pos;
            g.localRotation = Quaternion.Euler(euler);
            return g;
        }

        /// <summary>だ円体の表面の点（正面 -z 側）と、その面の向き</summary>
        static void OnSurface(Vector3 half, float x, float y, out Vector3 pos, out Quaternion rot, float lift = 0f)
        {
            float k = 1f - (x * x) / (half.x * half.x) - (y * y) / (half.y * half.y);
            float z = -half.z * Mathf.Sqrt(Mathf.Max(0.02f, k));
            var n = new Vector3(x / (half.x * half.x), y / (half.y * half.y), z / (half.z * half.z)).normalized;
            pos = new Vector3(x, y, z) + n * lift;
            rot = Quaternion.LookRotation(-n, Vector3.up);
        }

        /// <summary>ボタンの目（つや＋白い光）。まばたきで縦につぶす単位を返す</summary>
        static Transform ButtonEye(Transform parent, Vector3 pos, Quaternion rot, float size)
        {
            var g = new GameObject("Eye").transform;
            g.SetParent(parent, false);
            g.localPosition = pos;
            g.localRotation = rot;
            MeshKit.Put("ball", MeshKit.Blob(), P(EyeColor, 0.9f), g, Vector3.zero, new Vector3(0.8f, 1f, 0.5f) * size);
            MeshKit.Put("shine", MeshKit.Blob(), Look.Plush(Color.white, 0f, Color.white * 0.9f, 0f), g, new Vector3(0.18f * size, 0.26f * size, -0.22f * size), Vector3.one * 0.28f * size);
            return g;
        }

        static void Smile(Transform parent, Vector3 pos, Quaternion rot, float size, bool omega)
        {
            var mouth = new GameObject("Mouth").transform;
            mouth.SetParent(parent, false);
            mouth.localPosition = pos;
            mouth.localRotation = rot;
            var mat = P(new Color(0.35f, 0.2f, 0.18f));
            if (omega)
            {
                MeshKit.Put("l", MeshKit.Torus(0.5f, 0.11f, 170f), mat, mouth, new Vector3(-0.5f * size, 0f, 0f), Vector3.one * size);
                MeshKit.Put("r", MeshKit.Torus(0.5f, 0.11f, 170f), mat, mouth, new Vector3(0.5f * size, 0f, 0f), Vector3.one * size);
            }
            else MeshKit.Put("smile", MeshKit.Torus(0.8f, 0.13f, 140f), mat, mouth, new Vector3(0f, 0.4f * size, 0f), Vector3.one * size);
        }

        static Color Pastel(Color c, uint h)
        {
            Color.RGBToHSV(c, out float hue, out float s, out float v);
            hue = Mathf.Repeat(hue + ((int)(h % 7) - 3) * 0.013f, 1f);
            s = Mathf.Clamp01(s * 0.72f);
            v = Mathf.Clamp01(v * 1.04f + 0.06f);
            return Color.HSVToRGB(hue, s, v);
        }

        // ================= 仲間 =================

        public static CharacterRig BuildResident(CharacterDef def, Color domainColor, int stage, Transform parent)
        {
            uint h = Rules.Hash(def.id);
            var main = Pastel(domainColor, h);
            var belly = Color.Lerp(main, Color.white, 0.6f);
            var dark = Color.Lerp(main, Color.black, 0.18f);
            Color.RGBToHSV(main, out float hue, out _, out _);
            var accent = Color.HSVToRGB(Mathf.Repeat(hue + 0.45f + (h % 5) * 0.03f, 1f), 0.5f, 0.97f);

            var root = new GameObject(def.name);
            root.transform.SetParent(parent, false);
            var rig = root.AddComponent<CharacterRig>();
            float s = 0.85f + 0.12f * stage;

            // 体の形
            Vector3 size; float flat = 0.7f, pear = 0.15f, pinch = 0f;
            switch (def.shape)
            {
                case "drop": size = new Vector3(0.9f, 1.1f, 0.85f); pear = 0.2f; pinch = 0.9f; break;
                case "tall": size = new Vector3(0.74f, 1.3f, 0.72f); pear = 0.05f; break;
                case "wide": size = new Vector3(1.3f, 0.78f, 0.95f); flat = 0.8f; pear = 0.2f; break;
                case "sprout": size = new Vector3(0.95f, 0.9f, 0.88f); pear = 0.1f; break;
                case "star": size = new Vector3(0.95f, 0.95f, 0.9f); break;
                default: size = new Vector3(1f, 0.92f, 0.9f); break;
            }
            size *= s;
            var half = size * 0.5f;
            float centerY = (0.5f - 0.5f * flat * 0.6f) * size.y;
            var body = Group("Body", root.transform, new Vector3(0f, centerY, 0f));
            rig.Body = body;
            Ball("body", body, Vector3.zero, size, main, default, flat, pear, pinch);

            // 顔
            float fy = def.shape == "drop" ? -0.02f * size.y : 0.08f * size.y;
            float eyeSize = (0.17f + (h >> 4) % 3 * 0.02f) * s;
            float ex = 0.2f * size.x * (def.shape == "tall" ? 1.15f : 1f);
            var eyes = new Transform[2];
            for (int i = 0; i < 2; i++)
            {
                float x = i == 0 ? -ex : ex;
                OnSurface(half, x, fy, out var p, out var r, 0.02f);
                eyes[i] = ButtonEye(body, p, r, eyeSize);
                OnSurface(half, x * 1.55f, fy - 0.12f * s, out var cp, out var cr, 0.005f);
                MeshKit.Put("cheek", MeshKit.Blob(), P(Blush), body, cp, new Vector3(0.16f, 0.09f, 0.04f) * s, cr.eulerAngles);
            }
            rig.Eyes = eyes;
            OnSurface(half, 0f, fy - 0.13f * s, out var mp, out var mr, 0.012f);
            Smile(body, mp, mr, 0.06f * s, (h >> 2) % 3 == 0);

            // 体の模様
            int pattern = (int)((h >> 5) % 3);
            if (pattern != 1)
            {
                OnSurface(half, 0f, -0.2f * size.y, out var bp, out var br, -0.02f);
                MeshKit.Put("belly", MeshKit.Blob(), P(belly), body, bp, new Vector3(0.55f * size.x, 0.42f * size.y, 0.14f), br.eulerAngles);
            }
            if (pattern != 0)
            {
                for (int i = 0; i < 3; i++)
                {
                    float a = (i * 70f + 120f) * Mathf.Deg2Rad;
                    var p = new Vector3(Mathf.Cos(a) * half.x * 0.93f, (0.25f - i * 0.18f) * half.y, Mathf.Sin(a) * half.z * 0.93f);
                    var rot = Quaternion.LookRotation(-new Vector3(p.x, 0f, p.z).normalized);
                    MeshKit.Put("spot", MeshKit.Blob(), P(dark), body, p, new Vector3(0.2f, 0.18f, 0.06f) * s, rot.eulerAngles);
                }
            }

            // 耳
            var ears = new List<Transform>();
            int earType = (int)(h % 6);
            if (def.shape == "sprout" || def.shape == "drop") earType = 0; // 葉っぱの形・とがった頭の形は、耳なし
            for (int i = 0; i < 2 && earType != 0; i++)
            {
                float side = i == 0 ? -1f : 1f;
                float x = 0.28f * size.x * side;
                float y = half.y * Mathf.Sqrt(Mathf.Max(0.05f, 1f - (x * x) / (half.x * half.x))) - 0.04f * s;
                var g = Group("Ear", body, new Vector3(x, y, 0.02f), new Vector3(0f, 0f, -12f * side));
                switch (earType)
                {
                    case 1: // まるい耳
                        Ball("ear", g, new Vector3(0f, 0.1f * s, 0f), new Vector3(0.28f, 0.26f, 0.14f) * s, main);
                        Ball("in", g, new Vector3(0f, 0.1f * s, -0.05f * s), new Vector3(0.16f, 0.15f, 0.06f) * s, EarInner);
                        break;
                    case 2: // ながい耳
                        Ball("ear", g, new Vector3(0f, 0.25f * s, 0f), new Vector3(0.17f, 0.5f, 0.12f) * s, main);
                        Ball("in", g, new Vector3(0f, 0.25f * s, -0.045f * s), new Vector3(0.09f, 0.38f, 0.05f) * s, EarInner);
                        break;
                    case 3: // とがった耳
                        Ball("ear", g, new Vector3(0f, 0.12f * s, 0f), new Vector3(0.24f, 0.3f, 0.12f) * s, main, default, 0f, 0f, 1f);
                        Ball("in", g, new Vector3(0f, 0.11f * s, -0.045f * s), new Vector3(0.13f, 0.18f, 0.05f) * s, EarInner, default, 0f, 0f, 1f);
                        break;
                    case 4: // しょっかく
                        Ball("stalk", g, new Vector3(0f, 0.13f * s, 0f), new Vector3(0.05f, 0.28f, 0.05f) * s, dark);
                        Ball("tip", g, new Vector3(0f, 0.3f * s, 0f), Vector3.one * 0.14f * s, accent);
                        break;
                    default: // ちいさな角
                        Ball("horn", g, new Vector3(0f, 0.09f * s, 0f), new Vector3(0.11f, 0.2f, 0.11f) * s, new Color(1f, 0.95f, 0.82f), default, 0f, 0f, 1f);
                        break;
                }
                ears.Add(g);
            }
            rig.Ears = ears.ToArray();

            // 体の形ごとの飾り
            if (def.shape == "sprout")
            {
                var g = Group("Ear", body, new Vector3(0f, half.y - 0.02f, 0f));
                Ball("stem", g, new Vector3(0f, 0.08f * s, 0f), new Vector3(0.05f, 0.18f, 0.05f) * s, Look.Leaf);
                Ball("leafL", g, new Vector3(-0.12f * s, 0.18f * s, 0f), new Vector3(0.26f, 0.1f, 0.15f) * s, Look.LeafLight, new Vector3(0f, 0f, 20f));
                Ball("leafR", g, new Vector3(0.12f * s, 0.2f * s, 0f), new Vector3(0.26f, 0.1f, 0.15f) * s, Look.Leaf, new Vector3(0f, 0f, -25f));
                rig.Ears = new[] { g };
            }
            if (def.shape == "star")
            {
                for (int i = 0; i < 5; i++)
                {
                    float a = (90f + i * 72f) * Mathf.Deg2Rad;
                    var p = new Vector3(Mathf.Cos(a) * half.x * 0.92f, Mathf.Sin(a) * half.y * 0.92f, 0.05f);
                    Ball("point", body, p, new Vector3(0.26f, 0.32f, 0.24f) * s, main, new Vector3(0f, 0f, i * 72f), 0f, 0f, 1f);
                }
            }

            // 腕（ちいさな手）
            var arms = new Transform[2];
            for (int i = 0; i < 2; i++)
            {
                float side = i == 0 ? -1f : 1f;
                var g = Group("Arm", body, new Vector3(side * half.x * 0.88f, -0.02f * size.y, -0.04f), new Vector3(0f, 0f, 28f * side));
                Ball("hand", g, new Vector3(0f, -0.12f * s, 0f), new Vector3(0.2f, 0.28f, 0.19f) * s, main);
                arms[i] = g;
            }
            rig.Arms = arms;

            // 足
            var feet = new Transform[2];
            for (int i = 0; i < 2; i++)
            {
                float side = i == 0 ? -1f : 1f;
                feet[i] = Ball("Foot", root.transform, new Vector3(side * 0.2f * size.x, 0.06f * s, -0.1f * s), new Vector3(0.26f, 0.14f, 0.32f) * s, dark).transform;
            }
            rig.Feet = feet;

            // しっぽ
            int tail = (int)((h >> 3) % 3);
            if (tail != 0)
            {
                var g = Group("Tail", body, new Vector3(0f, -0.18f * size.y, half.z * 0.92f));
                if (tail == 1) Ball("pom", g, new Vector3(0f, 0f, 0.05f * s), Vector3.one * 0.24f * s, belly);
                else Ball("long", g, new Vector3(0f, 0.08f * s, 0.18f * s), new Vector3(0.12f, 0.12f, 0.42f) * s, main, new Vector3(-35f, 0f, 0f));
                rig.Tail = g;
            }

            float headTop = half.y * (def.shape == "drop" ? 1.6f : 1f);
            DomainAccessory(def.domain, body, half, headTop, s, main, accent, fy);

            // いきかわり（段階ごとに増える飾り）
            if (stage >= 1) Ball("pin", body, new Vector3(half.x * 0.55f, half.y * 0.75f, -half.z * 0.45f), Vector3.one * 0.13f * s, new Color(1f, 0.85f, 0.3f), default, 0f, 0f, 0f, 0.6f);
            if (stage >= 2)
            {
                OnSurface(half, 0f, -0.32f * size.y, out var bp, out _, 0.03f);
                Ball("bell", body, bp, Vector3.one * 0.15f * s, new Color(1f, 0.8f, 0.25f), default, 0f, 0f, 0f, 0.8f);
            }
            if (stage >= 3)
                for (int i = 0; i < 2; i++)
                    Ball("wing", body, new Vector3((i == 0 ? -1f : 1f) * half.x * 0.6f, 0.1f * size.y, half.z * 0.95f), new Vector3(0.42f, 0.3f, 0.08f) * s, Color.white, new Vector3(0f, (i == 0 ? 30f : -30f), (i == 0 ? 25f : -25f)));

            float top = centerY + headTop;
            if (def.role == "secret")
            {
                // ひみつの仲間：頭の上に、ほんのり光る つぶが3つ
                var glow = Look.Plush(new Color(1f, 0.9f, 0.5f), 0.6f, new Color(1f, 0.85f, 0.4f) * 0.8f, 0f);
                for (int i = 0; i < 3; i++)
                {
                    float a = i * 120f * Mathf.Deg2Rad;
                    MeshKit.Put("sparkle", MeshKit.Blob(), glow, body, new Vector3(Mathf.Cos(a) * 0.3f * s, headTop + 0.15f * s + i * 0.05f, Mathf.Sin(a) * 0.3f * s), Vector3.one * 0.09f * s);
                }
            }
            rig.Mark = BuildMark(root.transform, top + 0.55f);
            rig.Sleep = BuildSleep(root.transform, top + 0.25f);
            rig.Init();
            return rig;
        }

        /// <summary>領域ごとの小物（色が近い仲間でも、どこの仲間か分かるように）</summary>
        static void DomainAccessory(string domain, Transform body, Vector3 half, float headTop, float s, Color main, Color accent, float fy)
        {
            switch (domain)
            {
                case "eat": // よだれかけ
                {
                    OnSurface(half, 0f, fy - 0.28f * s, out var p, out var r, 0.0f);
                    MeshKit.Put("bib", MeshKit.Blob(), P(Color.white), body, p, new Vector3(0.42f, 0.26f, 0.08f) * s, r.eulerAngles);
                    MeshKit.Put("dot", MeshKit.Blob(), P(new Color(0.95f, 0.45f, 0.4f)), body, p + r * new Vector3(0f, -0.03f * s, -0.03f), Vector3.one * 0.07f * s, r.eulerAngles);
                    break;
                }
                case "water_energy": // しずくのアンテナ
                {
                    var g = Group("drop", body, new Vector3(0f, headTop * 0.96f, 0f), new Vector3(0f, 0f, 12f));
                    Ball("stalk", g, new Vector3(0f, 0.1f * s, 0f), new Vector3(0.04f, 0.22f, 0.04f) * s, Color.Lerp(main, Color.black, 0.2f));
                    Ball("water", g, new Vector3(0f, 0.27f * s, 0f), new Vector3(0.16f, 0.2f, 0.16f) * s, new Color(0.45f, 0.75f, 0.98f), default, 0f, 0.3f, 1f, 0.5f);
                    break;
                }
                case "things": // つぎはぎ
                {
                    OnSurface(half, half.x * 0.55f, -0.05f * s, out var p, out var r, 0.005f);
                    MeshKit.Put("patch", MeshKit.Blob(), P(accent), body, p, new Vector3(0.22f, 0.2f, 0.05f) * s, r.eulerAngles);
                    for (int i = 0; i < 2; i++)
                        MeshKit.Put("stitch", MeshKit.Blob(), P(Color.white), body, p + r * new Vector3((i == 0 ? -0.05f : 0.05f) * s, 0f, -0.02f), new Vector3(0.02f, 0.12f, 0.02f) * s, (r * Quaternion.Euler(0f, 0f, i == 0 ? 35f : -35f)).eulerAngles);
                    break;
                }
                case "nature": // あたまのお花
                {
                    var g = Group("flower", body, new Vector3(half.x * 0.45f, half.y * 0.8f, -0.05f));
                    for (int i = 0; i < 5; i++)
                    {
                        float a = i * 72f * Mathf.Deg2Rad;
                        Ball("petal", g, new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0f) * 0.07f * s, Vector3.one * 0.1f * s, new Color(1f, 0.82f, 0.88f));
                    }
                    Ball("center", g, new Vector3(0f, 0f, -0.02f), Vector3.one * 0.08f * s, new Color(1f, 0.85f, 0.3f));
                    break;
                }
                case "outing": // マフラー
                {
                    float y = -0.08f * half.y * 2f;
                    float rx = half.x * Mathf.Sqrt(Mathf.Max(0.1f, 1f - (y * y) / (half.y * half.y)));
                    MeshKit.Put("scarf", MeshKit.Torus(0.5f, 0.06f), P(accent), body, new Vector3(0f, y, 0f), new Vector3(rx * 2.05f, rx * 2.05f, rx * 2.05f), new Vector3(90f, 0f, 0f));
                    Ball("tail", body, new Vector3(half.x * 0.45f, y - 0.12f * s, -half.z * 0.8f), new Vector3(0.12f, 0.26f, 0.06f) * s, accent, new Vector3(0f, 0f, 10f));
                    break;
                }
                case "protect": // ほしのバッジ
                {
                    OnSurface(half, -half.x * 0.45f, -0.18f * s, out var p, out var r, 0.01f);
                    var g = new GameObject("badge").transform;
                    g.SetParent(body, false);
                    g.localPosition = p;
                    g.localRotation = r;
                    for (int i = 0; i < 5; i++)
                        MeshKit.Put("ray", MeshKit.Blob(0f, 0f, 1f), P(new Color(1f, 0.82f, 0.25f), 0.5f), g, Quaternion.Euler(0f, 0f, i * 72f) * new Vector3(0f, 0.045f * s, 0f), new Vector3(0.06f, 0.09f, 0.03f) * s, new Vector3(0f, 0f, i * 72f));
                    MeshKit.Put("core", MeshKit.Blob(), P(new Color(1f, 0.82f, 0.25f), 0.5f), g, Vector3.zero, new Vector3(0.08f, 0.08f, 0.035f) * s);
                    break;
                }
                case "family": // ハート
                {
                    OnSurface(half, 0f, -0.22f * half.y * 2f, out var p, out var r, 0.015f);
                    var g = new GameObject("heart").transform;
                    g.SetParent(body, false);
                    g.localPosition = p;
                    g.localRotation = r;
                    var red = new Color(0.96f, 0.45f, 0.55f);
                    MeshKit.Put("l", MeshKit.Blob(), P(red), g, new Vector3(-0.045f * s, 0.02f * s, 0f), new Vector3(0.11f, 0.11f, 0.04f) * s);
                    MeshKit.Put("r", MeshKit.Blob(), P(red), g, new Vector3(0.045f * s, 0.02f * s, 0f), new Vector3(0.11f, 0.11f, 0.04f) * s);
                    MeshKit.Put("v", MeshKit.Blob(0f, 0f, 1f), P(red), g, new Vector3(0f, -0.04f * s, 0f), new Vector3(0.12f, 0.12f, 0.04f) * s, new Vector3(0f, 0f, 180f));
                    break;
                }
            }
        }

        // ================= 分身 =================

        public static CharacterRig BuildAvatar(AvatarLook look, Transform parent)
        {
            var shirt = Pick(Look.Shirts, look.shirt);
            var pants = Pick(Look.Pants, look.pants);
            var shoes = Pick(Look.Shoes, look.shoes);
            var hair = Pick(Look.Hairs, look.hair);
            var skin = Pick(Look.Skins, look.skin);

            var root = new GameObject("じぶん");
            root.transform.SetParent(parent, false);
            var rig = root.AddComponent<CharacterRig>();
            var body = Group("Body", root.transform, Vector3.zero);
            rig.Body = body;

            // 足（足もとはくつ）
            var legColor = look.outfit == 1 ? skin : pants;
            var feet = new Transform[2];
            for (int i = 0; i < 2; i++)
            {
                float side = i == 0 ? -1f : 1f;
                var g = Group("Foot", root.transform, new Vector3(side * 0.15f, 0f, 0f));
                Ball("leg", g, new Vector3(0f, 0.2f, 0f), new Vector3(0.17f, 0.24f, 0.17f), legColor);
                Ball("shoe", g, new Vector3(0f, 0.07f, -0.04f), new Vector3(0.21f, 0.14f, 0.28f), shoes, default, 0.6f);
                feet[i] = g;
            }
            rig.Feet = feet;

            // 服
            Ball("shirt", body, new Vector3(0f, 0.62f, 0f), new Vector3(0.62f, 0.54f, 0.5f), shirt, default, 0.3f, 0.2f);
            switch (look.outfit)
            {
                case 1: // ワンピース
                    Ball("skirt", body, new Vector3(0f, 0.43f, 0f), new Vector3(0.82f, 0.42f, 0.72f), shirt, default, 0.5f, 0.9f);
                    MeshKit.Put("hem", MeshKit.Torus(0.5f, 0.03f), P(Color.white), body, new Vector3(0f, 0.3f, 0f), new Vector3(0.84f, 0.74f, 0.84f), new Vector3(90f, 0f, 0f));
                    break;
                case 2: // オーバーオール
                    Ball("pants", body, new Vector3(0f, 0.42f, 0f), new Vector3(0.62f, 0.3f, 0.5f), pants, default, 0.4f);
                    Ball("bib", body, new Vector3(0f, 0.62f, -0.22f), new Vector3(0.36f, 0.3f, 0.1f), pants);
                    for (int i = 0; i < 2; i++)
                    {
                        float side = i == 0 ? -1f : 1f;
                        Ball("strap", body, new Vector3(side * 0.15f, 0.8f, -0.17f), new Vector3(0.06f, 0.24f, 0.05f), pants, new Vector3(-20f, 0f, -12f * side));
                        Ball("button", body, new Vector3(side * 0.12f, 0.73f, -0.27f), Vector3.one * 0.05f, new Color(1f, 0.85f, 0.35f), default, 0f, 0f, 0f, 0.7f);
                    }
                    break;
                default: // Tシャツ＋ズボン
                    Ball("pants", body, new Vector3(0f, 0.42f, 0f), new Vector3(0.6f, 0.28f, 0.48f), pants, default, 0.4f);
                    break;
            }

            // 腕
            var arms = new Transform[2];
            for (int i = 0; i < 2; i++)
            {
                float side = i == 0 ? -1f : 1f;
                var g = Group("Arm", body, new Vector3(side * 0.3f, 0.8f, 0f), new Vector3(0f, 0f, 18f * side));
                Ball("sleeve", g, new Vector3(0f, -0.12f, 0f), new Vector3(0.19f, 0.3f, 0.19f), shirt);
                Ball("hand", g, new Vector3(0f, -0.3f, 0f), Vector3.one * 0.15f, skin);
                arms[i] = g;
            }
            rig.Arms = arms;

            // 頭
            var head = Group("Head", body, new Vector3(0f, 1.27f, 0f));
            var headSize = new Vector3(0.98f, 0.88f, 0.9f);
            var half = headSize * 0.5f;
            Ball("head", head, Vector3.zero, headSize, skin);
            for (int i = 0; i < 2; i++)
            {
                float side = i == 0 ? -1f : 1f;
                Ball("ear", head, new Vector3(side * 0.47f, -0.03f, 0.02f), new Vector3(0.13f, 0.18f, 0.1f), skin);
            }
            var eyes = new Transform[2];
            for (int i = 0; i < 2; i++)
            {
                float x = i == 0 ? -0.17f : 0.17f;
                OnSurface(half, x, -0.04f, out var p, out var r, 0.015f);
                eyes[i] = ButtonEye(head, p, r, 0.15f);
                OnSurface(half, x * 1.65f, -0.15f, out var cp, out var cr, 0.004f);
                MeshKit.Put("cheek", MeshKit.Blob(), P(Blush), head, cp, new Vector3(0.14f, 0.08f, 0.04f), cr.eulerAngles);
            }
            rig.Eyes = eyes;
            OnSurface(half, 0f, -0.2f, out var mp, out var mr, 0.01f);
            Smile(head, mp, mr, 0.05f, false);

            BuildHair(head, look.hairStyle, hair, shirt, look.hat == 1 || look.hat == 5);
            BuildHat(head, look.hat, shirt, pants, half);

            rig.Init();
            return rig;
        }

        static Color Pick(Color[] list, int i) => list[Mathf.Clamp(i, 0, list.Length - 1)];

        static void BuildHair(Transform head, int style, Color hair, Color tie, bool underHat)
        {
            var bangsRot = new Vector3(-18f, 0f, 0f);
            switch (style)
            {
                case 1: // ながい
                    Ball("shell", head, new Vector3(0f, 0.07f, 0.06f), new Vector3(1.06f, 0.9f, 1f), hair);
                    Ball("back", head, new Vector3(0f, -0.28f, 0.26f), new Vector3(0.94f, 0.85f, 0.4f), hair, default, 0f, 0.3f);
                    Ball("bangs", head, new Vector3(0f, 0.28f, -0.3f), new Vector3(0.84f, 0.26f, 0.3f), hair, bangsRot);
                    break;
                case 2: // ボブ
                    Ball("shell", head, new Vector3(0f, 0.02f, 0.06f), new Vector3(1.14f, 0.96f, 1.04f), hair, default, 0.5f, 0.25f);
                    Ball("bangs", head, new Vector3(0f, 0.27f, -0.31f), new Vector3(0.9f, 0.28f, 0.3f), hair, bangsRot);
                    break;
                case 3: // ふたつむすび
                    Ball("shell", head, new Vector3(0f, 0.07f, 0.06f), new Vector3(1.04f, 0.9f, 0.98f), hair);
                    Ball("bangs", head, new Vector3(0f, 0.28f, -0.3f), new Vector3(0.82f, 0.25f, 0.3f), hair, bangsRot);
                    for (int i = 0; i < 2; i++)
                    {
                        float side = i == 0 ? -1f : 1f;
                        Ball("tie", head, new Vector3(side * 0.48f, 0.02f, 0.1f), Vector3.one * 0.1f, tie);
                        Ball("tail", head, new Vector3(side * 0.6f, -0.12f, 0.14f), new Vector3(0.3f, 0.38f, 0.3f), hair, new Vector3(0f, 0f, 20f * side), 0f, 0.3f);
                    }
                    break;
                case 4: // おだんご
                    Ball("shell", head, new Vector3(0f, 0.07f, 0.06f), new Vector3(1.04f, 0.9f, 0.98f), hair);
                    Ball("bangs", head, new Vector3(0f, 0.28f, -0.3f), new Vector3(0.82f, 0.25f, 0.3f), hair, bangsRot);
                    if (!underHat)
                    {
                        Ball("bun", head, new Vector3(0f, 0.52f, 0.1f), Vector3.one * 0.36f, hair);
                        MeshKit.Put("tie", MeshKit.Torus(0.5f, 0.12f), P(tie), head, new Vector3(0f, 0.38f, 0.09f), Vector3.one * 0.22f, new Vector3(90f, 0f, 0f));
                    }
                    break;
                case 5: // くるくる
                    Ball("shell", head, new Vector3(0f, 0.07f, 0.06f), new Vector3(1.04f, 0.9f, 0.98f), hair);
                    for (int i = 0; i < 14; i++)
                    {
                        float az = i * 2.39996f;
                        float el = (15f + (i * 37) % 55) * Mathf.Deg2Rad;
                        var d = new Vector3(Mathf.Cos(az) * Mathf.Cos(el), Mathf.Sin(el), Mathf.Sin(az) * Mathf.Cos(el));
                        if (d.z < -0.35f && el < 0.7f) continue; // 顔の前はあける
                        Ball("curl", head, new Vector3(d.x * 0.5f, 0.07f + d.y * 0.44f, 0.06f + d.z * 0.48f), Vector3.one * 0.24f, hair);
                    }
                    Ball("bangs", head, new Vector3(0f, 0.3f, -0.3f), new Vector3(0.8f, 0.24f, 0.28f), hair, bangsRot);
                    break;
                default: // みじかい
                    Ball("shell", head, new Vector3(0f, 0.08f, 0.06f), new Vector3(1.03f, 0.88f, 0.98f), hair);
                    Ball("bangs", head, new Vector3(0.05f, 0.29f, -0.3f), new Vector3(0.78f, 0.24f, 0.28f), hair, new Vector3(-18f, 0f, -6f));
                    break;
            }
        }

        static void BuildHat(Transform head, int hat, Color shirt, Color pants, Vector3 half)
        {
            switch (hat)
            {
                case 1: // キャップ
                    Ball("cap", head, new Vector3(0f, 0.3f, 0.04f), new Vector3(1.04f, 0.6f, 1.02f), shirt, default, 0.9f);
                    Ball("brim", head, new Vector3(0f, 0.2f, -0.45f), new Vector3(0.7f, 0.06f, 0.48f), shirt);
                    Ball("button", head, new Vector3(0f, 0.6f, 0.04f), Vector3.one * 0.08f, Color.white);
                    break;
                case 2: // リボン
                {
                    var red = new Color(0.95f, 0.38f, 0.5f);
                    var g = Group("ribbon", head, new Vector3(0.2f, 0.44f, -0.08f), new Vector3(0f, 0f, -15f));
                    Ball("l", g, new Vector3(-0.13f, 0f, 0f), new Vector3(0.24f, 0.18f, 0.1f), red, new Vector3(0f, 0f, 20f));
                    Ball("r", g, new Vector3(0.13f, 0f, 0f), new Vector3(0.24f, 0.18f, 0.1f), red, new Vector3(0f, 0f, -20f));
                    Ball("knot", g, Vector3.zero, Vector3.one * 0.1f, red);
                    break;
                }
                case 3: // めがね
                {
                    var frame = P(new Color(0.25f, 0.2f, 0.22f), 0.6f);
                    for (int i = 0; i < 2; i++)
                    {
                        float x = i == 0 ? -0.17f : 0.17f;
                        OnSurface(half, x, -0.04f, out var p, out var r, 0.05f);
                        MeshKit.Put("lens", MeshKit.Torus(0.5f, 0.09f), frame, head, p, Vector3.one * 0.22f, r.eulerAngles);
                    }
                    OnSurface(half, 0f, -0.02f, out var bp, out var br, 0.05f);
                    MeshKit.Put("bridge", MeshKit.Blob(), frame, head, bp, new Vector3(0.12f, 0.025f, 0.025f), br.eulerAngles);
                    break;
                }
                case 4: // おはな
                {
                    var g = Group("flower", head, new Vector3(0.36f, 0.3f, -0.18f), new Vector3(0f, -30f, 0f));
                    for (int i = 0; i < 5; i++)
                    {
                        float a = i * 72f * Mathf.Deg2Rad;
                        Ball("petal", g, new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0f) * 0.08f, new Vector3(0.12f, 0.12f, 0.05f), i % 2 == 0 ? Color.white : new Color(1f, 0.75f, 0.85f));
                    }
                    Ball("center", g, new Vector3(0f, 0f, -0.02f), new Vector3(0.09f, 0.09f, 0.05f), new Color(1f, 0.85f, 0.3f));
                    break;
                }
                case 5: // ニットぼう
                    Ball("beanie", head, new Vector3(0f, 0.27f, 0.04f), new Vector3(1.06f, 0.66f, 1.04f), pants, default, 0.9f);
                    MeshKit.Put("band", MeshKit.Torus(0.5f, 0.08f), P(Color.Lerp(pants, Color.white, 0.35f)), head, new Vector3(0f, 0.12f, 0.04f), new Vector3(1.02f, 1f, 1.0f), new Vector3(90f, 0f, 0f));
                    Ball("pom", head, new Vector3(0f, 0.64f, 0.05f), Vector3.one * 0.22f, Color.white);
                    break;
            }
        }

        // ================= 頭の上の印 =================

        /// <summary>頭の上の「！」（おねがいがある）</summary>
        static GameObject BuildMark(Transform parent, float y)
        {
            var mark = new GameObject("Mark");
            mark.transform.SetParent(parent, false);
            mark.transform.localPosition = new Vector3(0f, y, 0f);
            var yellow = new Color(1f, 0.82f, 0.2f);
            Ball("bar", mark.transform, new Vector3(0f, 0.33f, 0f), new Vector3(0.17f, 0.42f, 0.17f), yellow, default, 0f, 0f, 0f, 0.4f);
            Ball("dot", mark.transform, Vector3.zero, Vector3.one * 0.17f, yellow, default, 0f, 0f, 0f, 0.4f);
            mark.SetActive(false);
            return mark;
        }

        /// <summary>ねむっているときに、ふわふわ浮かぶ玉</summary>
        static GameObject BuildSleep(Transform parent, float y)
        {
            var z = new GameObject("Sleep");
            z.transform.SetParent(parent, false);
            z.transform.localPosition = new Vector3(0.35f, y, 0f);
            var c = new Color(0.82f, 0.86f, 1f);
            Ball("a", z.transform, Vector3.zero, Vector3.one * 0.12f, c);
            Ball("b", z.transform, new Vector3(0.18f, 0.22f, 0f), Vector3.one * 0.17f, c);
            Ball("c", z.transform, new Vector3(0.4f, 0.5f, 0f), Vector3.one * 0.22f, c);
            z.SetActive(false);
            return z;
        }
    }
}
