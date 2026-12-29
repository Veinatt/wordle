<div align="center">

<img src="media/logo.svg" width="440" alt="Вордли">

### Ein russisches Wortspiel, in dem dich deine Freunde mit Dinosauriern bewerfen

Bis zu vier Leute suchen um die Wette dasselbe Wort, fangen fliegende Karten und machen sich gegenseitig das Leben schwer.<br>
Nach der Runde spielt ein Tyrannosaurus mit Sonnenbrille vor, wie es gelaufen ist.

[English](../README.md) · [Русский](README.ru.md) · [Español](README.es.md) · **Deutsch** · [中文](README.zh.md)

<a href="https://wordle-server-bay.vercel.app/"><img src="media/play-de.svg" height="52" alt="Im Browser spielen"></a>

<img src="media/hero.webp" width="860" alt="Ein Wettrennen zu dritt: ein Versuch, zwei fliegende Karten, ein Streich für einen Gegner, das richtige Wort und danach der Trickfilm">

<img src="media/badges/js.svg" alt="JavaScript ohne Framework"> <img src="media/badges/nobuild.svg" alt="Ohne Build"> <img src="media/badges/webgl.svg" alt="WebGL2-Engine"> <img src="media/badges/node.svg" alt="Node.js"> <img src="media/badges/socket.svg" alt="Socket.IO 4"> <img src="media/badges/licence.svg" alt="MIT-Lizenz">

</div>

> Oberfläche und Wörter sind russisch. Die Regeln kennst du: sechs Versuche, Grün heißt richtige Stelle, Gelb heißt, der Buchstabe kommt an einer anderen Stelle vor.

## Spielarten

| Modus | Spieler | So läuft es |
| --- | --- | --- |
| **Wettrennen** (online) | 2–4 | Ein Wort für alle, fünf Runden. Wer den Raum eröffnet, legt fest, was zählt: die wenigsten Versuche oder die schnellste Lösung. Zählt das Tempo, endet die Runde mit der ersten richtigen Lösung; sonst bleibt den anderen eine Minute, sobald jemand fertig ist |
| **Abwechselnd** (online) | 2 | Eine Person gibt ein Wort vor, die andere rät, dann wird getauscht |
| **Gegen den Bot** | 1 | Wort um Wort, mit Siegesserie. Jeder dritte Sieg in Folge bringt einen Tipp |
| **An einem Gerät** | 2 | Wort eintippen, Handy weitergeben |

Die Wörter haben 4 bis 7 Buchstaben, auf Wunsch jede Runde eine zufällige Länge. Ein Raum ist mit einem Tipp offen: Link schicken, die anderen geben einen Namen ein und sind drin. Ohne Anmeldung.

<table>
<tr>
<td><img src="media/room.webp" width="600" alt="Der Raum vor dem Spiel: Code, Mitspieler und drei Einstellungen"></td>
<td><img src="media/phone.webp" width="230" alt="Ein Wettrennen zu viert auf dem Handy"></td>
</tr>
</table>

## Karten

Ihretwegen wird am meisten geschrien. Neue Buchstaben laden dich auf: ein gelber bringt einen halben Punkt, ein grüner einen ganzen. Bei drei Punkten fliegen zwei Karten übers Brett, fangen kannst du nur eine. Entweder hilft sie dir, oder sie verdirbt jemand anderem die Runde.

<table>
<tr>
<td><img src="media/cards/catch.webp" width="210" alt="Zwei legendäre Karten fliegen, nur eine lässt sich fangen"></td>
<td><img src="media/cards/cat.webp" width="210" alt="Die Katze tippt ein paar Buchstaben und schläft auf der Tastatur ein"></td>
<td><img src="media/cards/crab.webp" width="210" alt="Wegen der Krabbe muss man rückwärts tippen"></td>
<td><img src="media/cards/gift.webp" width="210" alt="Das Geschenk: ein fremdes Wort in deiner Reihe"></td>
</tr>
</table>

Je stärker die Karte, desto seltener fliegt sie:

| | Helfen dir | Gehen an deine Freunde |
| --- | --- | --- |
| **Gewöhnlich**<br>70 % | 🛡️ Schild · 🧹 Besen · 📞 Anruf · 🧤 Diebstahl · 🎲 Wird schon | 🌊 Überschwemmung · 📢 Werbung · ↔️ Spiegel · 🙃 Kopfstand · 🎈 Schwerelos · 👽 Bilder statt Buchstaben · 🛸 Ufo · 🦖 Rex hat Hunger · 🦶 Trampeln · 📺 Bildstörung · 🌋 Erdbeben · 💾 „Update“ |
| **Selten**<br>25 % | ↩️ Bumerang · 🔑 Buchstabe · 🔍 Röntgen · 🎭 Sündenbock | 🥴 Betrunkene Tastatur · 🏃 Enter auf der Flucht · 🔦 Licht aus · 🧊 Eis · 🐜 Winzig · 🤯 Gedächtnisverlust · 🦀 Krabbe |
| **Legendär**<br>5 % | 🥅 Sieb · ⏪ Zurückspulen · 🤝 Brettertausch | 🐈 Katze · 🕳️ Schwarzes Loch · 🎁 Geschenk |

