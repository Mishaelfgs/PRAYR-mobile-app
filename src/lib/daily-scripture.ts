import { scriptures, type Scripture } from '@/constants/scriptures';

/** The same verse all day, changing at local midnight and cycling through the list. */
export function scriptureFor(date: Date): Scripture {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return scriptures[day % scriptures.length];
}
