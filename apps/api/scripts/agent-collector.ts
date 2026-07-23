import { NestFactory } from '@nestjs/core';
import type { SupportedCollectorSource } from '@baos/collector';
import { COLLECT_FORMULA1_AGENT_ID, collectFormula1InputSchema } from '@baos/agents';
import { asOrganizationId } from '@baos/shared';
import { AppModule } from '../src/app.module';
import { AgentBootstrapService } from '../src/modules/agent/application/agent-bootstrap.service';
import { OrganizationService } from '../src/modules/tenant/organization.service';
import type { CollectRunOptions } from '../src/modules/ingestion/application/collect-run.options';

function readFlag(argv: string[], key: string): string | undefined {
  const prefix = `--${key}=`;
  return argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length);
}

function parseNonNegativeInt(value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`Invalid numeric flag value: ${value}`);
  }

  return parsed;
}

function parsePositiveInt(value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid positive integer flag value: ${value}`);
  }

  return parsed;
}

function parseSource(argv: string[]): SupportedCollectorSource {
  const source = readFlag(argv, 'source') ?? 'formula1';

  if (source !== 'formula1') {
    throw new Error(`Unsupported source "${source}". Use formula1.`);
  }

  return source;
}

function parseCollectOptions(argv: string[]): CollectRunOptions | undefined {
  const limit = parseNonNegativeInt(readFlag(argv, 'limit'));
  const startPage = parsePositiveInt(readFlag(argv, 'start-page'));
  const endPage = parsePositiveInt(readFlag(argv, 'end-page'));
  const pageDelayMs = parseNonNegativeInt(readFlag(argv, 'page-delay-ms'));

  const options: CollectRunOptions = {};

  if (limit !== undefined) {
    options.limit = limit;
  }

  if (startPage !== undefined || endPage !== undefined || pageDelayMs !== undefined) {
    options.formula1 = {
      startPage,
      endPage,
      pageDelayMs,
    };
  }

  return Object.keys(options).length > 0 ? options : undefined;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const source = parseSource(argv);
  const options = parseCollectOptions(argv);
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const agentBootstrap = app.get(AgentBootstrapService);
    const organizationService = app.get(OrganizationService);
    const organization = await organizationService.findBySlug(
      process.env.BAOS_DEFAULT_ORGANIZATION_SLUG ?? 'default',
    );

    const input = collectFormula1InputSchema.parse({
      source,
      limit: options?.limit,
      formula1: options?.formula1,
    });

    const result = await agentBootstrap.getRuntime().execute(COLLECT_FORMULA1_AGENT_ID, input, {
      organizationId: asOrganizationId(organization.id),
      trigger: 'cli',
    });

    console.log(JSON.stringify(result.output, null, 2));
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
