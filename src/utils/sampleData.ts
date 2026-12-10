import { StudyEntry } from '../types/study';
import { getTodayLocalDate, shiftLocalDate } from './dateUtils';

/**
 * Creates fictional demonstration study records anchored to today's local date
 * so rolling 7-day charts, weakest-subject detection, historical filtering,
 * and 3-day revision alerts can be demonstrated immediately.
 */
export function createSampleEntries(todayStr: string = getTodayLocalDate()): StudyEntry[] {
  const baseTime = Date.now();

  return [
    {
      id: 'sample-math-integration',
      date: todayStr,
      subject: 'Mathematics',
      topic: 'Integration',
      minutes: 45,
      confidence: 2,
      createdAt: new Date(baseTime - 1000 * 60 * 30).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-chemistry-bonding',
      date: shiftLocalDate(todayStr, -1),
      subject: 'Chemistry',
      topic: 'Chemical Bonding',
      minutes: 90,
      confidence: 4,
      createdAt: new Date(baseTime - 1000 * 60 * 60 * 24).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-cs-structures',
      date: shiftLocalDate(todayStr, -2),
      subject: 'Computer Science',
      topic: 'Recursion and Trees',
      minutes: 75,
      confidence: 4,
      createdAt: new Date(baseTime - 1000 * 60 * 60 * 48).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-english-grammar',
      date: shiftLocalDate(todayStr, -3),
      subject: 'English',
      topic: 'Grammar',
      minutes: 30,
      confidence: 4,
      createdAt: new Date(baseTime - 1000 * 60 * 60 * 72).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-physics-electrostatics',
      date: shiftLocalDate(todayStr, -4),
      subject: 'Physics',
      topic: 'Electrostatics',
      minutes: 60,
      confidence: 3,
      createdAt: new Date(baseTime - 1000 * 60 * 60 * 96).toISOString(),
      isSample: true,
    },
    {
      id: 'sample-history-industrial',
      date: shiftLocalDate(todayStr, -11),
      subject: 'History',
      topic: 'Industrial Revolution',
      minutes: 50,
      confidence: 3,
      createdAt: new Date(baseTime - 1000 * 60 * 60 * 264).toISOString(),
      isSample: true,
    },
  ];
}
