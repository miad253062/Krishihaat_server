import { GoogleGenAI } from '@google/genai';
import 'dotenv/config';
import { getOpenBatchesForAi, SYSTEM_INSTRUCTION } from './ai.model.ts';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function askHarvestAssistant(message: string): Promise<string> {
  const batches = await getOpenBatchesForAi();

  const batchList =
    batches
      .map(
        (batch) =>
          `- ${batch.cropName}: ${batch.title} — ${batch.pricePerKg} BDT/kg, ` +
          `${batch.availableKg} kg available, ${batch.district}, farm ${batch.farmName}`,
      )
      .join('\n') || 'No open harvest batches right now.';

  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Live harvest batches:\n${batchList}\n\nUser question: ${message}`,
    config: { systemInstruction: SYSTEM_INSTRUCTION },
  });

  return response.text ?? 'Sorry, I could not answer that right now.';
}
