using System.Collections.Generic;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// 島の仲間。時刻に合わせて場所を移り、その場所のまわりで遊ぶ。夜は家（自分の領域の場所）で眠る。
    /// 「どこにいるか」は core の Schedule が決め、ここは動き方だけを受け持つ（見た目の動きなのでランダムを使う）。
    /// ・ぶらぶら歩く／ぴょんと跳ぶ／くるっと回る／となりの仲間のところへ遊びに行く
    /// ・分身が近づくと、ふり向いて跳ぶ
    /// ・「いっしょに あるこう」で、しばらく分身についてくる
    /// </summary>
    public class ResidentAgent : MonoBehaviour
    {
        public static readonly List<ResidentAgent> All = new List<ResidentAgent>();
        public static Transform Player;

        public const float FollowSeconds = 60f;

        public string CharacterId;
        public CharacterRig Rig;
        public bool Asleep;
        public bool Talking;

        public bool IsFollowing => follow != null && Time.time < followUntil;

        Vector3 home;
        Vector3 goal;
        float idleUntil;
        float speedNow;
        float noticedUntil;
        Transform follow;
        float followUntil;
        Vector3 followOffset;
        Vector3 lastGoal;
        float nearest;
        float stuckAt;
        Vector3 lookAt;
        bool cheer;

        const float WalkSpeed = 1.6f;
        const float RunSpeed = 4.2f;

        void OnEnable() => All.Add(this);
        void OnDisable() => All.Remove(this);

        /// <summary>行く場所を決める（場所の中心＋仲間ごとにずらした位置）</summary>
        public void SetPlace(int placeIndex, bool asleep, bool teleport)
        {
            Asleep = asleep;
            if (asleep) StopFollowing();
            uint h = Rules.Hash(CharacterId);
            float a = (h % 360) * Mathf.Deg2Rad;
            float r = 2.2f + (h / 360 % 20) * 0.1f;
            home = WorldBuilder.PlaceCenters[placeIndex] + new Vector3(Mathf.Cos(a) * r, 0f, Mathf.Sin(a) * r);
            goal = home;
            if (teleport) transform.position = home;
        }

        /// <summary>確認用：その場所に呼び寄せて、しばらく（seconds 秒）カメラのほうを向いて立っている。そのあとは、そのまわりで遊ぶ</summary>
        public void Showcase(Vector3 position, float seconds)
        {
            StopFollowing();
            home = goal = position;
            transform.position = position;
            transform.rotation = Quaternion.identity;
            idleUntil = Time.time + seconds;
            Rig.Hop();
        }

        /// <summary>分身についてくる。左右どちらか後ろに並ぶ</summary>
        public void StartFollowing(Transform who)
        {
            follow = who;
            followUntil = Time.time + FollowSeconds;
            int index = 0;
            foreach (var a in All) if (a != this && a.IsFollowing) index++;
            float side = index % 2 == 0 ? 1f : -1f;
            followOffset = new Vector3(side * (0.9f + index / 2 * 0.7f), 0f, 1.2f + index / 2 * 0.9f);
            Rig.Hop();
        }

        public void StopFollowing()
        {
            if (follow == null) return;
            follow = null;
            goal = home;
        }

        void Update()
        {
            if (Talking)
            {
                speedNow = 0f;
                Rig.Animate(0f, false);
                return;
            }
            if (follow != null && Time.time >= followUntil)
            {
                // 時間がきたら、手をふって（跳んで）おうちの場所へ帰る
                StopFollowing();
                Rig.Hop();
            }

            float speed = WalkSpeed;
            if (follow != null)
            {
                // 分身の後ろ（分身の向きに合わせる。顔は -z 向き）
                var back = follow.rotation * followOffset;
                goal = follow.position + back;
                float far = (goal - transform.position).magnitude;
                speed = far > 2.5f ? RunSpeed : Mathf.Lerp(WalkSpeed, RunSpeed, far / 2.5f);
            }

            goal = Outside(goal, 0.4f);
            // 家具などにつかえて進めないまま時間がたったら、そこで遊ぶ
            float remain = (goal - transform.position).magnitude;
            if (remain < nearest - 0.05f || (goal - lastGoal).sqrMagnitude > 0.01f) { nearest = remain; stuckAt = Time.time + 2.5f; lastGoal = goal; }
            else if (follow == null && Time.time > stuckAt) goal = lastGoal = transform.position;

            var d = goal - transform.position;
            d.y = 0f;
            if (d.magnitude < 0.12f)
            {
                speedNow = Mathf.MoveTowards(speedNow, 0f, Time.deltaTime * 6f);
                if (follow != null) FaceToward(follow.position);
                else if (cheer)
                {
                    cheer = false;
                    transform.rotation = Quaternion.LookRotation(transform.position - new Vector3(lookAt.x, transform.position.y, lookAt.z) + Vector3.forward * 0.001f);
                    Rig.Hop();
                    idleUntil = Time.time + 2f;
                }
                else if (!Asleep && Time.time > idleUntil) PickIdle();
            }
            else
            {
                speedNow = Mathf.MoveTowards(speedNow, speed, Time.deltaTime * 5f);
                var step = d.normalized * speedNow * Time.deltaTime;
                if (step.magnitude > d.magnitude) step = d;
                transform.position = Avoid(transform.position + step, d.normalized, step.magnitude);
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(-d.normalized), Time.deltaTime * 8f);
            }

            NoticePlayer();
            bool sleepingNow = Asleep && d.magnitude < 0.12f;
            Rig.Animate(Mathf.Clamp01(speedNow / WalkSpeed), sleepingNow);
        }

        /// <summary>家具の中に入らない位置（中なら、いちばん近い外側）</summary>
        static Vector3 Outside(Vector3 p, float margin)
        {
            foreach (var c in Decorator.Solids)
            {
                var off = new Vector3(p.x - c.x, 0f, p.z - c.z);
                float r = c.r + margin;
                if (off.sqrMagnitude >= r * r) continue;
                off = off.sqrMagnitude < 0.0001f ? Vector3.back : off.normalized;
                p = new Vector3(c.x, p.y, c.z) + off * r;
            }
            return p;
        }

        /// <summary>歩く先に家具があれば、ふちにそって よける</summary>
        static Vector3 Avoid(Vector3 p, Vector3 dir, float step)
        {
            foreach (var c in Decorator.Solids)
            {
                var off = new Vector3(p.x - c.x, 0f, p.z - c.z);
                float r = c.r + 0.35f;
                if (off.sqrMagnitude >= r * r) continue;
                var n = off.sqrMagnitude < 0.0001f ? -dir : off.normalized;
                float side = Vector3.Cross(n, dir).y >= 0f ? 1f : -1f;
                var along = Vector3.Cross(Vector3.up, n) * side;
                p = new Vector3(c.x, p.y, c.z) + n * r + along * step * 0.8f;
            }
            return p;
        }

        /// <summary>近くに新しいものが置かれたら、見に来て よろこぶ</summary>
        public void ComeAndSee(Vector3 at)
        {
            if (Asleep || Talking || follow != null || (at - transform.position).sqrMagnitude > 11f * 11f) return;
            uint h = Rules.Hash(CharacterId);
            float a = (h % 360) * Mathf.Deg2Rad;
            goal = at + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * 1.6f;
            lookAt = at;
            idleUntil = Time.time + 6f;
            cheer = true;
        }

        /// <summary>立ち止まったときに、次に何をするか</summary>
        void PickIdle()
        {
            // 家の近くに家具があれば、ときどき遊びに行く
            if (Decorator.Spots.Count > 0 && Random.value < 0.3f)
            {
                var spot = Decorator.Spots[Random.Range(0, Decorator.Spots.Count)];
                if ((spot - home).sqrMagnitude < 12f * 12f) { ComeAndSee(spot); return; }
            }
            float roll = Random.value;
            if (roll < 0.5f)
            {
                var off = Random.insideUnitCircle * 3.5f;
                goal = home + new Vector3(off.x, 0f, off.y);
                idleUntil = Time.time + Random.Range(1.2f, 3.5f);
            }
            else if (roll < 0.68f)
            {
                Rig.Hop();
                idleUntil = Time.time + Random.Range(1f, 2.5f);
            }
            else if (roll < 0.84f)
            {
                Rig.Spin();
                idleUntil = Time.time + Random.Range(1.2f, 2.5f);
            }
            else
            {
                // となりの仲間のそばへ遊びに行く（いなければ、その場でぴょん）
                ResidentAgent friend = null;
                float best = 14f;
                foreach (var a in All)
                {
                    if (a == this || a.Asleep) continue;
                    float dist = Vector3.Distance(a.transform.position, transform.position);
                    if (dist < best) { best = dist; friend = a; }
                }
                if (friend != null)
                {
                    var side = Random.insideUnitCircle.normalized * 1.3f;
                    goal = friend.transform.position + new Vector3(side.x, 0f, side.y);
                }
                else Rig.Hop();
                idleUntil = Time.time + Random.Range(2f, 4f);
            }
        }

        /// <summary>分身が近くに来たら、ふり向いて「やあ」とぴょん</summary>
        void NoticePlayer()
        {
            if (Player == null || Asleep || follow != null || Time.time < noticedUntil) return;
            if ((Player.position - transform.position).sqrMagnitude > 2.6f * 2.6f) return;
            noticedUntil = Time.time + 8f;
            goal = transform.position;
            FaceToward(Player.position);
            Rig.Hop();
            idleUntil = Time.time + 1.5f;
        }

        void FaceToward(Vector3 p)
        {
            var d = p - transform.position;
            d.y = 0f;
            if (d.sqrMagnitude > 0.001f) transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(-d.normalized), Time.deltaTime * 10f);
        }

        public void FacePlayer(Vector3 player)
        {
            var d = player - transform.position;
            d.y = 0f;
            if (d.sqrMagnitude > 0.001f) transform.rotation = Quaternion.LookRotation(-d.normalized);
        }
    }
}
