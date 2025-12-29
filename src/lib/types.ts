import type { User as FirebaseUser } from 'firebase/auth';
import { FieldValue, Timestamp } from 'firebase/firestore';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'teacher';
  rollNo?: string;
  regNo?: string;
  facultyId?: string;
  department: string;
  course?: string;
  year?: number;
  isBlocked: boolean;
  createdAt: number; // timestamp
}

export type AppUser = User | null;
export type AuthUser = FirebaseUser | null;

export interface Resource {
  id: string;
  type: 'class' | 'lab';
  name: string;
  roomNumber: string;
  floor: number;
  capacity: number;
  createdBy: string; // userId
  createdAt: number; // timestamp
}

export interface Session {
  id: string;
  resourceId: string;
  teacherId: string;
  teacherName: string;
  startTime: Timestamp;
  endTime: Timestamp;
  isActive: boolean;
  // Add a field to store student bookings
  bookedBy: string[]; // Array of student IDs
}

export interface Booking {
  id: string;
  sessionId: string;
  resourceId: string;
  studentId: string;
  studentName: string;
  bookedAt: FieldValue; // serverTimestamp
}
