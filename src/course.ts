export interface Objective {
  id: string;
  text: string;
}

export interface PlannedLesson {
  id: string;
  title: string;
  objectives: Objective[];
  /** the topic's place in 77303 is unverified: marked on the contents page until /exam-map settles it */
  enrichment?: boolean;
}

export interface Chapter {
  n: number;
  title: string;
  /** one line under the chapter title on the contents page */
  blurb: string;
  /** the 77303 syllabus item(s) the chapter covers, as the catalogue words them */
  syllabus: string;
  lessons: PlannedLesson[];
}

import map from './map.json';
export const chapters: Chapter[] = map;
/** "1.5" → "1-5": lesson ids contain a dot, URLs do not. */
export const lessonSlug = (id: string) => id.replace('.', '-');

export function chapterOf(id: string): Chapter | undefined {
  const n = Number(id.split('.')[0]);
  return chapters.find((c) => c.n === n);
}

/** All planned lessons in course order. */
export const lessonOrder: PlannedLesson[] = chapters.flatMap((c) => c.lessons);

/** Every objective of the course, by id. */
export const objectiveById: Map<string, Objective & { lesson: string }> = new Map(
  lessonOrder.flatMap((l) => l.objectives.map((o) => [o.id, { ...o, lesson: l.id }] as const)),
);

/** The objectives of one chapter, in course order. */
export const chapterObjectives = (n: number): Objective[] =>
  (chapters.find((c) => c.n === n)?.lessons ?? []).flatMap((l) => l.objectives);
