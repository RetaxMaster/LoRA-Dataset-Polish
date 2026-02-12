import { Currency } from './types';

// Pricing estimates (USD base)
// These are approximate estimations for "Flash" tier models for calculation purposes
export const PRICING_USD = {
  INPUT_TOKEN: 0.0000001, // ~$0.10 per 1M tokens
  OUTPUT_TOKEN: 0.0000004, // ~$0.40 per 1M tokens
  IMAGE_GEN: 0.04, // ~$0.04 per image (approximate for standard quality)
};

export const EXCHANGE_RATES: Record<Currency, number> = {
  USD: 1,
  MXN: 20.5, // Approx rate
  EUR: 0.95,
};

// Assuming avg tokens for an image analysis input
export const AVG_IMAGE_INPUT_TOKENS = 258;
// Assuming avg tokens for a short caption output
export const AVG_CAPTION_OUTPUT_TOKENS = 100;
// Assuming avg tokens for text prompt input
export const AVG_TEXT_INPUT_TOKENS = 50;

export const DEFAULT_PROMPT_TEMPLATE = "${trigger_token} style ${index}";

export const SUPPORTED_IMAGE_EXT = ['png', 'jpg', 'jpeg', 'webp'];
export const SUPPORTED_TEXT_EXT = ['txt', 'caption'];

export const MODEL_TEXT_CAPTIONING = 'gemini-3-flash-preview';
export const MODEL_IMAGE_GENERATION = 'gemini-2.5-flash-image';
