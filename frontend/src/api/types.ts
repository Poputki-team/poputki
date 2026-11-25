export type Amenity =
  | 'animals'
  | 'smoking'
  | 'luggage'
  | 'music'
  | 'childSeat'
  | 'wifi';

export const AMENITIES: Array<{ id: Amenity; label: string; icon: string }> = [
  { id: 'animals', label: 'Можно с животными', icon: '🐾' },
  { id: 'luggage', label: 'Багаж', icon: '🧳' },
  { id: 'music', label: 'Музыка в дороге', icon: '🎵' },
  { id: 'wifi', label: 'Wi-Fi', icon: '📶' },
  { id: 'childSeat', label: 'Детское кресло', icon: '👶' },
  { id: 'smoking', label: 'Можно курить', icon: '🚬' },
];

export function amenityLabel(id: Amenity): string {
  return AMENITIES.find((item) => item.id === id)?.label ?? id;
}

export function amenityIcon(id: Amenity): string {
  return AMENITIES.find((item) => item.id === id)?.icon ?? '•';
}

export type Driver = {
  id: string;
  firstName: string;
  lastName: string;
  rating: number;
  ridesCount: number;
  verified: boolean;
  bio?: string;
  avatarUrl?: string | null;
  vkUrl?: string | null;
  phone?: string | null;
  bank?: string | null;
};

export type DriverProfile = {
  driver: Driver;
  rides: Ride[];
};

export type Car = {
  make: string;
  model: string;
  color: string;
  year?: number;
};

export type Ride = {
  id: string;
  from: string;
  to: string;
  departureAt: string;
  pricePerSeat: number;
  seatsTotal: number;
  seatsAvailable: number;
  driver: Driver;
  car: Car;
  description?: string;
  amenities: Amenity[];
  distanceKm: number;
  durationMinutes: number;
  createdAt: string;
};

export type Booking = {
  id: string;
  rideId: string;
  userId: string;
  seats: number;
  createdAt: string;
};

export type BookingWithRide = {
  booking: Booking;
  ride: Ride;
};

export type RideFilters = {
  from?: string;
  to?: string;
  date?: string;
};

export type CreateRideInput = {
  from: string;
  to: string;
  departureAt: string;
  pricePerSeat: number;
  seatsTotal: number;
  car: Car;
  description?: string;
  amenities: Amenity[];
};

export type AuthUser = {
  id: string;
  vkId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  avatarUrl: string | null;
  vkUrl: string | null;
  phone: string | null;
  bank: string | null;
  createdAt: string;
};

export type ProfilePatch = {
  firstName?: string;
  lastName?: string;
  vkUrl?: string | null;
  phone?: string | null;
  bank?: string | null;
};
