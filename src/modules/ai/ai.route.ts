import { GoogleGenAI } from "@google/genai";
import {Router} from "express";
import 'dotenv/config'

export const chartRouter = Router();

const ai = new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY});

chartRouter.get('/general', async(req, res) => {
    const interaction = await ai.interactions.create({
    model: "gemma-4-26b-a4b-it",
    input: "Hi",
});
    console.log(interaction.output_text)
    res.status(200).json({
        message: interaction.output_text})
    })