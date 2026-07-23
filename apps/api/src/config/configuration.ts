import { join } from 'node:path';
import { registerAs } from '@nestjs/config';
import { resolveMonorepoRoot, resolveMonorepoPath, resolveStorageRoot } from './resolve-monorepo-root';
import {
  DEFAULT_LLM_MODELS,
  KNOWLEDGE_EXTRACTION_PROCESSING_VERSION,
  KNOWLEDGE_EXTRACTION_PROMPT_VERSION,
  KNOWLEDGE_TARGET_LANGUAGE,
  EDITORIAL_DIRECTOR_PROMPT_VERSION,
  EDITORIAL_PLANNER_PROMPT_VERSION,
  ART_DIRECTOR_PROMPT_VERSION,
  parseLlmProviderKind,
  type LlmProviderKind,
} from '@baos/llm-gateway';
import {
  DEFAULT_IMAGE_MODELS,
  parseImageProviderKind,
  type ImageProviderKind,
} from '@baos/image-gateway';

export interface AppConfig {
  nodeEnv: string;
  port: number;
}

export interface DatabaseConfig {
  url: string;
}

export interface RedisConfig {
  url: string;
}

export interface LogConfig {
  level: string;
  pretty: boolean;
}

export interface IngestionConfig {
  defaultOrganizationSlug: string;
  defaultCollectLimit: number;
}

export interface Formula1Config {
  startPage: number;
  endPage: number;
  pageDelayMs: number;
  stopOnEmptyPage: boolean;
}

export interface StorageConfig {
  root: string;
}

export interface LlmConfig {
  provider: LlmProviderKind;
  model: string;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  geminiApiKey?: string;
}

export interface KnowledgeConfig {
  promptVersion: string;
  processingVersion: string;
  targetLanguage: string;
}

export interface EditorialConfig {
  directorPromptVersion: string;
  plannerPromptVersion: string;
  artDirectorPromptVersion: string;
  directorVersion: 'v1' | 'v3';
}

export interface ImageConfig {
  provider: ImageProviderKind;
  model: string;
  openaiApiKey?: string;
}

export const appConfig = registerAs('app', (): AppConfig => ({
  nodeEnv: process.env.BAOS_NODE_ENV ?? 'development',
  port: parseInt(process.env.BAOS_PORT ?? '3000', 10),
}));

export const databaseConfig = registerAs('database', (): DatabaseConfig => ({
  url: process.env.BAOS_DATABASE_URL ?? '',
}));

export const redisConfig = registerAs('redis', (): RedisConfig => ({
  url: process.env.BAOS_REDIS_URL ?? '',
}));

export const logConfig = registerAs('log', (): LogConfig => ({
  level: process.env.BAOS_LOG_LEVEL ?? 'info',
  pretty: (process.env.BAOS_LOG_PRETTY ?? 'true') === 'true',
}));

export const ingestionConfig = registerAs('ingestion', (): IngestionConfig => ({
  defaultOrganizationSlug: process.env.BAOS_DEFAULT_ORGANIZATION_SLUG ?? 'default',
  defaultCollectLimit: parseInt(process.env.BAOS_INGESTION_COLLECT_LIMIT ?? '10', 10),
}));

export const formula1Config = registerAs('formula1', (): Formula1Config => ({
  startPage: parseInt(process.env.BAOS_FORMULA1_START_PAGE ?? '1', 10),
  endPage: parseInt(process.env.BAOS_FORMULA1_END_PAGE ?? '1', 10),
  pageDelayMs: parseInt(process.env.BAOS_FORMULA1_PAGE_DELAY_MS ?? '0', 10),
  stopOnEmptyPage: (process.env.BAOS_FORMULA1_STOP_ON_EMPTY_PAGE ?? 'true') === 'true',
}));

