import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import { getOpenBatchesForAi, SYSTEM_INSTRUCTION } from './ai.model.ts';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Ask Gemini with the live open batches as context and return the reply text.
export async function askHarvestAssistant(message: string): Promise<string> {
  // Load the harvest batches buyers can order right now.
  const batches = await getOpenBatchesForAi();

  // Turn them into a short list the model can read.
  const batchList =
    batches
      .map(
        (batch) =>
          `- ${batch.cropName}: ${batch.title} — ${batch.pricePerKg} BDT/kg, ` +
          `${batch.availableKg} kg available, ${batch.district}, farm ${batch.farmName}`,
      )
      .join('\n') || 'No open harvest batches right now.';

  // Ask Gemini with the live data as context.
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Live harvest batches:\n${batchList}\n\nUser question: ${message}`,
    config: { systemInstruction: SYSTEM_INSTRUCTION },
  });

  return response.text ?? 'Sorry, I could not answer that right now.';
}
