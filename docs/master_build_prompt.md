# AlphaDrop Master Build Prompt (paste into Lovable)

Build a mobile first web app called AlphaDrop. It helps people train their brain to drop into a calm, focused alpha state faster, using only headphones. Clean, calm design. Dark mode by default. Large, simple buttons. Written at a 5th grade reading level.

CORE AUDIO ENGINE (use the Web Audio API, no audio files for tones)
1. Binaural beat generator: two sine wave oscillators. Left ear plays the carrier frequency. Right ear plays the carrier plus the beat frequency. Use StereoPannerNode to hard pan each one.
2. Default carrier: 400 Hz. Let the user choose 400 Hz, 432 Hz, or 528 Hz in settings.
3. Beat ramp: each session starts at a 14 Hz beat (beta) and slowly glides down to a 10 Hz beat (alpha) over the first third of the session, then holds at 10 Hz. Use linearRampToValueAtTime so the change is smooth.
4. Optional background layer: rain, ocean, or pink noise, with its own volume slider.
5. Fade audio in over 5 seconds and out over 10 seconds. Never start loud.
6. Volume safety: cap the master volume and show a gentle warning if it is set high.
7. Before every session, show a "Headphones in?" check with a left ear and right ear test tone.

GUIDED SESSION FLOW
1. Settle (30 seconds): "Sit tall. Close your eyes."
2. Breath pacer (2 minutes): a slow growing and shrinking circle. Breathe in for 4 seconds, out for 6 seconds.
3. Countdown (1 minute): a calm voice counts from 10 down to 1. This is the user's personal cue.
4. Focus (rest of session): one focus point, the breath at the nose. A soft chime every few minutes reminds them to come back if their mind wandered.
5. Wake up (30 seconds): count up from 1 to 3, slowly open the eyes.

SESSION TYPES
1. Daily Session: 10, 15, or 20 minutes.
2. Quick Drop: 2 minutes. Three slow breaths plus the countdown. For use before workouts, calls, or studying.

8 WEEK PROGRAM
Weeks 1 to 2: 10 minutes daily. Weeks 3 to 4: 15 minutes. Weeks 5 to 8: 20 minutes plus Quick Drops during the day. Unlock each phase after 10 completed sessions.

TRACKING (after every session)
1. Focus rating from 1 to 10.
2. "How fast did you drop in?" Fast, Medium, or Slow.
3. Optional one line note.
4. A 30 second reaction time test before and after the session, so the user gets an objective focus score, not just a feeling.
5. Dashboard: streak, total minutes, focus rating trend, drop in speed trend, reaction time trend.

BACKEND
Use Supabase for login and data. Tables: profiles, sessions (date, type, length, carrier, focus rating, drop in speed, reaction time before and after, note), program progress.

SAFETY AND LANGUAGE
1. First launch screen: do not use while driving or operating machinery. People with epilepsy or a seizure history should talk to their doctor first.
2. Frame everything as focus and relaxation training. Make no medical or healing claims.

Build the audio engine and one complete Daily Session first. Then the tracking. Then the program and dashboard.
