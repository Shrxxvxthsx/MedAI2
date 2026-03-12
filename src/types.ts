export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  specialization?: string;
}

export interface Doctor {
  id: string;
  userId: string;
  name: string;
  specialization: string;
  department: string;
  available: boolean;
  workload: number;
}

export interface Appointment {
  id: string;
  patientId: string;
  doctorId: string;
  symptoms: string;
  status: 'PENDING' | 'TREATED' | 'CANCELLED';
  createdAt: string;
}

export interface Emergency {
  id: string;
  patientId: string;
  symptoms: string;
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  status: 'ACTIVE' | 'RESOLVED';
  createdAt: string;
}

export interface QueueItem {
  id: string;
  type: 'EMERGENCY' | 'APPOINTMENT';
  symptoms: string;
  severity?: string;
  priority: number;
  createdAt: string;
}
