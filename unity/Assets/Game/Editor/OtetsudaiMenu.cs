using System.IO;
using Otetsudai.Village;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Otetsudai.EditorTools
{
    /// <summary>
    /// エディタ用のメニュー（上のメニューバー「Otetsudai」）。
    /// ・はじめて開いたとき、空のシーン Assets/Scenes/Village.unity を作ってビルドに登録する（中身は再生時に自動で作られる）
    /// ・時刻を固定して、朝・昼・夕・夜の見え方を確かめる
    /// ・セーブを消して、はじめからにする
    /// </summary>
    [InitializeOnLoad]
    public static class OtetsudaiMenu
    {
        const string ScenePath = "Assets/Scenes/Village.unity";

        static OtetsudaiMenu()
        {
            EditorApplication.delayCall += EnsureScene;
            EditorApplication.delayCall += LandscapeOnly;
        }

        /// <summary>スマホでは横持ちだけにする（ビルドの設定）</summary>
        static void LandscapeOnly()
        {
            if (PlayerSettings.defaultInterfaceOrientation == UIOrientation.AutoRotation && !PlayerSettings.allowedAutorotateToPortrait) return;
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.AutoRotation;
            PlayerSettings.allowedAutorotateToPortrait = false;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;
        }

        static void EnsureScene()
        {
            if (File.Exists(ScenePath) || EditorApplication.isPlayingOrWillChangePlaymode) return;
            var active = EditorSceneManager.GetActiveScene();
            if (active.isDirty || !string.IsNullOrEmpty(active.path)) return;
            CreateScene();
        }

        [MenuItem("Otetsudai/島のシーンを作る")]
        static void CreateScene()
        {
            Directory.CreateDirectory("Assets/Scenes");
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
            AssetDatabase.Refresh();
            Debug.Log("島のシーンを作りました: " + ScenePath + "（▶ 再生すると、島が作られます）");
        }

        static void SetHour(float hour)
        {
            if (hour < 0f) PlayerPrefs.DeleteKey(DayCycle.DebugHourKey);
            else PlayerPrefs.SetFloat(DayCycle.DebugHourKey, hour);
            PlayerPrefs.Save();
        }

        [MenuItem("Otetsudai/時刻/あさ（7時）")] static void Morning() => SetHour(7f);
        [MenuItem("Otetsudai/時刻/ひる（12時）")] static void Noon() => SetHour(12f);
        [MenuItem("Otetsudai/時刻/ゆうがた（17時半）")] static void Evening() => SetHour(17.5f);
        [MenuItem("Otetsudai/時刻/よる（21時）")] static void Night() => SetHour(21f);
        [MenuItem("Otetsudai/時刻/ほんとうの時刻にもどす")] static void Real() => SetHour(-1f);

        static void InGame(System.Func<VillageGame, string> run)
        {
            var game = Application.isPlaying ? Object.FindAnyObjectByType<VillageGame>() : null;
            string message = game != null ? run(game) : null;
            if (message == null)
            {
                EditorUtility.DisplayDialog("Otetsudai", "▶（再生）して島が始まってから、けいじばん や かばん を閉じた状態で選んでください。", "OK");
                return;
            }
            Debug.Log(message + "（セーブにも残ります。戻すときは「セーブを消す」）");
        }

        [MenuItem("Otetsudai/確認用/つぎの日にする（おねがいが新しくなる）")] static void NextDay() => InGame(g => g.DebugNextDay());
        [MenuItem("Otetsudai/確認用/かぐと こものを ぜんぶもらう")] static void GiveGoods() => InGame(g => g.DebugGiveGoods());
        [MenuItem("Otetsudai/確認用/あと1回で「すてき」が出るようにする")] static void AlmostTier() => InGame(g => g.DebugAlmostNextTier());
        [MenuItem("Otetsudai/確認用/この島の仲間を全員呼ぶ")] static void InviteAll() => InGame(g => g.DebugInviteAll());

        [MenuItem("Otetsudai/セーブを消す（はじめから）")]
        static void ResetSave()
        {
            SaveStore.Delete();
            PlayerPrefs.DeleteKey(DayCycle.DebugDayKey);
            PlayerPrefs.Save();
            Debug.Log("セーブを消しました: " + SaveStore.Path);
        }
    }
}
