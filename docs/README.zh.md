<div align="center">

<img src="media/logo.svg" width="440" alt="Вордли">

### 一款俄语猜词游戏，朋友会朝你扔恐龙

最多四个人同时猜一个词，抢接飞来的卡牌，互相捣乱。<br>
一局结束后，戴墨镜的霸王龙会把刚才的经过演给你看。

[English](../README.md) · [Русский](README.ru.md) · [Español](README.es.md) · [Deutsch](README.de.md) · **中文**

<a href="https://wordle-server-bay.vercel.app/"><img src="media/play-en.svg" height="52" alt="在浏览器中开始游戏"></a>

<img src="media/hero.webp" width="860" alt="三人竞速：猜一个词，两张飞来的卡牌，向对手使坏，猜中答案，最后播放动画">

<img src="media/badges/js.svg" alt="原生 JavaScript"> <img src="media/badges/nobuild.svg" alt="无需构建"> <img src="media/badges/webgl.svg" alt="WebGL2 引擎"> <img src="media/badges/node.svg" alt="Node.js"> <img src="media/badges/socket.svg" alt="Socket.IO 4"> <img src="media/badges/licence.svg" alt="MIT 许可证">

</div>

> 界面和单词都是俄语。规则你一定熟悉：六次机会，绿色表示字母位置正确，黄色表示字母在词中，但位置不对。

## 游戏模式

| 模式 | 人数 | 玩法 |
| --- | --- | --- |
| **竞速**（联网） | 2–4 | 所有人猜同一个词，共五局。由房主决定怎样算赢：用的次数最少，或者猜得最快。比速度时，有人猜中本局就结束；比次数时，有人先完成后，其他人还剩一分钟 |
| **轮流出题**（联网） | 2 | 一人出词，一人来猜，然后互换 |
| **对战机器人** | 1 | 一个词接一个词，累计连胜。每连胜三次得到一次提示 |
| **同一台设备** | 2 | 输入一个词，把手机递给对方 |

单词有 4 到 7 个字母，也可以每局随机长度。点一下就能建好房间：把链接发给朋友，他们填个名字就能进来，不用注册。

<table>
<tr>
<td><img src="media/room.webp" width="600" alt="开局前的房间：房间码、玩家和三项设置"></td>
<td><img src="media/phone.webp" width="230" alt="手机上的四人竞速"></td>
</tr>
</table>

## 卡牌

大家大呼小叫，多半就是因为这些卡牌。猜出新字母就能充能：黄色半格，绿色一格。攒满三格，棋盘上空会飞出两张卡，只能接住其中一张。卡牌要么帮你自己，要么去搅乱别人的这一局。

<table>
<tr>
<td><img src="media/cards/catch.webp" width="210" alt="两张传说卡在飞，只能接住一张"></td>
<td><img src="media/cards/cat.webp" width="210" alt="猫踩出几个字母，然后在键盘上睡着了"></td>
<td><img src="media/cards/crab.webp" width="210" alt="螃蟹让你倒着打字"></td>
<td><img src="media/cards/gift.webp" width="210" alt="礼物：你的棋盘上多出一行别人的词"></td>
</tr>
</table>

卡牌越强，出现得越少：

| | 帮助自己 | 扔给朋友 |
| --- | --- | --- |
| **普通**<br>70% | 🛡️ 护盾 · 🧹 扫帚 · 📞 打电话 · 🧤 偷牌 · 🎲 碰运气 | 🌊 洪水 · 📢 广告 · ↔️ 镜像 · 🙃 天翻地覆 · 🎈 失重 · 👽 字母变图画 · 🛸 飞碟 · 🦖 雷克斯的午餐 · 🦶 踩踏 · 📺 雪花屏 · 🌋 地震 · 💾 “更新” |
| **稀有**<br>25% | ↩️ 回旋镖 · 🔑 字母 · 🔍 X 光 · 🎭 栽赃 | 🥴 喝醉的键盘 · 🏃 逃跑的回车键 · 🔦 停电 · 🧊 冰冻 · 🐜 缩小 · 🤯 失忆 · 🦀 螃蟹 |
| **传说**<br>5% | 🥅 筛子 · ⏪ 倒带 · 🤝 交换棋盘 | 🐈 猫 · 🕳️ 黑洞 · 🎁 礼物 |

