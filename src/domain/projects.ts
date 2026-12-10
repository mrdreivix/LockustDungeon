import { normalizeLine } from './text';
import { isDayKey, type DayKey, type EpochMs } from './time';

/*
 * Study projects in the alchemist's book: something big to learn (an exam, a course, a
 * language), split into topics. The player ticks off each topic once it is learned, and the
 * project's progress grows.
 */

export type ProjectColor = 'gold' | 'green' | 'blue' | 'purple' | 'rose';

export const PROJECT_COLORS: readonly ProjectColor[] = ['gold', 'green', 'blue', 'purple', 'rose'];

export interface Topic {
  readonly id: string;
  readonly title: string;
  /** Learned. */
  readonly done: boolean;
}

export interface Project {
  readonly id: string;
  readonly name: string;
  readonly color: ProjectColor;
  /** The day it should be learned by (an exam, say), or `null`. */
  readonly deadline: DayKey | null;
  readonly topics: readonly Topic[];
  readonly createdAt: EpochMs;
}

export interface ProjectDraft {
  readonly name: string;
  readonly color: ProjectColor;
  readonly deadline: DayKey | null;
}

export const PROJECT_NAME_MAX_LENGTH = 60;
export const TOPIC_TITLE_MAX_LENGTH = 100;
export const PROJECTS_MAX = 100;
export const TOPICS_MAX = 200;

export function normalizeProjectName(text: string): string {
  return normalizeLine(text, PROJECT_NAME_MAX_LENGTH);
}

export function normalizeTopicTitle(text: string): string {
  return normalizeLine(text, TOPIC_TITLE_MAX_LENGTH);
}

export function isProjectColor(value: unknown): value is ProjectColor {
  return PROJECT_COLORS.includes(value as ProjectColor);
}

function validDraft(draft: ProjectDraft): ProjectDraft | null {
  const name = normalizeProjectName(draft.name);
  if (name === '' || !isProjectColor(draft.color)) return null;
  if (draft.deadline !== null && !isDayKey(draft.deadline)) return null;
  return { name, color: draft.color, deadline: draft.deadline };
}

function newTopics(titles: readonly string[], room: number, createId: () => string): Topic[] {
  return titles
    .map(normalizeTopicTitle)
    .filter((title) => title !== '')
    .slice(0, Math.max(0, room))
    .map((title) => ({ id: createId(), title, done: false }));
}

/** A new project, with its first topics (empty lines skipped). */
export function addProject(
  projects: readonly Project[],
  draft: ProjectDraft,
  topicTitles: readonly string[],
  createId: () => string,
  now: EpochMs,
): { readonly projects: readonly Project[]; readonly project: Project } | null {
  const valid = validDraft(draft);
  if (!valid || projects.length >= PROJECTS_MAX) return null;
  const id = createId();
  const project: Project = {
    id,
    ...valid,
    topics: newTopics(topicTitles, TOPICS_MAX, createId),
    createdAt: now,
  };
  return { projects: [...projects, project], project };
}

/** A new name, colour or deadline; the topics stay. `null` when gone or the name is empty. */
export function editProject(
  projects: readonly Project[],
  id: string,
  draft: ProjectDraft,
): readonly Project[] | null {
  const valid = validDraft(draft);
  if (!valid || !projects.some((project) => project.id === id)) return null;
  return projects.map((project) => (project.id === id ? { ...project, ...valid } : project));
}

export interface RemovedProject {
  readonly project: Project;
  readonly index: number;
}

export function removeProject(
  projects: readonly Project[],
  id: string,
): { readonly projects: readonly Project[]; readonly removed: RemovedProject } | null {
  const index = projects.findIndex((project) => project.id === id);
  const project = projects[index];
  if (!project) return null;
  return {
    projects: projects.filter((candidate) => candidate !== project),
    removed: { project, index },
  };
}

