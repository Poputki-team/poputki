import type { RideCardData } from '../components/RideCard/types';
import type { RideRole } from '../lib/role';
import type { RideDirection } from '../lib/route';

type FeedResponse = {
  items: RideCardData[];
};

export async function fetchFeed(role: RideRole, direction: RideDirection): Promise<RideCardData[]> {
  const params = new URLSearchParams({ role, direction });

  const response = await fetch(`/api/feed?${params}`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Не удалось загрузить ленту: HTTP ${response.status}`);
  }

  const data = (await response.json()) as FeedResponse;
  return data.items;
}
