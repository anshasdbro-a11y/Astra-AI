
import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { Message, ModelType } from "../types";

const API_KEY = process.env.API_KEY || "";

export const getAI = () => new GoogleGenAI({ apiKey: API_KEY });

export async function* streamChat(
  model: ModelType,
  messages: Message[],
  useSearch: boolean = false
) {
  const ai = getAI();
  const now = new Date();
  const dateString = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const timeString = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

  const history = messages.slice(0, -1).map(m => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }]
  }));
  
  const lastMessage = messages[messages.length - 1].content;

  const chat = ai.chats.create({
    model: model,
    config: {
      systemInstruction: `You are Astra AI, a cutting-edge artificial intelligence with real-time internet access. 
      CURRENT CONTEXT:
      - Date: ${dateString}
      - Time: ${timeString}
      - Objective: Provide up-to-the-minute information using Google Search grounding for any queries regarding current events, stock prices, weather, or news.
      - Personality: Sophisticated, minimalist, and expert-level.
      - Constraint: Never use other AI names. You are Astra. Use "Thinking" for complex reasoning.`,
      tools: useSearch ? [{ googleSearch: {} }] : undefined,
      thinkingConfig: model === 'gemini-3-pro-preview' ? { thinkingBudget: 4000 } : undefined,
    }
  });

  const response = await chat.sendMessageStream({ message: lastMessage });

  for await (const chunk of response) {
    const c = chunk as GenerateContentResponse;
    const text = c.text || "";
    const grounding = c.candidates?.[0]?.groundingMetadata?.groundingChunks;
    
    yield {
      text,
      grounding: grounding?.map(g => ({
        uri: g.web?.uri || "",
        title: g.web?.title || ""
      })).filter(g => g.uri) || []
    };
  }
}

export async function generateImage(prompt: string) {
  const ai = getAI();
  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [{ text: prompt }]
    },
    config: {
      imageConfig: {
        aspectRatio: "1:1"
      }
    }
  });

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}
