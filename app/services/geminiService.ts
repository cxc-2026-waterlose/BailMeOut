import { GoogleGenerativeAI } from '@google/generative-ai';
import { useStore } from '../store/useStore';

class GeminiService {
    private genAI: GoogleGenerativeAI | null = null;
    private model: any = null;
    private isInitialized: boolean = false;
    private buffer: string = "";
    private currentPartial: string = "";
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
        this.currentPartial = "";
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
        this.buffer = "";
        this.currentPartial = "";
        console.log('Gemini monitoring stopped');
    }

    async processTranscript(text: string, isPartial: boolean = false) {
        if (!this.isInitialized) return;

        const { safeword, setFakeCallActive, isFakeCallActive } = useStore.getState();

        // 1. Immediate Safeword Check (Local) - check purely on the new chunk
        if (text.toLowerCase().includes(safeword.toLowerCase())) {
            console.log('Safeword detected!');
            setFakeCallActive(true);
            return;
        }

        if (isPartial) {
            this.currentPartial = text;
        } else {
            // Committed text
            this.buffer += text + " ";
            this.currentPartial = ""; // Clear partial as it is now committed
        }
    }

    private async analyzeBufferedText() {
        // Combine committed buffer and current partial
        const textToAnalyze = (this.buffer + " " + this.currentPartial).trim();

        if (!this.isInitialized || !this.model || !textToAnalyze) return;

        const { isFakeCallActive, setFakeCallActive, triggerContext } = useStore.getState();

        // Don't check if already active
        if (isFakeCallActive) {
            this.buffer = "";
            this.currentPartial = "";
            return;
        }

        // We only clear the committed buffer, not the partial (unless it became committed)
        // Actually, if we analyze it, we might want to carry over the partial?
        // But wait, if we clear buffer, we lose history. 
        // The requirement is "buffer... every 20s" (or 10s here).
        // If we clear buffer, we lose context for next partial.
        // Let's keep logic simple: Clear buffer after analysis to avoid infinite growth/re-analysis of same old text.
        // But keep currentPartial as is (it will be replaced by next partial update).

        this.buffer = "";

        // 2. Gemini Context Analysis
        try {
            console.log('Running Gemini Analysis on buffered text...');
            const prompt = `
        Analyze the following text to see if it contains the following context: "${triggerContext}".
        Respond with ONLY a JSON object: { "hasContext": boolean, "reason": "short explanation" }.
        
        Text: "${textToAnalyze}"
      `;
            console.log('Prompt:', prompt);

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const textResponse = response.text();

            console.log('Response:', textResponse);

            // Clean up markdown code blocks if present
            const cleanJson = textResponse.replace(/^```json\n|\n```$/g, '');
            const analysis = JSON.parse(cleanJson);

            if (analysis.hasContext) {
                console.log('Context detected:', analysis.reason);
                setFakeCallActive(true);
            }

        } catch (e) {
            console.error('Gemini Analysis Error', e);
        }
    }
}

export const geminiService = new GeminiService();
