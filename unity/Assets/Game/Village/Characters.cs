using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// キャラの見た目（仮：プリミティブ）。体の形（shape）と領域の色で組む。
    /// あとでモデルに差し替えるときも、Body／Eyes／Mark の役割は同じにする。
    /// </summary>
    public class CharacterRig : MonoBehaviour
    {
        public Transform Body;
        public Transform[] Eyes;
        public Transform[] Feet;
        public GameObject Mark;
        public GameObject Sleep;

        float walkPhase;
        float hop;
        float spin;
        float baseBodyY;

        public void Init()
        {
            baseBodyY = Body.localPosition.y;
        }

        /// <summary>歩く速さ（0〜1）に合わせて、ぽてぽて弾む</summary>
        public void Animate(float speed01, bool asleep)
        {
            walkPhase += Time.deltaTime * Mathf.Lerp(2f, 11f, speed01);
            float bob = asleep ? 0f : Mathf.Abs(Mathf.Sin(walkPhase)) * 0.12f * speed01;
            float breathe = Mathf.Sin(Time.time * (asleep ? 1.2f : 2.2f) + GetInstanceID()) * 0.03f;
            hop = Mathf.MoveTowards(hop, 0f, Time.deltaTime * 2.5f);
            float jump = Mathf.Sin(hop * Mathf.PI) * 0.6f;
            Body.localPosition = new Vector3(0f, baseBodyY + bob + jump - (asleep ? 0.15f : 0f), 0f);
            float squash = asleep ? 0.85f : 1f;
            Body.localScale = new Vector3(1f + breathe, (1f - breathe) * squash, 1f + breathe);
            spin = Mathf.MoveTowards(spin, 0f, Time.deltaTime * 1.4f);
            float yaw = (1f - spin) * 360f * (spin > 0f ? 1f : 0f);
            Body.localRotation = Quaternion.Euler(0f, yaw, Mathf.Sin(walkPhase) * 6f * speed01);
            if (Eyes != null)
                foreach (var e in Eyes) e.localScale = new Vector3(e.localScale.x, asleep ? 0.03f : e.localScale.x * 1.4f, e.localScale.z);
            if (Feet != null)
                for (int i = 0; i < Feet.Length; i++)
                {
                    var p = Feet[i].localPosition;
                    Feet[i].localPosition = new Vector3(p.x, 0.08f + Mathf.Max(0f, Mathf.Sin(walkPhase + i * Mathf.PI)) * 0.15f * speed01, p.z);
                }
            if (Sleep != null) Sleep.SetActive(asleep);
            if (Mark != null && Mark.activeSelf)
            {
                Mark.transform.localPosition = new Vector3(0f, Mark.transform.localPosition.y, 0f);
                Mark.transform.localRotation = Quaternion.Euler(0f, Time.time * 90f, 0f);
            }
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

    public static class CharacterFactory
    {
        /// <summary>むらの仲間。stage（いきかわり）が進むと少し大きく、飾りが増える</summary>
        public static CharacterRig BuildResident(CharacterDef def, Color color, int stage, Transform parent)
        {
            var root = new GameObject(def.name);
            root.transform.SetParent(parent, false);
            var rig = root.AddComponent<CharacterRig>();
            var body = new GameObject("Body").transform;
            body.SetParent(root.transform, false);
            float s = 0.9f + 0.12f * stage;
            body.localPosition = new Vector3(0f, 0.55f * s, 0f);
            rig.Body = body;
            var light = Color.Lerp(color, Color.white, 0.35f);

            float headY;
            switch (def.shape)
            {
                case "drop":
                    Look.Prim(PrimitiveType.Sphere, body, Vector3.zero, new Vector3(1f, 1f, 1f) * s, color);
                    var tip = Look.Prim(PrimitiveType.Capsule, body, new Vector3(0f, 0.45f * s, 0f), new Vector3(0.35f, 0.35f, 0.35f) * s, color);
                    _ = tip;
                    headY = 0.1f * s;
                    break;
                case "sprout":
                    Look.Prim(PrimitiveType.Sphere, body, Vector3.zero, new Vector3(1f, 0.9f, 1f) * s, color);
                    Look.Prim(PrimitiveType.Sphere, body, new Vector3(-0.15f, 0.55f * s, 0f), new Vector3(0.35f, 0.12f, 0.2f) * s, Look.LeafLight);
                    Look.Prim(PrimitiveType.Sphere, body, new Vector3(0.15f, 0.58f * s, 0f), new Vector3(0.35f, 0.12f, 0.2f) * s, Look.Leaf);
                    headY = 0.05f * s;
                    break;
                case "tall":
                    Look.Prim(PrimitiveType.Capsule, body, new Vector3(0f, 0.15f * s, 0f), new Vector3(0.8f, 0.6f, 0.8f) * s, color);
                    headY = 0.4f * s;
                    break;
                case "wide":
                    Look.Prim(PrimitiveType.Sphere, body, Vector3.zero, new Vector3(1.35f, 0.8f, 1.05f) * s, color);
                    headY = 0.02f * s;
                    break;
                case "star":
                    Look.Prim(PrimitiveType.Sphere, body, Vector3.zero, Vector3.one * s, color);
                    for (int i = 0; i < 5; i++)
                    {
                        var spike = Look.Prim(PrimitiveType.Sphere, body, Quaternion.Euler(0f, 0f, i * 72f) * new Vector3(0f, 0.5f * s, 0f), new Vector3(0.25f, 0.4f, 0.25f) * s, light);
                        spike.transform.localRotation = Quaternion.Euler(0f, 0f, i * 72f);
                    }
                    headY = 0.05f * s;
                    break;
                default: // round
                    Look.Prim(PrimitiveType.Sphere, body, Vector3.zero, Vector3.one * s, color);
                    Look.Prim(PrimitiveType.Sphere, body, new Vector3(-0.32f * s, 0.42f * s, 0f), Vector3.one * 0.25f * s, color);
                    Look.Prim(PrimitiveType.Sphere, body, new Vector3(0.32f * s, 0.42f * s, 0f), Vector3.one * 0.25f * s, color);
                    headY = 0.05f * s;
                    break;
            }
            // おなか
            Look.Prim(PrimitiveType.Sphere, body, new Vector3(0f, -0.15f * s, -0.32f * s), new Vector3(0.55f, 0.45f, 0.2f) * s, light);
            rig.Eyes = Face(body, headY, 0.42f * s, s);
            // いきかわりの飾り（段階ごとに増える）
            if (stage >= 1) Look.Prim(PrimitiveType.Sphere, body, new Vector3(0f, 0.55f * s, 0.1f), Vector3.one * 0.2f * s, Look.Lamp);
            if (stage >= 2) Look.Prim(PrimitiveType.Cylinder, body, new Vector3(0f, -0.48f * s, 0f), new Vector3(1.05f, 0.04f, 1.05f) * s, light);
            if (stage >= 3) Look.Prim(PrimitiveType.Sphere, body, new Vector3(0.45f * s, 0.1f, 0.2f), new Vector3(0.12f, 0.5f, 0.3f) * s, Color.white);

            rig.Mark = BuildMark(root.transform, 1.6f * s);
            rig.Sleep = BuildSleep(root.transform, 1.3f * s);
            rig.Init();
            return rig;
        }

        /// <summary>子どもの分身。頭を大きく、ずんぐり</summary>
        public static CharacterRig BuildAvatar(AvatarLook look, Transform parent)
        {
            var root = new GameObject("じぶん");
            root.transform.SetParent(parent, false);
            var rig = root.AddComponent<CharacterRig>();
            var body = new GameObject("Body").transform;
            body.SetParent(root.transform, false);
            body.localPosition = new Vector3(0f, 0.2f, 0f);
            rig.Body = body;
            var shirt = Look.Shirts[Mathf.Clamp(look.shirt, 0, Look.Shirts.Length - 1)];
            var hair = Look.Hairs[Mathf.Clamp(look.hair, 0, Look.Hairs.Length - 1)];
            var skin = Look.Skins[Mathf.Clamp(look.skin, 0, Look.Skins.Length - 1)];

            Look.Prim(PrimitiveType.Capsule, body, new Vector3(0f, 0.45f, 0f), new Vector3(0.62f, 0.4f, 0.55f), shirt);
            Look.Prim(PrimitiveType.Sphere, body, new Vector3(-0.36f, 0.5f, 0f), new Vector3(0.2f, 0.36f, 0.2f), shirt);
            Look.Prim(PrimitiveType.Sphere, body, new Vector3(0.36f, 0.5f, 0f), new Vector3(0.2f, 0.36f, 0.2f), shirt);
            Look.Prim(PrimitiveType.Sphere, body, new Vector3(0f, 1.25f, 0f), Vector3.one * 0.95f, skin);
            Look.Prim(PrimitiveType.Sphere, body, new Vector3(0f, 1.42f, 0.06f), new Vector3(1.0f, 0.7f, 0.98f), hair);
            rig.Eyes = Face(body, 1.2f, 0.47f, 0.95f);
            var feet = new Transform[2];
            for (int i = 0; i < 2; i++)
                feet[i] = Look.Prim(PrimitiveType.Sphere, root.transform, new Vector3(i == 0 ? -0.16f : 0.16f, 0.08f, 0f), new Vector3(0.22f, 0.16f, 0.3f), Look.WoodDark).transform;
            rig.Feet = feet;
            rig.Init();
            return rig;
        }

        static Transform[] Face(Transform body, float y, float z, float s)
        {
            var l = Look.Prim(PrimitiveType.Sphere, body, new Vector3(-0.15f * s, y, -z), new Vector3(0.11f, 0.15f, 0.08f) * s, Look.Eye).transform;
            var r = Look.Prim(PrimitiveType.Sphere, body, new Vector3(0.15f * s, y, -z), new Vector3(0.11f, 0.15f, 0.08f) * s, Look.Eye).transform;
            Look.Prim(PrimitiveType.Sphere, body, new Vector3(-0.27f * s, y - 0.12f * s, -z + 0.03f), new Vector3(0.12f, 0.07f, 0.05f) * s, Look.Cheek);
            Look.Prim(PrimitiveType.Sphere, body, new Vector3(0.27f * s, y - 0.12f * s, -z + 0.03f), new Vector3(0.12f, 0.07f, 0.05f) * s, Look.Cheek);
            return new[] { l, r };
        }

        /// <summary>頭の上の「！」（おねがいがある）</summary>
        static GameObject BuildMark(Transform parent, float y)
        {
            var mark = new GameObject("Mark");
            mark.transform.SetParent(parent, false);
            mark.transform.localPosition = new Vector3(0f, y, 0f);
            var yellow = new Color(1f, 0.82f, 0.2f);
            Look.Prim(PrimitiveType.Capsule, mark.transform, new Vector3(0f, 0.35f, 0f), new Vector3(0.18f, 0.22f, 0.18f), yellow);
            Look.Prim(PrimitiveType.Sphere, mark.transform, new Vector3(0f, 0f, 0f), Vector3.one * 0.17f, yellow);
            mark.SetActive(false);
            return mark;
        }

        /// <summary>ねむっているときの「Z」の代わりの、ふわふわ浮かぶ玉</summary>
        static GameObject BuildSleep(Transform parent, float y)
        {
            var z = new GameObject("Sleep");
            z.transform.SetParent(parent, false);
            z.transform.localPosition = new Vector3(0.35f, y, 0f);
            var c = new Color(0.8f, 0.85f, 1f);
            Look.Prim(PrimitiveType.Sphere, z.transform, Vector3.zero, Vector3.one * 0.12f, c);
            Look.Prim(PrimitiveType.Sphere, z.transform, new Vector3(0.18f, 0.22f, 0f), Vector3.one * 0.17f, c);
            Look.Prim(PrimitiveType.Sphere, z.transform, new Vector3(0.4f, 0.5f, 0f), Vector3.one * 0.22f, c);
            z.SetActive(false);
            return z;
        }
    }
}
