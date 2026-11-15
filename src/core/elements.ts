import type { ElementId, TaskCategory } from './types';

export interface ElementDef {
  id: ElementId;
  name: string;
  emoji: string;
  color: string;
  category: TaskCategory;
  categoryName: string;
}

export const ELEMENTS: Record<ElementId, ElementDef> = {
  courage: { id: 'courage', name: 'ゆうき', emoji: '⭐', color: '#f5b301', category: 'self', categoryName: 'じぶんで' },
  kindness: { id: 'kindness', name: 'やさしさ', emoji: '💗', color: '#ff6f91', category: 'help', categoryName: 'おてつだい' },
  nature: { id: 'nature', name: 'しぜん', emoji: '🌱', color: '#3bb273', category: 'eco', categoryName: 'エコ' },
};

export const ELEMENT_IDS: ElementId[] = ['courage', 'kindness', 'nature'];

export const CATEGORY_TO_ELEMENT: Record<TaskCategory, ElementId> = {
  self: 'courage',
  help: 'kindness',
  eco: 'nature',
};

export const CATEGORIES: TaskCategory[] = ['self', 'help', 'eco'];

export function categoryDef(category: TaskCategory): ElementDef {
  return ELEMENTS[CATEGORY_TO_ELEMENT[category]];
}
