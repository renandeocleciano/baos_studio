export function headersToRecord(headers: {
  forEach(callback: (value: string, key: string) => void): void;
}): Record<string, string> {
  const record: Record<string, string> = {};
  headers.forEach((value, key) => {
    record[key] = value;
  });
  return record;
}

export const DEFAULT_USER_AGENT = 'Mozilla/5.0 (compatible; BAOS-Collector/1.0)';
