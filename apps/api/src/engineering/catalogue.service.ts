import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  EngineeringComponentCategory,
  EngineeringVerificationStatus,
  Prisma,
} from '@prisma/client';

import {
  ENGINEERING_CATALOGUE_VERSION,
  type EngineeringCatalogue,
  type InverterSpecification,
  type BatterySpecification,
  type SolarPanelSpecification,
  type SolarControllerSpecification,
  validateInverterSpecification,
  validateBatterySpecification,
  validatePanelSpecification,
  validateControllerSpecification,
} from '../../../../packages/shared/src/index.js';
import { PrismaService } from '../database/prisma.service';
import {
  CreateEngineeringComponentDto,
  UpdateEngineeringComponentDto,
} from './dtos/engineering-component.dto';

export type CatalogueComponent = {
  id: string;
  category: EngineeringComponentCategory;
  modelKey: string;
  manufacturer: string;
  model: string;
  regionalVariant?: string;
  specification: Record<string, unknown>;
  fieldSources: Record<string, unknown>;
  sourceReferences: Record<string, unknown>;
  limitations: Record<string, unknown>;
  verificationStatus: EngineeringVerificationStatus;
  verificationDate?: string;
  reviewer?: string;
  catalogueVersion: string;
  effectiveFrom: string;
  deprecatedAt?: string;
};

type CatalogueSnapshot = {
  version: string;
  components: CatalogueComponent[];
};

@Injectable()
export class EngineeringCatalogueService {
  constructor(private readonly prisma: PrismaService) {}

  async getCurrentCatalogue(): Promise<EngineeringCatalogue> {
    const snapshot = await this.getLatestSnapshot();
    if (!snapshot) {
      return {
        version: ENGINEERING_CATALOGUE_VERSION,
        inverters: [],
        batteries: [],
        panels: [],
        controllers: [],
      };
    }
    const components = snapshot.components;
    return {
      version: snapshot.version,
      inverters: components
        .filter((component) => component.category === 'INVERTER')
        .map((component) =>
          this.toSharedComponent(component) as InverterSpecification,
        ),
      batteries: components
        .filter((component) => component.category === 'BATTERY')
        .map((component) =>
          this.toSharedComponent(component) as BatterySpecification,
        ),
      panels: components
        .filter((component) => component.category === 'PANEL')
        .map((component) =>
          this.toSharedComponent(component) as SolarPanelSpecification,
        ),
      controllers: components
        .filter((component) => component.category === 'CONTROLLER')
        .map((component) =>
          this.toSharedComponent(component) as SolarControllerSpecification,
        ),
    };
  }

  async getCatalogueResponse(): Promise<CatalogueSnapshot> {
    const snapshot = await this.getLatestSnapshot();
    return snapshot ?? {
      version: ENGINEERING_CATALOGUE_VERSION,
      components: [],
    };
  }

  async getComponent(id: string): Promise<CatalogueComponent> {
    const snapshot = await this.getLatestSnapshot();
    const component = snapshot?.components.find(
      (candidate) => candidate.id === id,
    );
    if (!component) {
      throw new NotFoundException('Engineering component not found');
    }
    return component;
  }

  async create(
    adminId: string,
    dto: CreateEngineeringComponentDto,
  ): Promise<CatalogueComponent> {
    const snapshot = await this.getLatestSnapshot();
    const components = snapshot?.components ?? [];
    if (
      components.some(
        (component) =>
          component.category === dto.category &&
          component.modelKey === dto.modelKey,
      )
    ) {
      throw new ConflictException(
        'A component with this category and model key already exists',
      );
    }
    return this.publish(adminId, dto, components);
  }

  async update(
    adminId: string,
    id: string,
    dto: UpdateEngineeringComponentDto,
  ): Promise<CatalogueComponent> {
    const snapshot = await this.getLatestSnapshot();
    const components = snapshot?.components ?? [];
    const existing = components.find(
      (component) => component.id === id,
    );
    if (!existing) {
      throw new NotFoundException('Engineering component not found');
    }
    if (
      components.some(
        (component) =>
          component.id !== id &&
          component.category === dto.category &&
          component.modelKey === dto.modelKey,
      )
    ) {
      throw new ConflictException(
        'A component with this category and model key already exists',
      );
    }
    const next = components.filter(
      (component) => component.id !== id,
    );
    return this.publish(adminId, dto, next);
  }

  async deprecate(
    adminId: string,
    id: string,
  ): Promise<CatalogueComponent> {
    const snapshot = await this.getLatestSnapshot();
    const components = snapshot?.components ?? [];
    const existing = components.find(
      (component) => component.id === id,
    );
    if (!existing) {
      throw new NotFoundException('Engineering component not found');
    }
    const dto: CreateEngineeringComponentDto = {
      category: existing.category,
      modelKey: existing.modelKey,
      manufacturer: existing.manufacturer,
      model: existing.model,
      regionalVariant: existing.regionalVariant,
      specification: existing.specification,
      fieldSources: existing.fieldSources,
      sourceReferences: existing.sourceReferences,
      limitations: existing.limitations,
      verificationStatus: 'EXPIRED',
      verificationDate: existing.verificationDate,
      reviewer: existing.reviewer,
      effectiveFrom: existing.effectiveFrom,
      deprecatedAt: new Date().toISOString(),
    };
    const next = components.filter(
      (component) => component.id !== id,
    );
    return this.publish(adminId, dto, next);
  }

