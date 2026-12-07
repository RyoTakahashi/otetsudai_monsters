using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>
    /// むらの仲間。時刻に合わせて場所を移り、その場所のまわりをぶらぶらする。夜は家（自分の領域の場所）で眠る。
    /// 「どこにいるか」は core の Schedule が決め、ここは歩き方だけを受け持つ。
    /// </summary>
    public class ResidentAgent : MonoBehaviour
    {
        public string CharacterId;
        public CharacterRig Rig;
        public bool Asleep;
        public bool Talking;

        Vector3 home;
        Vector3 goal;
        float idleUntil;
        float speed = 1.3f;
        float speedNow;

        /// <summary>行く場所を決める（場所の中心＋仲間ごとにずらした位置）</summary>
        public void SetPlace(int placeIndex, bool asleep, bool teleport)
        {
            Asleep = asleep;
            uint h = Rules.Hash(CharacterId);
            float a = (h % 360) * Mathf.Deg2Rad;
            float r = 2.2f + (h / 360 % 20) * 0.1f;
            home = WorldBuilder.PlaceCenters[placeIndex] + new Vector3(Mathf.Cos(a) * r, 0f, Mathf.Sin(a) * r);
            goal = home;
            if (teleport) transform.position = home;
        }

        void Update()
        {
            if (Talking)
            {
                speedNow = 0f;
                Rig.Animate(0f, false);
                return;
            }
            var d = goal - transform.position;
            d.y = 0f;
            if (d.magnitude < 0.1f)
            {
                speedNow = Mathf.MoveTowards(speedNow, 0f, Time.deltaTime * 4f);
                if (!Asleep && Time.time > idleUntil)
                {
                    // その場所のまわりで、ぶらぶら（見た目だけの動きなのでランダムでよい）
                    var off = Random.insideUnitCircle * 2.2f;
                    goal = home + new Vector3(off.x, 0f, off.y);
                    idleUntil = Time.time + Random.Range(3f, 7f);
                }
            }
            else
            {
                speedNow = Mathf.MoveTowards(speedNow, speed, Time.deltaTime * 3f);
                var step = d.normalized * speedNow * Time.deltaTime;
                if (step.magnitude > d.magnitude) step = d;
                transform.position += step;
                transform.rotation = Quaternion.Slerp(transform.rotation, Quaternion.LookRotation(-d.normalized), Time.deltaTime * 6f);
            }
            bool sleepingNow = Asleep && d.magnitude < 0.1f;
            Rig.Animate(speedNow / speed, sleepingNow);
        }

        public void FacePlayer(Vector3 player)
        {
            var d = player - transform.position;
            d.y = 0f;
            if (d.sqrMagnitude > 0.001f) transform.rotation = Quaternion.LookRotation(-d.normalized);
        }
    }
}
