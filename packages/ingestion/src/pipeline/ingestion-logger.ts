export interface IngestionLogger {
  info(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
}

export const noopIngestionLogger: IngestionLogger = {
  info: () => undefined,
  error: () => undefined,
};

export class ConsoleIngestionLogger implements IngestionLogger {
  info(message: string, context?: Record<string, unknown>): void {
    console.log(message, context ?? '');
  }

  error(message: string, context?: Record<string, unknown>): void {
    console.error(message, context ?? '');
  }
}