我们最喜欢的几张：

- 🎭 **栽赃。** 你下一次针对单个玩家的捣乱或偷牌会以别人的名义飞出去，真相到本局结束时才揭晓。
- 🎁 **礼物。** 你输入的词会算作对手的一次猜测。对方白白少一次机会，而这个词几乎帮不上什么忙。
- 🎲 **碰运气。** 要么翻开一个字母，要么所有人一起遭殃，包括你自己。
- 🤝 **交换棋盘。** 拿走对手已经猜过的词，把自己的换给对方。
- 🐈 **猫。** 同时光顾所有对手，踩出几个字母，然后趴在键盘上睡觉。点三下才能把它赶走。

卡牌从不骗人：棋盘上的字母和颜色始终是真的，只是更难看清。也可以创建没有卡牌的房间。

## 动画

每局结束都会播放一段动画：胜利的有 14 段，失败的有 10 段，谜底的字母也会登场。没看过的会先播放，所以不会连续两次看到同一段。

<table>
<tr>
<td><img src="media/films/neon.webp" width="210" alt="霓虹漂移"></td>
<td><img src="media/films/heist.webp" width="210" alt="大劫案"></td>
<td><img src="media/films/kaiju.webp" width="210" alt="雷克斯拉"></td>
<td><img src="media/films/rocket.webp" width="210" alt="飞向月球"></td>
</tr>
<tr>
<td><img src="media/films/dance.webp" width="210" alt="摇滚演唱会"></td>
<td><img src="media/films/football.webp" width="210" alt="点球"></td>
<td><img src="media/films/titanic.webp" width="210" alt="泰坦尼克号"></td>
<td><img src="media/films/sixseven.webp" width="210" alt="Six seven"></td>
</tr>
</table>

