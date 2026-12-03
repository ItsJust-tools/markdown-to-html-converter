import { PRESETS, type ToolState } from './types';

export interface PresetOption {
  id: string;
  label: string;
  description: string;
}

export const PRESET_OPTIONS: PresetOption[] = PRESETS.map((p) => ({
  id: p.id,
  label: p.label,
  description: p.description,
}));

export function isState(value: unknown): value is ToolState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Partial<ToolState>;
  return typeof v.markdown === 'string' && typeof v.sanitize === 'boolean';
}
