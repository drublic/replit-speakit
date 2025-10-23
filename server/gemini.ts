// Gemini AI integration based on javascript_gemini blueprint
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function summarizeText(text: string): Promise<string> {
  try {
    // Use gemini-2.5-flash as specified in requirements
    const prompt = `Please provide a concise, single-paragraph summary of the following text. Focus on the main ideas and key points:\n\n${text.slice(0, 10000)}`; // Limit text to avoid token limits

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }]
        }
      ],
    });

    // Extract text from the correct path
    const summary = response.response?.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!summary) {
      throw new Error("No summary text in response");
    }

    return summary;
  } catch (error) {
    console.error("Gemini summarization error:", error);
    throw new Error("Failed to generate summary");
  }
}
