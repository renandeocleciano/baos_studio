import type { ContentItem } from '../types/content-item';
import type { RawContent } from '../types/raw-content';

export interface Normalizer {
  readonly source: string;
  normalize(rawContent: RawContent): ContentItem;
}
