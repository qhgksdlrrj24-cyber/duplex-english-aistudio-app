/**
 * Backend handler for Google AI Studio Build / Cloud Run / Express / Next.js Route.
 * Uses @google/genai >= 3.11.0 (v1beta) to create a gemini-live-duplex-1 interaction
 * and mint an interaction-scoped authToken without exposing GEMINI_API_KEY to the browser.
 */

import { buildLiveSystemPrompt } from '../src/domain/promptBuilder.js';
import { buildServerInteractionPayload } from '../src/infra/liveConnection.js';

export async function handleCreateLiveToken({
  GoogleGenAI,
  serverApiKey = process.env.GEMINI_API_KEY,
  byokApiKey = null,
  tier = 'K2',
  memory = {},
  voice = 'Fola',
  thinkingLevel = 'low',
}) {
  const effectiveKey = byokApiKey || serverApiKey;
  if (!effectiveKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }

  const client = new GoogleGenAI({ apiKey: effectiveKey, apiVersion: 'v1beta' });
  const systemInstruction = buildLiveSystemPrompt({ tier, memory });
  const payload = buildServerInteractionPayload({
    systemInstruction,
    voice,
    thinkingLevel,
  });

  const interaction = await client.interactions.create(payload);
  const token = await client.interactions.auth_tokens.create(interaction.id, {
    api_version: 'v1beta',
  });

  // Return ONLY { interactionId, authToken } to the browser.
  return {
    interactionId: interaction.id,
    authToken: token.auth_token,
  };
}

/**
 * Nano Banana 3 (gemini-nano-banana-3) asset generation helper for character sheets & outfits.
 */
export async function generateCharacterAsset({
  GoogleGenAI,
  apiKey = process.env.GEMINI_API_KEY,
  prompt,
  referenceImageBase64 = null,
  aspectRatio = '1:1',
  imageSize = '1K',
}) {
  const ai = new GoogleGenAI({ apiKey });
  const input = referenceImageBase64
    ? [
        { type: 'text', text: prompt },
        { type: 'image', mime_type: 'image/png', data: referenceImageBase64 },
      ]
    : prompt;

  const interaction = await ai.interactions.create({
    model: 'gemini-nano-banana-3',
    input,
    response_format: {
      type: 'image',
      mime_type: 'image/png',
      aspect_ratio: aspectRatio,
      image_size: imageSize,
    },
  });

  return interaction.output_image?.data || null;
}
