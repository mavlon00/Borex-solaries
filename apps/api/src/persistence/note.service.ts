import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Note } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import { CreateNoteDto, UpdateNoteDto } from './dtos/note.dto';

export type NoteResponse = Omit<Note, 'userId'>;

@Injectable()
export class NoteService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateNoteDto): Promise<NoteResponse> {
    const existing = await this.prisma.note.findUnique({
      where: { userId_localId: { userId, localId: dto.localId } },
    });
    if (existing) {
      return this.toResponse(existing);
    }
    const record = await this.prisma.note.create({
      data: { ...dto, userId },
    });
    return this.toResponse(record);
  }

  async findAll(userId: string): Promise<NoteResponse[]> {
    const records = await this.prisma.note.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return records.map((record) => this.toResponse(record));
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateNoteDto,
  ): Promise<NoteResponse> {
    const existing = await this.prisma.note.findFirst({
      where: { id, userId },
      select: { version: true },
    });
    if (!existing) {
      throw new NotFoundException('Note not found');
    }
    if (existing.version !== dto.expectedVersion) {
      throw new ConflictException('Note was modified by another session');
    }

    const { expectedVersion, ...data } = dto;
    const result = await this.prisma.note.updateMany({
      where: { id, userId, version: expectedVersion },
      data: { ...data, version: { increment: 1 } },
    });
    if (result.count !== 1) {
      throw new ConflictException('Note was modified by another session');
    }
    const record = await this.prisma.note.findFirst({
      where: { id, userId },
    });
    if (!record) {
      throw new NotFoundException('Note not found');
    }
    return this.toResponse(record);
  }

  async delete(userId: string, id: string): Promise<{ status: 'ok' }> {
    const result = await this.prisma.note.deleteMany({
      where: { id, userId },
    });
    if (result.count !== 1) {
      throw new NotFoundException('Note not found');
    }
    return { status: 'ok' };
  }

  private toResponse(record: Note): NoteResponse {
    const { userId: _userId, ...response } = record;
    return response;
  }
}
