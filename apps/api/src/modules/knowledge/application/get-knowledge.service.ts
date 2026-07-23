import { Injectable, NotFoundException } from '@nestjs/common';
import { EditorialKnowledgeRepository } from '../infrastructure/editorial-knowledge.repository';
import {
  toEditorialKnowledgeResponse,
  type EditorialKnowledgeResponse,
} from './editorial-knowledge.mapper';

@Injectable()
export class GetKnowledgeService {
  constructor(private readonly editorialKnowledgeRepository: EditorialKnowledgeRepository) {}

  async getById(id: string): Promise<EditorialKnowledgeResponse> {
    const record = await this.editorialKnowledgeRepository.findById(id);

    if (!record) {
      throw new NotFoundException(`Editorial knowledge not found: ${id}`);
    }

    return toEditorialKnowledgeResponse(record);
  }
}
