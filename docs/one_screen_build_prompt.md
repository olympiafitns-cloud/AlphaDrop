# AlphaDrop One Screen Build Prompt (paste into Lovable)

NOT USED: on Dec 19, 2026 we built the one screen app directly in app/ instead of Lovable. Kept for reference only.

Use this instead of master_build_prompt.md for the first build. It matches the approved memo in docs/memos/one-screen-for-coach-k.md. Copy everything below the line.

---

Build a mobile first web app called AlphaDrop. It is for ONE user (me) and does ONE thing: a guided 10 minute focus session with headphones. Keep it small. Do not add login, a database, accounts, a program, extra session types, or settings beyond what is listed here.

LOOK AND FEEL
* Dark mode only. Calm colors (deep navy background, soft teal accent). Large text, large buttons.
* Simple words, 5th grade reading level.
* Works well on an iPhone screen held upright.

SCREENS (in this order)
1. Safety screen (first launch only, remember with local storage): "Do not use while driving or using machinery. If you have epilepsy or a seizure history, talk to your doctor first." Button: "I understand".
2. Home: big "Start Session" button, current day streak, and the session log below it.
3. Headphone check: "Headphones in?" Button "Play left" plays a 400 Hz tone in the LEFT ear only for 2 seconds. Button "Play right" plays it in the RIGHT ear only. Then "Both sound right" continues to the session.
4. Session (one full screen view that changes with each step, see below).
5. Log: three questions, then back to Home.

AUDIO ENGINE (Web Audio API only, no audio files)
* Create the AudioContext only when the user taps "Start Session" (phones block audio before a tap).
* Two sine wave oscillators.
  * Left oscillator: 400 Hz, through a StereoPannerNode set to full left (pan minus 1).
  * Right oscillator: starts at 414 Hz, through a StereoPannerNode set to full right (pan plus 1).
* The difference between the ears is the beat. It starts at 14 Hz and glides to 10 Hz:
  * At session start, set the right oscillator to 414 Hz.
  * Use linearRampToValueAtTime to move the right oscillator to 410 Hz at 200 seconds (the first third of 600 seconds). Then hold at 410 Hz.
  * The left oscillator never changes from 400 Hz.
* Both go into one master GainNode. The master gain never goes above 0.25.
* Fade in: master gain goes from 0.0001 to 0.25 over the first 5 seconds (use exponentialRampToValueAtTime or linearRampToValueAtTime).
* Fade out: over the last 10 seconds, gain goes down to 0.0001, then stop the oscillators.
* A volume slider is fine, but its top value is 0.25.
* Ask for a screen Wake Lock during the session so the screen stays on. Show a small note: "Keep this screen open. Turn off silent mode."

SESSION FLOW (600 seconds total, timed from the AudioContext clock, not setInterval drift)
1. Settle, 0:00 to 0:30 (30 seconds). Text: "Sit tall. Close your eyes."
2. Breathe, 0:30 to 2:30 (120 seconds). A circle grows for 4 seconds ("Breathe in") and shrinks for 6 seconds ("Breathe out"). That is a 10 second cycle, 12 cycles total.
3. Countdown, 2:30 to 3:30 (60 seconds). Show a large number from 10 down to 1, one number every 6 seconds. Text under it: "Drop deeper with each number."
4. Focus, 3:30 to 9:30 (360 seconds). Text: "Rest your attention on the breath at your nose. If your mind wanders, come back. That is one rep." Play a soft chime every 2 minutes (at 5:30 and 7:30): a short 880 Hz sine in both ears, gain 0.08, 1.5 second fade out.
5. Wake up, 9:30 to 10:00 (30 seconds). Show 1, then 2, then 3, ten seconds each. Text: "Slowly open your eyes." The audio fade out happens here.
* Show a thin progress bar and the time left. Add a small "End early" button. Ending early still goes to the log but marks the session as not complete.

LOG (after every session)
1. "How focused were you?" 1 to 10 (big tap buttons).
2. "How fast did you drop in?" Fast, Medium, Slow.
3. "Anything to note?" One line, optional.
* Save to local storage: date, time, complete (yes or no), focus rating, drop in speed, note.
* Home shows the log newest first, and the streak = days in a row with at least one complete session.
* Add an "Export log" button that copies the log as plain text.

LANGUAGE RULES
* This is focus and relaxation training. Make no medical or healing claims.

Build it all in this first pass. It should be one simple app I can open on my phone and use tonight.
