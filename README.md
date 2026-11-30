# Rehab Together

A hackathon prototype for multidisciplinary paediatric rehabilitation. A caregiver describes an everyday routine, reviews what was captured, and chooses whether to share it. The therapy team can compare shared notes and review suggested links to six existing demo goals.

## Start for judging

```sh
docker compose up --build
```

Open http://localhost:8080. No environment file, packages to install inside the app, or API keys are required. The build pulls the Python base image if needed. Without Docker, run `python3 server.py` using Python 3.12. The server uses the Python standard library. Voice capture and playback, goal matching, and demo storage run in the browser.

## Try the demo

1. Open Caregiver and choose Try the sample. The sample contains Tamil mixed with English.
2. Correct a detail using Edit text, or try Correct by voice and say “He fastened the left shoe himself. I put on the right shoe.”
3. Confirm and save privately. Check Therapy team to verify the note stays private.
4. Return to Caregiver and share the note. In Therapy team, open a goal to inspect its supporting excerpt. Use the comparison panel to compare two observations about getting ready for school.

Chrome-family browsers with available speech services can offer live transcription and read-back. Browser speech recognition may use the browser vendor's online service and can struggle with accents, noise, or switches between languages mid-sentence. The selector sets the recognition locale and requests a matching read-back voice. The app reads back the captured wording and does not translate it. The sample is a scripted transcript with optional device playback. Live correction understands the demonstrated shoe correction; edit text for other corrections. The app preserves partial results where available and offers a retry or typed edit.

Goal suggestions use local phrase matching. They are reviewable examples, not clinical assessments. Demo data is stored in the browser. The two views simulate a handoff in the same browser and do not implement authentication or cross-device sharing. Use fictional data only.

## Demo the two-way follow-up

After sharing an observation, open its card under **Therapy team → Shared timeline**. Dictate or type one therapist reply, review it, and select **Send therapist reply**. For example, “Next time, could you tell me whether he held the bench with one hand or both?”

In **Caregiver**, find the same observation and select **Listen to therapist reply**, or read it on screen. Dictate or type the answer, review it, and select **Send caregiver answer**. Both messages appear on the same observation in both views and persist across refreshes in that browser. The language selector in Caregiver also controls therapist dictation. Playback uses the locale selected when the message was sent.
