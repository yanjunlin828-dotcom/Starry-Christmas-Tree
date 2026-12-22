<h1 align="center">🎄 Starry Christmas Tree</h1>

<p align="center">
  <strong>一棵可以挂满回忆的圣诞树</strong><br>
  把喜欢的照片挂上树，再一下一下，点出一首《铃儿响叮当》。<br>
  <em>An interactive Christmas tree with your photos, plush ornaments and playable bells.</em>
</p>

<p align="center">
  <a href="https://yanjunlin828-dotcom.github.io/Starry-Christmas-Tree/"><strong>🎄 在线体验 · Live Demo</strong></a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#挂上照片">挂上照片</a> ·
  <a href="#构建与部署">构建与部署</a> ·
  <a href="#english">English</a>
</p>

<p align="center">
  <a href="https://yanjunlin828-dotcom.github.io/Starry-Christmas-Tree/"><img src="assets/demo.gif" width="600" alt="转动手绘粒子圣诞树，点开星星相册，看一张小狐狸明信片，再回到树下放一朵爱心烟花"></a>
</p>

手指轻轻一拨，藏在树枝间的四只毛绒玩偶会依次转到眼前。点亮一张相纸，看完再挂回去。等它绕到树背后，下一张回忆就会悄悄挂上来。

想试试铃声？在树旁轻点 **3 下，停一拍，再点 3 下，停一拍，最后点 5 下**。你来掌握节奏，小树会记住下一个音。

## 快速开始

准备好 Node.js 22 或更高版本和 npm，打开终端运行以下命令。

```sh
git clone https://github.com/yanjunlin828-dotcom/Starry-Christmas-Tree.git
cd Starry-Christmas-Tree
npm ci
npm run dev
```

也可以[下载源码 ZIP](https://github.com/yanjunlin828-dotcom/Starry-Christmas-Tree/archive/refs/heads/main.zip)，解压后在有 `package.json` 的目录中运行最后两条命令。

打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)，端口以终端输出为准。修改源码后刷新页面即可，按 `Ctrl+C` 停止服务。

## 挂上照片

1. 点树顶的星星，选择右上角的「添加照片」。也可以直接把 JPG 或 PNG 拖进网页。
2. 第一次添加照片时，12 张手绘冬日明信片会自动收起。相册最多容纳 **36 张**，树上一次最多挂 **8 张**，其余照片等着轮换。
3. 打开一张自己的照片，选择「删除照片」并确认。误删时可以立即点「撤销」。删掉最后一张后，明信片就会回来。

> **分享链接不会分享你的照片。** 网页在本地生成长边不超过 1440 像素的 JPEG 副本，保存在当前浏览器的 IndexedDB 中。使用同一浏览器配置访问同一站点的人可能看到这些副本。清除站点数据会清空相册，请保留原图。浏览器无法持久保存时，页面会提醒你。

## 和小树玩一会儿

| 想做什么 | 触控或鼠标 | 键盘 |
| --- | --- | --- |
| 找找四只玩偶 | 左右拖动小树，点一下玩偶 | `←` `→` 转动 |
| 打开相册 | 轻点树顶星星，长按可随机抽一张 | `Enter` 打开 |
| 添加照片 | 点树干，或将照片拖进页面 | `O` |
| 翻看照片 | 点开相纸，左右滑动，再点一下放回 | `←` `→` 翻页，`Esc` 返回 |
| 放爱心烟花 | 按住树枝约一秒再松开 | 空格 |
| 弹奏旋律 | 轻点画面，每次一个音，左上角可静音 | 操作小树时也会响铃 |

照片超过 8 张时，只有看过又放回的相纸才会在背面换图，相册里的顺序保持不变。开启系统的「减少动态效果」后，可以手动转动小树。

## 构建与部署

每次推送到 `main` 后，[GitHub Actions](.github/workflows/pages.yml) 会自动测试和构建项目。检查通过后，GitHub Pages 会发布 `dist/` 中的文件。可以在 [Actions 页面](https://github.com/yanjunlin828-dotcom/Starry-Christmas-Tree/actions/workflows/pages.yml) 查看进度。

在自己的仓库部署时，打开 **Settings → Pages**，将 **Source** 设为 **GitHub Actions**，再到 **Actions → Deploy Christmas Tree to Pages** 选择 **Run workflow**，从 `main` 运行一次。

在本地验证构建可以运行以下命令。

```sh
npm test
npm run build
```

测试覆盖相册切换、相纸轮换和点击旋律。把新构建的 `dist/` 目录中的内容发布到静态服务器即可。网页资源使用相对路径，支持子目录部署。新访客会看到冬日明信片，可以在自己的浏览器中添加照片。

## 代码导览

| 文件 | 作用 |
| --- | --- |
| [页面](src/index.html) · [样式](src/styles.css) · [入口](src/main.mjs) | 页面控件、事件分发、照片导入和逐帧绘制 |
| [相册](src/album.mjs) · [明信片](src/postcards.mjs) · [相纸](src/scrapbook.mjs) | 本地读写、示例图和手绘相框 |
| [交互](src/play.mjs) · [轮换](src/rotation.mjs) · [铃声](src/bells.mjs) | 处理手势和动画状态、管理候补照片、逐音播放 |
| [场景](src/stage.mjs) · [树根](src/roots.mjs) · [挂点](src/rig.mjs) | Three.js 空间投影、Canvas 粒子与摆动。修改 `slots` 可调整挂点 |
| [相纸光照](src/ornament.mjs) · [挂件](src/charms.mjs) · [视角](src/views.mjs) | 模拟遮挡和光照，按角度绘制毛绒挂件 |
| [美术资源](assets/) · [构建脚本](scripts/build.mjs) · [测试](tests/) | 标题、图标、挂件图集与预览图，开发服务和自动检查 |

Three.js 的许可见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。该文件仅适用于 Three.js。

## English

[Open the live Christmas tree](https://yanjunlin828-dotcom.github.io/Starry-Christmas-Tree/)

Starry Christmas Tree is a hand-drawn 3D particle Christmas tree built with Three.js, Canvas and the Web Audio API. Drag to spin the tree, tap the star to open the album, or hold a branch and release to set off heart-shaped fireworks. Each tap plays the next note of *Jingle Bells*.

**Run locally.** With Node.js 22+ and npm, follow [the setup commands](#快速开始). Run `npm test` to check the project and `npm run build` to create a static site in `dist/`.

**Your photos stay in your browser.** The tree starts with 12 illustrated winter postcards. Add up to 36 photos, with up to eight hanging at once. When you put a photo back, it can swap for the next one out of sight. Sharing the URL does not share your album.
