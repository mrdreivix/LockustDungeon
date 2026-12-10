import type { NoteColor } from '../../domain/notes';
import type { PlanPriority } from '../../domain/planner';
import type { ProjectColor } from '../../domain/projects';

/** The paper of the sticky notes. */
export const NOTE_PAPER: Readonly<Record<NoteColor, string>> = {
  yellow: '#fbe7a4',
  pink: '#f8ccd2',
  green: '#d2e9c0',
  blue: '#cbdff4',
};

/** The fill of a project's progress bar, top and bottom. */
export const PROJECT_FILL: Readonly<Record<ProjectColor, readonly [string, string]>> = {
  gold: ['#f8d77c', '#e4a440'],
  green: ['#c4e3a6', '#74b056'],
  blue: ['#bad3f3', '#6b95d4'],
  purple: ['#dac7f2', '#9878cf'],
  rose: ['#f7c6cd', '#d9788b'],
};

/** The dot before a task: red for the most important, then orange, then green. */
export const PRIORITY_INK: Readonly<Record<PlanPriority, string>> = {
  high: '#dd5b43',
  normal: '#eaa23c',
  low: '#78ad6e',
};
