import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { useStore } from '../store/useStore';
// Using require for circular dependency safety in loop
// import { elevenLabsService } from './elevenLabsService';

class AudioService {
    private recording: Audio.Recording | null = null;
    private isRecording: boolean = false;
    private retryCount: number = 0;

    async requestPermissions() {
        const { status } = await Audio.requestPermissionsAsync();
        return status === 'granted';
    }

    async startRecording() {
        if (this.isRecording) return;
        this.retryCount = 0;

        try {
            const permission = await this.requestPermissions();
            if (!permission) {
                console.error('Permission not granted');
                return;
            }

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

            this.startStreamLoop();

        } catch (err) {
            console.error('Failed to start recording', err);
            this.isRecording = false;
            useStore.getState().setIsRecording(false);
        }
    }

    private async startStreamLoop() {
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
            if (Platform.OS === 'web') {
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
            }

            return FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
        };

        const recordAndSend = async () => {
            if (!this.isRecording) return;

            try {
                // 1. Start recording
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

                // 2. Wait for chunk duration
                await new Promise(resolve => setTimeout(resolve, CHUNK_DURATION));

                if (!this.isRecording) {
                    // If stopped during wait
                    if (this.recording) {
                        try {
                            await this.recording.stopAndUnloadAsync();
                        } catch (e) {
                            // Ignore error if already stopped
                        }
                        this.recording = null;
                    }
                    return;
                }

                // 3. Stop recording
                await recording.stopAndUnloadAsync();

                // 4. Read file and send
                const uri = recording.getURI();
                if (uri) {
                    const base64 = await readBase64FromUri(uri);

                    // Send to ElevenLabs
                    const { elevenLabsService } = require('./elevenLabsService');
                    elevenLabsService.sendAudioChunk(base64);

                    // Clean up file
                    if (Platform.OS !== 'web') {
                        await FileSystem.deleteAsync(uri, { idempotent: true });
                    }
                }

                this.recording = null;
                this.retryCount = 0;

                // 5. Loop immediately
                recordAndSend();

            } catch (error) {
                console.error('Error in recording loop:', error);
                // Retry after small delay if error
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

        if (this.recording) {
            try {
                await this.recording.stopAndUnloadAsync();
            } catch (e) {
                console.log('Error stopping recording', e);
            }
            this.recording = null;
        }
        console.log('Recording stopped');
    }
}

export const audioService = new AudioService();
