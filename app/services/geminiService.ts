import { GoogleGenerativeAI } from '@google/generative-ai';
import { useStore } from '../store/useStore';

class GeminiService {
    private genAI: GoogleGenerativeAI | null = null;
    private model: any = null;
    private isInitialized: boolean = false;
    private buffer: string = "";
    private intervalId: NodeJS.Timeout | null = null;
    private readonly ANALYSIS_INTERVAL = 10 * 1000; // 10 seconds

    initialize(apiKey: string) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });
        this.isInitialized = true;
    }

    startMonitoring() {
        if (this.intervalId) return;
        this.buffer = "";
        this.intervalId = setInterval(() => {
            this.analyzeBufferedText();
        }, this.ANALYSIS_INTERVAL);
        console.log('Gemini monitoring started');
    }

    stopMonitoring() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.buffer = ""; // Optionally clear or do one last check? User said "only sends... every 20s", implies stopping stops it.
        console.log('Gemini monitoring stopped');
    }

    async processTranscript(text: string) {
        if (!this.isInitialized) return;

        const { safeword, setFakeCallActive, isFakeCallActive } = useStore.getState();

        // 1. Immediate Safeword Check (Local) - check purely on the new chunk
        if (text.toLowerCase().includes(safeword.toLowerCase())) {
            console.log('Safeword detected!');
            setFakeCallActive(true);
            return;
        }

        // Add to buffer for Gemini analysis
        this.buffer += text + " ";
    }

    private async analyzeBufferedText() {
        if (!this.isInitialized || !this.model || !this.buffer.trim()) return;

        const { isFakeCallActive, setFakeCallActive, triggerContext } = useStore.getState();

        // Don't check if already active
        if (isFakeCallActive) {
            this.buffer = ""; // Clear buffer to avoid backlog
            return;
        }

        const textToAnalyze = this.buffer;
        this.buffer = ""; // Clear buffer immediately so new text goes into next batch

        // 2. Gemini Context Analysis
        try {
            console.log('Running Gemini Analysis on buffered text...');
            const prompt = `
        Analyze the following text to see if it matches the following context: "${triggerContext}".
        Respond with ONLY a JSON object: { "unsafe": boolean, "reason": "short explanation" }.
        
        Text: "${textToAnalyze}"
      `;

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const textResponse = response.text();

            // Clean up markdown code blocks if present
            const cleanJson = textResponse.replace(/^```json\n|\n```$/g, '');
            const analysis = JSON.parse(cleanJson);

            if (analysis.unsafe) {
                console.log('Context detected:', analysis.reason);
                setFakeCallActive(true);
            }

        } catch (e) {
            console.error('Gemini Analysis Error', e);
        }
    }
}

export const geminiService = new GeminiService();
