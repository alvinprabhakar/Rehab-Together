# Rehab Together

A voice-first diary for multidisciplinary paediatric rehabilitation.

Families see what happens during everyday routines such as dressing, meals, and play. Between therapy visits, details about what a child did independently, where they needed help, and what happened next can be hard to recall. Rehab Together lets a caregiver describe an observation once, review it, and share it with the therapy team. A therapist can ask a follow-up on the same note, and the caregiver can answer by voice or text.

## Start the prototype

From the repository folder containing `docker-compose.yml`, run:

```sh
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). The app starts without API keys or an `.env` file.

### Run without Docker

Use Python 3.12. The server uses the standard library, so there are no `pip` packages to install.

**Windows**

```powershell
py server.py
```

**macOS or Linux**

```sh
python3 server.py
```

Keep the terminal open while testing. Press `Ctrl+C` to stop the server.

## Two-minute judging walkthrough

| Step | What to do | Expected result |
| --- | --- | --- |
| 1. Save privately | In **Caregiver**, select **Try the sample**. Review the observation, then select **Confirm and save privately**. | The new note is marked **Private**. It stays out of the **Therapy team** timeline, which already contains sample entries. |
| 2. Share the observation | Select **Share with team** on the new note. Open **Therapy team → Shared timeline** and find the newest entry. | The sample suggests four goal links across physiotherapy, occupational therapy, behavioural therapy, and sensory integration. Open a link to see the words that support it. |
| 3. Ask a follow-up | Under **Follow-up** on the same note, dictate or type “Did he hold the bench with one hand or both?” Select **Send therapist reply**. | The therapist’s question appears on the observation. |
| 4. Answer as the caregiver | Switch to **Caregiver** and find **Follow-up** on that same note. Listen to or read the reply. Dictate or type “He held the bench with both hands,” then select **Send caregiver answer**. | Both messages appear in both views and persist after refreshing the page. |

## Try live voice

Select the voice language in **Caregiver**, then choose **Record an observation** or **Dictate by voice** on a follow-up. Allow microphone access, speak, and review the transcript before saving or sending. The language selector offers Indian English, Kannada, and Tamil. Accent, background noise, and switching languages mid-sentence can affect transcription.

Live transcription and read-back depend on the browser and its speech services. If voice is unavailable, use **Try the sample** or type directly. The entire two-way flow can be tested with typed replies and no API keys.

## How it works

- Python serves the app. The browser handles speech recognition and text-to-speech where available.
- Local phrase matching suggests links to preloaded goals across physiotherapy, occupational therapy, behavioural therapy, sensory integration, speech and language therapy, and vision rehabilitation. No paid AI model is required.
- Custom notes can save and share successfully even when the app shows **No matching therapy goal**. Try the built-in sample to see all four expected suggestions.

## Prototype scope

This is a same-browser demo. Switch between **Caregiver** and **Therapy team** in the same browser profile to test the handoff. Observations and replies are stored in that browser. Each shared observation supports one therapist reply and one caregiver answer.

Use fictional data only. Goal links are suggestions for therapist review.
