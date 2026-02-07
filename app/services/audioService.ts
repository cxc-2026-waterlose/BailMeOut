import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { useStore } from '../store/useStore';
// Using require for circular dependency safety in loop
// import { elevenLabsService } from './elevenLabsService';

class AudioService {
    private recording: Audio.Recording | null = null;
    private isRecording: boolean = false;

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
                        mimeType: 'audio/wav',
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
                    const base64 = await FileSystem.readAsStringAsync(uri, {
                        encoding: 'base64',
                    });

                    // Send to ElevenLabs
                    const { elevenLabsService } = require('./elevenLabsService');
                    elevenLabsService.sendAudioChunk(base64);

                    // Clean up file
                    await FileSystem.deleteAsync(uri, { idempotent: true });
                }

                this.recording = null;

                // 5. Loop immediately
                recordAndSend();

            } catch (error) {
                console.error('Error in recording loop:', error);
                // Retry after small delay if error
                setTimeout(recordAndSend, 1000);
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
