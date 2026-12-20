# AlphaDrop Brief for GStack /office-hours

What: A headphone only app that trains people to drop into a calm, focused alpha brainwave state (8 to 12 Hz) faster, and focus on demand.

Who: Busy adults and athletes, starting with Olympia Fitness coaching clients. People who want less stress, better focus, and a simple daily mental training habit.

Problem: Meditation helps attention and stress, but most people quit because they cannot tell if it is working and it feels slow. Neurofeedback retreats like 40 Years of Zen cost about $16,000.

How it works:
* Binaural beats that glide from 14 Hz (beta) down to 10 Hz (alpha)
* Guided breathing (in 4, out 6)
* A countdown cue from 10 to 1 that becomes a personal trigger over time
* Single point focus on the breath; every wander and return counts as one rep
* An 8 week program that builds from 10 to 20 minutes, plus 2 minute Quick Drops
* Tracking: focus rating, drop in speed, and a reaction time test before and after

Honest constraints:
* Headphones cannot read brainwaves, so we cannot prove alpha was reached
* Research on binaural beats is mixed (2023 PLOS ONE review: 5 studies support entrainment, 8 contradict, 1 mixed)
* Meditation benefits are real but small to moderate
* Phone browsers may stop audio when the screen locks, so a native app is likely needed

Build plan: Lovable for the MVP (React, Web Audio API, Supabase), Claude Code plus GStack for review, QA, and the native app. Optional EEG headband mode later.

Questions I want pressure tested:
1. Is "headphone only" the right wedge, or should EEG headband support come sooner?
2. How do we show real progress without brainwave data?
3. Is this a standalone app or a feature inside the Olympia coaching app?
4. What is the smallest version worth testing with 10 to 20 clients?
