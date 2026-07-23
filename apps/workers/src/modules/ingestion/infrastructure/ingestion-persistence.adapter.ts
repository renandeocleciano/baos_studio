import { Injectable } from '@nestjs/common';
import { createExistingContentKeys, type IngestionPersistencePort } from '@baos/ingestion';
import { ContentItemRepository } from './content-item.repository';
import { MediaAssetRepository } from './media-asset.repository';
import { RawContentRepository } from './raw-content.repository';

@Injectable()
export class IngestionPersistenceAdapter implements IngestionPersistencePort {
  constructor(
    private readonly rawContentRepository: RawContentRepository,
    private readonly contentItemRepository: ContentItemRepository,
    private readonly mediaAssetRepository: MediaAssetRepository,
  ) {}

  async loadExistingKeys(organizationId: string) {
    const [contentKeys, rawHashes] = await Promise.all([
      this.contentItemRepository.listKeys(organizationId),
      this.rawContentRepository.listContentHashes(organizationId),
    ]);

    const existing = createExistingContentKeys(contentKeys);

    for (const hash of rawHashes) {
      existing.contentHashes.add(hash);
    }

    return existing;
  }

  persistRawContent(input: Parameters<IngestionPersistencePort['persistRawContent']>[0]) {
    return this.rawContentRepository.create(input);
  }

  persistContentItem(input: Parameters<IngestionPersistencePort['persistContentItem']>[0]) {
    return this.contentItemRepository.create(input);
  }

  persistMediaAssets(input: Parameters<IngestionPersistencePort['persistMediaAssets']>[0]) {
    return this.mediaAssetRepository.createMany(input);
  }
}