/** Puts a project back where it was (undo). */
export function restoreProject(
  projects: readonly Project[],
  removed: RemovedProject,
): readonly Project[] {
  if (
    projects.some((project) => project.id === removed.project.id) ||
    projects.length >= PROJECTS_MAX
  ) {
    return projects;
  }
  const restored = [...projects];
  restored.splice(Math.min(removed.index, restored.length), 0, removed.project);
  return restored;
}

function updateTopics(
  projects: readonly Project[],
  projectId: string,
  change: (topics: readonly Topic[]) => readonly Topic[] | null,
): readonly Project[] | null {
  const project = projects.find((candidate) => candidate.id === projectId);
  if (!project) return null;
  const topics = change(project.topics);
  if (!topics) return null;
  return projects.map((candidate) =>
    candidate === project ? { ...candidate, topics } : candidate,
  );
}

/** More topics at the end of a project (one per title, empty ones skipped). */
export function addTopics(
  projects: readonly Project[],
  projectId: string,
  titles: readonly string[],
  createId: () => string,
): { readonly projects: readonly Project[]; readonly topics: readonly Topic[] } | null {
  const project = projects.find((candidate) => candidate.id === projectId);
  if (!project) return null;
  const added = newTopics(titles, TOPICS_MAX - project.topics.length, createId);
  if (added.length === 0) return null;
  return {
    projects: projects.map((candidate) =>
      candidate === project ? { ...candidate, topics: [...candidate.topics, ...added] } : candidate,
    ),
    topics: added,
  };
}

export function renameTopic(
  projects: readonly Project[],
  projectId: string,
  topicId: string,
  title: string,
): readonly Project[] | null {
  const tidy = normalizeTopicTitle(title);
  if (tidy === '') return null;
  return updateTopics(projects, projectId, (topics) =>
    topics.some((topic) => topic.id === topicId)
      ? topics.map((topic) => (topic.id === topicId ? { ...topic, title: tidy } : topic))
      : null,
  );
}

/** Marks a topic as learned, or not learned after all. */
export function toggleTopic(
  projects: readonly Project[],
  projectId: string,
  topicId: string,
): readonly Project[] {
  return (
    updateTopics(projects, projectId, (topics) =>
      topics.some((topic) => topic.id === topicId)
        ? topics.map((topic) => (topic.id === topicId ? { ...topic, done: !topic.done } : topic))
        : null,
    ) ?? projects
  );
}

export interface RemovedTopic {
  readonly projectId: string;
  readonly topic: Topic;
  readonly index: number;
}

export function removeTopic(
  projects: readonly Project[],
  projectId: string,
  topicId: string,
): { readonly projects: readonly Project[]; readonly removed: RemovedTopic } | null {
  const project = projects.find((candidate) => candidate.id === projectId);
  const index = project ? project.topics.findIndex((topic) => topic.id === topicId) : -1;
  const topic = project?.topics[index];
  if (!project || !topic) return null;
  return {
    projects: projects.map((candidate) =>
      candidate === project
        ? { ...candidate, topics: candidate.topics.filter((other) => other !== topic) }
        : candidate,
    ),
    removed: { projectId, topic, index },
  };
}

/** Puts a topic back where it was, if its project is still there (undo). */
export function restoreTopic(
  projects: readonly Project[],
  removed: RemovedTopic,
): readonly Project[] {
  return (
    updateTopics(projects, removed.projectId, (topics) => {
      if (topics.some((topic) => topic.id === removed.topic.id) || topics.length >= TOPICS_MAX) {
        return null;
      }
      const restored = [...topics];
      restored.splice(Math.min(removed.index, restored.length), 0, removed.topic);
      return restored;
    }) ?? projects
  );
}

export interface Progress {
  readonly done: number;
  readonly total: number;
  /** 0…1; 0 for a project without topics. */
  readonly ratio: number;
}

export function projectProgress(project: Project): Progress {
  const total = project.topics.length;
  const done = project.topics.filter((topic) => topic.done).length;
  return { done, total, ratio: total === 0 ? 0 : done / total };
}
