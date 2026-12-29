<div align="center">

<img src="docs/media/logo.svg" width="440" alt="Вордли">

### A Russian word game where your friends throw dinosaurs at you

Up to four players race for the same word, catch flying cards and spoil each other's day.<br>
When the round is over, a tyrannosaur in sunglasses acts out how it went.

**English** · [Русский](docs/README.ru.md) · [Español](docs/README.es.md) · [Deutsch](docs/README.de.md) · [中文](docs/README.zh.md)

<a href="https://wordle-server-bay.vercel.app/"><img src="docs/media/play-en.svg" height="52" alt="Play in the browser"></a>

<img src="docs/media/hero.webp" width="860" alt="A race for three: a guess, two flying cards, a debuff thrown at a rival, the winning word and the cartoon after it">

<img src="docs/media/badges/js.svg" alt="Vanilla JavaScript"> <img src="docs/media/badges/nobuild.svg" alt="No build step"> <img src="docs/media/badges/webgl.svg" alt="WebGL2 engine"> <img src="docs/media/badges/node.svg" alt="Node.js"> <img src="docs/media/badges/socket.svg" alt="Socket.IO 4"> <img src="docs/media/badges/licence.svg" alt="MIT licence">

</div>

> The interface and the words are in Russian. The rules are the ones you know: six tries, green means the right place, yellow means the letter is somewhere else in the word.

## Ways to play

| Mode | Players | How it works |
| --- | --- | --- |
| **Race** (online) | 2–4 | One word for everybody, five rounds. The host decides what wins a round: the fewest tries or the fastest answer. If speed counts, the round ends with the first correct answer; otherwise, once somebody finishes, the others have a minute left. Empty seats can go to bots with three levels of skill; a friend who joins takes a bot's seat, even in the middle of a match |
| **Take turns** (online) | 2 | One player sets a word, the other guesses it, then they swap |
| **Against the bot** | 1 | Word after word, with a winning streak. Every third win in a row earns a hint |
| **One device** | 2 | Type a word, pass the phone |

Words have 4 to 7 letters, and the length can be random every round. A room is one tap away: send the link, and your friends type a name and join. No accounts.

<table>
<tr>
<td><img src="docs/media/room.webp" width="600" alt="A room before the game: the code, the players and three settings"></td>
<td><img src="docs/media/phone.webp" width="230" alt="A race for four on a phone"></td>
</tr>
</table>

## Cards

Most of the shouting happens because of these. New letters fill your charge meter: half a point for a yellow one, a point for a green one. Winning a race round fills the meter, losing one gives a point. Three points send two cards flying over the board, and you can catch only one of them. A card either helps you or spoils somebody else's round.

<table>
<tr>
<td><img src="docs/media/cards/catch.webp" width="210" alt="Two legendary cards are flying, catch one"></td>
<td><img src="docs/media/cards/cat.webp" width="210" alt="The cat types a few letters and falls asleep on the keyboard"></td>
<td><img src="docs/media/cards/crab.webp" width="210" alt="The crab makes you type backwards"></td>
<td><img src="docs/media/cards/gift.webp" width="210" alt="The gift is somebody else's word in your row"></td>
</tr>
</table>

The stronger the card, the rarer it is:

| | They help you | They go to your friends |
| --- | --- | --- |
| **Common**<br>70% | 🛡️ Shield · 🧹 Broom · 📞 Phone call · 🧤 Theft · 🎲 Fingers crossed | 🌊 Flood · 📢 Adverts · ↔️ Mirror · 🙃 Upside down · 🎈 Zero gravity · 👽 Pictures for letters · 🛸 UFO · 🦖 Rex's lunch · 🦶 Stomp · 📺 Static · 🌋 Earthquake · 💾 “Update” |
| **Rare**<br>25% | ↩️ Boomerang · 🔑 Letter · 🔍 X-ray · 🎭 Frame-up | 🥴 Drunk keyboard · 🏃 Runaway Enter · 🔦 Lights out · 🧊 Ice · 🐜 Tiny · 🤯 Amnesia · 🦀 Crab |
| **Legendary**<br>5% | 🥅 Sieve · ⏪ Rewind · 🤝 Swap boards | 🐈 Cat · 🕳️ Black hole · 🎁 Gift |

A few favourites:

- 🎭 **Frame-up.** Your next theft, or debuff on a single player, arrives under another player's name. The truth comes out when the round is over.
- 🎁 **Gift.** The word you have typed becomes a rival's guess. It costs them a try and hardly ever helps.
- 🎲 **Fingers crossed.** Either a letter opens, or everyone gets a debuff, you included.
- 🤝 **Swap boards.** You take a rival's guesses and hand over your own.
- 🐈 **Cat.** Visits all your rivals at once, types a few letters and falls asleep on the keys. Three taps chase it away.

Cards never lie: letters and colours on the board stay true, they only get harder to see. A room can also be created without cards.

## The cartoons

Every round ends with a cartoon: there are 14 for a win and 10 for a loss. The letters of the secret word star in them too. Cartoons you have not seen yet come first, so nobody watches the same one twice in a row.

<table>
<tr>
<td><img src="docs/media/films/neon.webp" width="210" alt="Neon drift"></td>
<td><img src="docs/media/films/heist.webp" width="210" alt="The heist"></td>
<td><img src="docs/media/films/kaiju.webp" width="210" alt="Rexzilla"></td>
<td><img src="docs/media/films/rocket.webp" width="210" alt="To the Moon"></td>
</tr>
<tr>
<td><img src="docs/media/films/dance.webp" width="210" alt="Rock concert"></td>
<td><img src="docs/media/films/football.webp" width="210" alt="Penalty"></td>
<td><img src="docs/media/films/titanic.webp" width="210" alt="Titanic"></td>
<td><img src="docs/media/films/sixseven.webp" width="210" alt="Six seven"></td>
</tr>
</table>

