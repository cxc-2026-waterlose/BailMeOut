# BailMeOut

**BailMeOut** is a cross-platform intelligent personal safety app built with **React Native (Expo)**. It actively listens to your environment in the background, transcribes audio in real-time using **ElevenLabs**, and analyzes the context using **Google Gemini**. If it detects a threat such as verbal aggression or a specific *trigger word*, it automatically gives you a realistic fake phone call to give you a valid excuse to exit the situation.

## Features

- **🎙️ Background Audio Monitoring**: continuously listens to audio even when the app is minimized (Android).
- **📝 Real-time Transcription**: Uses **ElevenLabs Scribe v2** (via WebSocket) for ultra-low latency speech-to-text. You can see the live transcript on screen.
- **🧠 AI Safety Context Analysis**: **Google Gem3 1.5 Flash** analyzes conversation context for a specific topic or situation. For example, if it detects aggression or a threat, it triggers the fake call.
- **🆘 Trigger Word**: Instant activation when you say your custom trigger word.
- **📱 Fake Call Simulation**: A realistic incoming call screen with sound effects that give you an excuse to leave the situation!

## Tech Stack

- **Framework**: [Expo](https://expo.dev/) (React Native)
- **Speech-to-Text**: [ElevenLabs Realtime API](https://elevenlabs.io/)
- **Intelligence**: [Google Gemini API](https://ai.google.dev/)
- **State Management**: [Zustand](https://github.com/pmndrs/zustand)
- **Audio**: `expo-av`
- **File System**: `expo-file-system`

## Getting Started

### Prerequisites

You need API keys for the following services:
1. **ElevenLabs**: An API key with access to Realtime/Scribe models.
2. **Google Gemini**: An API key from Google AI Studio.

### Build & Run

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/BailMeOut.git
   cd BailMeOut
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Run the app:
   ```bash
   npx expo start
   ```

### Configuration

1. Open the app on your device (Simulator or Physical Device).
2. Tap **"Show Settings"**.
3. **Configure Keys and Trigger Word**
   - Create a `.env` file in the root directory:
     ```bash
     ELEVEN_LABS_API_KEY=your_key
     GEMINI_API_KEY=your_key
     ```
   - Set a **Trigger Word**.
4. Tap **"Hide Settings"**.

## Usage

1. **Start Monitoring**: Tap the big "Start Monitoring" button. The functionality works in the background (check permissions).
2. **Live Transcript**: Watch the real-time transcript appear on screen.
3. **Trigger**:
   - **Context**: If someone threatens you or the conversation turns aggressive, the AI will trigger the fake call.
   - **Trigger Word**: Say your trigger word clearly to trigger the call immediately.
4. **Bail Out**: When the fake call rings, answer it and use it as your excuse to leave!

## ⚠️ Privacy & Safety Note

This application records audio and sends it to third-party APIs (ElevenLabs, Google) for processing. Ensure you comply with local laws regarding audio recording and consent. This app is a proof-of-concept for safety demonstration purposes.
