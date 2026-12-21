# AlphaDrop versions

Every change to the app gets the next version number. Each one is saved as a git tag (V1, V2, ...), so we can look at, compare, or bring back any older version.

Live now: **V7**

| Version | Date | Save | What changed | How it starts and ends |
|---|---|---|---|---|
| V1 | Dec 19 | 3346fd2 | First version. 10 minute session: settle, breathe with the ocean wave, Silva countdown 10 to 1, three fingers cue, focus on the breath, wake up 1 to 3. Ava (Premium) voice, 21 lines. Tested on Coach K's iPhone. | "Sit tall. Close your eyes..." / "Three. Eyes open. Wide awake, feeling better than before." |
| V2 | Dec 20 | 1e5ac98 | Deeper drop: eyes closed cue, head to toe body release on the out breaths, "Deeper and deeper" after 8, 5 and 2, "Mind awake. Body asleep.", calm place picture. 33 lines. | "Sit tall. Close your eyes now, and keep them closed until the end..." |
| V3 | Dec 20 | 5f4e9d2 | Intention "I am feeling calm and focused." at 0:12, repeated at 3:50, and echoed at the end. 35 lines. | Ends: "Three. Eyes open. Wide awake, calm and focused, feeling better than before." |
| V4 | Dec 20 | 41dc581 | Gentle wake up. | Ends: "Three. Gently open your eyes, feeling calm, focused and grounded, better than before." |
| V5 | Dec 20 | 4ae2faa | Fix: phones could play old saved voice clips under the new script (the wake up count played at 3:50). Clips are now tagged with their recording date. | Same as V4 |
| V6 | Dec 20 | fd90401 | Beginner guide: Ava welcomes people, explains alpha and the wave, guides each breath, relaxes the body on each out breath, and checks in about once a minute during Focus. Settle is now 0 to 70 s, Breathe 70 to 150 s. 50 Ava clips. | "Welcome. Find a comfortable seat..." / same gentle wake up |
| V7 | Dec 20 | (this save) | Voice fix after Coach K's silent session on the phone: each Ava line loads on its own with 3 tries (V6 dropped the whole voice if one line failed), the scripts are tagged with the version so the phone never mixes old and new files, the clock starts only after Ava is ready, and the Headphones screen shows "Voice guide: Ava is ready" before you begin. Version number shown at the bottom of the home screen. | Same as V6 |

## How to use this

* To look at an old version online: https://github.com/olympiafitns-cloud/AlphaDrop/tree/V1 (change V1 to any version).
* To compare two versions: https://github.com/olympiafitns-cloud/AlphaDrop/compare/V5...V6
* To bring back an old version: ask Claude "go back to V3". It becomes a new version number (for example V7 = V3 again), so nothing is ever lost.

## Rule for every new change

1. Make the change, run every test (node tests and the audio check).
2. Save it (commit), then tag it with the next number: `git tag -a V7 -m "V7 (date): what changed"`.
3. Add a row to the table above and update "Live now".
4. Push the save and the tag: `git push origin main --tags`.

Notes only changes (no change to app/) do not get a new number.
