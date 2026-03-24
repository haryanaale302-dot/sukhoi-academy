import { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'student' | 'parent' | 'guest';

export interface UserProfile {
  uid: string;
  displayName?: string;
  email: string;
  role: UserRole;
  createdAt: Timestamp;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  duration?: string;
  eligibility?: string;
  imageUrl?: string;
  buttonText?: string;
  buttonLink?: string;
  createdAt?: Timestamp;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  courseOfInterest?: string;
  message: string;
  status: 'new' | 'contacted' | 'closed';
  createdAt: Timestamp;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  date: Timestamp;
  important?: boolean;
}

export interface SiteSettings {
  heroTitle?: string;
  heroSubtitle?: string;
  heroBgUrl?: string;
  contactPhone?: string;
  contactEmail?: string;
  address?: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  caption?: string;
  category?: string;
  createdAt: Timestamp;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}
