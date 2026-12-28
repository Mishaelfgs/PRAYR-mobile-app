import { categories } from '@/constants/prayer-options';
import type { AnsweredPrayer, PrayerRequest, PrayerStatus } from '@/types/database';

/** Requests with this status that contain every word of the search. */
export function filterRequests(requests: readonly PrayerRequest[], status: PrayerStatus, search: string) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return requests.filter((request) => {
    if (request.status !== status) return false;
    const text = [request.title, request.description, request.category, request.scripture_reference ?? '']
      .join(' ')
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

const rank = { high: 2, normal: 1, low: 0 };

/** The active request to show on Home: highest priority, then the earliest in the list (newest). */
export function pickTodaysPrayer(requests: readonly PrayerRequest[]): PrayerRequest | undefined {
  return requests
    .filter(({ status }) => status === 'active')
    .reduce<PrayerRequest | undefined>(
      (best, next) => (!best || rank[next.priority] > rank[best.priority] ? next : best),
      undefined,
    );
}

/** The suggested categories, followed by any the person has made up. */
export function allCategories(requests: readonly PrayerRequest[]): string[] {
  const known = new Map<string, string>(categories.map((name) => [name.toLowerCase(), name]));
  for (const { category } of requests) {
    if (!known.has(category.toLowerCase())) known.set(category.toLowerCase(), category);
  }
  return [...known.values()];
}

/** Reuses an existing category when only the capitals differ. */
export function matchCategory(name: string, options: readonly string[]): string {
  return options.find((option) => option.toLowerCase() === name.trim().toLowerCase()) ?? name.trim();
}

/** Testimonies with their prayers, leaving out any whose prayer was made active or archived again. */
export function answeredTimeline(testimonies: readonly AnsweredPrayer[], requests: readonly PrayerRequest[]) {
  const byId = new Map(requests.map((request) => [request.id, request]));
  return testimonies
    .map((testimony) => ({ testimony, request: byId.get(testimony.prayer_request_id ?? '') }))
    .filter(({ request }) => !request || request.status === 'answered');
}
