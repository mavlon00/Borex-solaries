export type Period = 'Day' | 'Night' | 'Both';

export type Load = {
  id: string;
  serverId?: string;
  name: string;
  category: string;
  watts: number;
  qty: number;
  hours: number;
  daytimeHours: number;
  nighttimeHours: number;
  period: Period;
  critical: boolean;
  surge: number;
};

export type Project = {
  id: string;
  serverId?: string;
  version: number;
  name: string;
  createdAt: string;
  connected: number;
  daily: number;
  updatedAt: string;
};

export type CalculationInput = {
  id: string;
  name: string;
  quantity: number;
  unitWatts: number;
  daytimeHours: number;
  nighttimeHours: number;
  startingMultiplier: number;
  includedInScenario: boolean;
};

export interface ServerAppliance {
  id: string;
  localId: string;
  name: string;
  category: string;
  watts: number;
  qty: number;
  hours: number;
  daytimeHours: number;
  nighttimeHours: number;
  period: Period;
  critical: boolean;
  surge: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServerProject {
  id: string;
  localId: string;
  name: string;
  connected: number;
  daily: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ServerCalculation {
  id: string;
  projectId: string | null;
  localId: string | null;
  name: string;
  inputs: unknown;
  result: unknown;
  methodologyVersion: string;
  createdAt: string;
  updatedAt: string;
}
