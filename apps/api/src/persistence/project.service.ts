import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, SavedProject } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import { CreateProjectDto, UpdateProjectDto } from './dtos/project.dto';

export type ProjectResponse = Omit<SavedProject, 'userId'>;

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    dto: CreateProjectDto,
  ): Promise<ProjectResponse> {
    const existing = await this.prisma.savedProject.findUnique({
      where: {
        userId_localId: {
          userId,
          localId: dto.localId,
        },
      },
    });

    if (existing) {
      return this.mergeExisting(userId, existing, dto);
    }

    const { expectedVersion: _expectedVersion, ...data } = dto;
    try {
      const record = await this.prisma.savedProject.create({
        data: {
          ...data,
          userId,
        },
      });
      return this.toResponse(record);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const concurrent = await this.prisma.savedProject.findUnique({
          where: {
            userId_localId: {
              userId,
              localId: dto.localId,
            },
          },
        });
        if (concurrent) {
          return this.mergeExisting(userId, concurrent, dto);
        }
      }
      throw error;
    }
  }

  async findAll(userId: string): Promise<ProjectResponse[]> {
    const records = await this.prisma.savedProject.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return records.map((record) => this.toResponse(record));
  }

  async findOne(userId: string, id: string): Promise<ProjectResponse> {
    const record = await this.prisma.savedProject.findFirst({
      where: { id, userId },
    });
    if (!record) {
      throw new NotFoundException('Saved project not found');
    }
    return this.toResponse(record);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateProjectDto,
  ): Promise<ProjectResponse> {
    const existing = await this.prisma.savedProject.findFirst({
      where: { id, userId },
      select: { id: true, version: true },
    });
    if (!existing) {
      throw new NotFoundException('Saved project not found');
    }

    if (existing.version !== dto.expectedVersion) {
      throw new ConflictException(
        'Saved project was modified by another session',
      );
    }

    const { expectedVersion, ...data } = dto;
    const result = await this.prisma.savedProject.updateMany({
      where: {
        id,
        userId,
        version: expectedVersion,
      },
      data: {
        ...data,
        version: { increment: 1 },
      },
    });

    if (result.count !== 1) {
      const current = await this.prisma.savedProject.findFirst({
        where: { id, userId },
        select: { version: true },
      });
      if (!current) {
        throw new NotFoundException('Saved project not found');
      }
      throw new ConflictException(
        'Saved project was modified by another session',
      );
    }

    const record = await this.prisma.savedProject.findFirst({
      where: { id, userId },
    });
    if (!record) {
      throw new NotFoundException('Saved project not found');
    }
    return this.toResponse(record);
  }

  async delete(userId: string, id: string): Promise<{ status: 'ok' }> {
    const result = await this.prisma.savedProject.deleteMany({
      where: { id, userId },
    });
    if (result.count !== 1) {
      throw new NotFoundException('Saved project not found');
    }
    return { status: 'ok' };
  }

  private toResponse(record: SavedProject): ProjectResponse {
    const { userId: _userId, ...response } = record;
    return response;
  }

  private async mergeExisting(
    userId: string,
    existing: SavedProject,
    dto: CreateProjectDto,
  ): Promise<ProjectResponse> {
    if (dto.expectedVersion === undefined) {
      return this.toResponse(existing);
    }

    return this.update(userId, existing.id, {
      expectedVersion: dto.expectedVersion,
      name: dto.name,
      connected: dto.connected,
      daily: dto.daily,
    });
  }
}
