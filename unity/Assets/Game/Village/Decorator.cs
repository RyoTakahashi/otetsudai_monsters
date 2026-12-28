using System;
using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// 家具・小物を島に置く。置いてあるものの見た目を持ち、「おく」モード（指でさわった所へ動く → まわす → おく）を受け持つ。
    /// 置けるかどうかの決まりは Core の Placement。
    /// </summary>
    public class Decorator : MonoBehaviour
    {
        public WorldBuilder World;
        public DayCycle Day;
        public CameraRig Rig;
        public Transform Player;
        public Func<Vector2, bool> IsOverUi;
        public Action Changed;

        public bool IsPlacing => ghost != null;
        public GoodsDef Current { get; private set; }
        public int CurrentColor { get; private set; }

        /// <summary>仲間がよける丸と、遊びに行く所</summary>
        public static readonly List<Circle> Solids = new List<Circle>();
        public static readonly List<Vector3> Spots = new List<Vector3>();

        const float IslandRadius = WorldBuilder.VillageRadius - 0.5f;
        const float TurnStep = 45f;

        ChildState child;
        readonly Dictionary<PlacedGoods, GameObject> views = new Dictionary<PlacedGoods, GameObject>();
        GameObject ghost;
        GameObject disc;
        PlacedGoods editing;
        Transform focus;
        float yaw;
        bool dragging;

        public void Init(ChildState c)
        {
            child = c;
            focus = new GameObject("PlaceFocus").transform;
            foreach (var p in child.placed) AddView(p);
            RefreshLists();
        }

        void OnDestroy()
        {
            Solids.Clear();
            Spots.Clear();
        }

        GameObject AddView(PlacedGoods p)
        {
            var def = Goods.Find(p.goodsId);
            if (def == null || p.island != child.island) return null;
            var go = GoodsFactory.Build(p.goodsId, p.color, transform, Day.Lamps);
            go.transform.position = new Vector3(p.x, 0f, p.z);
            go.transform.rotation = Quaternion.Euler(0f, p.yaw, 0f);
            if (!def.small)
            {
                // 小物は通りぬけられる（さくで囲んでも閉じこめられない）
                var cap = go.AddComponent<CapsuleCollider>();
                cap.radius = def.radius * 0.75f;
                cap.height = 3f;
                cap.center = new Vector3(0f, 1f, 0f);
            }
            views[p] = go;
            Day.Apply();
            return go;
        }

        void RemoveView(PlacedGoods p)
        {
            if (!views.TryGetValue(p, out var go)) return;
            views.Remove(p);
            foreach (var l in go.GetComponentsInChildren<NightLamp>()) Day.Lamps.Remove(l);
            Destroy(go);
        }

        void RefreshLists()
        {
            Solids.Clear();
            Spots.Clear();
            foreach (var p in child.placed)
            {
                var def = Goods.Find(p.goodsId);
                if (def == null || p.island != child.island || def.small) continue;
                Solids.Add(new Circle(p.x, p.z, def.radius));
                Spots.Add(new Vector3(p.x, 0f, p.z));
            }
        }

        List<Circle> Blocked()
        {
            var list = new List<Circle>(World.Blocked);
            list.Add(new Circle(Player.position.x, Player.position.z, 0.45f)); // 自分の上には置かない
            return list;
        }

        // ---------- さわる ----------

        /// <summary>画面の点に近い、置いてあるもの</summary>
        public PlacedGoods Pick(Camera cam, Vector2 screen, float radius)
        {
            PlacedGoods best = null;
            float bestD = 1f;
            foreach (var kv in views)
            {
                var def = Goods.Find(kv.Key.goodsId);
                var sp = cam.WorldToScreenPoint(CurvedWorld.Visual(kv.Value.transform.position + Vector3.up * (def.small ? 0.25f : 0.6f)));
                if (sp.z < 0f) continue;
                // 小物は、地面を歩く じゃまにならないよう、さわれる所を小さくする
                float d = Vector2.Distance(screen, sp) / (radius * (def.small ? 0.5f : Mathf.Clamp(def.radius, 0.7f, 1.2f)));
                if (d < bestD) { bestD = d; best = kv.Key; }
            }
            return best;
        }

        public void BounceOf(PlacedGoods p)
        {
            if (views.TryGetValue(p, out var go)) Bounce.Play(go);
        }

        // ---------- おく モード ----------

        /// <summary>かばんのものを置きはじめる（分身の手前から、空いている所をさがす）</summary>
        public void BeginNew(GoodsDef def, int color)
        {
            editing = null;
            yaw = 0f;
            Begin(def, color, Player.position.x, Player.position.z - 2f, true);
        }

        /// <summary>置いてあるものを動かす</summary>
        public void BeginMove(PlacedGoods p)
        {
            editing = p;
            yaw = p.yaw;
            if (views.TryGetValue(p, out var go)) go.SetActive(false);
            Begin(Goods.Find(p.goodsId), p.color, p.x, p.z, false);
        }

        void Begin(GoodsDef def, int color, float x, float z, bool find)
        {
            Current = def;
            CurrentColor = color;
            if (find) Placement.FindFree(child, def, ref x, ref z, IslandRadius, Blocked());
            ghost = GoodsFactory.Build(def.id, color, transform);
            disc = Look.Prim(PrimitiveType.Cylinder, transform, Vector3.zero, new Vector3(def.radius * 2.2f, 0.01f, def.radius * 2.2f), Color.white);
            focus.position = new Vector3(x, 0f, z);
            Rig.Target = focus;
            dragging = false;
            MoveGhost(x, z);
        }

        void MoveGhost(float x, float z)
        {
            ghost.transform.position = new Vector3(x, 0f, z);
            ghost.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            disc.transform.position = new Vector3(x, 0.035f, z);
            disc.GetComponent<Renderer>().sharedMaterial = Look.Mat(CanPlace ? new Color(0.98f, 0.9f, 0.45f) : new Color(0.95f, 0.45f, 0.4f));
        }

        public bool CanPlace => Placement.IsFree(child, Current, ghost.transform.position.x, ghost.transform.position.z, IslandRadius, Blocked(), editing);

        public void Turn()
        {
            yaw = Mathf.Repeat(yaw + TurnStep, 360f);
            var p = ghost.transform.position;
            MoveGhost(p.x, p.z);
            Bounce.Play(ghost);
        }

        /// <summary>置く。置けない所なら false。同じものが まだかばんにあれば、そのまま続けて置ける</summary>
        public bool Confirm(out bool more)
        {
            more = false;
            if (!CanPlace)
            {
                Bounce.Play(ghost);
                return false;
            }
            var pos = ghost.transform.position;
            GameObject view;
            var def = Current;
            int color = CurrentColor;
            bool wasNew = editing == null;
            if (wasNew) view = AddView(Placement.Place(child, def.id, color, pos.x, pos.z, yaw));
            else
            {
                editing.x = pos.x;
                editing.z = pos.z;
                editing.yaw = yaw;
                view = views[editing];
                view.SetActive(true);
                view.transform.position = pos;
                view.transform.rotation = Quaternion.Euler(0f, yaw, 0f);
            }
            RefreshLists();
            Changed?.Invoke();
            if (view != null) Bounce.Play(view);
            if (!def.small || !wasNew) foreach (var a in ResidentAgent.All) a.ComeAndSee(pos);
            float keep = yaw;
            End();
            if (wasNew && child.BagCount(def.id, color) > 0)
            {
                more = true;
                yaw = keep;
                // となりに続けて置きやすいよう、向いている横へ1つずらす
                var side = Quaternion.Euler(0f, keep, 0f) * Vector3.right * Mathf.Max(1f, Mathf.Ceil(def.radius * 4f) / 2f);
                Begin(def, color, pos.x + side.x, pos.z + side.z, true);
            }
            return true;
        }

        public void Cancel()
        {
            if (editing != null && views.TryGetValue(editing, out var go)) go.SetActive(true);
            End();
        }

        void End()
        {
            if (ghost != null) Destroy(ghost);
            if (disc != null) Destroy(disc);
            ghost = disc = null;
            editing = null;
            Rig.Target = Player;
        }

        public void PutAway(PlacedGoods p)
        {
            RemoveView(p);
            Placement.PutAway(child, p);
            RefreshLists();
            Changed?.Invoke();
        }

        void Update()
        {
            if (!IsPlacing) return;
            var s = PointerInput.Read();
            if (s.Down) dragging = !IsOverUi(s.Position);
            if (dragging && (s.Held || s.Up) && CurvedWorld.RaycastGround(Rig.GetComponent<Camera>().ScreenPointToRay(s.Position), out var hit))
            {
                var flat = Vector3.ClampMagnitude(new Vector3(hit.x, 0f, hit.z), IslandRadius);
                float x = Placement.Snap(flat.x), z = Placement.Snap(flat.z);
                var now = ghost.transform.position;
                if (x != now.x || z != now.z) MoveGhost(x, z);
            }
            if (s.Up || !s.Held)
            {
                // 指をはなしてから、カメラが追いつく（動かしている間に地面が流れない）
                if (dragging) focus.position = ghost.transform.position;
                dragging = false;
            }
        }
    }
}
