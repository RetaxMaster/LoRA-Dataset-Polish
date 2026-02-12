import { GoogleGenAI } from "@google/genai";
import { MODEL_IMAGE_GENERATION, MODEL_TEXT_CAPTIONING } from "../constants";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor(apiKey: string) {
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateCaption(imageBase64: string, mimeType: string, newTrigger: string, lang: 'es' | 'en'): Promise<string> {
    const prompt = lang === 'es' 
      ? `Describe esta imagen detalladamente para entrenar un modelo LoRA. IMPORTANTE: Debes nombrar al sujeto principal como "${newTrigger}". Sé descriptivo con el estilo, iluminación y características.`
      : `Describe this image in detail for LoRA model training. IMPORTANT: You MUST name the main subject as "${newTrigger}". Be descriptive about style, lighting, and features.`;

    try {
      const response = await this.ai.models.generateContent({
        model: MODEL_TEXT_CAPTIONING,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: imageBase64
              }
            },
            { text: prompt }
          ]
        }
      });
      return response.text || "";
    } catch (error) {
      console.error("Caption generation failed", error);
      return "";
    }
  }

  async generateImageFromText(
    promptText: string, 
    referenceImages: { data: string; mimeType: string }[],
    triggerToken: string
  ): Promise<{ data: string; mimeType: string } | null> {
    try {
        // Explicitly instruct the model about the trigger token as per requirements
        const systemInstruction = `IMPORTANT: The subject described in the text is named "${triggerToken}". Generate the image ensuring this subject is central.`;
        const fullPrompt = `${systemInstruction}\n\n${promptText}`;

        // Construct parts: Text Prompt + Reference Images
        const parts: any[] = [{ text: fullPrompt }];
        
        referenceImages.forEach(ref => {
            parts.push({
                inlineData: {
                    mimeType: ref.mimeType,
                    data: ref.data
                }
            });
        });
        
        const response = await this.ai.models.generateContent({
            model: MODEL_IMAGE_GENERATION,
            contents: { parts },
        });

        if (response.candidates && response.candidates[0].content.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) {
                    return {
                        data: part.inlineData.data,
                        mimeType: part.inlineData.mimeType || 'image/png'
                    };
                }
            }
        }
        return null;
    } catch (error) {
        console.error("Image generation failed", error);
        return null;
    }
  }
}