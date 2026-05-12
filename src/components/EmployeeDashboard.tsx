import React from 'react';
import { Clock, Calendar, TrendingUp, Award } from 'lucide-react';
import { User, AttendanceRecord } from '../types';
import { formatTime, formatDate, calculateWorkingHours } from '../utils/storage';

interface EmployeeDashboardProps {
  user: User;
  attendance: AttendanceRecord[];
}

const EmployeeDashboard: React.FC<EmployeeDashboardProps> = ({ user, attendance }) => {
  const today = new Date().toISOString().split('T')[0];
  const todayRecords = attendance.filter(record => record.date === today);
  const lastClockIn = todayRecords.find(record => record.type === 'clock-in');
  const lastClockOut = todayRecords.find(record => record.type === 'clock-out');
  
  // Calculate stats
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  const monthlyRecords = attendance.filter(record => {
    const recordDate = new Date(record.timestamp);
    return recordDate.getMonth() === thisMonth && recordDate.getFullYear() === thisYear;
  });

  const workingDays = new Set(monthlyRecords.map(record => record.date)).size;
  const totalHours = monthlyRecords.reduce((total, record, index, arr) => {
    if (record.type === 'clock-out') {
      const clockInRecord = arr.find(r => 
        r.type === 'clock-in' && 
        r.date === record.date && 
        r.timestamp < record.timestamp
      );
      if (clockInRecord) {
        return total + calculateWorkingHours(clockInRecord.timestamp, record.timestamp);
      }
    }
    return total;
  }, 0);

  const averageHours = workingDays > 0 ? totalHours / workingDays : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold mb-2">Welcome back, {user.name.split(' ')[0]}!</h2>
            <p className="text-blue-100 text-lg">{user.department} Department</p>
          </div>
          <div className="text-right">
            <p className="text-blue-100 text-sm">Today's Status</p>
            <p className="text-2xl font-bold">
              {lastClockIn && !lastClockOut ? 'Checked In' : 
               lastClockIn && lastClockOut ? 'Checked Out' : 'Not Started'}
            </p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Clock In Today</p>
              <p className="text-2xl font-bold text-gray-900">
                {lastClockIn ? formatTime(lastClockIn.timestamp) : '--:--'}
              </p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <Clock className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Clock Out Today</p>
              <p className="text-2xl font-bold text-gray-900">
                {lastClockOut ? formatTime(lastClockOut.timestamp) : '--:--'}
              </p>
            </div>
            <div className="bg-red-100 p-3 rounded-lg">
              <Clock className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Working Days</p>
              <p className="text-2xl font-bold text-gray-900">{workingDays}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Avg Hours/Day</p>
              <p className="text-2xl font-bold text-gray-900">{averageHours.toFixed(1)}h</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Attendance */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Recent Attendance</h3>
        
        <div className="space-y-3">
          {attendance.slice(0, 10).map((record) => (
            <div key={record.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-lg ${
                  record.type === 'clock-in' 
                    ? 'bg-green-100 text-green-600' 
                    : 'bg-red-100 text-red-600'
                }`}>
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <p className="font-medium text-gray-900 capitalize">
                    {record.type.replace('-', ' ')}
                  </p>
                  <p className="text-sm text-gray-500">{formatDate(record.timestamp)}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-gray-900">{formatTime(record.timestamp)}</p>
                <p className="text-sm text-gray-500">
                  {record.type === 'clock-in' ? 'Arrival' : 'Departure'}
                </p>
              </div>
            </div>
          ))}

          {attendance.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No attendance records yet</p>
              <p className="text-sm">Use QR code to mark your attendance</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;