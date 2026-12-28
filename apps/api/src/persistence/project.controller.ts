import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateProjectDto, UpdateProjectDto } from './dtos/project.dto';
import { ProjectResponse, ProjectService } from './project.service';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectController {
  constructor(private readonly service: ProjectService) {}

  @Post()
  create(
    @CurrentUser() user: { id: string } | undefined,
    @Body() dto: CreateProjectDto,
  ): Promise<ProjectResponse> {
    return this.service.create(user!.id, dto);
  }

  @Get()
  findAll(
    @CurrentUser() user: { id: string } | undefined,
  ): Promise<ProjectResponse[]> {
    return this.service.findAll(user!.id);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<ProjectResponse> {
    return this.service.findOne(user!.id, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
  ): Promise<ProjectResponse> {
    return this.service.update(user!.id, id, dto);
  }

  @Delete(':id')
  delete(
    @CurrentUser() user: { id: string } | undefined,
    @Param('id') id: string,
  ): Promise<{ status: 'ok' }> {
    return this.service.delete(user!.id, id);
  }
}
