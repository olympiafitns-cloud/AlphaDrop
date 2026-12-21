# AlphaDrop: Project Context for Claude Code

## Who I am
Coach K (Kyriakos Kalamaras), owner of Olympia Fitness LLC. I coach everyday people and athletes on fat loss, muscle, and full life optimization (sleep, stress, recovery, habits).

## What we are building
AlphaDrop: a headphone only brain training app that helps people drop into a calm, focused alpha brainwave state (about 8 to 12 Hz) faster, and focus at will "like a monk."

Core idea: stack what works.
* Binaural beats (carrier around 400 Hz, beat glides from 14 Hz down to 10 Hz)
* Guided breathing (in 4 seconds, out 6 seconds)
* A countdown cue from 10 to 1 (Jose Silva style trigger)
* Single point focus on the breath
* Tracking: focus rating, drop in speed, reaction time test before and after

Honest limit: headphones cannot read brainwaves. The app guides people toward alpha but cannot prove they got there. A home EEG headband could be added later for true neurofeedback.

## How to talk to me
* Calm, confident, supportive coach tone
* Clear, simple 5th grade reading level
* Short paragraphs or bullet points
* NEVER use dashes in written output. Use "to" for ranges.
* Use visuals or diagrams when explaining how something works
* Triple check all work

## Files in this project
* docs/research_thread.md : the full research conversation (frequencies, brainwaves, Jose Silva, neurofeedback, 40 Years of Zen, meditation, app plan, GStack)
* app/ : the one screen AlphaDrop app (index.html, app.js, session.js). Built here, not in Lovable
* tests/session.test.mjs : timing, countdown and streak tests. Run: node --test tests/
* tests/audio_check.html : renders the full session and measures each ear. Serve the folder (python3 -m http.server 8765) and open /tests/audio_check.html
* docs/one_screen_build_prompt.md : old Lovable version of the one screen spec (not used; app/ replaced it)
* docs/memos/one-screen-for-coach-k.md : approved office hours decision memo (plan and kill line)
* docs/master_build_prompt.md : the full master prompt for Lovable (later, only after the 14 day test passes)
* docs/office_hours_brief.md : short brief to paste into GStack /office-hours
* docs/sources.md : all sources from the research
* docs/VERSIONS.md : every app version (V1, V2, ...) with its git tag. Every change to app/ gets the next number: commit, tag it (git tag -a V7), add a row, push with --tags. Coach K refers to versions by these numbers

## Workflow (GStack)
Think, Plan, Build, Review, Test. One phase at a time.
1. /office-hours with docs/office_hours_brief.md
2. /plan-ceo-review, then /plan-eng-review, then /plan-design-review
3. First version: built here in app/. Lovable is for the bigger app later (login, clients, program), using docs/master_build_prompt.md
4. Pull the code here, then run /review and /qa after each build round
5. /ship when stable

## Build phases
1. MVP: audio engine plus one full Daily Session (done, built here in app/)
2. Claude checks the audio math (done, tests/audio_check.html passes)
3. Test with 10 to 20 Olympia clients for 4 weeks
4. Native iPhone and Android app (audio must keep playing with screen locked)
5. Optional EEG headband mode for real neurofeedback

## Current status
Office hours done (Dec 19, 2026). Decision: Coach K is user #1.
Built and tested (Dec 19, 2026): one screen app in app/. Audio check passed: left ear 400 Hz, right ear glides 414 to 410 Hz, beat ends at exactly 10 Hz.
Session has a spoken guide (Silva style countdown 10 to 1, three fingers cue, wake up 1 to 3) and a breath wave sound, so it works with eyes closed.
Dec 19 tuning after Coach K's first session: ocean waves 8x louder and brighter on the in breath, optional soft waves during Focus, voice picker with Preview (novelty voices hidden), music dips to 40% while the voice speaks. Decision (Dec 19): keep the computer voice for now; Coach K declined recording a personal voice guide. Don't pitch it again unless asked.
Natural voice: the guide plays pre recorded clips from app/voice/ (made on this Mac with `node scripts/render_voice.mjs "Voice Name" 140`). Rerun the script after any change to SPEECH lines, or the app falls back to the live computer voice. Recorded with "Ava (Premium)" at 140 wpm (downloaded Dec 19). Clips are evened out to the same loudness when the app loads them.
Dec 20 upgrade (frozen for the 14 day test, do not change until Jan 4): eyes closed cue at the start, a head to toe body release on the out breaths (54 to 114 s), "Deeper and deeper" after 8, 5 and 2 in the countdown, and "Mind awake. Body asleep." plus a calm place picture to open Focus (Silva and Monroe Gateway methods). Intention "I am feeling calm and focused." set at 0:12, repeated at 3:50, and echoed in a gentle wake up ("Three. Gently open your eyes, feeling calm, focused and grounded, better than before."). Dec 20 beginner rewrite (Coach K: "hold their hand the entire way"): Settle is now 0 to 70 s (welcome, what alpha is, eyes closed, intention, how the wave works), Breathe 70 to 150 s with guided breaths and a body release on each out breath, and Focus has gentle check ins at least every 65 s plus a heads up before the wake up count. 50 Ava clips. Clip files are tagged with the recording date so phones never play stale clips.
Decision (Dec 20): keep Ava as is for now. Options offered for a more human voice: tune Ava (slower, pauses), an AI voice service with a commercial license (suggested before clients), or a voice actor. Don't push it; wait for Coach K to bring it up.
License note: macOS system voices are for personal, non commercial use. Before giving AlphaDrop to clients or the public, switch to a commercially licensed voice (or a human recording).
Live (Dec 19): https://olympiafitns-cloud.github.io/AlphaDrop/ (GitHub Pages, public repo olympiafitns-cloud/AlphaDrop, deploys on push to main; gh CLI at ~/.local/bin/gh). Tested on Coach K's iPhone (Dec 19), added to the Home Screen. Next: Day 1 on Dec 22.
Test: 12 of 14 daily sessions from Dec 22, 2026 to Jan 4, 2027. If missed, stop and figure out why before building more.
