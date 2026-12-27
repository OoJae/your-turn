# Your Turn

**A how-to video you can click inside.** The film stops, and the computer in it is yours, at exactly that second.

**Try it: https://its-your-turn.pages.dev** (no sign-in, works on a phone, silent until you switch the sound on)

![The film stops. A click on the sail in the film turns the pink photo blue-grey, because it is a real computer now.](docs/your-turn.gif)

## The first minute

1. A teacher rescues a photo from 1973 in [GIMP](https://www.gimp.org), a free photo program. A hair goes, the sea gets straight, the black edges are cut off. The photo is still pink.
2. The teacher stops: "Your turn. Click the big sail. Yes, in the video."
3. You click in the film, and the colours come back. What was a film a second ago is a real computer in the cloud, started for you alone.
4. Click somewhere wrong and the teacher answers that: "You picked something red, so the photo went green." Drag a window. Open a menu. Whatever you break is wiped afterwards.
5. Press OK, then hold one button and watch everything go backwards: your click, and then the teacher's own work, step by step.
6. Now your own photo. The teacher does the same steps on it in the same GIMP, you make the click, and you take it home in its full size.

Stuck, or just want company? Press "Ask a friend" and send the link. Your friend sees your screen live, points with a hand of their own, and clicks for you if you let them. To try it alone, scan the code with your own phone.

![A friend's hand with a blue cuff points at the big sail on the visitor's screen. Above it stands what the friend wrote: This big one here. Below it is a button: Let Ade click.](docs/friend.jpg)

This is a real computer. Ade is one of the hidden visitors that test the page.

## The second lesson

**[Sort a list without wrecking it](https://its-your-turn.pages.dev/list).** Twelve people are coming on Saturday, and Zoe can't eat nuts. The teacher picks the column with the names in [LibreOffice Calc](https://www.libreoffice.org), presses Sort, and the program asks a question. Both buttons sound right. One of them moves only the names: now Hana has the allergy, and Zoe gets the walnut cake.

Press either one, on a real spreadsheet. Then undo it, write your own name on the list, and sort it alone. Excel asks the same question in other words, and the lesson tells you which.

![Only the names moved. NUTS! now stands beside Hana, with a ring around it, and the teacher says so.](docs/guest-list.jpg)

## The third lesson

**[Put a word behind a sail](https://its-your-turn.pages.dev/poster).** You know this from magazine covers: the title stands behind somebody's head. The teacher cuts out a sail with four clicks and writes 1973 across it. Then it's your turn, and one click puts the year behind the sail. Pull it to where everyone can read it, write a word of your own, and take the poster home.

![A poster of two sailing boats. YOUR TURN stands behind the big sail in large orange letters, and the sail hides half of the Y.](docs/poster.jpg)

GIMP made this one on a cloud computer, while I filmed the demo video.

## Why not just a video?

You watch a how-to video, go to the program, and it looks different: other files, other settings, and you've forgotten which button it was. Here there is no going to the program. You're in it, with everything set up to the second where it gets interesting, and the teacher sees what you did.

The nearest things I know:

| | What it does | What is different here |
|---|---|---|
| [Scrimba](https://scrimba.com) | You pause a coding lesson and change the teacher's code | Any program with a window, not only code |
| [Arcade](https://www.arcade.software/product/interactive-demo) | Clickable demos stitched together from a recording | The real program, so clicks nobody planned work too |
| [Skydive](https://openai.com/index/meet-skydive/) | An assistant that works and points on your own screen | Nothing to install, nothing to pay, and none of your files at risk |

## How it works

**The film is not a video file.** It is a list of exact screen changes, taken from the same computer that you will get ([machine/film.py](machine/film.py)). A normal video shifts colours a little, and you would see the switch.

**The computer is saved in the middle of the lesson.** GIMP is open, the teacher's box is open, and everything is set for your click. Fourteen seconds before your turn the page asks for a copy, and it arrives with all of that still running.

**The page checks before it promises.** It compares the live screen with the last picture of the film. Only if they match does it hand you the mouse. If your computer is late, you click inside a recording, and the page says so. It never shows a recording as live.

**The teacher looks at the picture, not at a script.** With the photo, the page measures what your click did to the colours, and the answer follows from that. That works on your own photo too, which nobody has seen before. With the list, it reads who stands in which row, so it can say who has the allergy now ([src/list/read.ts](src/list/read.ts)). With the sail, it reads what lies on top of what, and how much of the word you can see ([src/poster/read.ts](src/poster/read.ts)).

**The teacher has a hand of its own.** You undid too much, or typed over a guest? Then the teacher takes your computer's mouse and keyboard for a moment, puts the list back in order, checks it, and hands it back ([src/list/hand.ts](src/list/hand.ts)).

**Your photo goes to your cloud computer and nowhere else.** Your browser sends a small copy there, and it is wiped with the computer, which has no internet. From GIMP's answer the browser learns what happened to every shade, and makes the same change to your original, which never leaves your device ([src/photo/own/photo.ts](src/photo/own/photo.ts)).

## What Convex does

| Job | Where |
|---|---|
| Lets people in, 40 at once, and keeps the line for the rest. A crowd only joins the line. One doorkeeper (the `batch-worker` component) lets people in, so that forty arriving in the same second don't trip over each other | [convex/admission.ts](convex/admission.ts) |
| Knows whose computer is whose, notices who left without a word, and wipes | [convex/claim.ts](convex/claim.ts) |
| Keeps the ledger. The most that a computer could cost is set aside before it starts, and the rest comes back | [convex/budget.ts](convex/budget.ts) |
| Starts and wipes the computers, called by the page, so that a crowd's calls run side by side | [convex/daytona.ts](convex/daytona.ts) |
| Lets a friend in by link, one at a time, and notices when they leave (the `presence` component) | [convex/friends.ts](convex/friends.ts) |
| Carries the friend's hand. The path travels in small batches and is played back as it was made, so the hand glides instead of jumping (the `batched-replay` component) | [convex/hand.ts](convex/hand.ts) |
| Shows everyone's clicks live, in one small document that is renewed every ten seconds at most, however many people click | [convex/answers.ts](convex/answers.ts) |
| Counts turns per browser and per network, without keeping anybody's address (the `rate-limiter` component) | [convex/visits.ts](convex/visits.ts) |

## What Daytona does

It runs every visitor's computer. A desktop is saved while it runs, and comes back with GIMP or LibreOffice still open, two to three seconds after a visitor asks ([spike/1-freeze.ts](spike/1-freeze.ts), [convex/daytona.ts](convex/daytona.ts)). The visitor's address opens one port, and the computer can't reach the internet.

## What AssemblyAI does

It is the teacher's voice, an AI voice, and the page says so. All 247 sentences that the teacher can say were spoken once ([dev/voice.ts](dev/voice.ts)), together with the moment at which each word begins. So a visit costs nothing, nothing about you goes there, and the words on the page follow the voice. The film and the teacher's hand wait for the end of a sentence ([src/voice/voice.ts](src/voice/voice.ts)).

## What Firecrawl does

GIMP and LibreOffice have good manuals that nobody opens in the middle of a video. Once a week Firecrawl reads the eleven pages that belong to the lessons, and picks the sentence about each step. You see that line, with its link, when you pause the film or press "I'm stuck". An AI does the picking, so a line is only kept if it stands on the page word for word ([convex/firecrawl.ts](convex/firecrawl.ts), [the about page](https://its-your-turn.pages.dev/about)). One reading costs 75 of the 1,000 free credits a month, however many people visit.

## What Sentry does

If you don't click for six seconds, a button appears: "I'm stuck". The teacher then says it another way, a ring shows the place, and you learn how many people were stuck there before you. Sentry gets a note and puts all notes about one step together, so I can see which step of the lesson is badly explained. It also hears of pages that broke and computers that didn't come. The note says which step it was, and whether you were on a phone. It never says who you are ([convex/sentry.ts](convex/sentry.ts), [src/live/broke.ts](src/live/broke.ts)).

## Measured, not promised

| What | Result | Try it yourself |
|---|---|---|
| 19 visitors in the same second, on real computers | 19 of 19 got one. The slowest saw its live screen after 2.9 s | `bun run real-crowd 19 2` |
| Their first click | 17 of 17 answered, the slowest in 0.21 s (two were told to vanish without a click) | the same |
| 40 at once, on real computers, without Convex | 40 of 40 | `LESSON=1 bun spike/us.ts us 40 19,19,19,19,19,40` |
| Live screen against the film | 350 of 350 checks matched | `bun spike/7-replay.ts us` |
| Two visitors vanished without a word | Noticed after 50 s, computers wiped | `bun run real-crowd 19 2` |
| 78 visitors in hidden browsers: mouse, finger, keyboard, Safari's engine, slow and broken lines, silent servers, small phones, photos of their own, sound on, stuck at every step, with a friend | 78 of 78, on pretend computers | `bun run browser` |
| 60 more with the guest list: both buttons, too many undos, names in other alphabets, a guest overwritten, and the same bad lines | 60 of 60, on pretend computers | `bun run browser-list` |
| 50 more with the sail: pulls too short and too long, layers in the wrong order, words in other alphabets, two posters, and the same bad lines | 50 of 50, on pretend computers | `bun run browser-poster` |
| The photo lesson on real computers, for 15 of them | 15 of 15, after I fixed seven faults that only real computers showed | `REAL=1 bun run browser "a mouse"` |
| The guest list on real computers | 20 of 20 visitors | `REAL=1 bun run browser-list "a mouse"` |
| The sail on real computers | 17 of 17 visitors, after I fixed one fault that only they showed | `REAL=1 bun run browser-poster "a mouse"` |
| One turn | About 1 cent of free credit, 3 at most if you stay busy for ten minutes | [convex/budget.ts](convex/budget.ts) |

Speeds were measured by a helper computer in the US, beside the machines. Add your own distance: 80 ms a click inside the US, more from far away. Tests that failed, and what I changed because of them, are in [spike/README.md](spike/README.md).

## What it can't do yet

- **There are three lessons.** Film, line, friend, voice and credits are shared ([src/player/](src/player/)). A new lesson needs a script ([lessons/guest-list.ts](lessons/guest-list.ts)), a saved computer, a film, and a teacher who can read what is on the screen. That last part is the work.
- **It runs on free credit.** There are about 200 turns a day, two for each browser. After that you get the film and the recording. The page always says which of the two you're in.
- **All computers are in the US.** From Lagos, where I built it, one message and its answer take 0.2 s on a good line and 3 s on a bad one, so far away a click feels slower.
- **One friend at a time.** A second one with the same link is told to wait. There is no chat either, only a few words beside the hand.
- **Firefox and real phones are checked less.** The tests use Chrome and Safari's engine with a phone's screen and touch.

## Run it yourself

All three lessons, with no account and nothing to pay. A pretend computer draws saved pictures instead of the real programs:

```
bun install
bun run pretend     # in one terminal
bun run dev         # in another, then open http://localhost:5183, or /list, or /poster
```

For real computers you need a free Convex account and a Daytona key. [.env.local.example](.env.local.example) says where the key goes, and [spike/README.md](spike/README.md) how the computer is built, saved and filmed. `bun run connect` then hands both to your own Convex.

```
bun run test        # the rules: line, ledger, limits, teacher, colours
bun run check       # types
bun run browser     # 78 visitors in hidden browsers, with the photo
bun run browser-list   # 60 more, with the list
bun run browser-poster # 50 more, with the sail
```

| Folder | What is in it |
|---|---|
| `convex/` | who gets in, whose computer it is, the ledger, everyone's clicks, friends |
| `src/` | the pages: `player/` is shared, `photo/`, `list/` and `poster/` are the three lessons, `friend/` is a friend's page |
| `lessons/` | each lesson as a script: the teacher's steps and words |
| `machine/` | what runs inside the cloud computer |
| `dev/` | filming, going online, the pretend computer, the hidden visitors |
| `video/` | how the demo video is filmed and cut: every click in it is a real one |
| `spike/` | the first tests, which decided whether this could be built at all, and their diary |

## Thanks

The photo is by Mike Lien, from June 1973: [US National Archives, 412-DA-6915](https://catalog.archives.gov/id/549400), free to use. The guests are made up. GIMP and LibreOffice do the real work. [TigerVNC](https://tigervnc.org) and [noVNC](https://novnc.com) carry its screen to you. The letters are [Caprasimo](https://fontsource.org/fonts/caprasimo) and [Jost](https://fontsource.org/fonts/jost).

The code here is under the [MIT licence](LICENSE). What it uses comes with licences of its own.
