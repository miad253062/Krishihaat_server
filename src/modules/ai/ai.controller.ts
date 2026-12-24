import type { Request, Response } from 'express';
import { askHarvestAssistant } from './ai.service.ts';

export async function harvestAssistantHandler(req: Request, res: Response): Promise<void> {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message) {
    res.status(400).json({ success: false, message: 'Message is required' });
    return;
  }

  try {
    const reply = await askHarvestAssistant(message);
    res.status(200).json({ success: true, message: reply });
  } catch (error) {
    console.error('harvest-assistant failed:', error);
    res.status(500).json({ success: false, message: 'The assistant is unavailable right now.' });
  }
}
