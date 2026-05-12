export interface User {
  id: string;
  name: string;
  email: string;
  role: 'employee' | 'admin';
  department: string;
  qrCode: string;
  joinDate?: string;
}

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  type: 'clock-in' | 'clock-out';
  timestamp: string;
  date: string;
  qrCode?: string;
  location?: string;
}

export interface AttendanceStats {
  totalEmployees: number;
  presentToday: number;
  averageHours: number;
  lateArrivals: number;
}