import type { ApiRequest } from '../api/client';
import type {
  CalculationInput,
  Load,
  Project,
  ServerAppliance,
  ServerCalculation,
  ServerProject,
} from './types';

export interface SynchronizationResult {
  loads: Load[];
  projects: Project[];
  calculations: ServerCalculation[];
}

export async function synchronizeLocalData(
  request: ApiRequest,
  localLoads: Load[],
  localProjects: Project[],
): Promise<SynchronizationResult> {
  const [serverLoads, serverProjects, calculations] = await Promise.all([
    request<ServerAppliance[]>('/appliances'),
    request<ServerProject[]>('/projects'),
    request<ServerCalculation[]>('/calculations'),
  ]);

  const persistedLoads = await Promise.all(
    localLoads.map((load) =>
      request<ServerAppliance>('/appliances', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(appliancePayload(load)),
      }),
    ),
  );
  const persistedProjects = await Promise.all(
    localProjects.map((project) =>
      request<ServerProject>('/projects', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(projectPayload(project)),
      }),
    ),
  );

  return {
    loads: mergeLoads(serverLoads, persistedLoads),
    projects: mergeProjects(serverProjects, persistedProjects),
    calculations,
  };
}

export async function persistApplianceChanges(
  request: ApiRequest,
  nextLoads: Load[],
  previousLoads: Load[],
): Promise<Load[]> {
  const persisted = await Promise.all(
    nextLoads.map((load) =>
      request<ServerAppliance>('/appliances', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(appliancePayload(load)),
      }),
    ),
  );

  const nextIds = new Set(nextLoads.map((load) => load.id));
  const removed = previousLoads.filter((load) => !nextIds.has(load.id));
  await Promise.all(
    removed
      .filter((load) => load.serverId)
      .map((load) =>
        request<{ status: 'ok' }>(`/appliances/${load.serverId}`, {
          method: 'DELETE',
        }),
      ),
  );

  const serverByLocalId = new Map(
    persisted.map((record) => [record.localId, record]),
  );
  return nextLoads.map((load) => {
    const server = serverByLocalId.get(load.id);
    return server ? toLoad(server) : load;
  });
}

export async function createProjectAndCalculation(
  request: ApiRequest,
  project: Project,
  loads: Load[],
): Promise<{ project: Project; calculation: ServerCalculation }> {
  const serverProject = await request<ServerProject>('/projects', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(projectPayload(project)),
  });
  const calculation = await request<ServerCalculation>('/calculations', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      projectId: serverProject.id,
      localId: project.id,
      name: project.name,
      inputs: {
        appliances: loads.map(toCalculationInput),
      },
    }),
  });

  return {
    project: toProject(serverProject),
    calculation,
  };
}

export async function deleteProject(
  request: ApiRequest,
  project: Project,
): Promise<void> {
  if (!project.serverId) {
    return;
  }
  await request<{ status: 'ok' }>(`/projects/${project.serverId}`, {
    method: 'DELETE',
  });
}

export function mergeLoads(
  serverLoads: ServerAppliance[],
  persistedLoads: ServerAppliance[],
): Load[] {
  const byLocalId = new Map<string, ServerAppliance>();
  serverLoads.forEach((record) => byLocalId.set(record.localId, record));
  persistedLoads.forEach((record) => byLocalId.set(record.localId, record));
  return Array.from(byLocalId.values()).map(toLoad);
}

export function mergeProjects(
  serverProjects: ServerProject[],
  persistedProjects: ServerProject[],
): Project[] {
  const byLocalId = new Map<string, ServerProject>();
  serverProjects.forEach((record) => byLocalId.set(record.localId, record));
  persistedProjects.forEach((record) => byLocalId.set(record.localId, record));
  return Array.from(byLocalId.values()).map(toProject);
}

function appliancePayload(load: Load): Omit<ServerAppliance, 'id' | 'createdAt' | 'updatedAt'> {
  return {
    localId: load.id,
    name: load.name,
    category: load.category,
    watts: load.watts,
    qty: load.qty,
    hours: load.hours,
    daytimeHours: load.daytimeHours,
    nighttimeHours: load.nighttimeHours,
    period: load.period,
    critical: load.critical,
    surge: load.surge,
  };
}

function projectPayload(
  project: Project,
): Omit<ServerProject, 'id' | 'createdAt' | 'updatedAt' | 'version'> & {
  expectedVersion?: number;
} {
  const payload = {
    localId: project.id,
    name: project.name,
    connected: project.connected,
    daily: project.daily,
  };
  return project.serverId
    ? { ...payload, expectedVersion: project.version }
    : payload;
}

function toLoad(record: ServerAppliance): Load {
  return {
    id: record.localId,
    serverId: record.id,
    name: record.name,
    category: record.category,
    watts: record.watts,
    qty: record.qty,
    hours: record.hours,
    daytimeHours: record.daytimeHours,
    nighttimeHours: record.nighttimeHours,
    period: record.period,
    critical: record.critical,
    surge: record.surge,
  };
}

function toProject(record: ServerProject): Project {
  return {
    id: record.localId,
    serverId: record.id,
    version: record.version,
    name: record.name,
    createdAt: record.createdAt,
    connected: record.connected,
    daily: record.daily,
    updatedAt: record.updatedAt,
  };
}

function toCalculationInput(load: Load): CalculationInput {
  return {
    id: load.id,
    name: load.name,
    quantity: load.qty,
    unitWatts: load.watts,
    daytimeHours: load.daytimeHours,
    nighttimeHours: load.nighttimeHours,
    startingMultiplier: load.surge,
    includedInScenario: load.critical,
  };
}
