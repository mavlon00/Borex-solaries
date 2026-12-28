import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CalculationSnapshot,
  Prisma,
} from '@prisma/client';

import {
  METHODOLOGY_VERSION,
  calculateHighestSingleApplianceSurge,
  calculateLoadSummary,
  type ApplianceInput,
} from '../../../../packages/shared/src/index.js';
import { PrismaService } from '../database/prisma.service';
import { CreateCalculationDto } from './dtos/calculation.dto';

export interface CalculationResponse {
  id: string;
  projectId: string | null;
  localId: string | null;
  name: string;
  inputs: Prisma.JsonValue;
  result: Prisma.JsonValue;
  methodologyVersion: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class CalculationService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    userId: string,
    dto: CreateCalculationDto,
  ): Promise<CalculationResponse> {
    if (dto.projectId) {
      const project = await this.prisma.savedProject.findFirst({
        where: {
          id: dto.projectId,
          userId,
        },
        select: { id: true },
      });
      if (!project) {
        throw new NotFoundException('Saved project not found');
      }
    }

    const appliances: ApplianceInput[] = dto.inputs.appliances.map(
      (appliance) => ({ ...appliance }),
    );
    let load;
    let surge;
    try {
      load = calculateLoadSummary(appliances);
      surge = calculateHighestSingleApplianceSurge(appliances);
    } catch (error) {
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Invalid calculation inputs',
      );
    }

    const inputs: Prisma.JsonObject = {
      appliances: dto.inputs.appliances.map((appliance) => ({
        id: appliance.id,
        name: appliance.name,
        quantity: appliance.quantity,
        unitWatts: appliance.unitWatts,
        daytimeHours: appliance.daytimeHours,
        nighttimeHours: appliance.nighttimeHours,
        powerFactor: appliance.powerFactor ?? null,
        startingMultiplier: appliance.startingMultiplier ?? null,
        includedInScenario: appliance.includedInScenario ?? null,
        demandFactor: appliance.demandFactor ?? null,
      })),
    };
    const result: Prisma.JsonObject = {
      snapshotType: 'stored-calculation',
      methodologyVersion: METHODOLOGY_VERSION,
      computedAt: new Date().toISOString(),
      load,
      surge,
    };

    const data = {
      userId,
      projectId: dto.projectId,
      localId: dto.localId,
      name: dto.name,
      inputs,
      result,
      methodologyVersion: METHODOLOGY_VERSION,
    };
    const record = dto.localId
      ? await this.prisma.calculationSnapshot.upsert({
          where: {
            userId_localId: {
              userId,
              localId: dto.localId,
            },
          },
          create: data,
          update: {
            projectId: dto.projectId,
            name: dto.name,
            inputs,
            result,
            methodologyVersion: METHODOLOGY_VERSION,
          },
        })
      : await this.prisma.calculationSnapshot.create({ data });
    return this.toResponse(record);
  }

  async findAll(userId: string): Promise<CalculationResponse[]> {
    const records = await this.prisma.calculationSnapshot.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return records.map((record) => this.toResponse(record));
  }

  async findOne(
    userId: string,
    id: string,
  ): Promise<CalculationResponse> {
    const record = await this.prisma.calculationSnapshot.findFirst({
      where: { id, userId },
    });
    if (!record) {
      throw new NotFoundException('Calculation snapshot not found');
    }
    return this.toResponse(record);
  }

  private toResponse(
    record: CalculationSnapshot,
  ): CalculationResponse {
    const { userId: _userId, ...response } = record;
    return response;
  }
}
