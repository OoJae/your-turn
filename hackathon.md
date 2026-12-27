# Hackathon log

- **Project:** Your Turn
- **Event:** Build Break
- **What it does:** A how-to video you can click inside: the film stops, and the cloud computer in it becomes the visitor's at exactly that second.
- **Live app:** https://its-your-turn.pages.dev
- **Repo:** https://github.com/OoJae/your-turn
- **Frontend:** Other (Cloudflare Pages)
- **Convex deployment:** https://proper-dragon-966.convex.cloud
- **Components:** @convex-dev/rate-limiter, @convex-dev/batch-worker, @convex-dev/presence, @convex-dev/batched-replay
- **Partner stack:** convex, daytona, assemblyai, firecrawl, sentry
- **Convex features:** schema, indexes, commit timestamps, queries, mutations, actions, HTTP actions, crons, scheduled functions, realtime queries
- **Auth:** none
- **AI models:** assemblyai-tts-1-1 (the teacher's voice, recorded once)
- **Started:** 2026-12-23T09:36:26Z
- **Last updated:** 2026-12-27T16:40:00Z

## Partner evidence

- **Convex:** lets visitors in, keeps the line, knows whose computer is whose, holds the ledger, shows everyone's clicks live, and lets a friend into the same computer with a hand of their own (`convex/admission.ts`, `convex/claim.ts`, `convex/budget.ts`, `convex/answers.ts`, `convex/friends.ts`, `convex/hand.ts`, `convex/schema.ts`)
- **Daytona:** every visitor's computer, a desktop that was saved while GIMP, LibreOffice or Audacity was running and comes back with it still open (`convex/daytona.ts`, `spike/1-freeze.ts`)
- **AssemblyAI:** the teacher's voice. All 545 sentences were recorded once with the time of every word, so the page shows each word as it is spoken, and the film waits for the end of a sentence (`dev/voice.ts`, `src/voice/voice.ts`, `src/voice/teacher.json`)
- **Firecrawl:** reads 24 pages of the official manuals of GIMP, LibreOffice and Audacity every two weeks and picks the line about each step of the lessons. Visitors see it with its link when they pause the film or are stuck. A line is only kept if it stands on the page word for word (`convex/firecrawl.ts`, `src/player/useTalk.tsx`, `src/words.ts`)
- **Sentry:** gathers the presses on "I'm stuck" by step, so the badly explained step stands out, and also hears of broken pages and computers that didn't come. Never who it was (`convex/sentry.ts`, `src/live/broke.ts`)

## Measured

On real computers, by a helper in the US beside the machines. How to repeat each one is in `README.md`, and what failed on the way is in `spike/README.md`.

- 19 visitors in the same second: 19 of 19 got their own computer, and the slowest saw its live screen after 2.9 s.
- Their first click: 17 of 17 answered, the slowest in 0.21 s. The other two were told to vanish without a word, which was noticed after 50 s.
- 40 at once, without Convex in between: 40 of 40.
- The live screen against the film: 350 of 350 checks matched.
- One turn costs about 1 cent of free credit, and 3 at most if somebody stays busy for ten minutes.
- One visit costs about 70 KB of database traffic and 39 function calls, and one with a photo of your own 96 KB and 48 calls.
- 78 visitors to the photo lesson in hidden browsers (mouse, finger, keyboard, Safari's engine, slow, broken and silent lines, small phones, photos of their own, sound on, stuck at every step, with a friend): 78 of 78, on pretend computers. Fifteen of them again on real computers: 15 of 15, after I fixed seven faults that only real computers showed.
- 60 visitors to the guest list in hidden browsers: 60 of 60, on pretend computers. Twenty of them again on real computers: 20 of 20.
- 50 visitors to the sail in hidden browsers: 50 of 50, on pretend computers. Seventeen of them again on real computers: 17 of 17, after I fixed one fault that only they showed.
- 203 visitors to the nine newer lessons: 203 of 203, on pretend computers, three of them at the second try. One in each lesson on a real computer: 9 of 9, after I filmed one lesson again.

## What it can't do yet

- There are twelve lessons, each made by hand: a list of screens, a document, a saved computer, a film. Visitors can't ask for one yet.
- It runs on free credit, so there are about 200 turns a day. After that visitors get the film and a recording, and the page says so.
- One friend at a time can help, and there is no chat, only a few words beside the hand.
- All computers are in the US, so a click feels slower from far away.
- Firefox and real phones are checked less than Chrome and Safari's engine.
- Copying a visitor's running computer took 13 to 16 s, so an idea that needed it was dropped: labels that show what each button would do to your own picture.

## Log

### 2026-12-23
Tested whether the idea can work at all, before any design. A Daytona desktop can be saved while it runs and comes back with its program still open, 10 times out of 10, with its internet blocked. Worked out the one click that gives the photo its colours back, and proved it in GIMP (`spike/0-allowed.ts`, `spike/1-freeze.ts`, `spike/2-survive.ts`, `spike/6-dropper.py`).

### 2026-12-24
Measured crowds and clicks on real computers, after two false stops that came from my own setup. Built the page: a film made of exact screen changes, a check that the live screen matches it, the teacher's answers to wrong clicks, and undo that goes back through the teacher's own work (`machine/film.py`, `src/player/`, `src/live/`).

Moved everything that hands out computers to Convex: the line, one doorkeeper, the ledger, signs of life, limits, everyone's clicks. The first try took 10 s to let 40 people in, because every visitor wrote to one shared counter. Now a crowd only joins the line, and it takes about 2 s. Convex features: schema, indexes, queries, mutations, actions, HTTP actions, crons, scheduled functions, two components (`convex/admission.ts`, `convex/claim.ts`, `convex/budget.ts`, `convex/daytona.ts`).

### 2026-12-25
Made it ready for strangers: a long line no longer uses up the free plan, a network can't take every place, and a silent line is left after 6 s (`convex/visits.ts`, `convex/answers.ts`, `src/live/line.ts`). Went online on Cloudflare Pages, with a daily stop on the live Convex copy.

Added the visitor's own photo. It goes straight to their computer, the teacher repeats the steps on it, they make the click, and GIMP saves it. The browser repeats the change of colours on the original in its full size. End credits name everything that really ran, with its times (`machine/darkroom.py`, `machine/door.py`, `src/photo/own/`, `src/credits/Credits.tsx`).

Reviews and hidden visitors found about thirty weak spots. The real ones are fixed, most of them with a visitor of their own in `dev/browser.ts`. A turn counts only once somebody is really inside a computer (`convex/inside.ts`), and the teacher waits until the picture has caught up before judging it (`src/live/live.ts`). Until this day the project lived in a folder without git, so the repository begins with one large commit.

Gave the teacher a voice with AssemblyAI. It is silent until somebody asks for it, and the teacher's hand waits for the end of a sentence (`dev/voice.ts`, `src/voice/voice.ts`, `src/photo/rewind.ts`).

Built "I'm stuck": the teacher says it another way, a ring shows the place, GIMP's own manual has its say, and the visitor learns how many were stuck there before (`src/photo/coach.ts`). Firecrawl finds the manual's lines and Sentry gathers the steps where people are stuck (`convex/firecrawl.ts`, `convex/sentry.ts`, `lessons/old-photo.ts`). At first every press was refused, and the page kept quiet about it: three server files imported each other in a circle, which only the real Convex showed, not the test tool. Convex features: a weekly cron that calls an outside service, deployment metadata.

### 2026-12-26
Let people help each other. "Ask a friend" makes a link, as a code to scan or through the phone's share menu. Whoever opens it sees the visitor's live computer, points with a hand of their own, writes a few words, and clicks only after the visitor has said yes. A friend needs no sign-in, no turn and no computer of their own, so helping costs nothing (`convex/friends.ts`, `convex/hand.ts`, `src/friend/`, `friend.html`).

The friend's clicks go to the visitor's page, which passes them on, so taking the mouse back works at once. Convex features: two more components, presence for who is there and batched-replay for the hand.

Built the second lesson, "Sort a list without wrecking it": twelve guests, one nut allergy, and the question that LibreOffice asks when only one column is picked. One of its two buttons gives the allergy to somebody else. The visitor presses one, sees it happen in a real spreadsheet, undoes it, writes their own name on the list and sorts it alone (`lessons/guest-list.ts`, `src/list/`, `machine/list/`, `list.html`). Film, line, friend, voice and credits are now shared by both lessons (`src/player/`), and Convex needed no new table for it.

The teacher reads the guests off the screen, row by row, and names whoever has the allergy now (`src/list/read.ts`). It also has a hand of its own: whoever undoes too much or types over a guest gets the list put back in order (`src/list/hand.ts`). Two faults showed up only in the checks. On a thin line the teacher took a right answer for "Cancel" and undid it, and a visitor who can't drink milk was taken for Leo, who can't either (`src/list/List.tsx`, `tests/list.test.ts`).

### 2026-12-27
Built the third lesson, "Put a word behind a sail". The teacher cuts out a sail with four clicks and writes a year across it, and one click of the visitor puts the year behind the sail. Then they do the same with a word of their own and keep the poster that GIMP saves (`lessons/poster.ts`, `src/poster/`, `machine/poster/`, `poster.html`). The page reads GIMP's pile of layers by the small pictures in its list, and counts how much of the word is in sight (`src/poster/read.ts`). Everyone who gets there becomes a boat in a shared fleet, in the same small document that already holds everyone's clicks (`convex/answers.ts`).

The hidden visitors found three real faults before anybody else could: "Finish" threw the poster away, a short pull got no answer, and on a phone the arrow lay so low that a thumb hit the frame instead (`src/poster/Poster.tsx`, `src/style.css`, `dev/browser-poster.ts`). Real computers showed a fourth: after a layer is dragged out of the list, GIMP keeps two windows of one dot, and the pile could not be put back (`machine/darkroom.py`).

Filmed a demo video of 1:47 from six visits on real computers, narrated by the page's own teacher (`video/`).

The first three lessons were programs of their own, which doesn't scale. So a lesson is now a list of screens: what the teacher says there, where each click leads, what a friend is told. The page, the filming, the pretend computer and the hidden visitors all read the same list (`lessons/kit.ts`, `src/kit/Lesson.tsx`, `dev/film-kit.ts`). Nine more lessons came out of it, in Writer, Calc, Draw, Impress, GIMP and Audacity: a torn-up page, a shared birthday, a black bar that hides nothing, a signature, a contents page, name cards, sixty payments, twelve slides, and a hissing tape (`lessons/shelf.ts`). Convex needed no new table and no new function for them.

The tape can be heard. A cloud computer has no loudspeaker, so the page watches Audacity's playhead and plays the same second of the same sound, which it gets from the visitor's computer (`src/kit/hear.tsx`, `machine/audacity/kit.py`). Real computers showed two faults that the pretend one could not. Calc repainted its buttons a moment after it was saved, so the page turned every such computer away; now the saved copies themselves are compared with the film (`dev/roll.ts`). And on my own slow line a recording was on its way for longer than the page was willing to wait; now it is half as large, and the computer says that it is arriving (`src/kit/Mic.tsx`, `machine/audacity/kit.py`).
