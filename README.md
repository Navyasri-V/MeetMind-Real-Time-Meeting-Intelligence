# MeetMind – Real-Time Meeting Intelligence
 
MeetMind is a web app that transcribes a meeting as people speak and picks out what matters:
action items, decisions, questions and risks.
 
**Live app:** https://meetmind-real-time-meeting-intellig.vercel.app
 
## The problem
Taking notes during a meeting pulls you out of the conversation, and tasks are easily forgotten
afterwards. MeetMind keeps a running record so you can focus on the discussion.
 
## Features
- **Live transcription** in English (India, US, UK) and Hindi
- **Action items** with owner and due date when they can be identified
- **Decisions, open questions, and risks and blockers**
- **Keywords** that come up repeatedly
- **Talk share** showing each speaker's portion of the words
- **Meeting timer** and live counts
- **Manual entry and line deletion** to correct the record
- **Export** of notes as a Markdown file
- **Automatic saving** in your browser
- **AI summary** (optional, needs to be enabled by the app owner)
 
## How to use
1. Open the app in Chrome or Edge.
2. Choose a language and add the speakers' names.
3. Click **Start listening** and allow the microphone.
4. Select who is talking under **Speaking now**.
5. Review the insights as the meeting goes on.
6. Click **Stop**, then **Export notes**.
 
To try it without a microphone, click **Load demo**.
 
## How it works
The browser's speech recognition turns audio into text. English keyword rules then sort
each sentence into action items, decisions, questions and risks. The optional AI summary
sends the transcript to Anthropic's Claude through a server function.
 
## Built with
- HTML, CSS and JavaScript (no framework)
- Web Speech API for transcription
- Browser local storage for saving notes
- Vercel serverless function and Anthropic API for the AI summary
 
## Project structure
    public/index.html    page layout
    public/styles.css    design
    public/app.js        transcription and screen updates
    public/analyzer.js   rules that find the insights
    api/summarize.js     AI summary
    tests/               automated tests
 
## Privacy
- Tell everyone in the meeting before you record.
- Your browser's speech service may send audio to its provider (for example, Google in Chrome).
- Notes stay in your browser. There are no accounts or database.
- The transcript is sent to Anthropic only when you request an AI summary.
 
## Limitations
- It hears only your microphone. Others on a call are picked up only if your speakers are audible to it.
- It does not recognise voices, so you select the speaker.
- Insight detection is English only and can miss or mislabel items. Hindi is transcribed only.
- It is designed for one user in one browser.