Die Lieblinge:

- 🎭 **Sündenbock.** Dein nächster Streich gegen einen einzelnen Spieler oder dein nächster Diebstahl kommt unter fremdem Namen an. Am Ende der Runde fliegt alles auf.
- 🎁 **Geschenk.** Das Wort, das du getippt hast, zählt als Versuch deines Gegners. Das kostet ihn eine Reihe und hilft ihm fast nie.
- 🎲 **Wird schon.** Entweder geht ein Buchstabe auf, oder alle bekommen einen Streich ab, du auch.
- 🤝 **Brettertausch.** Du bekommst die Versuche eines Gegners und gibst ihm deine.
- 🐈 **Katze.** Besucht alle Gegner auf einmal, tippt ein paar Buchstaben und schläft auf den Tasten ein. Dreimal antippen, dann geht sie.

Karten lügen nie: Buchstaben und Farben auf dem Brett stimmen immer, sie sind nur schwerer zu erkennen. Einen Raum ohne Karten gibt es auch.

## Die Trickfilme

Nach jeder Runde läuft ein Trickfilm: 14 für den Sieg, 10 für die Niederlage. Auch die Buchstaben des gesuchten Wortes spielen mit. Zuerst kommen die, die du noch nicht kennst, darum läuft nie zweimal hintereinander derselbe.

<table>
<tr>
<td><img src="media/films/neon.webp" width="210" alt="Neon-Drift"></td>
<td><img src="media/films/heist.webp" width="210" alt="Der Bankraub"></td>
<td><img src="media/films/kaiju.webp" width="210" alt="Rexzilla"></td>
<td><img src="media/films/rocket.webp" width="210" alt="Zum Mond"></td>
</tr>
<tr>
<td><img src="media/films/dance.webp" width="210" alt="Rockkonzert"></td>
<td><img src="media/films/football.webp" width="210" alt="Elfmeter"></td>
<td><img src="media/films/titanic.webp" width="210" alt="Titanic"></td>
<td><img src="media/films/sixseven.webp" width="210" alt="Six seven"></td>
</tr>
</table>

