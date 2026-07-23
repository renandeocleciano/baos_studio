import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationPath = join(
  __dirname,
  '../prisma/migrations/20250630120000_editorial_knowledge_brain/migration.sql',
);

describe('editorial knowledge migration', () => {
  it('exists and contains key domain renames', () => {
    const sql = readFileSync(migrationPath, 'utf-8');

    expect(sql).toContain('RENAME TO "raw_contents"');
    expect(sql).toContain('RENAME TO "content_items"');
    expect(sql).toContain('RENAME COLUMN "raw_news_id" TO "raw_content_id"');
    expect(sql).toContain('RENAME COLUMN "news_item_id" TO "content_item_id"');
    expect(sql).toContain('RENAME COLUMN "content_type" TO "mime_type"');
    expect(sql).toContain('CREATE TABLE "editorial_knowledge"');
  });
});
