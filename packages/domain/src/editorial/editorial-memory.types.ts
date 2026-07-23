export interface EditorialMemoryRecord {
  id: string;
  organizationId: string;
  referenceType: string;
  referenceId: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}