There is not a single model, texture, video or sound file behind them. Everything is computed in the browser: see [the engine](#the-3d-engine).

## «Жесть»: hard mode

For those who find the bot too polite. Every key press explodes, the screen cracks, and every few seconds one of 28 disasters happens: a flying saucer steals the keyboard, the keys freeze, a black hole swallows the board. The colours never lie, though.

<table>
<tr>
<td><img src="docs/media/hard/ufo.webp" width="210" alt="A saucer steals the keys"></td>
<td><img src="docs/media/hard/ice.webp" width="210" alt="The keys are frozen"></td>
<td><img src="docs/media/hard/bomb.webp" width="210" alt="A bomb on the board"></td>
<td><img src="docs/media/hard/hole.webp" width="210" alt="A black hole swallows the board"></td>
</tr>
</table>

## Stack

| Part | Built with |
| --- | --- |
| Client | HTML, CSS and plain JavaScript. No framework, no bundler, no npm packages: the browser loads the files as they are |
| Online play | Socket.IO 4; the server is Node.js with Express 4 |
| Rules | Separate from the network code: `server/game-rules.js` and `server/cards.js`, covered by `node --test` |
| 3D | Our own WebGL2 engine in `fun/film/`, about 170 KB compressed |
| Sound | Web Audio: every effect and tune is synthesised |
| Dictionary | Python 3 with pymorphy3 and the frequency dictionary of modern Russian: 19,509 accepted words, 3,175 of which can be the answer |
| Hosting | Static files on Vercel, the server on Railway |

```mermaid
flowchart LR
    subgraph Browser
        app["app.js<br>game and screens"] --> fun["fun/<br>cards, cartoons, disasters, sounds"]
        fun --> film["fun/film/<br>WebGL2 engine"]
        film --> workers["workers<br>sculpt the models"]
    end
    subgraph Server["Server (Node.js)"]
        sock["server.js<br>rooms and events"] --> rules["game-rules.js, cards.js<br>pure rules"]
        sock --> disk[("data/rooms.json<br>survives a restart")]
    end
    app <-- "Socket.IO" --> sock
    dict["clean_dist.py"] --> words["word lists"]
    words --> app
    words --> sock
```

In a race your browser gets only the colours of a rival's tiles, never the letters; the one exception is the “Swap boards” card. The secret word arrives when the round is over.

### The 3D engine

- Models are described as signed distance fields and turned into meshes with surface nets in web workers, so the game does not freeze.
- Letters are inflated from their glyphs with an exact distance transform.
- Shadow maps, planar reflections, ambient occlusion, depth of field, bloom and motion blur.
- Three quality levels; a slow device drops to a lower one by itself. If WebGL2 is missing, a short flat animation plays instead.

### Playable by everyone

- Everything works from the keyboard, and you can type Russian letters whatever layout is switched on.
- With “reduce motion” enabled, the cards stand still, the cartoons are off and most debuffs only hide the colours.
- The screen never flashes more than twice a second.

## Run it on your computer

You need Node.js 18 or newer.

```bash
git clone https://github.com/Veinatt/wordle.git
cd wordle/server
npm install
npm start            # the game server, http://localhost:3000
```

For online rooms point the client at your server: in `config.js` set `SERVER_URL: "http://localhost:3000"`. Then open a second terminal and serve the root folder with any static server:

```bash
cd wordle
npx serve .          # the game itself; open the address it prints
```

The bot and the one-device mode work without the game server.

### Server settings

| Variable | Default | What it does |
| --- | --- | --- |
| `PORT` | `3000` | Port |
| `FRONTEND_URL` | any | The only site that may connect. Set it in production |
| `ROOMS_FILE` | `server/data/rooms.json` | Where rooms are saved between restarts |
| `DISCONNECT_GRACE_MS` | `25000` | How long a player who lost the connection keeps the seat |
| `RACE_FINISH_LIMIT_MS` | `60000` | Time left for the others after the first player finishes |

### Put it online

1. Deploy `server/` to any Node.js host and set `FRONTEND_URL` to the address of the site.
2. Put the address of the server into `SERVER_URL` in `config.js` and publish the root folder as a static site.
3. When both parts change, update the server first: an open page of the old version keeps working with it.

### Tests and dictionary

```bash
npm --prefix server test       # the rules of the rooms, races and cards
python clean_dist.py           # rebuild the word lists; needs: pip install pymorphy3
```

## What is where

```
index.html, app.js      the game: screens, board, keyboard, network
settings.js             room settings
styles.css, design.css  look and layout
fun/                    cards, cartoons, disasters, sounds
  film/                 the 3D engine and the scenes
server/                 rooms, rules, tests
clean_dist.py           builds the dictionary
CHANGELOG.md            what has changed (in Russian)
```

## Licence

The code is open under the [MIT licence](LICENSE): play with it, change it, build your own game on it, even a commercial one. There is one condition: every copy keeps the text of the licence and the line with the authors.

> Copyright (c) 2026 [Veinatt](https://github.com/Veinatt) and [ArthurKrantsevich](https://github.com/ArthurKrantsevich)

MIT covers our code only. The word lists are made from the [OpenCorpora](https://opencorpora.org) dictionary and stay under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); the answer words were chosen with the Frequency Dictionary of Modern Russian by O. N. Lyashevskaya and S. A. Sharov. The Rubik font, the Socket.IO client and some of the icons have licences of their own: [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).

If you make a game out of this one, please put “Based on «Вордли» by Veinatt and ArthurKrantsevich” with a link to this repository on its page. This is a request, not a condition.

«Вордли» is an independent project. It is not affiliated with The New York Times Company, which owns the Wordle trademark.