这些动画没有用到任何现成的模型、贴图、视频或音频文件，一切都在浏览器里实时计算，详见 [3D 引擎](#3d-引擎)。

## “Жесть”：困难模式

献给觉得机器人太客气的人。每次按键都会爆炸，屏幕会开裂，每隔几秒就会发生 28 种灾难中的一种：飞碟偷走键盘，按键结冰，黑洞吞掉棋盘。不过颜色永远不会骗你。

<table>
<tr>
<td><img src="media/hard/ufo.webp" width="210" alt="飞碟偷走按键"></td>
<td><img src="media/hard/ice.webp" width="210" alt="按键结冰了"></td>
<td><img src="media/hard/bomb.webp" width="210" alt="棋盘上的炸弹"></td>
<td><img src="media/hard/hole.webp" width="210" alt="黑洞吞掉棋盘"></td>
</tr>
</table>

## 技术栈

| 部分 | 实现 |
| --- | --- |
| 客户端 | HTML、CSS 和原生 JavaScript。没有框架，没有打包工具，没有 npm 依赖，浏览器直接加载源文件 |
| 联网对战 | Socket.IO 4，服务器使用 Node.js 和 Express 4 |
| 规则 | `server/game-rules.js` 和 `server/cards.js`，与网络代码分开，用 `node --test` 测试 |
| 3D | `fun/film/` 中自研的 WebGL2 引擎，压缩后约 170 KB |
| 声音 | Web Audio，所有音效和旋律都由代码合成 |
| 词典 | Python 3、pymorphy3 和现代俄语频率词典：可接受 19,509 个词，其中 3,175 个可能成为谜底 |
| 部署 | 静态文件在 Vercel，服务器在 Railway |

```mermaid
flowchart LR
    subgraph Browser["浏览器"]
        app["app.js<br>游戏与界面"] --> fun["fun/<br>卡牌、动画、灾难、声音"]
        fun --> film["fun/film/<br>WebGL2 引擎"]
        film --> workers["Worker<br>生成模型"]
    end
    subgraph Server["服务器（Node.js）"]
        sock["server.js<br>房间与事件"] --> rules["game-rules.js, cards.js<br>纯规则"]
        sock --> disk[("data/rooms.json<br>重启后仍保留")]
    end
    app <-- "Socket.IO" --> sock
    dict["clean_dist.py"] --> words["单词表"]
    words --> app
    words --> sock
```

在竞速模式中，浏览器只会收到对手格子的颜色，不会收到字母；唯一的例外是“交换棋盘”这张卡。谜底要等本局结束才会发来。

### 3D 引擎

- 模型用有向距离场描述，在 Web Worker 中通过 Surface Nets 转成网格，游戏不会卡顿。
- 字母由字形轮廓经过精确的距离变换“充气”而成。
- 阴影贴图、平面反射、环境光遮蔽、景深、泛光和运动模糊。
- 三档画质：性能较弱的设备会自动降档。如果没有 WebGL2，会改放一小段平面动画。

### 人人都能玩

- 只用键盘就能玩，无论当前是哪种键盘布局，都能打出俄语字母。
- 如果系统开启了“减弱动态效果”，卡牌不会乱飞，动画会关闭，多数捣乱卡只会隐藏颜色。
- 屏幕每秒闪烁不超过两次。

## 在自己的电脑上运行

需要 Node.js 18 或更高版本。

```bash
git clone https://github.com/Veinatt/wordle.git
cd wordle/server
npm install
npm start            # 游戏服务器，http://localhost:3000
```

要让联网房间使用你自己的服务器，请在 `config.js` 中写上 `SERVER_URL: "http://localhost:3000"`。然后再开一个终端，用任意静态服务器托管根目录：

```bash
cd wordle
npx serve .          # 游戏本体；打开它显示的地址
```

不联网的模式不需要服务器。

### 服务器设置

| 变量 | 默认值 | 作用 |
| --- | --- | --- |
| `PORT` | `3000` | 端口 |
| `FRONTEND_URL` | 不限 | 唯一允许连接的网站。正式上线时请务必设置 |
| `ROOMS_FILE` | `server/data/rooms.json` | 房间数据的保存位置，服务器重启后从这里恢复 |
| `DISCONNECT_GRACE_MS` | `25000` | 玩家掉线后座位保留多久（毫秒） |
| `RACE_FINISH_LIMIT_MS` | `60000` | 第一个人完成后，其他人还剩多少时间（毫秒） |

### 部署上线

1. 把 `server/` 部署到任意支持 Node.js 的平台，并把 `FRONTEND_URL` 设为网站地址。
2. 在 `config.js` 的 `SERVER_URL` 中填写服务器地址，再把根目录发布为静态网站。
3. 如果两部分都有改动，请先更新服务器：已经打开的旧版页面仍能与新版服务器正常配合。

### 测试与词典

```bash
npm --prefix server test       # 房间、竞速和卡牌的规则
python clean_dist.py           # 重新生成单词表，需要先 pip install pymorphy3
```

## 目录结构

```
index.html, app.js      游戏：界面、棋盘、键盘、联网
settings.js             房间设置
design.css              外观与布局
fun/                    卡牌、动画、灾难、声音
  film/                 3D 引擎与场景
server/                 房间、规则、测试
clean_dist.py           生成词典
CHANGELOG.md            更新记录（俄语）
```

## 许可证

代码以 [MIT 许可证](../LICENSE)开放：可以随便玩、随便改，也可以用它做自己的游戏，商用也行。只有一个条件：每份副本都要保留许可证全文和作者署名行。

> Copyright (c) 2026 [Veinatt](https://github.com/Veinatt) and [ArthurKrantsevich](https://github.com/ArthurKrantsevich)

MIT 只适用于我们写的代码。单词表取自 [OpenCorpora](https://opencorpora.org) 词典，仍使用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.zh-hans) 许可证；谜底参考 O. N. Lyashevskaya 和 S. A. Sharov 的《现代俄语频率词典》挑选。Rubik 字体、Socket.IO 客户端和部分图标各有自己的许可证，见 [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md)。

如果你在此基础上做了自己的游戏，请在页面上写明“基于 Veinatt 和 ArthurKrantsevich 的《Вордли》”，并附上本仓库的链接。这是请求，不是许可条件。

《Вордли》是独立项目，与拥有 Wordle 商标的 The New York Times Company 没有任何关联。
