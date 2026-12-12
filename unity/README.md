# おてつだいモンスター v3（Unity）

箱庭の「むら」で、仲間のおねがい（サステナ・お手伝い・やさしさ）を聞くゲームの本体。設計は `docs/design-v3.md`。

## 開き方

1. Unity Hub をインストールし、**Unity 6（6000.x LTS）** を入れる（iOS／Android に入れるなら、それぞれの Build Support も）。
2. Unity Hub →「追加」→「ディスクから追加」→ この `unity` フォルダを選ぶ。
   - バージョンを聞かれたら Unity 6 LTS を選ぶ。テンプレートは不要（パッケージと設定は初回に自動で作られる）。
   - もし追加できない場合は、Unity 6 の「3D（Built-In Render Pipeline）」で新しいプロジェクトを作り、この `Assets` フォルダの中身をコピーする。
3. 初回は、空のシーン `Assets/Scenes/Village.unity` が自動で作られ、ビルドに登録される（メニュー「Otetsudai → むらのシーンを作る」でも作れる）。
4. ▶（再生）を押すと、むら・分身・仲間・画面がすべて自動で作られる。シーンに物を置く必要はない。

初回の `.meta` ファイル（Unity が作る）はコミットしてよい。

### ボタンが押せない・クリックしても歩かないとき

入力のパッケージ「Input System」が入っていない（Unity 6 は新しい入力方式が標準）。
Window → Package Manager →「Unity Registry」→「Input System」を Install。「新しい入力を有効にして再起動しますか？」と聞かれたら Yes（Unity が再起動する）。

### 初回に「Safe Mode」になり、`Text`・`Image`・`Button` が見つからないエラーが出たら

画面の部品のパッケージ「Unity UI」（com.unity.ugui）が入っていない。
Window → Package Manager → 左上の「Unity Registry」→「Unity UI」を選んで Install。入ると自動でコンパイルし直され、Safe Mode が終わる。

テスト（`CoreTests.cs`）を Unity の Test Runner で動かすときは、同じ手順で「Test Framework」も入れる。入っていなければテストは読み込まれないだけで、ゲームは動く。

## 操作（分身）

横持ち前提。Game ビューは「1920 × 1080」などの横長で確かめる。

| 操作 | 動き |
| :- | :- |
| ちょんと さわる | そこへ歩く（黄色い丸が出る） |
| 仲間を さわる | ぴょんと跳んで、分身がそばまで歩いて話しかける（頭に「！」がある仲間は、おねがいを持っている） |
| 話して「いっしょに あるこう」 | その仲間が1分間、分身についてくる |
| 押したまま 指をずらす | その方向へ歩きつづける（指の下にスティックが出る） |
| けいじばん（右上 または ひろばの板） | きょうのおねがい5つ。触ると、その仲間のところへ歩いていく |

おねがいの流れ：話す →「やってみる！」（選択肢があれば選ぶ）→ 現実でやる → ぎゅっと押しつづけてスタンプ → ありがとう。

## エディタのメニュー「Otetsudai」

- 時刻：あさ／ひる／ゆうがた／よる に固定して見え方を確かめる（「ほんとうの時刻にもどす」で解除）。
- 確認用 → 場所ごとに1体ずつ呼ぶ／仲間を全員呼ぶ（再生中に使う。セーブに残る）。
- セーブを消す（はじめから）。

## フォルダ

| 場所 | 中身 |
| :- | :- |
| `Assets/Game/Core` | ゲームのルール（純粋な C#。UnityEngine に依存しない）。おねがい5つの選び方・記録・引っ越し・いきかわり・時間帯・仲間の予定 |
| `Assets/Game/Village` | むらの見せ方（3D・分身の操作・カメラ・朝昼夕夜・画面） |
| `Assets/Game/Editor` | エディタのメニュー |
| `Assets/Game/Tests/EditMode` | Core のテスト（Unity の Test Runner でも、`dotnet test tools/core-tests` でも動く） |
| `Assets/Resources/content.json` | 行動とキャラのデータ（シートから書き出したもの。直接編集しない） |
| `Assets/Resources/Shaders/CurvedToon.shader` | やわらかい陰影＋奥の地面が丸く下がって見える曲げ |

## シート（正本）を更新したら

```bash
python3 scripts/import_actions.py
```

```bash
npm run export:unity
```

1つ目でシート → `src/core/data/sheet.generated.ts`、2つ目で extras（カード文言・キャラ名など）と合わせて `unity/Assets/Resources/content.json` を作る。

## テスト

```bash
dotnet test tools/core-tests
```

Unity の C#（9.0）に合わせてあるので、新しい書き方が入るとここで気づける。

## 仮のもの（あとで差し替える）

- 絵：むら・仲間・分身はプリミティブの組み合わせ。glTF／FBX のモデルに差し替える。
- 文字：端末の日本語フォントを使っている。正式版ではライセンスの合う丸ゴシックを同梱する。絵文字は表示できないので使っていない。
- 音：その場で作る短い音。読み上げ（TTS）は未対応。
- 保護者の画面（承認・やくそく・時間・設定）はまだない。
