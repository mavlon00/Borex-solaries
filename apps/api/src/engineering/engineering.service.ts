import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EngineeringCalculation,
  Prisma,
} from '@prisma/client';

import {
  calculateAdvancedEngineering,
  type AdvancedEngineeringResult,
} from '../../../../packages/shared/src/index.js';
import { PrismaService } from '../database/prisma.service';
import { EngineeringCatalogueService } from './catalogue.service';
import {
  CreateEngineeringCalculationDto,
  UpdateEngineeringCalculationDto,
} from './dtos/engineering-calculation.dto';
import {
  SolarResourceProviderResult,
  SolarProviderService,
} from './solar-provider';

export type EngineeringCalculationResponse = Omit<
  EngineeringCalculation,
  'userId'
>;

@Injectable()
export class EngineeringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly solarProvider: SolarProviderService,
    private readonly catalogueService: EngineeringCatalogueService,
  ) {}

  async create(
    userId: string,
    dto: CreateEngineeringCalculationDto,
  ): Promise<EngineeringCalculationResponse> {
    const existing = await this.prisma.engineeringCalculation.findUnique({
      where: {
        userId_localId: {
          userId,
          localId: dto.localId,
        },
      },
    });
    if (existing) {
      if (dto.expectedVersion === undefined) {
        return this.toResponse(existing);
      }
      return this.update(userId, existing.id, {
        ...dto,
        expectedVersion: dto.expectedVersion,
      });
    }

    const calculated = await this.calculate(userId, dto);
    try {
      const record = await this.prisma.engineeringCalculation.create({
        data: {
          userId,
          projectId: dto.projectId,
          localId: dto.localId,
          name: dto.name,
          inputs: calculated.inputs,
          result: calculated.resultJson,
          componentSnapshot: calculated.result.componentSnapshots as unknown as Prisma.JsonArray,
          methodologyVersion: calculated.result.methodologyVersion,
          catalogueVersion: calculated.result.catalogueVersion,
          solarResourceReference:
            calculated.result.traceability.solarResourceReference,
          status: calculated.result.status,
        },
      });
      return this.toResponse(record);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const concurrent =
          await this.prisma.engineeringCalculation.findUnique({
            where: {
              userId_localId: {
                userId,
                localId: dto.localId,
              },
            },
          });
        if (concurrent) {
          if (dto.expectedVersion === undefined) {
            return this.toResponse(concurrent);
          }
          return this.update(userId, concurrent.id, {
            ...dto,
            expectedVersion: dto.expectedVersion,
          });
        }
      }
      throw error;
    }
  }

  async findAll(
    userId: string,
  ): Promise<EngineeringCalculationResponse[]> {
    const records =
      await this.prisma.engineeringCalculation.findMany({
        where: { userId },
        orderBy: { updatedAt: 'desc' },
      });
    return records.map((record) => this.toResponse(record));
  }

  async findOne(
    userId: string,
    id: string,
  ): Promise<EngineeringCalculationResponse> {
    const record =
      await this.prisma.engineeringCalculation.findFirst({
        where: { id, userId },
      });
    if (!record) {
      throw new NotFoundException('Engineering calculation not found');
    }
    return this.toResponse(record);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateEngineeringCalculationDto,
  ): Promise<EngineeringCalculationResponse> {
    const existing =
      await this.prisma.engineeringCalculation.findFirst({
        where: { id, userId },
        select: { version: true },
      });
    if (!existing) {
      throw new NotFoundException('Engineering calculation not found');
    }
    if (existing.version !== dto.expectedVersion) {
      throw new ConflictException(
        'Engineering calculation was modified by another session',
      );
    }

    const calculated = await this.calculate(userId, dto);
    const result = await this.prisma.engineeringCalculation.updateMany({
      where: {
        id,
        userId,
        version: dto.expectedVersion,
      },
      data: {
        projectId: dto.projectId,
        name: dto.name,
        inputs: calculated.inputs,
        result: calculated.resultJson,
        componentSnapshot: calculated.result.componentSnapshots as unknown as Prisma.JsonArray,
        methodologyVersion: calculated.result.methodologyVersion,
        catalogueVersion: calculated.result.catalogueVersion,
        solarResourceReference:
          calculated.result.traceability.solarResourceReference,
        status: calculated.result.status,
        version: { increment: 1 },
      },
    });
    if (result.count !== 1) {
      throw new ConflictException(
        'Engineering calculation was modified by another session',
      );
    }

    const record =
      await this.prisma.engineeringCalculation.findFirst({
        where: { id, userId },
      });
    if (!record) {
      throw new NotFoundException('Engineering calculation not found');
    }
    return this.toResponse(record);
  }

  async getCatalogue(): Promise<{
    version: string;
    componentCounts: {
      inverters: number;
      batteries: number;
      panels: number;
      controllers: number;
    };
  }> {
    const catalogue = await this.catalogueService.getCurrentCatalogue();
    return {
      version: catalogue.version,
      componentCounts: {
        inverters: catalogue.inverters.length,
        batteries: catalogue.batteries.length,
        panels: catalogue.panels.length,
        controllers: catalogue.controllers.length,
      },
    };
  }

  async getSolarProviderStatus(): Promise<{
    status: 'available' | 'unavailable';
    reason?: string;
  }> {
    return this.solarProvider.getStatus();
  }

  private async calculate(
    userId: string,
    dto: CreateEngineeringCalculationDto,
  ): Promise<{
    inputs: Prisma.JsonObject;
    resultJson: Prisma.JsonObject;
    result: AdvancedEngineeringResult;
  }> {
    if (dto.projectId) {
      const project = await this.prisma.savedProject.findFirst({
        where: { id: dto.projectId, userId },
        select: { id: true },
      });
      if (!project) {
        throw new NotFoundException('Saved project not found');
      }
    }

    let providerResult: SolarResourceProviderResult = {
      status: 'unavailable',
      reason:
        'No solar-resource request was supplied.',
    };
    if (dto.solarResourceRequest) {
      providerResult = await this.solarProvider.getResource(
        dto.solarResourceRequest,
      );
    }

    const catalogue = await this.catalogueService.getCurrentCatalogue();
    const calculatedResult = calculateAdvancedEngineering(
      {
        appliances: dto.appliances,
        assumptions: dto.assumptions,
        selectedInverterId: dto.selectedInverterId,
        selectedBatteryId: dto.selectedBatteryId,
        selectedPanelId: dto.selectedPanelId,
        selectedControllerId: dto.selectedControllerId,
        arrayConfiguration: dto.arrayConfiguration,
        methodologyApproved: false,
        solarResource:
          providerResult.status === 'available'
            ? providerResult.resource
            : undefined,
      },
      catalogue,
    );

    const result =
      dto.solarResourceRequest &&
      providerResult.status === 'unavailable'
        ? {
            ...calculatedResult,
            warnings: [
              ...calculatedResult.warnings,
              providerResult.reason,
            ],
          }
        : calculatedResult;

    const inputs = JSON.parse(
      JSON.stringify({
        appliances: dto.appliances,
        assumptions: dto.assumptions,
        selectedInverterId: dto.selectedInverterId ?? null,
        selectedBatteryId: dto.selectedBatteryId ?? null,
        selectedPanelId: dto.selectedPanelId ?? null,
        selectedControllerId: dto.selectedControllerId ?? null,
        arrayConfiguration: dto.arrayConfiguration ?? null,
        solarResourceRequest: dto.solarResourceRequest ?? null,
      }),
    ) as Prisma.JsonObject;
    const resultJson = JSON.parse(
      JSON.stringify(result),
    ) as Prisma.JsonObject;
    return { inputs, resultJson, result };
  }

  async lookupSolarResource(
    request: { latitude: number; longitude: number },
  ): Promise<SolarResourceProviderResult> {
    return this.solarProvider.getResource(request);
  }

  private toResponse(
    record: EngineeringCalculation,
  ): EngineeringCalculationResponse {
    const { userId: _userId, ...response } = record;
    return response;
  }
}
