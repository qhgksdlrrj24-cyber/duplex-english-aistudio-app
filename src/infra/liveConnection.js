/**
 * Dual-mode Live Interactions API connection configuration & WebRTC session helper
 * grounded in official /docs/live-api/duplex (@google/genai >= 3.11.0, v1beta).
 */

const ALLOWED_THINKING_LEVELS = new Set(['low', 'medium', 'high']);

export function validateDuplexCreatePayload(payload) {
  if (!payload || payload.model !== 'gemini-live-duplex-1') {
    throw new Error('INVALID_MODEL_FOR_DUPLEX');
  }
  if (payload.store !== false) {
    throw new Error('DUPLEX_REQUIRES_STORE_FALSE');
  }
  const thinkingLevel = payload.generation_config?.thinking_level ?? 'medium';
  if (!ALLOWED_THINKING_LEVELS.has(thinkingLevel)) {
    throw new Error(`INVALID_ARGUMENT: unsupported thinking_level "${thinkingLevel}"`);
  }
  return true;
}

export function buildServerInteractionPayload({
  systemInstruction,
  voice = 'Fola',
  thinkingLevel = 'low',
  tools = [],
}) {
  const payload = {
    model: 'gemini-live-duplex-1',
    store: false,
    system_instruction: systemInstruction,
    tools,
    generation_config: {
      thinking_level: thinkingLevel,
      speech_config: [{ voice, language: 'en-US' }],
    },
    api_version: 'v1beta',
  };
  validateDuplexCreatePayload(payload);
  return payload;
}

export function resolveConnectionTarget(config) {
  if (!config || !config.mode) {
    throw new Error('MISSING_CONNECTION_MODE');
  }

  const modelId = config.modelId || 'gemini-live-duplex-1';

  if (config.mode === 'ai_studio_managed') {
    return {
      mode: 'ai_studio_managed',
      modelId,
      endpoint: '/api/live-token',
      exposesRawKeyToBrowser: false,
      apiVersion: 'v1beta',
    };
  }

  if (config.mode === 'custom_token_server') {
    if (!config.tokenEndpointUrl || !/^https?:\/\//.test(config.tokenEndpointUrl)) {
      throw new Error('INVALID_TOKEN_ENDPOINT_URL');
    }
    return {
      mode: 'custom_token_server',
      modelId,
      endpoint: config.tokenEndpointUrl,
      exposesRawKeyToBrowser: false,
      apiVersion: 'v1beta',
    };
  }

  if (config.mode === 'byok_user_key') {
    const trimmed = (config.userApiKey || '').trim();
    if (trimmed.length < 16) {
      throw new Error('INVALID_API_KEY');
    }
    return {
      mode: 'byok_user_key',
      modelId,
      endpoint: '/api/live-token?byok=1',
      exposesRawKeyToBrowser: true,
      apiVersion: 'v1beta',
      userApiKey: trimmed,
    };
  }

  throw new Error(`UNSUPPORTED_CONNECTION_MODE: ${config.mode}`);
}
