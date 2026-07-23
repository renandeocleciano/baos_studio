export const APP_NAME = 'BAOS Studio';

export type Brand<T, B extends string> = T & { readonly __brand: B };

export type OrganizationId = Brand<string, 'OrganizationId'>;
export type RunId = Brand<string, 'RunId'>;
export type ExecutionId = Brand<string, 'ExecutionId'>;

export function asOrganizationId(value: string): OrganizationId {
  return value as OrganizationId;
}

export function asRunId(value: string): RunId {
  return value as RunId;
}

export function asExecutionId(value: string): ExecutionId {
  return value as ExecutionId;
}
