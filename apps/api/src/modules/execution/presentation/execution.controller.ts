import { Controller, Get, Param } from '@nestjs/common';
import { ExecutionService } from '../application/execution.service';

@Controller('executions')
export class ExecutionController {
  constructor(private readonly executionService: ExecutionService) {}

  @Get(':id')
  getById(@Param('id') id: string) {
    return this.executionService.getById(id);
  }
}
