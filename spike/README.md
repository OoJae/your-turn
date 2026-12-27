# Step 1 tests

Throwaway code that decides whether we build Your Turn. It needs `DAYTONA_API_KEY` in `.env.local`.

**No money, ever.** These tests run only on Daytona's free credit, on an account with no payment card.

Run them in number order. Stop after any step that fails: the later ones would only burn credit.

| Test | Command | What it answers |
|---|---|---|
| 0 | `bun spike/0-allowed.ts us` | **Does an account with no card get what the idea needs?** Starts a desktop, saves it while it runs, and brings it back with its program still going. Also tries a copy, the live view and our own image. A few minutes, a few cents of credit. |
| 1 | `bun spike/1-freeze.ts us`, then `bun spike/teacher.ts us` | Builds the lesson's computer, opens GIMP 3.2.8 with the photo, saves it running. The second command plays the teacher's part, saves the "your turn" moment, and lets two visitors try it. Look at `results/base-us.png` and `results/turn-*.png`. |
| 2 | `bun spike/2-survive.ts us` | Is GIMP still open and alive after 10 restores, with the internet blocked? |
| 3 | `bun spike/3-copy.ts us` | Can a visitor's running computer be copied without freezing it? Needs `PERSISTENT=1 bun spike/1-freeze.ts us` first. |
| 4 and 5 | `LESSON=1 bun spike/us.ts us 40 19,19,19,19,19,40` | How soon does a visitor see the live screen, and how fast is the sail click answered? 40 single visitors, 19 at once five times, then 40 at once. About 5 minutes. |
| 6 | see below, and `teacher.ts` | Does one click repair the photo? |
| 7 | `bun spike/7-replay.ts us` | Does the teacher's part come out the same 50 times? |
| End | `bun spike/clean.ts --old` | Deletes the machines these tests started, and lists the saved computers and images that nothing needs any more. With `--yes` it deletes those too: they cost credit until then. What the live page uses always stays. |

## Results, 23 and 24 December 2026

| Test | Result |
|---|---|
| 0 | **YES**, all six things |
| 1 | **Pass.** Image built in about 50 s, saved running in 3 to 5 s |
| 2 | **Pass, 10 of 10**, and again on the final version of the lesson's computer |
| 3 | **Stop: the labels only work before the visitor changes anything.** A label took 13 to 16 s (limit 5 s), measured from far outside the US |
| 4 | **Pass.** 19 of 19 in all five rounds, and 40 of 40. The slowest saw the screen after 3.3 s. With our own screen server: 19 of 19 twice, slowest 2.3 s |
| 5, start | **Pass.** 95 of 100 saw the live screen within 3.5 s (limit 4.5 s) |
| 5, click | **Pass.** 97% of sail clicks answered in under 0.5 s (needed 95%), half of them within 0.35 s. With our own screen server: 100%, half of them within 0.28 s |
| 6 | **Pass**, with a mouse on a streamed GIMP 3.2.8 |
| 7 | **Pass.** 350 of 350 checks matched the film |

**How to read 4 and 5.** A helper computer in the US played the visitors, right beside the machines. The click times have 80 ms added for a real visitor's distance. The start times don't: allow up to 1.5 s more. Those runs were on a saved computer used minutes before, so we also tried after quiet hours:

| Before the test | Visitors at once | Got in | Middle wait | Slowest wait |
|---|---|---|---|---|
| Used minutes before | 19, five times | 19 every time | 2.5 s | 3.2 s |
| One quiet hour | 1, three times | 3 of 3 | 2.4 s | 2.5 s |
| One quiet hour | 19 | 19 | 3.0 s | 3.6 s |
| One quiet hour | 19 | 19 | 2.9 s | 3.1 s |
| Five quiet hours | 19 | 19 | 2.9 s | 3.3 s |

Quiet hours make little difference. All 60 of these visitors also had their click answered in under half a second. (`results/us-us-lesson-cold-*.json`)

**The first try said STOP for both, and that was half right.**
- Our first two scripts watched up to 40 live screens over our own connection, which was also congested that night. `us.ts` replaced them, and they are deleted.
- The wait for crowds was real, though. Our saved computer was "persistent", which Daytona keeps on one site, where restores queue at about one a second: 12 at once took 15 s. Without that setting, 12 took 3.3 s. Only live copies needed it.
- Don't trust a machine's `updated_at` as the moment it woke up. It hid that queue from us for an hour.

