using System;
using System.IO;
using Otetsudai.Core;
using UnityEngine;

namespace Otetsudai.Village
{
    /// <summary>端末の中に保存する（版 6。v2 のデータは引き継がない）</summary>
    public static class SaveStore
    {
        public static string Path => System.IO.Path.Combine(Application.persistentDataPath, "otetsudai-v3.json");

        public static GameState Load()
        {
            try
            {
                if (!File.Exists(Path)) return null;
                var s = JsonUtility.FromJson<GameState>(File.ReadAllText(Path));
                if (s == null || s.version != Rules.StateVersion || s.children == null || s.children.Count == 0) return null;
                return s;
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