  private async publish(
    adminId: string,
    dto: CreateEngineeringComponentDto,
    existingComponents: CatalogueComponent[],
  ): Promise<CatalogueComponent> {
    const version = `phase4-${Date.now()}`;
    const component = {
      ...this.validateAndCreate(dto),
      catalogueVersion: version,
    };
    const nextComponents = [...existingComponents, component];

    await this.prisma.$transaction([
      this.prisma.engineeringComponent.create({
        data: {
          category: dto.category,
          modelKey: dto.modelKey,
          manufacturer: dto.manufacturer,
          model: dto.model,
          regionalVariant: dto.regionalVariant,
          specification: dto.specification as Prisma.JsonObject,
          fieldSources: dto.fieldSources as Prisma.JsonObject,
          sourceReferences: dto.sourceReferences as Prisma.JsonObject,
          limitations: dto.limitations as Prisma.JsonObject,
          verificationStatus: dto.verificationStatus,
          verificationDate: dto.verificationDate
            ? new Date(dto.verificationDate)
            : null,
          reviewer: dto.reviewer,
          catalogueVersion: version,
          effectiveFrom: dto.effectiveFrom
            ? new Date(dto.effectiveFrom)
            : new Date(),
          deprecatedAt: dto.deprecatedAt
            ? new Date(dto.deprecatedAt)
            : null,
        },
      }),
      this.prisma.engineeringCatalogueSnapshot.create({
        data: {
          version,
          components: nextComponents as unknown as Prisma.JsonArray,
          createdBy: adminId,
        },
      }),
    ]);
    return component;
  }

  private validateAndCreate(
    dto: CreateEngineeringComponentDto,
  ): CatalogueComponent {
    const sourceReferences = dto.sourceReferences as {
      sources?: {
        sourceName?: string;
        documentRevision?: string;
        sourceUrl?: string;
      }[];
    };
    const source = sourceReferences.sources?.[0];
    const shared = {
      id: crypto.randomUUID(),
      manufacturer: dto.manufacturer,
      model: dto.model,
      regionalVariant: dto.regionalVariant,
      source: source
        ? {
            sourceName: source.sourceName ?? '',
            sourceUrl: source.sourceUrl,
            documentRevision: source.documentRevision,
            limitations:
              typeof dto.limitations === 'object'
                ? JSON.stringify(dto.limitations)
                : '',
          }
        : null,
      verificationStatus: dto.verificationStatus.toLowerCase(),
      ...dto.specification,
    };

    let errors;
    switch (dto.category) {
      case 'INVERTER':
        errors = validateInverterSpecification(
          shared as unknown as InverterSpecification,
        );
        break;
      case 'BATTERY':
        errors = validateBatterySpecification(
          shared as unknown as BatterySpecification,
        );
        break;
      case 'PANEL':
        errors = validatePanelSpecification(
          shared as unknown as SolarPanelSpecification,
        );
        break;
      case 'CONTROLLER':
        errors = validateControllerSpecification(
          shared as unknown as SolarControllerSpecification,
        );
        break;
    }

    if (
      dto.verificationStatus === 'VERIFIED' &&
      errors.length > 0
    ) {
      throw new BadRequestException(
        `Verified component validation failed: ${errors
          .map((error) => `${error.field}: ${error.message}`)
          .join('; ')}`,
      );
    }
    if (!dto.manufacturer.trim() || !dto.model.trim()) {
      throw new BadRequestException(
        'Manufacturer and exact model are required',
      );
    }

    const effectiveFrom = dto.effectiveFrom
      ? new Date(dto.effectiveFrom)
      : new Date();
    return {
      id: shared.id,
      category: dto.category,
      modelKey: dto.modelKey,
      manufacturer: dto.manufacturer,
      model: dto.model,
      regionalVariant: dto.regionalVariant,
      specification: dto.specification,
      fieldSources: dto.fieldSources,
      sourceReferences: dto.sourceReferences,
      limitations: dto.limitations,
      verificationStatus: dto.verificationStatus,
      verificationDate: dto.verificationDate,
      reviewer: dto.reviewer,
      catalogueVersion: '',
      effectiveFrom: effectiveFrom.toISOString(),
      deprecatedAt: dto.deprecatedAt,
    };
  }

  private async getLatestSnapshot(): Promise<CatalogueSnapshot | null> {
    const snapshot =
      await this.prisma.engineeringCatalogueSnapshot.findFirst({
        orderBy: { createdAt: 'desc' },
      });
    if (!snapshot) return null;
    return {
      version: snapshot.version,
      components: snapshot.components as unknown as CatalogueComponent[],
    };
  }

  private toSharedComponent(component: CatalogueComponent) {
    const sourceReferences = component.sourceReferences as {
      sources?: {
        sourceName?: string;
        sourceUrl?: string;
        documentTitle?: string;
        documentRevision?: string;
        publicationDate?: string;
        accessedAt?: string;
        limitations?: string;
      }[];
    };
    const source = sourceReferences.sources?.[0];
    return {
      id: component.id,
      manufacturer: component.manufacturer,
      model: component.model,
      regionalVariant: component.regionalVariant,
      source: source
        ? {
            sourceName: source.sourceName ?? '',
            sourceUrl: source.sourceUrl,
            documentTitle: source.documentTitle,
            documentRevision: source.documentRevision,
            publicationDate: source.publicationDate,
            accessedAt: source.accessedAt,
            limitations: source.limitations ?? '',
          }
        : null,
      verificationStatus:
        component.verificationStatus.toLowerCase() as
          | 'verified'
          | 'provisional'
          | 'missing'
          | 'rejected'
          | 'expired',
      ...component.specification,
    };
  }
}
