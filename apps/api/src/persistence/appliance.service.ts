import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ApplianceConfiguration, Prisma } from '@prisma/client';

import { PrismaService } from '../database/prisma.service';
import {
  CreateApplianceDto,
  UpdateApplianceDto,
} from './dtos/appliance.dto';

export type ApplianceResponse = Omit<
  ApplianceConfiguration,
  'userId'
>;

@Injectable()
export class ApplianceService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    dto: CreateApplianceDto,
  ): Promise<ApplianceResponse> {
    this.validateSchedule(dto);
    const record = await this.prisma.applianceConfiguration.upsert({
      where: {
        userId_localId: {
          userId,
          localId: dto.localId,
        },
      },
      create: {
        ...dto,
        userId,
      },
      update: {
        name: dto.name,
        category: dto.category,
        watts: dto.watts,
        qty: dto.qty,
        hours: dto.hours,
        daytimeHours: dto.daytimeHours,
        nighttimeHours: dto.nighttimeHours,
        period: dto.period,
        critical: dto.critical,
        surge: dto.surge,
      },
    });
    return this.toResponse(record);
  }

  async findAll(userId: string): Promise<ApplianceResponse[]> {
    const records = await this.prisma.applianceConfiguration.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
    return records.map((record) => this.toResponse(record));
  }

  async findOne(
    userId: string,
    id: string,
  ): Promise<ApplianceResponse> {
    const record = await this.prisma.applianceConfiguration.findFirst({
      where: { id, userId },
    });
    if (!record) {
      throw new NotFoundException('Appliance configuration not found');
    }
    return this.toResponse(record);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateApplianceDto,
  ): Promise<ApplianceResponse> {
    const existing = await this.prisma.applianceConfiguration.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Appliance configuration not found');
    }
    const current = await this.prisma.applianceConfiguration.findFirst({
      where: { id, userId },
    });
    if (!current) {
      throw new NotFoundException('Appliance configuration not found');
    }
    this.validateSchedule({
      ...current,
      ...dto,
    });
    const record = await this.prisma.applianceConfiguration.update({
      where: { id },
      data: dto,
    });
    return this.toResponse(record);
  }

  async delete(userId: string, id: string): Promise<{ status: 'ok' }> {
    const result = await this.prisma.applianceConfiguration.deleteMany({
      where: { id, userId },
    });
    if (result.count !== 1) {
      throw new NotFoundException('Appliance configuration not found');
    }
    return { status: 'ok' };
  }

  private toResponse(record: ApplianceConfiguration): ApplianceResponse {
    const { userId: _userId, ...response } = record;
    return response;
  }

  private validateSchedule(
    value: {
      hours: number;
      daytimeHours: number;
      nighttimeHours: number;
    },
  ): void {
    const combined = value.daytimeHours + value.nighttimeHours;
    if (
      combined <= 0 ||
      combined > 24 ||
      Math.abs(value.hours - combined) > 0.000001
    ) {
      throw new BadRequestException(
        'Usage hours must contain one positive duration and match day plus night hours',
      );
    }
  }
}
