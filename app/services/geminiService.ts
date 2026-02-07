import { GoogleGenerativeAI } from '@google/generative-ai';
import { useStore } from '../store/useStore';

class GeminiService {
    private genAI: GoogleGenerativeAI | null = null;
    private model: any = null;
    private isInitialized: boolean = false;

    initialize(apiKey: string) {
        this.genAI = new GoogleGenerativeAI(apiKey);
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        this.isInitialized = true;
    }

    async checkSafety(text: string) {
        if (!this.isInitialized || !this.model) return;

        const { safeword, setFakeCallActive, isFakeCallActive } = useStore.getState();

        // 1. Immediate Safeword Check (Local)
        if (text.toLowerCase().includes(safeword.toLowerCase())) {
            console.log('Safeword detected!');
            setFakeCallActive(true);
            return;
        }

        // Don't check if already active
        if (isFakeCallActive) return;

        // 2. Gemini Context Analysis
        try {
            const prompt = `
        Analyze the following text for unsafe context such as verbal assault, threats, harassment, or dangerous situations.
        Respond with ONLY a JSON object: { "unsafe": boolean, "reason": "short explanation" }.
        
        Text: "${text}"
      `;

            const result = await this.model.generateContent(prompt);
            const response = await result.response;
            const textResponse = response.text();

            // Clean up markdown code blocks if present
            const cleanJson = textResponse.replace(/^```json\n|\n```$/g, '');
            const analysis = JSON.parse(cleanJson);

            if (analysis.unsafe) {
                console.log('Unsafe context detected:', analysis.reason);
                setFakeCallActive(true);
            }

        } catch (e) {
            console.error('Gemini Analysis Error', e);
        }
    }
}

export const geminiService = new GeminiService();
