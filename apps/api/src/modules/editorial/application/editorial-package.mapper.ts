import type { EditorialPackage } from '@baos/database';
import type {
  EditorialFormat,
  SlideArtDirection,
  SlideScript,
  EditorialSourceReference,
} from '@baos/domain';

export interface EditorialPackageResponse {
  id: string;
  organizationId: string;
  contentItemId: string;
  editorialKnowledgeId: string;
  editorialTitle: string;
  summary: string;
  objective: string;
  format: EditorialFormat;
  tone: string;
  persona: string;
  audience: string;
  mainMessage: string;
  hook: string;
  slideCount: number;
  script: SlideScript[];
  slideArtDirections: SlideArtDirection[];
  editorialNotes: string | null;
  cta: string;
  sources: EditorialSourceReference[];
  confidence: number;
  metadata: unknown;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export function toEditorialPackageResponse(record: EditorialPackage): EditorialPackageResponse {
  return {
    id: record.id,
    organizationId: record.organizationId,
    contentItemId: record.contentItemId,
    editorialKnowledgeId: record.editorialKnowledgeId,
    editorialTitle: record.editorialTitle,
    summary: record.summary,
    objective: record.objective,
    format: record.format as EditorialFormat,
    tone: record.tone,
    persona: record.persona,
    audience: record.audience,
    mainMessage: record.mainMessage,
    hook: record.hook,
    slideCount: record.slideCount,
    script: record.script as unknown as SlideScript[],
    slideArtDirections: record.slideArtDirections as unknown as SlideArtDirection[],
    editorialNotes: record.editorialNotes,
    cta: record.cta,
    sources: record.sources as unknown as EditorialSourceReference[],
    confidence: record.confidence,
    metadata: record.metadata,
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}
