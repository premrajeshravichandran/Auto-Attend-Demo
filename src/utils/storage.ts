import { User, AttendanceRecord } from '../types';

export const getStoredUsers = (): User[] => {
  const stored = localStorage.getItem('autoattend_users');
  return stored ? JSON.parse(stored) : [];
};

export const getStoredAttendance = (): AttendanceRecord[] => {
  const stored = localStorage.getItem('autoattend_attendance');
  return stored ? JSON.parse(stored) : [];
};

export const generateQRCode = (userId: string): string => {
  return `EMP-${userId.toUpperCase()}-${Date.now().toString(36)}`;
};

export const formatTime = (timestamp: string): string => {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

export const formatDate = (timestamp: string): string => {
  return new Date(timestamp).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

export const calculateWorkingHours = (clockIn: string, clockOut: string): number => {
  const inTime = new Date(clockIn).getTime();
  const outTime = new Date(clockOut).getTime();
  return (outTime - inTime) / (1000 * 60 * 60); // Convert to hours
};

export const isLateArrival = (clockInTime: string, standardTime: string = '09:00'): boolean => {
  const clockIn = new Date(clockInTime);
  const [hour, minute] = standardTime.split(':').map(Number);
  const standard = new Date(clockIn);
  standard.setHours(hour, minute, 0, 0);
  
  return clockIn > standard;
};