export const storageConfig = registerAs('storage', (): StorageConfig => {
  const monorepoRoot = resolveMonorepoRoot(process.env.BAOS_WORKSPACE_ROOT);
  return {
    root: resolveStorageRoot(monorepoRoot, process.env.BAOS_STORAGE_ROOT),
  };
});

export const llmConfig = registerAs('llm', (): LlmConfig => {
  const provider = parseLlmProviderKind(process.env.BAOS_LLM_PROVIDER ?? 'OPENAI');

  return {
    provider,
    model: process.env.BAOS_LLM_MODEL ?? DEFAULT_LLM_MODELS[provider],
    openaiApiKey: process.env.OPENAI_API_KEY,
    anthropicApiKey: process.env.ANTHROPIC_API_KEY,
    geminiApiKey: process.env.GEMINI_API_KEY,
  };
});

export const knowledgeConfig = registerAs('knowledge', (): KnowledgeConfig => ({
  promptVersion: process.env.BAOS_KNOWLEDGE_PROMPT_VERSION ?? KNOWLEDGE_EXTRACTION_PROMPT_VERSION,
  processingVersion:
    process.env.BAOS_KNOWLEDGE_PROCESSING_VERSION ?? KNOWLEDGE_EXTRACTION_PROCESSING_VERSION,
  targetLanguage: process.env.BAOS_KNOWLEDGE_TARGET_LANGUAGE ?? KNOWLEDGE_TARGET_LANGUAGE,
}));

export const editorialConfig = registerAs('editorial', (): EditorialConfig => ({
  directorPromptVersion:
    process.env.BAOS_EDITORIAL_DIRECTOR_PROMPT_VERSION ?? EDITORIAL_DIRECTOR_PROMPT_VERSION,
  plannerPromptVersion:
    process.env.BAOS_EDITORIAL_PLANNER_PROMPT_VERSION ?? EDITORIAL_PLANNER_PROMPT_VERSION,
  artDirectorPromptVersion:
    process.env.BAOS_ART_DIRECTOR_PROMPT_VERSION ?? ART_DIRECTOR_PROMPT_VERSION,
  directorVersion:
    process.env.BAOS_EDITORIAL_DIRECTOR_VERSION === 'v3' ? 'v3' : 'v1',
}));

export interface CreativeConfig {
  workspaceRoot: string;
  organizationsRoot: string;
  configsOrganizationSlug: string;
  defaultPresenterId: string;
}

export const creativeConfig = registerAs('creative', (): CreativeConfig => {
  const workspaceRoot = resolveMonorepoRoot(process.env.BAOS_WORKSPACE_ROOT);
  return {
    workspaceRoot,
    organizationsRoot: process.env.BAOS_ORGANIZATIONS_ROOT
      ? resolveMonorepoPath(workspaceRoot, process.env.BAOS_ORGANIZATIONS_ROOT)
      : join(workspaceRoot, 'configs', 'organizations'),
    configsOrganizationSlug: process.env.BAOS_CONFIG_ORGANIZATION_SLUG ?? 'box-aberto',
    defaultPresenterId: process.env.BAOS_DEFAULT_PRESENTER_ID ?? 'maya-tavares',
  };
});

export const imageConfig = registerAs('image', (): ImageConfig => {
  const provider = parseImageProviderKind(process.env.BAOS_IMAGE_PROVIDER);

  return {
    provider,
    model: process.env.BAOS_IMAGE_MODEL ?? DEFAULT_IMAGE_MODELS[provider],
    openaiApiKey: process.env.OPENAI_API_KEY,
  };
});

export type RootConfig = {
  app: AppConfig;
  database: DatabaseConfig;
  redis: RedisConfig;
  log: LogConfig;
  ingestion: IngestionConfig;
  formula1: Formula1Config;
  storage: StorageConfig;
  llm: LlmConfig;
  knowledge: KnowledgeConfig;
  editorial: EditorialConfig;
  image: ImageConfig;
  creative: CreativeConfig;
};
