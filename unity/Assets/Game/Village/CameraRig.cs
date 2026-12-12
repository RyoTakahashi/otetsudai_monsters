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

        Vector3 velocity;
        Vector3 focus;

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
            var rot = Quaternion.Euler(Pitch, 0f, 0f);
            var lookAt = focus + new Vector3(0f, 0.6f, LookAhead);
            transform.position = lookAt - rot * Vector3.forward * Distance;
            transform.rotation = rot;
            CurvedWorld.Apply(focus);
        }
    }
}
