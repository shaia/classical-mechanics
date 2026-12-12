/** Original self-study exams. */

export interface ExamSpec {
  id: string;
  title: string;
  /** the Hebrew name of the sitting, as on the university's exams */
  sitting: string;
  minutes: number;
  /** how many questions the exam has, and how many of them the student answers */
  count: number;
  answer: number;
  /** points of each question */
  points: number;
}

export const EXAMS: ExamSpec[] = [
  { id: 'final-a', title: 'מבחן מסכם', sitting: 'מועד א׳', minutes: 180, count: 5, answer: 4, points: 25 },
  { id: 'final-b', title: 'מבחן מסכם', sitting: 'מועד ב׳', minutes: 180, count: 5, answer: 4, points: 25 },
];

export const examById = (id: string) => EXAMS.find((e) => e.id === id);

/** `E-final-a-3` → { exam: 'final-a', n: 3 } */
export function parseExamId(id: string): { exam: string; n: number } | null {
  const m = id.match(/^E-(.+)-(\d+)$/);
  return m ? { exam: m[1], n: Number(m[2]) } : null;
}

