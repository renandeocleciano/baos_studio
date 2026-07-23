import { registerAs } from '@nestjs/config';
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
import { join } from 'node:path';

export interface WorkersAppConfig {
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

export const appConfig = registerAs('app', (): WorkersAppConfig => ({
  nodeEnv: process.env.BAOS_NODE_ENV ?? 'development',
  port: parseInt(process.env.BAOS_WORKERS_PORT ?? '3001', 10),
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

export const storageConfig = registerAs('storage', (): StorageConfig => ({
  root: process.env.BAOS_STORAGE_ROOT ?? join(process.cwd(), '../../storage'),
}));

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

export interface EditorialConfig {
  directorPromptVersion: string;
  plannerPromptVersion: string;
  artDirectorPromptVersion: string;
}

export const editorialConfig = registerAs('editorial', (): EditorialConfig => ({
  directorPromptVersion:
    process.env.BAOS_EDITORIAL_DIRECTOR_PROMPT_VERSION ?? EDITORIAL_DIRECTOR_PROMPT_VERSION,
  plannerPromptVersion:
    process.env.BAOS_EDITORIAL_PLANNER_PROMPT_VERSION ?? EDITORIAL_PLANNER_PROMPT_VERSION,
  artDirectorPromptVersion:
    process.env.BAOS_ART_DIRECTOR_PROMPT_VERSION ?? ART_DIRECTOR_PROMPT_VERSION,
}));

export type WorkersRootConfig = {
  app: WorkersAppConfig;
  database: DatabaseConfig;
  redis: RedisConfig;
  log: LogConfig;
  ingestion: IngestionConfig;
  formula1: Formula1Config;
  storage: StorageConfig;
  llm: LlmConfig;
  knowledge: KnowledgeConfig;
  editorial: EditorialConfig;
};
