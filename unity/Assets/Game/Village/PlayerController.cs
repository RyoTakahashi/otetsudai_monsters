using System;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// 子どもの分身を動かす。3〜6歳でも使えるよう、操作は2つだけ。
    /// ・ちょんと触る：そこへ歩く（仲間やけいじばんを触ると、そばまで歩いて話しかける）
    /// ・押したまま指をずらす：その方向へ歩きつづける（指の下に丸いスティックが出る）
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public class PlayerController : MonoBehaviour
    {
        public float Speed = 3.6f;
        public CharacterRig Rig;
        public Camera Cam;

        /// <summary>ちょんと触った（画面位置）。仲間・けいじばんへの反応は VillageGame が決める。true を返したら地面へは歩かない</summary>
        public Func<Vector2, bool> OnTap;
        /// <summary>UI の上を触ったか（触っていたら、島の操作にしない）</summary>
        public Func<Vector2, bool> IsOverUi;
        /// <summary>パネルが開いているあいだは動かない</summary>
        public Func<bool> IsLocked;

        public Action<Vector2, Vector2, bool> OnStick; // (中心, 指, 表示する?)
        public Action<Vector3, bool> OnTargetMarker;   // (場所, 表示する?)

        CharacterController controller;
        Vector3? target;
        Transform followTarget;
        float stopDistance;
        Action onArrive;

        bool pressing;
        bool dragging;
        Vector2 pressStart;
        float pressTime;
        Vector3 stickDir;
        int detours;
        float detourUntil;

        const float DragPixels = 24f;
        const float TapSeconds = 0.35f;

        void Awake()
        {
            controller = GetComponent<CharacterController>();
            controller.radius = 0.4f;
            controller.height = 1.6f;
            controller.center = new Vector3(0f, 0.8f, 0f);
            controller.stepOffset = 0.2f;
        }

        /// <summary>場所へ歩く</summary>
        public void WalkTo(Vector3 point, Action arrive = null, float stop = 0.15f)
        {
            followTarget = null;
            target = new Vector3(point.x, 0f, point.z);
            stopDistance = stop;
            onArrive = arrive;
            detours = 0;
            detourUntil = 0f;
            OnTargetMarker?.Invoke(target.Value, arrive == null);
        }

        /// <summary>動いている相手（仲間）のそばまで歩く</summary>
        public void WalkTo(Transform who, Action arrive, float stop = 1.7f)
        {
            followTarget = who;
            target = who.position;
            stopDistance = stop;
            onArrive = arrive;
            detours = 0;
            detourUntil = 0f;
            OnTargetMarker?.Invoke(Vector3.zero, false);
        }

        public void Stop()
        {
            target = null;
            followTarget = null;
            onArrive = null;
            OnTargetMarker?.Invoke(Vector3.zero, false);
        }

        public void Face(Vector3 point)
        {
            var d = point - transform.position;
            d.y = 0f;
            if (d.sqrMagnitude > 0.001f) transform.rotation = Quaternion.LookRotation(-d.normalized);
        }

        void Update()
        {
            bool locked = IsLocked != null && IsLocked();
            if (locked)
            {
                EndPress();
                Rig.Animate(0f, false);
                return;
            }
            ReadPointer();

            Vector3 move = Vector3.zero;
            if (dragging || !target.HasValue) { detours = 0; detourUntil = 0f; }
            if (dragging)
            {
                move = stickDir;
            }
            else if (target.HasValue)
            {
                if (followTarget != null) target = new Vector3(followTarget.position.x, 0f, followTarget.position.z);
                var d = target.Value - transform.position;
                d.y = 0f;
                if (d.magnitude <= stopDistance)
                {
                    var arrive = onArrive;
                    Stop();
                    arrive?.Invoke();
                }
                else
                {
                    move = d.normalized * Mathf.Clamp01(d.magnitude / 0.6f + 0.3f);
                    if (Time.time < detourUntil) move = Quaternion.Euler(0f, detours % 2 == 1 ? 75f : -75f, 0f) * move;
                }
            }

            if (move.sqrMagnitude > 0.0001f)
            {
                var before = transform.position;
                controller.Move(move * Speed * Time.deltaTime);
                // 地面の高さ（y=0）に保ち、島の外へは出ない。CharacterController は transform を直接書きかえると
                // 内部の位置とずれるため、補正も Move で行う
                var p = transform.position;
                var flat = new Vector3(p.x, 0f, p.z);
                if (flat.magnitude > WorldBuilder.VillageRadius) flat = flat.normalized * WorldBuilder.VillageRadius;
                if ((flat - p).sqrMagnitude > 0.000001f) controller.Move(flat - p);
                var face = Quaternion.LookRotation(-move.normalized);
                transform.rotation = Quaternion.Slerp(transform.rotation, face, Time.deltaTime * 12f);
                // 何かにつかえたら、右・左と よけてみる。それでもだめなら、そこで着いたことにする
                float wanted = move.magnitude * Speed * Time.deltaTime;
                if (!dragging && target.HasValue && Time.time > detourUntil && (transform.position - before).magnitude < wanted * 0.25f)
                {
                    if (++detours <= 4) detourUntil = Time.time + 0.25f + detours * 0.15f;
                    else
                    {
                        var d = target.Value - transform.position;
                        var arrive = d.magnitude < 5f ? onArrive : null;
                        Stop();
                        arrive?.Invoke();
                    }
                }
            }
            Rig.Animate(Mathf.Clamp01(move.magnitude), false);
        }

        void ReadPointer()
        {
            var s = PointerInput.Read();
            if (s.Down)
            {
                if (IsOverUi != null && IsOverUi(s.Position)) return;
                pressing = true;
                dragging = false;
                pressStart = s.Position;
                pressTime = Time.unscaledTime;
            }
            if (!pressing) return;

            if (s.Held)
            {
                var delta = s.Position - pressStart;
                if (!dragging && (delta.magnitude > DragPixels * Scale || Time.unscaledTime - pressTime > TapSeconds))
                {
                    dragging = true;
                    Stop();
                }
                if (dragging)
                {
                    // 画面の上下左右 → カメラから見た前後左右
                    float max = 90f * Scale;
                    var v = Vector2.ClampMagnitude(delta, max) / max;
                    var fwd = Cam.transform.forward; fwd.y = 0f; fwd.Normalize();
                    var right = Cam.transform.right; right.y = 0f; right.Normalize();
                    stickDir = Vector3.ClampMagnitude(fwd * v.y + right * v.x, 1f);
                    if (stickDir.magnitude < 0.15f) stickDir = Vector3.zero;
                    OnStick?.Invoke(pressStart, pressStart + Vector2.ClampMagnitude(delta, max), true);
                }
            }
            if (s.Up)
            {
                if (!dragging) Tap(s.Position);
                EndPress();
            }
        }

        void EndPress()
        {
            if (dragging) OnStick?.Invoke(Vector2.zero, Vector2.zero, false);
            pressing = false;
            dragging = false;
            stickDir = Vector3.zero;
        }

        void Tap(Vector2 screen)
        {
            if (OnTap != null && OnTap(screen)) return;
            if (CurvedWorld.RaycastGround(Cam.ScreenPointToRay(screen), out var hit)) WalkTo(hit);
        }

        /// <summary>画面の大きさに合わせた指の距離</summary>
        static float Scale => Mathf.Max(1f, Screen.dpi > 0 ? Screen.dpi / 160f : Screen.height / 1000f);
    }
}
