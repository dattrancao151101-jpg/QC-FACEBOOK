import { PlanInputs, SavedPlan } from '../types/plan';
import { DEFAULT_INPUTS } from './adPlanCalculator';

const DRAFT_KEY = 'motius_ads_plan_draft_v1';
const SAVED_KEY = 'motius_ads_plan_saved_v1';
const CHECKLIST_KEY = 'motius_ads_plan_checklist_v1';

export function loadDraftInputs(): PlanInputs {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return DEFAULT_INPUTS;
    const parsed = JSON.parse(raw) as Partial<PlanInputs>;
    return {
      ...DEFAULT_INPUTS,
      ...parsed,
      closeRatePct:
        parsed.closeRatePct === null || parsed.closeRatePct === undefined
          ? null
          : Number(parsed.closeRatePct),
    };
  } catch {
    return DEFAULT_INPUTS;
  }
}

export function saveDraftInputs(inputs: PlanInputs): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(inputs));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedPlans(): SavedPlan[] {
  try {
    const raw = localStorage.getItem(SAVED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistSavedPlans(plans: SavedPlan[]): void {
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(plans));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadChecklist(): string[] {
  try {
    const raw = localStorage.getItem(CHECKLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChecklist(ids: string[]): void {
  try {
    localStorage.setItem(CHECKLIST_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}
