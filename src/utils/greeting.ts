function partOfDay(hour: number): string {
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'evening';
}

/** Greets by first name when there is one. */
export function greetingFor(date: Date, fullName = ''): string {
  const greeting = `Good ${partOfDay(date.getHours())}`;
  const [firstName] = fullName.trim().split(/\s+/);
  return firstName ? `${greeting}, ${firstName}` : greeting;
}
