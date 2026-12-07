using UnityEngine;
#if ENABLE_INPUT_SYSTEM && OTETSUDAI_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

namespace Otetsudai.Village
{
    /// <summary>
    /// 指（またはマウス）1本の入力。新旧どちらの Input 設定でも動くようにしている。
    /// </summary>
    public static class PointerInput
    {
        public struct State
        {
            public bool Down;   // このフレームで触れた
            public bool Held;   // 触れている
            public bool Up;     // このフレームで離した
            public Vector2 Position;
        }

        public static State Read()
        {
            var s = new State();
#if ENABLE_INPUT_SYSTEM && OTETSUDAI_INPUT_SYSTEM
            var p = Pointer.current;
            if (p == null) return s;
            s.Down = p.press.wasPressedThisFrame;
            s.Held = p.press.isPressed;
            s.Up = p.press.wasReleasedThisFrame;
            s.Position = p.position.ReadValue();
#else
            // 旧 Input：タッチはマウスとしても届く（Input.simulateMouseWithTouches）
            s.Down = Input.GetMouseButtonDown(0);
            s.Held = Input.GetMouseButton(0);
            s.Up = Input.GetMouseButtonUp(0);
            s.Position = Input.mousePosition;
#endif
            return s;
        }
    }
}
