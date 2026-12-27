# The demo video

One minute and 47 seconds. Every click in it was made on a real computer from the page's own pool, by a script that moves a mouse like a person does. Nothing on the screens is drawn afterwards, only cut, made quicker or slower where `cut.ts` says so, and looked at from closer.

```
PAGE=http://localhost:5185/ REAL=1 bun video/scenes.ts photo   # films one visit. Also: film, list, poster, stuck, friend
bun video/voice.ts                                             # the sentences that only the video says, in the teacher's voice
bun video/cut.ts                                               # cuts the footage and writes the project
cd video/cut && npx hyperframes render -o ../your-turn.mp4
```

| File | What it does |
|---|---|
| [record.ts](record.ts) | a camera for a hidden browser: twice the sharpness, a big mouse pointer, and a list of when each word was said and each click made |
| [scenes.ts](scenes.ts) | what each visitor does |
| [cut.ts](cut.ts) | the film as one list: which stretch of which visit, where the camera looks, what is said when |
| [voice.ts](voice.ts) | the narrator, who is the page's own teacher: an AI voice by AssemblyAI |
| [your-turn.srt](your-turn.srt) | the words with their times, for people who can't hear them |

The clicks, keys and swooshes come from [Pixabay](https://pixabay.com/service/license-summary/), and the film is put together with [HyperFrames](https://hyperframes.heygen.com). There is no music.
