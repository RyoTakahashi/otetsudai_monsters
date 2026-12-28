using System;
using System.IO;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>端末の中に保存する（版 7。版 6 からは年齢と きせかえ だけ引き継ぐ）</summary>
    public static class SaveStore
    {
        public static string Path => System.IO.Path.Combine(Application.persistentDataPath, "otetsudai-v3.json");

        public static GameState Load()
        {
            try
            {
                if (!File.Exists(Path)) return null;
                var s = JsonUtility.FromJson<GameState>(File.ReadAllText(Path));
                if (s == null || s.children == null || s.children.Count == 0) return null;
                if (s.version == 6)
                {
                    File.Copy(Path, Path + ".v6", true); // 念のため、前の版をとっておく
                    s = Engine.Upgrade(s, DayCycle.Now());
                    Save(s);
                }
                return s.version == Rules.StateVersion ? s : null;
            }
            catch (Exception e)
            {
                Debug.LogWarning("セーブを読めませんでした: " + e.Message);
                return null;
            }
        }

        public static void Save(GameState s)
        {
            try
            {
                var tmp = Path + ".tmp";
                File.WriteAllText(tmp, JsonUtility.ToJson(s));
                if (File.Exists(Path)) File.Delete(Path);
                File.Move(tmp, Path);
            }
            catch (Exception e)
            {
                Debug.LogError("セーブできませんでした: " + e.Message);
            }
        }

        public static void Delete()
        {
            if (File.Exists(Path)) File.Delete(Path);
        }
    }
}
