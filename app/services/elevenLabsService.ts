import { Platform } from 'react-native';
import { useStore } from '../store/useStore';
import { geminiService } from './geminiService';
import { Scribe, AudioFormat, RealtimeEvents } from '@elevenlabs/client';

class ElevenLabsService {
    private connection: any = null;
    private isConnected: boolean = false;
    private apiKey: string | null = null;
    private modelId: string = 'scribe_v2_realtime';
    private usesBrowserMic: boolean = false;

    setApiKey(key: string) {
        this.apiKey = key;
    }

    private async getSignedToken(): Promise<string | null> {
        if (!this.apiKey) return null;
        try {
            const response = await fetch(
                "https://api.elevenlabs.io/v1/single-use-token/realtime_scribe",
                {
                    method: "POST",
                    headers: {
                        "xi-api-key": this.apiKey,
                    },
                }
            );

            if (!response.ok) {
                console.error('Failed to get token', response.statusText);
                return null;
            }

            const data = await response.json();
            return data.token;
        } catch (e) {
            console.error('Error fetching token', e);
            return null;
        }
    }

    async connect() {
        if (this.isConnected || !this.apiKey) return;

        try {
            const token = await this.getSignedToken();
            if (!token) {
                console.error('Could not get authentication token');
                return;
            }

            if (Platform.OS === 'web') {
                this.usesBrowserMic = true;
                this.connection = await Scribe.connect({
                    token: token,
                    modelId: this.modelId,
                    languageCode: 'eng',
                    microphone: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                        channelCount: 1,
                    },
                });
            } else {
                this.usesBrowserMic = false;
                this.connection = await Scribe.connect({
                    token: token,
                    modelId: this.modelId,
                    audioFormat: AudioFormat.PCM_16000,
                    sampleRate: 16000,
                    languageCode: 'eng',
                });
            }

            this.connection.on(RealtimeEvents.PARTIAL_TRANSCRIPT, (data: any) => {
                if (data.text) {
                    console.log('Partial:', data.text);
                    useStore.getState().setPartialTranscript(data.text);
                    geminiService.processTranscript(data.text, true);
                }
            });

            this.connection.on(RealtimeEvents.COMMITTED_TRANSCRIPT, (data: any) => {
                if (data.text) {
                    console.log('Committed:', data.text);
                    useStore.getState().setPartialTranscript('');
                    useStore.getState().addTranscript(data.text);

                    // Trigger local check and buffer for Gemini
                    geminiService.processTranscript(data.text, false);
                }
            });

            this.connection.on(RealtimeEvents.OPEN, () => {
                console.log('Connected to ElevenLabs Scribe');
                this.isConnected = true;
                geminiService.startMonitoring();
            });

            this.connection.on(RealtimeEvents.CLOSE, () => {
                console.log('ElevenLabs Scribe Closed');
                this.isConnected = false;
                this.connection = null;
                geminiService.stopMonitoring();
                const remainingPartial = useStore.getState().partialTranscript;
                if (remainingPartial) {
                    useStore.getState().addTranscript(remainingPartial);
                }
                useStore.getState().setPartialTranscript('');
            });

            this.connection.on(RealtimeEvents.ERROR, (error: any) => {
                console.error('ElevenLabs Scribe Error', error);
            });

        } catch (e) {
            console.error('Failed to connect to Scribe', e);
        }
    }

    sendAudioChunk(base64Audio: string) {
        if (!this.isConnected || !this.connection) return;
        if (this.usesBrowserMic) return;

        try {
            this.connection.send({
                audioBase64: base64Audio
            });
        } catch (e) {
            console.error('Error sending audio chunk', e);
        }
    }

    disconnect() {
        if (this.connection) {
            this.connection.close();
            this.connection = null;
            this.isConnected = false;
            this.usesBrowserMic = false;
            const remainingPartial = useStore.getState().partialTranscript;
            if (remainingPartial) {
                useStore.getState().addTranscript(remainingPartial);
            }
            useStore.getState().setPartialTranscript('');
        }
    }
}

export const elevenLabsService = new ElevenLabsService();

