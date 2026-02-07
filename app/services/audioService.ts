import { Audio } from 'expo-av';
import { Platform } from 'react-native';
import { useStore } from '../store/useStore';
import LiveAudioStream from 'react-native-live-audio-stream';
import * as FileSystem from 'expo-file-system/legacy';

class AudioService {
    private isRecording: boolean = false;
    // web only
    private recording: Audio.Recording | null = null;
    private retryCount: number = 0;

    async requestPermissions() {
        const { status } = await Audio.requestPermissionsAsync();
        return status === 'granted';
    }

    async startRecording() {
        if (this.isRecording) return;

        try {
            const permission = await this.requestPermissions();
            if (!permission) {
                console.error('Permission not granted');
                return;
            }

            // Keep audio mode config for both, as it handles background audio etc.
            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
                staysActiveInBackground: true,
                shouldDuckAndroid: true,
                playThroughEarpieceAndroid: false,
            });

            this.isRecording = true;
            useStore.getState().setIsRecording(true);
            console.log('Recording started');

            if (Platform.OS === 'web') {
                this.startWebRecordingLoop();
            } else {
                this.startMobileStreaming();
            }

        } catch (err) {
            console.error('Failed to start recording', err);
            this.isRecording = false;
            useStore.getState().setIsRecording(false);
        }
    }

    private startMobileStreaming() {
        const options = {
            sampleRate: 16000,  // default is 44100 but 32000 is adequate for accurate voice recognition
            channels: 1,        // 1 or 2, default 1
            bitsPerSample: 16,  // 8 or 16, default 16
            audioSource: 6,     // android only (see below)
            bufferSize: 4096,   // default is 2048
            wavFile: 'test.wav' // default is 'test.wav'
        };

        LiveAudioStream.init(options);

        LiveAudioStream.on('data', (data: string) => {
            // data is base64 encoded pcm
            // We need to send this to ElevenLabs. 
            // Note: ElevenLabs expects specific format. The raw PCM might need headers or be supported as is if we configure the socket correctly, 
            // but previously we were sending base64 of a wav file (which has headers). 
            // Requires checking if ElevenLabs supports raw PCM stream or if we need to wrap it.
            // Usually streaming endpoints support raw PCM if specified.
            // For now, assuming the loop in `elevenLabsService` handles it or we might need to adjust `elevenLabsService` if it expects a full WAV file.
            // However, `react-native-live-audio-stream` sends raw PCM chunks.

            // Dynamic import to avoid circular dependency issues if any
            const { elevenLabsService } = require('./elevenLabsService');
            elevenLabsService.sendAudioChunk(data);
        });

        LiveAudioStream.start();
    }

    private async startWebRecordingLoop() {
        // Chunk duration in ms
        const CHUNK_DURATION = 5000;

        const getWebMimeType = () => {
            const mediaRecorder = (globalThis as { MediaRecorder?: any }).MediaRecorder;
            if (!mediaRecorder || typeof mediaRecorder.isTypeSupported !== 'function') {
                return undefined;
            }
            const candidates = [
                'audio/webm;codecs=opus',
                'audio/webm',
                'audio/ogg;codecs=opus',
                'audio/ogg',
            ];
            return candidates.find(type => mediaRecorder.isTypeSupported(type));
        };

        const readBase64FromUri = async (uri: string) => {
            const response = await fetch(uri);
            const blob = await response.blob();
            return await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onerror = () => reject(reader.error);
                reader.onloadend = () => {
                    const result = reader.result;
                    if (typeof result !== 'string') {
                        reject(new Error('Failed to read audio blob'));
                        return;
                    }
                    const base64 = result.split(',')[1] ?? '';
                    resolve(base64);
                };
                reader.readAsDataURL(blob);
            });
        };

        const recordAndSend = async () => {
            if (!this.isRecording) return;

            try {
                const recordingOptions: Audio.RecordingOptions = {
                    android: {
                        extension: '.wav',
                        outputFormat: Audio.AndroidOutputFormat.DEFAULT,
                        audioEncoder: Audio.AndroidAudioEncoder.AAC,
                        sampleRate: 16000,
                        numberOfChannels: 1,
                        bitRate: 128000,
                    },
                    ios: {
                        extension: '.wav',
                        audioQuality: Audio.IOSAudioQuality.HIGH,
                        sampleRate: 16000,
                        numberOfChannels: 1,
                        bitRate: 128000,
                        linearPCMBitDepth: 16,
                        linearPCMIsBigEndian: false,
                        linearPCMIsFloat: false,
                    },
                    web: {
                        mimeType: getWebMimeType(),
                        bitsPerSecond: 128000,
                    },
                };

                const { recording } = await Audio.Recording.createAsync(recordingOptions);
                this.recording = recording;

                await new Promise(resolve => setTimeout(resolve, CHUNK_DURATION));

                if (!this.isRecording) {
                    if (this.recording) {
                        try {
                            await this.recording.stopAndUnloadAsync();
                        } catch (e) { }
                        this.recording = null;
                    }
                    return;
                }

                await recording.stopAndUnloadAsync();
                const uri = recording.getURI();
                if (uri) {
                    const base64 = await readBase64FromUri(uri);
                    const { elevenLabsService } = require('./elevenLabsService');
                    elevenLabsService.sendAudioChunk(base64);
                }

                this.recording = null;
                this.retryCount = 0;
                recordAndSend();

            } catch (error) {
                console.error('Error in web recording loop:', error);
                this.retryCount += 1;
                if (this.retryCount < 3) {
                    setTimeout(recordAndSend, 1000);
                } else {
                    this.isRecording = false;
                    useStore.getState().setIsRecording(false);
                }
            }
        };

        recordAndSend();
    }

    async stopRecording() {
        this.isRecording = false;
        useStore.getState().setIsRecording(false);

        if (Platform.OS === 'web') {
            if (this.recording) {
                try {
                    await this.recording.stopAndUnloadAsync();
                } catch (e) {
                    console.log('Error stopping web recording', e);
                }
                this.recording = null;
            }
        } else {
            try {
                LiveAudioStream.stop();
            } catch (e) {
                console.log('Error stopping live audio stream', e);
            }
        }
        console.log('Recording stopped');
    }
}

export const audioService = new AudioService();
