import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createCohere } from "@ai-sdk/cohere";
import { createMistral } from "@ai-sdk/mistral";
import { createTogetherAI } from "@ai-sdk/togetherai";
import { createFireworks } from "@ai-sdk/fireworks";
import { createPerplexity } from "@ai-sdk/perplexity";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { createAzure } from "@ai-sdk/azure";
import type { LanguageModel } from "ai";

type ProviderFactory = (apiKey: string) => (model: string) => LanguageModel;

export const PROVIDER_FACTORIES: Record<string, ProviderFactory> = {
  openai: (apiKey) => (model) => createOpenAI({ apiKey })(model),
  anthropic: (apiKey) => (model) => createAnthropic({ apiKey })(model),
  google: (apiKey) => (model) => createGoogleGenerativeAI({ apiKey })(model),
  groq: (apiKey) => (model) => createGroq({ apiKey })(model),
  cohere: (apiKey) => (model) => createCohere({ apiKey })(model),
  mistral: (apiKey) => (model) => createMistral({ apiKey })(model),
  togetherai: (apiKey) => (model) => createTogetherAI({ apiKey })(model),
  "fireworks-ai": (apiKey) => (model) => createFireworks({ apiKey })(model),
  perplexity: (apiKey) => (model) => createPerplexity({ apiKey })(model),
  deepseek: (apiKey) => (model) => createDeepSeek({ apiKey })(model),
  "azure-openai": (apiKey) => (model) => createAzure({ apiKey })(model),
};

export const SUPPORTED_PROVIDERS = Object.keys(PROVIDER_FACTORIES);

interface ProviderConfig {
  provider: string;
  model: string;
  apiKey: string;
}

export function createModel(config: ProviderConfig): LanguageModel {
  const factory = PROVIDER_FACTORIES[config.provider];
  if (factory) return factory(config.apiKey)(config.model);
  return createOpenAI({ apiKey: config.apiKey })(config.model);
}