## A crowd on real computers, through the real Convex
`bun dev/real-crowd.ts us 19 2`, 24 December 2026. 19 visitors ask in the same second, each on a real computer, with the page's own rules. All 13 checks passed. A helper computer in the US played them, right beside the machines: allow a real visitor there up to 1.5 s more to connect, and 80 ms more for a click.

| What | Result |
|---|---|
| Got a computer of their own | 19 of 19 at the first try, all 19 running at once |
| Saw their live screen after asking | 2.2 s in the middle, 2.9 s at worst. The page asks 8 s ahead |
| Live screen matched the film | 19 of 19. At most 0.013% of the dots differ, 0.2% is allowed |
| First click answered | 17 of 17, the slowest in 0.21 s |
| Page closed, computer gone | 17 of 17, the slowest in 0.51 s |
| Vanished without a word | Both noticed after 50 s, and their computers wiped |
| Cost | 2.4 cents of free credit at most, by our own ledger |

(`results/crowd-real-19.json`, and all their screens in `results/crowd-real-19.png`.) `dev/crowd.ts` is the free version with pretend computers: 40 visitors and 5 judges.

## What the answers mean
- **YES** or **PASS**: go on.
- **YES, WITHOUT THE LABELS**: Daytona won't copy a running computer. Only the button labels need that.
- **TRY AGAIN**: Daytona was busy or slow, even after 90 seconds of asking. It says nothing about the idea.
- **NOT YET**: Daytona refused something the idea can't do without. Read the reason first: a missing permission or an unverified email is easy to fix. Otherwise ask Daytona's support and the contest's Discord on the same day. If there is no yes by 27 December, switch to idea 2.
- **NO VERDICT**: our own $5 stop ended the test.

Without `LESSON=1`, `us.ts` clicks GIMP's Colors menu instead of the photo.

## The one click
`6-dropper.py` replays the lesson's clicks in the GIMP on this Mac. It passed on 23 December 2026.

| Step | Sail (red, green, blue) | Sea |
|---|---|---|
| The teacher brightens the photo | 216, 162, 154 (pink) | 144, 91, 91 |
| The visitor clicks the red jacket | 162, 196, 182 | 79, 130, 122 (green) |
| The visitor tries the sail | 177, 176, 176 (neutral) | 96, 106, 114 (blue) |
| Clicks the sail again | no change | no change |

The film must set two things in the Levels tool first, or the clicks go wrong:
- **Press the small "linear" button.** In GIMP's default colour mode, the same click turns the photo almost black.
- **Untick "Sample merged" in the tool options.** It is on by default, and since GIMP 3.2.6 the dropper then reads the picture as already changed. Brightening first makes the sail turn cyan, and jacket-then-sail goes back to pink. The teacher should say this aloud, because learners at home will meet it too.

**Proven on 24 December with a real mouse on the streamed 3.2.8**: the sail turns the photo blue-grey, the jacket turns it green, and the sail then puts it right. OK works. One Undo takes away the visitor's colour *and* the teacher's brightening, because GIMP counts one use of Levels as one step.

## The whole lesson
Since 24 December the teacher first removes a hair from the slide (Healing), straightens the sea (Measure) and cuts off the black edges (Crop). The photo has no scratch, so the teacher says "a hair". What a click does then, measured on the real computer at the big sail:

| Click | Sail afterwards | The teacher says |
|---|---|---|
| Big sail, sky, white hull | 182, 181, 182 or close to it | That was the clue |
| Red jacket | 169, 203, 189 (green) | You picked something red |
| Most of the sea | too warm | The sea isn't grey, it's blue |

- After OK, four undos bring back the slide as it was, hair and all, and four redos bring back the visitor's colours. The photo may then sit one dot lower. The page allows for that.
- **Tick "Delete cropped pixels" before cropping.** Otherwise the grey dropper reads 39 dots left and 46 dots above the click, because with "Sample merged" off it forgets where the cropped layer lies. The jacket then gave a nearly white photo.
- **The teacher ends the crop by taking the Color Picker** (key O). Otherwise the Crop tool is in hand after OK, and a click on the photo starts a new crop.
- **GIMP's tool panel says "Levels" for as long as that box is open**, wherever it was dragged. Comparing the rest of the screen isn't enough: a box dragged almost off the screen looked closed.
- `dev/film.ts` checks all of this with the page's own rules, on real pictures, before visitors get a new computer.