Dahinter steckt kein einziges fertiges Modell, keine Textur, kein Video und keine Tondatei. Alles wird im Browser berechnet, mehr dazu [bei der Engine](#die-3d-engine).

## „Жесть“: der harte Modus

Für alle, denen der Bot zu höflich ist. Jeder Tastendruck explodiert, der Bildschirm bekommt Risse, und alle paar Sekunden passiert eine von 28 Katastrophen: Eine Untertasse klaut die Tastatur, die Tasten frieren ein, ein schwarzes Loch verschluckt das Brett. Nur die Farben lügen nie.

<table>
<tr>
<td><img src="media/hard/ufo.webp" width="210" alt="Eine Untertasse klaut die Tasten"></td>
<td><img src="media/hard/ice.webp" width="210" alt="Die Tasten sind eingefroren"></td>
<td><img src="media/hard/bomb.webp" width="210" alt="Eine Bombe auf dem Brett"></td>
<td><img src="media/hard/hole.webp" width="210" alt="Ein schwarzes Loch verschluckt das Brett"></td>
</tr>
</table>

## Technik

| Teil | Womit gebaut |
| --- | --- |
| Client | HTML, CSS und reines JavaScript. Kein Framework, kein Bundler, keine npm-Pakete: Der Browser lädt die Dateien, wie sie sind |
| Online-Spiel | Socket.IO 4, der Server läuft mit Node.js und Express 4 |
| Regeln | Getrennt vom Netzwerkcode: `server/game-rules.js` und `server/cards.js`, geprüft mit `node --test` |
| 3D | Eigene WebGL2-Engine in `fun/film/`, komprimiert rund 170 KB |
| Ton | Web Audio: Alle Geräusche und Melodien werden synthetisch erzeugt |
| Wörterbuch | Python 3 mit pymorphy3 und dem Häufigkeitswörterbuch des modernen Russisch: 19 509 Wörter werden angenommen, 3175 davon können die Lösung sein |
| Hosting | Statische Dateien bei Vercel, der Server bei Railway |

```mermaid
flowchart LR
    subgraph Browser
        app["app.js<br>Spiel und Ansichten"] --> fun["fun/<br>Karten, Trickfilme, Katastrophen, Töne"]
        fun --> film["fun/film/<br>WebGL2-Engine"]
        film --> workers["Worker<br>formen die Modelle"]
    end
    subgraph Server["Server (Node.js)"]
        sock["server.js<br>Räume und Ereignisse"] --> rules["game-rules.js, cards.js<br>reine Regeln"]
        sock --> disk[("data/rooms.json<br>übersteht einen Neustart")]
    end
    app <-- "Socket.IO" --> sock
    dict["clean_dist.py"] --> words["Wortlisten"]
    words --> app
    words --> sock
```

Im Wettrennen bekommt dein Browser nur die Farben der gegnerischen Felder, nie die Buchstaben; einzige Ausnahme ist die Karte „Brettertausch“. Das gesuchte Wort kommt erst, wenn die Runde vorbei ist.

### Die 3D-Engine

- Modelle werden als vorzeichenbehaftete Distanzfelder (SDF) beschrieben und in Web Workern per „Surface Nets“ in Netze verwandelt, damit das Spiel nicht stockt.
- Buchstaben werden aus ihrem Umriss mit einer exakten Distanztransformation aufgeblasen.
- Schattenkarten, ebene Spiegelungen, Umgebungsverdeckung, Tiefenschärfe, Bloom und Bewegungsunschärfe.
- Drei Qualitätsstufen: Ein schwaches Gerät wechselt von selbst auf eine niedrigere. Fehlt WebGL2, läuft stattdessen eine kurze flache Animation.

### Für alle spielbar

- Alles geht mit der Tastatur, und russische Buchstaben lassen sich mit jeder eingestellten Belegung tippen.
- Ist „Bewegung reduzieren“ eingeschaltet, stehen die Karten still, Trickfilme sind aus, und die meisten gegnerischen Karten verstecken nur die Farben.
- Der Bildschirm blitzt nie öfter als zweimal pro Sekunde.

## Auf dem eigenen Rechner starten

Du brauchst Node.js 18 oder neuer.

```bash
git clone https://github.com/Veinatt/wordle.git
cd wordle/server
npm install
npm start            # der Spielserver, http://localhost:3000
```

Damit Räume deinen Server benutzen, trage in `config.js` die Adresse `SERVER_URL: "http://localhost:3000"` ein. Öffne dann ein zweites Terminal und liefere den Hauptordner mit einem beliebigen statischen Server aus:

```bash
cd wordle
npx serve .          # das Spiel selbst; öffne die angezeigte Adresse
```

Die Modi ohne Netz brauchen keinen Server.

### Einstellungen des Servers

| Variable | Standard | Wofür |
| --- | --- | --- |
| `PORT` | `3000` | Port |
| `FRONTEND_URL` | beliebig | Die einzige Seite, die sich verbinden darf. Im Betrieb unbedingt setzen |
| `ROOMS_FILE` | `server/data/rooms.json` | Wo Räume zwischen Neustarts gespeichert werden |
| `DISCONNECT_GRACE_MS` | `25000` | Wie lange der Platz reserviert bleibt, wenn die Verbindung abbricht |
| `RACE_FINISH_LIMIT_MS` | `60000` | Wie viel Zeit den anderen bleibt, sobald jemand fertig ist |

### Ins Netz stellen

1. Bringe `server/` bei einem beliebigen Node.js-Hoster unter und trage in `FRONTEND_URL` die Adresse der Seite ein.
2. Trage die Adresse des Servers als `SERVER_URL` in `config.js` ein und veröffentliche den Hauptordner als statische Seite.
3. Ändern sich beide Teile, aktualisiere zuerst den Server: Schon geöffnete Seiten laufen damit weiter.

### Tests und Wörterbuch

```bash
npm --prefix server test       # die Regeln für Räume, Wettrennen und Karten
python clean_dist.py           # Wortlisten neu bauen; vorher: pip install pymorphy3
```

## Was liegt wo

```
index.html, app.js      das Spiel: Ansichten, Brett, Tastatur, Netz
settings.js             Einstellungen des Raums
design.css              Aussehen und Aufbau
fun/                    Karten, Trickfilme, Katastrophen, Töne
  film/                 die 3D-Engine und die Szenen
server/                 Räume, Regeln, Tests
clean_dist.py           baut das Wörterbuch
CHANGELOG.md            was sich geändert hat (russisch)
```

## Lizenz

Der Code steht unter der [MIT-Lizenz](../LICENSE): Spiel damit, ändere ihn, bau dein eigenes Spiel daraus, auch ein kommerzielles. Es gibt eine Bedingung: Jede Kopie behält den Lizenztext und die Zeile mit den Autoren.

> Copyright (c) 2026 [Veinatt](https://github.com/Veinatt) and [ArthurKrantsevich](https://github.com/ArthurKrantsevich)

Die MIT-Lizenz gilt nur für unseren Code. Die Wortlisten stammen aus dem Wörterbuch [OpenCorpora](https://opencorpora.org) und bleiben unter [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/deed.de); die Lösungswörter wurden mit dem Häufigkeitswörterbuch des modernen Russisch von O. N. Ljaschewskaja und S. A. Scharow ausgewählt. Die Schrift Rubik, der Socket.IO-Client und einige Symbole haben eigene Lizenzen: [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md).

Wenn du daraus ein eigenes Spiel machst, schreib bitte „Basiert auf ‚Вордли‘ von Veinatt und ArthurKrantsevich“ mit einem Link zu diesem Repository auf die Seite. Das ist eine Bitte, keine Bedingung.

„Вордли“ ist ein unabhängiges Projekt und steht in keiner Verbindung zur The New York Times Company, der die Marke Wordle gehört.
