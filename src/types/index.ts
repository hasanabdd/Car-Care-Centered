import { Timestamp } from "firebase/firestore";

export type UserRole = 'customer' | 'admin' | 'business_owner';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  createdAt: Timestamp;
}

export interface CarCenter {
  id: string;
  ownerId?: string;
  name: string;
  description: string;
  city: string;
  area: string;
  location?: {
    lat: number;
    lng: number;
  };
  rating: number;
  reviewCount: number;
  startingPrice: number;
  images: string[];
  isActive: boolean;
  isFeatured?: boolean;
  createdAt: Timestamp;
  category: string;
  address?: string;
  phone?: string;
  whatsapp?: string;
  openingHours?: OpeningHours;
  coordinates?: { latitude: number; longitude: number };
  // Booking system config
  numberOfBays?: number;
  onlineCapacityPercent?: number;
  gracePeriodMinutes?: number;
  isBusy?: boolean;
  busyMessage?: string;
  busySetAt?: Timestamp;
  busyAutoClearMinutes?: number;
}

export interface OpeningHours {
  [key: string]: { open: string; close: string; closed?: boolean };
}

export interface Employee {
  id: string;
  centerId: string;
  name: string;
  role: string;
  image: string;
  rating: number;
}

export interface Review {
  id: string;
  centerId: string;
  userId: string;
  userName: string;
  bookingId?: string;
  rating: number;
  comment: string;
  photos?: string[];
  createdAt: Timestamp;
}

export interface CenterService {
  id: string;
  centerId: string;
  name: string;
  price: number;
  durationMinutes: number;
  description?: string;
  category?: string;
}

export interface Vehicle {
  id: string;
  userId: string;
  make: string;
  model: string;
  year: string;
  color: string;
  plate: string;
  nickname?: string;
  isDefault: boolean;
  createdAt: Timestamp;
}

export interface VehicleHistory {
  id: string;
  vehicleId: string;
  bookingId: string;
  serviceName: string;
  centerName: string;
  centerId: string;
  date: Timestamp;
  price: number;
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'rejected' | 'in_progress' | 'no_show';
export type BookingSource = 'online' | 'walk_in' | 'phone';
export type ReliabilityTier = 'trusted' | 'normal' | 'watch';

export interface Booking {
  id: string;
  userId: string;
  centerId: string;
  serviceId: string;
  vehicleId: string;
  employeeId?: string | null;
  scheduledAt: Timestamp;
  // New time-based fields (used alongside scheduledAt)
  date?: string;          // "2026-03-20"
  startTime?: string;     // "10:00"
  endTime?: string;       // "10:45"
  estimatedMinutes?: number;
  bayNumber?: number;
  source?: BookingSource;
  // Customer info
  customerName?: string;
  customerPhone?: string;
  vehicleInfo?: string;
  // Status tracking
  status: BookingStatus;
  confirmedAt?: Timestamp;
  completedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
  // Denormalized data for easier UI rendering
  centerName?: string;
  serviceName?: string;
  employeeName?: string;
  userName?: string;
  price?: number;
  vehicleName?: string;
}

export interface CustomerProfile {
  uid: string;
  name: string;
  phone: string;
  noShowCount: number;
  totalBookings: number;
  lastNoShowDate?: Timestamp;
  reliabilityTier: ReliabilityTier;
}

export interface DailyAnalytics {
  date: string;
  dayOfWeek: string;
  totalBookings: number;
  onlineBookings: number;
  walkInBookings: number;
  phoneBookings: number;
  noShows: number;
  busyToggleActivations: number;
  avgBayUtilizationPercent: number;
  peakHour: string;
}

export interface BusinessApplication {
  id: string;
  ownerId: string;
  ownerName: string;
  email: string;
  centerName: string;
  phone: string;
  address: string;
  city: string;
  services: string;
  description: string;
  openingHours: OpeningHours;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
}
