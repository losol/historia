'use client';

import type React from 'react';
import { createContext, useContext } from 'react';

/**
 * The course and the lesson a block is shown in, for blocks that act on the
 * lesson from the browser, as a question that is graded on the server does.
 * Outside a lesson page there is none.
 */
export type LessonPlace = {
  courseResourceId: string;
  lessonResourceId: string;
  locale: string;
};

const LessonContext = createContext<LessonPlace | null>(null);

export function LessonProvider({
  children,
  ...place
}: Readonly<LessonPlace & { children: React.ReactNode }>) {
  return <LessonContext.Provider value={place}>{children}</LessonContext.Provider>;
}

export const useLessonPlace = (): LessonPlace | null => useContext(LessonContext);
