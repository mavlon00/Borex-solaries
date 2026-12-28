import { describe, expect, it, vi } from 'vitest';

import type { ApiRequest } from '../api/client';
import {
  deleteProject,
  mergeLoads,
  mergeProjects,
  synchronizeLocalData,
} from './sync';
import type { Load, Project, ServerAppliance, ServerProject } from './types';

const load: Load = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Test load',
  category: 'General',
  watts: 100,
  qty: 1,
  hours: 1,
  daytimeHours: 1,
  nighttimeHours: 0,
  period: 'Day',
  critical: true,
  surge: 1,
};

const project: Project = {
  id: '22222222-2222-4222-8222-222222222222',
  version: 1,
  name: 'Test project',
  createdAt: '2026-12-26T00:00:00.000Z',
  updatedAt: '2026-12-26T00:00:00.000Z',
  connected: 100,
  daily: 0.1,
};

const serverLoad: ServerAppliance = {
  id: '33333333-3333-4333-8333-333333333333',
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
  createdAt: '2026-12-26T00:00:00.000Z',
  updatedAt: '2026-12-26T00:00:00.000Z',
};

const serverProject: ServerProject = {
  id: '44444444-4444-4444-8444-444444444444',
  localId: project.id,
  name: project.name,
  connected: project.connected,
  daily: project.daily,
  version: 1,
  createdAt: project.createdAt,
  updatedAt: project.createdAt,
};

describe('local-to-server synchronization', () => {
  it('upserts local records and merges server records without duplicates', async () => {
    const request = vi.fn(async (path: string, options?: RequestInit) => {
      if (path === '/appliances' && options?.method === 'POST') {
        return serverLoad;
      }
      if (path === '/projects' && options?.method === 'POST') {
        return serverProject;
      }
      if (path === '/appliances') return [serverLoad];
      if (path === '/projects') return [serverProject];
      if (path === '/calculations') return [];
      throw new Error(`Unexpected request: ${path}`);
    }) as unknown as ApiRequest;

    const result = await synchronizeLocalData(
      request,
      [load],
      [project],
    );

    expect(result.loads).toHaveLength(1);
    expect(result.loads[0]?.serverId).toBe(serverLoad.id);
    expect(result.projects).toHaveLength(1);
    expect(result.projects[0]?.serverId).toBe(serverProject.id);
    expect(request).toHaveBeenCalledWith(
      '/appliances',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(request).toHaveBeenCalledWith(
      '/projects',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('deduplicates records by stable local ID', () => {
    expect(
      mergeLoads([serverLoad], [
        { ...serverLoad, id: '55555555-5555-4555-8555-555555555555' },
      ]),
    ).toHaveLength(1);
    expect(
      mergeProjects([serverProject], [
        { ...serverProject, id: '66666666-6666-4666-8666-666666666666' },
      ]),
    ).toHaveLength(1);
  });

  it('deletes only server-backed projects', async () => {
    const request = vi.fn(async () => ({ status: 'ok' })) as unknown as ApiRequest;

    await deleteProject(request, {
      ...project,
      serverId: serverProject.id,
    });
    await deleteProject(request, project);

    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith(
      `/projects/${serverProject.id}`,
      { method: 'DELETE' },
    );
  });
});
