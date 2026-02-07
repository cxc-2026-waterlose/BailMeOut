import { create } from 'zustand';

interface AppState {
    isRecording: boolean;
    transcript: string[];
    partialTranscript: string;
    isSafe: boolean;
    safeword: string;
    isFakeCallActive: boolean;
    triggerContext: string;
    setIsRecording: (isRecording: boolean) => void;
    addTranscript: (text: string) => void;
    clearTranscript: () => void;
    setPartialTranscript: (text: string) => void;
    setSafetyStatus: (isSafe: boolean) => void;
    setSafeword: (word: string) => void;
    setFakeCallActive: (active: boolean) => void;
    setTriggerContext: (context: string) => void;
}

export const useStore = create<AppState>((set) => ({
    isRecording: false,
    transcript: [],
    partialTranscript: '',
    isSafe: true,
    safeword: 'help', // Default safeword
    isFakeCallActive: false,
    triggerContext: 'verbal assault, threats, harassment, or dangerous situations',
    setIsRecording: (isRecording) => set({ isRecording }),
    addTranscript: (text) => set((state) => ({ transcript: [...state.transcript, text] })),
    clearTranscript: () => set({ transcript: [] }),
    setPartialTranscript: (text) => set({ partialTranscript: text }),
    setSafetyStatus: (isSafe) => set({ isSafe }),
    setSafeword: (word) => set({ safeword: word }),
    setFakeCallActive: (active) => set({ isFakeCallActive: active }),
    setTriggerContext: (context) => set({ triggerContext: context }),
}));
