import { create } from 'zustand';

interface AppState {
    isRecording: boolean;
    transcript: string[];
    isSafe: boolean;
    safeword: string;
    isFakeCallActive: boolean;
    setIsRecording: (isRecording: boolean) => void;
    addTranscript: (text: string) => void;
    setSafetyStatus: (isSafe: boolean) => void;
    setSafeword: (word: string) => void;
    setFakeCallActive: (active: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
    isRecording: false,
    transcript: [],
    isSafe: true,
    safeword: 'help', // Default safeword
    isFakeCallActive: false,
    setIsRecording: (isRecording) => set({ isRecording }),
    addTranscript: (text) => set((state) => ({ transcript: [...state.transcript, text] })),
    setSafetyStatus: (isSafe) => set({ isSafe }),
    setSafeword: (word) => set({ safeword: word }),
    setFakeCallActive: (active) => set({ isFakeCallActive: active }),
}));
