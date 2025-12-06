import { GoogleGenAI } from "@google/genai";

// Initialize the Gemini client
const getClient = () => {
    // Note: In a real app, never expose keys on client. This is a demo/MVP request.
    const apiKey = process.env.API_KEY || ''; 
    return new GoogleGenAI({ apiKey });
};

export const generateProductDescription = async (productName: string, category: string): Promise<string> => {
    try {
        const client = getClient();
        const response = await client.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Write an irresistible, mouth-watering, and premium 1-sentence description for "${productName}" in the category "${category}". Max 20 words. Include one relevant emoji at the end.`,
        });
        return response.text || "Fresh and delicious quality food. 😋";
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "Delicious quality food made fresh for you.";
    }
};