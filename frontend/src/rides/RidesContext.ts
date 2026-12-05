import { createContext, useContext } from 'react';
import type { RideCardData } from '../components/RideCard/types';
import type { RideRole } from '../lib/role';
import type { RideDirection } from '../lib/route';

/** Данные формы создания шаблона: дата всегда подставляется при показе. */
export type TemplateDraft = {
  fromCityId: string;
  toCityId: string;
  carId: string;
  departureTime: string;
  fromPoint: string;
  toPoint: string;
  price: string;
  seatsTotal: number;
  description: string | null;
  amenities: string[];
};

export type RidesValue = {
  /** Лента объявлений. */
  feed: RideCardData[];
  /** Шаблоны с уже подставленной датой показа. */
  templates: RideCardData[];
  publishTemplate: (template: RideCardData) => void;
  createTemplate: (draft: TemplateDraft) => void;
  updateTemplate: (template: RideCardData) => void;
  deleteTemplate: (templateId: string) => void;
  resetTemplateDates: () => void;
  /** Обновляет опубликованную поездку в общей ленте. */
  updateFeedRide: (ride: RideCardData) => void;
  /** Удаляет опубликованную поездку из общей ленты. */
  deleteFeedRide: (rideId: string) => void;
};

export const RidesContext = createContext<RidesValue | null>(null);

export function useRides(): RidesValue {
  const context = useContext(RidesContext);
  if (!context) throw new Error('useRides must be used inside RidesProvider');
  return context;
}