## What slow lines taught the page
Everything here comes from real computers, watched from far outside the US over a line that needs 0.2 to 3 seconds for one question and its answer.
- **GIMP is not the slow part.** On the computer itself the first click is answered in 0.15 s, later ones in 0.06 s and an undo in 0.04 s. The rest is the visitor's line.
- **A long rest doesn't hurt.** We brought back a saved computer that nobody had touched for four hours. Its very first click was answered in 0.06 s, as fast as the second and the third. On another one, all 158 MB of GIMP's memory was there within 0.12 s, so Daytona loads it at once, not bit by bit when a click needs it.
- **Did nothing change, or is the change still on its way?** The page asks for one dot in the bottom row of the screen. The screen server sends its news in order, and each picture from top to bottom, so that dot arrives last. A dot in the top row doesn't work: on a slow line it came 2.6 s before the new colours, and the teacher said "Nothing changed yet" too soon.
- **GIMP draws the photo in pieces, with pauses of up to 0.4 s.** A pause is not the end. So the page recognises each undone step by its picture, instead of counting or waiting.
- **Picture quality.** One click sends about 506 KB at quality 9, 146 KB at 8 and 109 KB at 6. The page starts at 8 and goes down to 6 if the first picture took longer than 1.5 s. At 6, small text gets blurred, so it is compared with more tolerance.
- **noVNC's `getImageData()` is a moment ahead of what the visitor sees.** Read the visible canvas.
- **A line can go silent without closing.** Convex's own client notices only after a minute, which is longer than our whole film. Most likely that is why one of our recordings never got a computer: Convex had not heard from it at all. `src/live/line.ts` leaves a silent line after 6 s, or later on a slow one. The client then opens another and asks again. The film's download goes on where it stopped.
- **Count from the last sign of life, not from the first knock.** With a second for every answer, reaching the computer's screen takes 8 s. We allowed 6 s for all of it together, so such a visitor never got in.
- **Ask for the computer 14 s before it is needed.** At first it was 8 s. On a bad line the first connection to the screen went silent, the second one worked, and the visitor's turn came 2 s too late. It costs about 0.03 cents more per visitor.
- **Never test in a browser window you can see.** One move of your own mouse over it ends the hold. That fooled us twice. `bun run browser` plays its visitors in hidden browsers: a mouse, a finger, bad lines and every kind of trouble.

## Ready for strangers
On 25 December 2026, before the page went online, five reviewers each looked at one side of it (abuse, the live copy, old and odd browsers, the public face, Cloudflare), and sceptics tried to refute what they found. What was real is fixed, and each fix has a test.

