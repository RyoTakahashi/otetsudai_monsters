# えほん＋しま（Web版の試作）

3〜6歳向けの「さわれる絵本」と、読んだ本のなかまが集まる3Dの島。いまは「ごはんのたび」と「いきものさがし」の2冊。
ビルドは不要。`file://` では開けないので、かんたんなサーバーで開く。

```bash
npx vite ehon
```

| ファイル | 中身 |
|---|---|
| `books/*.js` | 1冊に1ファイル。絵本の文・絵の配置・さわったときの反応・みてみての順番。**文や流れを直すのはここ** |
| `art.js` | キャラクターや小物の絵（SVG）。手描きの絵ができたら、ここを画像に差し替える |
| `island.js` | 3Dの島。歩く・置く・なかまの動き |
| `app.js` | 全体の流れと保存 |
| `sound.js` | 音と読み上げ |
| `data/goods.json` | 家具・小物20種×4段階の形。Unity版の `GoodsShapes.cs` から書き出したもの |
| `vendor/` | three.js（MIT） |

形のデータの書き出し直し：

```bash
dotnet run --project tools/export-goods > ehon/data/goods.json
```

本を増やすときは、`books/` に1ファイル足し、`app.js` の `BOOKS` に並べ、島の舞台となかまの形を `island.js` に足す。

保存は端末のブラウザの中だけ（localStorage の `ehon-v1`）。
