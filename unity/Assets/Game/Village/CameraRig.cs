using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>ななめ上から見下ろして、分身についていくカメラ。むらの丸みの中心も分身に合わせる</summary>
    public class CameraRig : MonoBehaviour
    {
        public Transform Target;
        public float Pitch = 38f;
        public float Distance = 15f;
        public float LookAhead = 1.5f;

        /// <summary>きせかえ中：分身に近づいて、画面の左がわに大きく映す</summary>
        public bool CloseUp;

        Vector3 velocity;
        Vector3 focus;
        float closeT;

        public void Snap()
        {
            if (Target == null) return;
            focus = Target.position;
            Place();
        }

        void LateUpdate()
        {
            if (Target == null) return;
            focus = Vector3.SmoothDamp(focus, Target.position, ref velocity, 0.25f);
            Place();
        }

        void Place()
        {
            closeT = Mathf.MoveTowards(closeT, CloseUp ? 1f : 0f, Time.unscaledDeltaTime * 2.5f);
            float k = Mathf.SmoothStep(0f, 1f, closeT);
            var rot = Quaternion.Euler(Mathf.Lerp(Pitch, 10f, k), 0f, 0f);
            // 近づくときは、見る点を右へずらして分身を左に寄せる（右がわに きせかえの板が出る）
            var lookAt = focus + new Vector3(Mathf.Lerp(0f, 1.5f, k), Mathf.Lerp(0.6f, 0.95f, k), Mathf.Lerp(LookAhead, 0f, k));
            transform.position = lookAt - rot * Vector3.forward * Mathf.Lerp(Distance, 7.2f, k);
            transform.rotation = rot;
            CurvedWorld.Apply(focus);
        }
    }
}