- **noVNC could keep the whole page blank.** It tries out a video decoder before anything else may run, and on some new Android phones (OnePlus 13, Galaxy S25 Ultra) that never ends: [noVNC issue 2034](https://github.com/novnc/noVNC/issues/2034). `vite.config.ts` leaves the test out. Our screens are pictures, not video.
- **A long line could have used up Convex's free month.** Every waiting page read the whole line again whenever anybody joined or left: 44 KB each time with 200 waiting. Now one small document (`house`) says who waits, and every page watches that. Whoever would stand behind a hundred others is told at once.
- **One visitor cost about 23 KB of database traffic** on a short visit after this, by Convex's own records (`bunx convex logs --jsonl`). It was 155 to 265 KB, because every page read everyone's clicks at each change. The free plan allows 1 GB a month. (Today's version does more and needs more: 70 KB and 39 calls for the lesson, 96 KB and 48 calls with a photo of your own.)
- **A network may ask 60 times an hour**, and only a rough number is kept, which thousands of networks share. The first version counted at once. Then 40 visitors behind one address tripped over the same counter, and the slowest waited 7.4 s to be let in. Counted in the background (`applyUpdates: "asynchronously"`) it is 2.0 s. The price: a burst in the same second gets through before it is counted, and that network then waits longer.
- **The recording gave the wrong answer for 1 spot in 9**, for example for white foam or the shaded side of the boat. Now GIMP's own rule for the dropper chooses the filmed answer (`dropper` in `lessons/old-photo.ts`). It agrees with all six filmed clicks.
- **A second tab** took the computer away from the first, even when no turn was left for the second. Now the first keeps it then.
- **A line that breaks while the film still plays** ended in a dead picture under "Real computer". Now the page connects again and checks again.
- **Going back to the page in the middle of a turn** showed a frozen picture that looked alive. Now it says what happened.
- **Browsers that hide pictures from pages** (Tor Browser, for one) can't check a computer's screen, so the page asks for none and says why.

`bun run browser` plays 27 visitors now. `bun dev/online.ts try` shows the finished page on this Mac the way Cloudflare will, security headers included, and the same 27 can visit that.

Checked on that finished page, on 25 December:
- All 27 visitors passed.
- One visitor on a real computer went through the whole lesson in 34 s, with the security headers on and nothing in the browser's error log.
- The browser's back button, in the middle of a turn and during the recording: the page says what happened, or carries on.
- When Convex refuses every call (tried with a tiny daily limit on the test copy, lifted again after a few minutes), the film plays as usual and the visitor gets the recording. A limit takes about 20 s to bite.
- `bun run online` was rehearsed from sign-in to a page that answers, against a stand-in for Cloudflare on this Mac: the first time, an update, going offline, saying no to the account, two accounts, and a sign-in that had run out. Cloudflare's tool never saw the Daytona key.

## A photo of your own
Built and checked on 25 December 2026. `dev/film.ts` plays such a visitor on every newly saved computer, and refuses it if anything below fails.

| On the cloud computer | Time |
|---|---|
| Photo sent and open in GIMP | 4 s |
| The teacher's steps on it | 12 to 13 s |
| Saved and back in the page | 3 to 6 s |
| If GIMP has to start again | 5 s |

- **The browser repeats what GIMP did.** GIMP only gets a small copy (1280 dots). Levels changes every shade of red, green and blue the same way everywhere, so the page reads the change from the two small pictures and makes it on the original. If any square of 16 x 16 dots doesn't fit, the visitor did more than Levels, and gets GIMP's own file. The difference is counted before Levels stretches the colours. In seven real results the worst square was off by 2.1 of 255 steps; 4 are allowed.
- **GIMP leaves Undo off for a photo that a script has loaded.** The first version looked right until the visitor undid something. `gimp-image-undo-enable` switches it on.
- **After Cancel the colours go away bit by bit**, for almost a second, and longer on a busy computer. The page said "Kept" too soon. Now it waits for a still picture, and takes "Kept" back if the photo turns pink later.
- **Measure the untouched colours as late as possible.** Right after an undo the old picture may still be on its way.
- **Never judge a cloud computer by a fixed wait.** It has a quarter of a core for sure and one at most, so some copies are clearly slower than others.
- **One port for two things.** `door.py` leads `/websockify` to the screen and `/photo` to the darkroom, so the visitor's address still opens a single port.
- **On a phone, slide the picture down when OK is asked for.** The button sits at the lower edge of GIMP's window, and a thumb lands lower than people think: it hit our frame.

### What fresh eyes found
Twice on 25 December, reviewers who hadn't built it played every part on pretend computers, and others tried to refute what they found. What was real is fixed, and most of it now has a visitor of its own in `bun run browser`:

- **A turn was used up without anybody being in a computer**: one that came too late, or one that waited while the visitor had paused the film near its end. Now a turn counts at the first sign of life from inside.
- **On a phone, the picture turned away from a box that the visitor had dragged aside**, and OK was out of reach. Now the view follows the box, and the teacher says so if OK is out of sight.
- **The lesson's photo could come back as "your photo"** if the time ran out in the next turn. The page now forgets what belonged to the computer before.
- **After a broken line the undo went on by itself**, and a short press on "Hold to undo" could look like a cancelled box.
- **The box could stand in front of the big sail**, and the teacher kept asking for the sail.
- **A drag across the photo is a click too**, because the dropper follows a mouse that is held down.
- **A black and white photo stays as it is, whatever you click.** Then "Kept" must not wait for a change.
- **A photo chosen in the last second of a turn** was lost. Now it waits for the next computer.
- **The teacher judged a visitor's photo while GIMP was still drawing it.** Half a second without a change looked like the end, but on a busy computer that is only a pause. We had learned this for the lesson (see above) and forgot it here. Now the computer itself has to say that everything has arrived, and if GIMP goes on all the same, the teacher corrects the sentence.

### What only real computers showed
After all visitors had passed on pretend computers, the same visitors went to real ones on 25 December. Three things failed there, all fixed since, and the pretend computer now lags as well, so that `bun run browser` finds this kind of fault:

- **A photo came back small instead of in its full size.** The browser and GIMP open the same file a little differently, by one or two steps of 255. In a nearly black corner Levels stretches the blue four to five times, and the difference with it. The page took that for painting. Now it counts the difference before the stretch. A few painted dots are still noticed.
- **The teacher spoke 0.3 s too early after a drag.** The visitor had let go of the box, but on the picture it was still on its way, so the teacher asked for the big sail behind it and never looked again. Now there is a second look once the picture has arrived.
- **After Cancel on a slow line the teacher opened the box twice**, because the picture still showed it closed. Now the teacher waits for the picture before the next "Your turn".

Rereading that last fix showed one more, which no visitor had met: if every message needs two seconds or more, the teacher had made the photo brighter before the page could look at it as it was. After Cancel the page then said "Kept". Now the teacher stops before the brightening and goes on once the page has seen the photo. On a normal line that takes half a second.

Later the same day the ten visitors went to real computers three more times, and met three new things:

- **A late brightening looked like the visitor's click.** Usually GIMP has drawn the teacher's brighter photo two to four seconds before "Your turn". Once it hadn't, so a click beside the photo got "Now it leans to pink". Waiting longer would only make it rarer. Now the page works out how bright the photo must become, and the teacher hands over once it is. In nine measured cases GIMP brightened the photo 2 to 11% more than the forecast, never less.
- **GIMP lost a click.** Whoever clicks on the photo and presses OK 0.3 seconds later can be too quick for a busy computer. The box stayed open and the teacher said nothing. Now the teacher at least answers the click on the photo.
- **"Nothing changed", and a moment later "The pink is gone".** The teacher gave GIMP three seconds, but counted them from the click on the visitor's side. With 2.4 seconds for a message and its answer, hardly any of it was left for GIMP. Now the page asks for the picture as it was three seconds after the click, and that question travels the same line as the click.

In the evening the first visitor with the teacher's voice on went to a real computer, and met one more:

- **The undo button cut the teacher short.** Whoever listens and holds Undo hears each step named, and the next step waits for the end of the sentence. But the page began a new sentence and looked for the end of the old one in the same moment, so now and then the next step came at once: "The sea tilts ag…". Now it looks once more first. A pretend computer answers so evenly that this never showed there, so a unit test plays it through with answers of every speed.

Another surprise was the check's own fault. It clicked on a piece of sea that lies right at the border between "that's it" and "too warm", so a slightly rougher picture turned the answer around. I first wanted to move the border. Then I worked out what a click on every fourth dot of the photo would do: one good click in six on the sails lies near it, so the border stayed and the check now clicks where the sea is plainly blue.

In the last full run on 25 December, 62 of the 65 passed at once. My own line needed up to ten seconds for a request that day, and the other three met a computer that came too late or a break at the wrong moment. On a better line they passed twice.

### What "I'm stuck" taught
Built on 25 December 2026, with Firecrawl for the manual's lines and Sentry for the steps where people are stuck.

- **Server files that import each other in a circle can leave a validator empty.** `sentry.ts` took the visitor's two numbers from `inside.ts`, which led back to `sentry.ts` by way of `claim.ts`. On the real Convex every press on "I'm stuck" was then refused, while all tests with `convex-test` passed. What is shared now lives in `schema.ts`, which imports none of them.
- **The page swallowed that refusal**, so it looked as if all was well. Now the page only says "Noted" once Convex has said so, and the hidden visitors insist on seeing it.
- **An AI that picks a sentence needs a plain-code check.** Firecrawl's pick is kept only if it is a whole sentence that stands on the page word for word. The first version refused good lines too, because the manual sets some words in italics and the page arrives with `_signs_` around them.
- **Ask what the page answers, not what the lesson does.** "What happens when the white triangle under the input levels is moved?" brought a weak line for the brightening step. "What are Input Levels used for?" brought the right one. Four of the seven questions had to change. All seven lines fit now, read by eye.
- **Sentry groups by what you tell it.** The film's number changes with every new recording and would have split each step into many issues, so it stays out of the note. I looked at one note as Sentry keeps it: no name, no internet address. It does show a country, but that is where Convex's server stands.

### What a second person taught
Built on 26 December 2026: a friend opens a link and helps on the visitor's computer.

- **One screen server serves two people.** TigerVNC was already started with `-AlwaysShared`, so the friend's page watches the same screen, and no second computer is needed. The server even draws the visitor's mouse into the friend's picture.
- **The friend's page never touches the computer.** The address would allow it, so the page must not. A friend's click goes through Convex to the visitor's page, which decides. The pretend computer reports an error if a friend's page sends it a click.
- **Whoever takes the mouse back also has to let go of its button.** If the friend was holding it at that moment, the "let go" never came through, and GIMP went on dragging. I found this by reading, not by testing. Now a hidden visitor does it on purpose.
- **A moving hand is the most talkative thing here.** One message for every move would eat Convex's free month. The hand's path travels in small batches, and the visitor's page plays each one back as it was made. A short visit of a friend costs about 45 calls, and a hand that never rests is slowed down.
- **"You said" slipped below the edge of a small phone.** The friend's last words now stand in the empty field where the next ones go.
- **One more button was one too many.** On a phone held sideways, "Ask a friend" pushed "Finish" off the page while somebody was stuck. An older check found it, not a new one. My first repair passed every check and still looked wrong: the main button read "Hold to undo everyth…". I only saw that in the picture. The checks now also fail when a button's words are cut off, and a friend has the longest name the page allows.

### What the second lesson taught
Built on 26 December 2026: a guest list in LibreOffice Calc, on a computer of its own (`machine/list/`, `dev/list-computer.ts`, `dev/film-list.ts`).

- **The page can read a spreadsheet without reading letters.** It learns what each guest's name looks like from the film's last picture, and then finds the same dots again in other rows. The visitor's own name works too, in any alphabet, because the page looks at the row right after the teacher has typed it.
- **A vanished question is not an answer.** On a thin line LibreOffice's box was gone before the sorted list had arrived. The page took that for "Cancel", and the teacher undid a right answer. Now nobody speaks before the whole picture is here.
- **Undo goes further back than a lesson expects.** A double click on the arrow takes back the visitor's sort and then the teacher's thick heading. The teacher's hand now tries undo, then redo, and at last does its own steps again. All three ways worked on real computers.
- **A check that uses the same wrong number as the page finds nothing.** I had measured the question's box 13 dots off, and every check passed, because the pretend computer had the number from the same file. I noticed it in the picture for shared links, where the box was cut off.
- **Two guests can't both hate milk.** The page told guests apart by what they can't eat, so a visitor who wrote "milk" was taken for Leo. Then a visitor called Ada was taken for the Ada on the list. Now it is enough that some row still says Leo and milk, and of two Adas the lower one is the visitor.
- **Letters that no keyboard here has must be typed twice.** The first time, the cloud computer only learns them. So the teacher types the odd ones, presses Escape, and then writes the name.
- **LibreOffice's help hides what is only true of Calc** unless the address ends in `?DbPAR=CALC`. Without it Firecrawl only brought weak lines.
- **A spreadsheet makes a tiny film.** 129 KB, against 5 MB for the photo.
- **Even a hidden visitor has to wait for the picture.** On a phone it slides to the next step for 0.6 s. A check tapped after 0.5 s and missed the red jacket by 13 dots, and the teacher rightly answered what had been hit. The fault was the check's, and only a real computer showed it.
- **The hand is quicker than the voice**, again. The teacher cut off "Everything is back in its place", and only the hidden visitor who listens to every sentence noticed.

### What the third lesson taught
Built on 27 December 2026: a word behind a sail in GIMP, on a computer of its own (`machine/poster/`, `dev/poster-computer.ts`, `dev/film-poster.ts`).

- **Choose a sail, not a dog.** The usual example of this trick is a person or an animal, and cutting one out takes minutes. A sail has four straight edges, so the teacher needs four clicks and nothing has to be sped up or skipped.
- **The page reads the pile by its small pictures.** GIMP shows one beside each layer. They look the same wherever the layer lies, so the page knows the order without reading a word (`src/poster/read.ts`). How much of the year stands out from behind the sail is a count of orange dots.
- **Keys go to whatever is open.** The Tab key hid all of GIMP's boxes, and "m", which should have picked the Move tool, was written into the year. Now the teacher presses Enter there, and clicks the tool.
- **A film must survive a dropped connection.** Mine went away while a finished film was being checked, and the recording was lost. `dev/roll.ts` now keeps a finished film, and `AGAIN=1` goes on from there.
- **"Finish" threw the visitor's poster away**, a moment before they could have kept it. A hidden visitor who finishes first and saves later found it.
- **GIMP leaves two windows of one dot behind** when somebody drags a layer out of the list. The program inside the computer counted them as open boxes, and refused to put the pile back. Only a real GIMP does this, so no pretend visitor could find it. Windows up to 9 dots wide don't count any more.
- **Below a thumb there must be something to touch.** On a phone the arrows lay at the very edge of the picture, so a thumb that landed a little low hit the frame. The picture now sits 60 dots higher there.

### Would asking for two computers be quicker?
Now and then a computer starts late, and the page then bridges the wait with the recording. A second request after 5 seconds could have been the cure, so I measured it on 25 December: one start every 50 seconds for an hour, from the film's own saved computer.

| 69 starts | Time until Daytona called it ready |
|---|---|
| Half of them | within 1.2 s |
| 67 of them | within 2.1 s |
| The two slow ones | 7.7 s and 13.9 s |

In both slow cases the second request came no sooner than the first. So there is no second request: it would cost credit and help nobody.

## Nine lessons out of one list

On 27 December 2026 the shelf grew from three lessons to twelve. The first three were programs of their own, and each took a day. So the other nine are lists of screens (`lessons/kit.ts`): what the teacher says there, where each click leads, what a friend is told. `dev/film-kit.ts` then sends visitors down every way on the list, on real computers. That makes the pictures by which the page knows where somebody is, and shows at once whether it reads each of them right.

**To make one more:** write the document (`machine/<name>/lesson.py`), the list (`lessons/<name>.ts`) and the title card (`src/kit/<name>.tsx`). Then:

```
bun dev/kit-computer.ts us <name>    # opens the document and saves the computer, about a cent
bun dev/film-kit.ts us <name>        # films it and goes every way, about three cents
bun dev/voice.ts && bun dev/card.ts  # new sentences, and the picture for chats
bun dev/browser-kit.ts <name>        # hidden visitors, free
```

What real programs did that nobody would guess:
- **Calc repaints its buttons a moment after a file was saved.** The film ended with grey buttons and the saved computer had coloured ones, 0.7% of the screen. The page did its duty and turned every one of those computers away. Until then the film was compared with the computer *before* it was saved. Now three saved copies are compared as well.
- **A box in LibreOffice blocks whoever asks for it by script** until somebody closes it. So the helper opens boxes with the mouse, like a person.
- **Impress keeps no undo step for a colour from its sidebar**, and in the Slide Sorter the sidebar's colours do nothing at all. That lesson loads its slides anew each time instead of undoing.
- **A slide with a colour of its own no longer follows the master.** The teacher says so, because it is the first thing that goes wrong at home.
- **Audacity's door for scripts is dead on its very first start**, because it only takes note of its modules then. The computer is saved after the second one.
- **A menu inside a menu closes if the mouse takes the short way**, diagonally. It has to go straight across first.
- **A cloud computer has no loudspeaker.** The page watches Audacity's playhead on the screen and plays the same second of the same sound. The sound comes from the visitor's own computer, so what they hear is what they did.
- **A recording takes long to travel.** Eight uncompressed seconds were 700 KB. On my line in Lagos that took longer than the 12 seconds of silence after which the page gives up. Now it is half as large, and the computer says that something is arriving. At first I blamed a lost click, and built a cure for that. Three fresh computers side by side showed that no click was ever lost, so the cure is gone again.
- **A lesson's name was a style's name too.** "slides" was already taken on this page, by three sample photos, and on a phone held sideways the words slid under the picture.

## Traps in the cloud computer
- **Don't use Daytona's own screen server (x11vnc).** About 9 seconds after a visitor connects it can crash (signal 11). On some saved computers it did so every time, on others never. The speed tests missed it because they left too soon. We run TigerVNC (`X0tigervnc` and `websockify`) and open only its port to the visitor. It has not crashed, and it is faster: a single visitor sees the screen in 1.0 s instead of 2.1 s.
- **Watch a saved computer for 40 seconds before visitors get it.** `dev/film.ts` does this on three copies and refuses to switch if one is cut off.
- **Take away Daytona's dock, desktop icons, file manager and shortcuts.** They lead to a terminal, and the dock comes and goes, which upsets the picture check. `1-freeze.ts` does it.
- **Don't start GIMP with `--no-splash`.** GIMP then puts off a one-time reset until its photo area first gets focus. The visitor's first click would swap the tool to the paintbrush and close the Levels box.
- **Keep the Levels box on top** (`hand.py` does it). Otherwise the main window covers it at the first click on the photo.
- **GIMP needs `config-version` in its settings file**, or its Welcome box opens.
- **Typed numbers go to the main window**, where 1 to 5 change the zoom. Drag the white triangle instead.
- **`xdotool` moves with one X device and clicks with another.** `hand.py` uses one for both, like a visitor's live screen.
- **`xdotool` can't find GIMP's window by its title**, because there is a long dash in it. `1-freeze.ts` uses the active window.
- **Hiding GIMP's docks also hides the Levels box**, and the zoom keys zoom to the middle, not to the mouse. So the tools stay, on the right, and the teacher zooms with a box.
- **Pack the film on the computer.** The raw film was 97 MB, and the computer cost credit for as long as it crawled home. `machine/film.py` packs it to 5 MB first.

## Cost
- Everything runs in one region (`us`) on a small computer: 0.25 core and 1 GiB reserved, at most 1 core and 3 GiB. Daytona bills the larger of reserved and used.
- `SIZE=1,2,4096,4096` tries a bigger one if the small one is too slow. The four numbers are cores reserved, cores at most, MiB reserved, MiB at most.
- One full run is about 270 computers for a minute or two each: at most $1 to $2 of credit. Building the image should add a few cents. On 24 December Daytona's own count for everything so far, including many repeats, was $0.27. Our own count was $3.52, because it always assumes the worst.
- `spend.ts` counts every computer at Daytona's dearest price for its whole time limit before it starts, and refuses to pass $5 in total. The count is kept in `results/spend.json` and carries over from run to run. `SPEND_CAP=8` raises the stop for one run; it is still free credit.
- Prices are Daytona's on-demand ones from 23 December 2026: $0.101 per core-hour and $0.0162 per GiB-hour, times 1.15 in `us` and up to 2 in a single city. Its pricing page shows the cheaper preemptible prices first; those computers can be taken away mid-use.

## Learned from Daytona's documentation
- app.daytona.com and daytona.io share one account, its keys and its credit. Their computers and limits are separate, and only app.daytona.com can save a running computer. So always work at app.daytona.com.
- A key's permissions can't be changed later. It needs write and delete for sandboxes, snapshots and images, plus read for spending and limits. Making another key is free.
- Images can't be kept in `us` itself ("too broad"), and in `us-east` Daytona may pick a site that can't build them, so the scripts name one site, `us-east-iad-2`. The computers still run in `us`, at its lower price.
- Always name the region, also when restoring. Prices follow the region you ask for, and a restore without one goes to the saved computer's own place.
- Always send a time limit together with "delete", so nothing is only paused and keeps costing storage.
- Only a machine created with `persistent: true` can be copied. Restored machines inherit the setting, stay on one site and queue there. So the lesson's computer is not persistent.
- Live screens come from `*.daytona.app`. A knock before the machine runs is held for 2 s and then refused, so wait for "running" first.
- A desktop can be asked for when the machine is created, or opened by hand afterwards. The first way may be switched off for some accounts, so the tests know both.
- A desktop that has to be started again after a restore has lost its open programs. The tests count that as a failure instead of quietly starting a new one.
- Changing a network policy needs the `ETag` from the last read in `If-Match`, and only counts once its status reads `applied`.
- A saved computer can't be deleted while machines made from it are still going away.
- Requests are limited per project per minute. The reply headers give the real number, and the tests save it. A visitor who starts from nothing costs about four requests, so crowds must be let in at a steady pace.
- At zero credit the account is suspended and starts nothing new. The terms allow a small negative balance, so our own stop must come first.
- The API description changed on 23 December. Nothing these tests use was affected, but check again if a request is refused as invalid.
