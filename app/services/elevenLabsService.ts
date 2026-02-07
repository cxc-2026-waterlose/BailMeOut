import { useStore } from '../store/useStore';
import { geminiService } from './geminiService';

class ElevenLabsService {
    private ws: WebSocket | null = null;
    private isConnected: boolean = false;
    private apiKey: string | null = null;

    setApiKey(key: string) {
        this.apiKey = key;
    }

    connect() {
        if (this.isConnected || !this.apiKey) return;

        // TODO: Verify exact endpoint for ElevenLabs Realtime STT (Scribe)
        // Assuming a standard structure based on their other APIs
        const url = `wss://api.elevenlabs.io/v1/speech-to-text?api_key=${this.apiKey}`;

        this.ws = new WebSocket(url);

        this.ws.onopen = () => {
            console.log('Connected to ElevenLabs STT');
            this.isConnected = true;
        };

        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data as string);
                // Assuming data structure: { text: "transcription", is_final: boolean }
                // Adjust based on actual API response
                if (data.text) {
                    console.log('Transcript:', data.text);
                    useStore.getState().addTranscript(data.text);

                    // Trigger Gemini check
                    geminiService.checkSafety(data.text);
                }
            } catch (e) {
                console.error('Error parsing message', e);
            }
        };

        this.ws.onerror = (e) => {
            console.error('ElevenLabs WS Error', e);
        };

        this.ws.onclose = () => {
            console.log('ElevenLabs WS Closed');
            this.isConnected = false;
            this.ws = null;
        };
    }

    sendAudioChunk(base64Audio: string) {
        if (!this.isConnected || !this.ws) return;

        // Send audio chunk
        // Check API docs for specific message format (JSON vs Binary)
        // Often it's a JSON with "audio_data"
        this.ws.send(JSON.stringify({
            audio_data: base64Audio,
            // sample_rate? encoding?
        }));
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
            this.isConnected = false;
        }
    }
}

export const elevenLabsService = new ElevenLabsService();
