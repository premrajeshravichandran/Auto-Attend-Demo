import React, { useState } from 'react';
import { Users, Clock, TrendingUp, Award, Eye, Download } from 'lucide-react';
import { User, AttendanceRecord, AttendanceStats } from '../types';
import { formatTime, formatDate, calculateWorkingHours, isLateArrival } from '../utils/storage';

interface AdminDashboardProps {
  users: User[];
  attendance: AttendanceRecord[];
  currentUser: User;
  showReports?: boolean;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  users, 
  attendance, 
  currentUser,
  showReports = false 
}) => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedEmployee, setSelectedEmployee] = useState('all');

  // Calculate stats
  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter(record => record.date === today);
  const presentEmployees = new Set(todayAttendance.map(record => record.employeeId)).size;
  const totalEmployees = users.filter(user => user.role === 'employee').length;
  
  // Late arrivals today
  const lateArrivals = todayAttendance.filter(record => 
    record.type === 'clock-in' && isLateArrival(record.timestamp)
  ).length;

  // Average working hours
  const recentRecords = attendance.filter(record => {
    const recordDate = new Date(record.timestamp);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return recordDate >= weekAgo;
  });

  const totalHours = recentRecords.reduce((total, record, index, arr) => {
    if (record.type === 'clock-out') {
      const clockInRecord = arr.find(r => 
        r.type === 'clock-in' && 
        r.employeeId === record.employeeId &&
        r.date === record.date && 
        r.timestamp < record.timestamp
      );
      if (clockInRecord) {
        return total + calculateWorkingHours(clockInRecord.timestamp, record.timestamp);
      }
    }
    return total;
  }, 0);

  const workingDays = new Set(
    recentRecords
      .filter(r => r.type === 'clock-out')
      .map(r => `${r.employeeId}-${r.date}`)
  ).size;
  
  const averageHours = workingDays > 0 ? totalHours / workingDays : 0;

  // Filter attendance for reports
  const filteredAttendance = attendance.filter(record => {
    const dateMatch = selectedDate ? record.date === selectedDate : true;
    const employeeMatch = selectedEmployee === 'all' || record.employeeId === selectedEmployee;
    return dateMatch && employeeMatch;
  });

  const exportReport = () => {
    const csvContent = [
      ['Employee', 'Date', 'Clock In', 'Clock Out', 'Hours Worked', 'Status'].join(','),
      ...filteredAttendance.reduce((acc: string[], record) => {
        if (record.type === 'clock-out') {
          const clockIn = attendance.find(r => 
            r.type === 'clock-in' && 
            r.employeeId === record.employeeId &&
            r.date === record.date && 
            r.timestamp < record.timestamp
          );
          
          if (clockIn) {
            const hours = calculateWorkingHours(clockIn.timestamp, record.timestamp);
            const status = isLateArrival(clockIn.timestamp) ? 'Late' : 'On Time';
            
            acc.push([
              record.employeeName,
              formatDate(record.timestamp),
              formatTime(clockIn.timestamp),
              formatTime(record.timestamp),
              hours.toFixed(2) + 'h',
              status
            ].join(','));
          }
        }
        return acc;
      }, [])
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-report-${selectedDate || 'all'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  if (showReports) {
    return (
      <div className="space-y-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Attendance Reports</h2>
            <button
              onClick={exportReport}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Employee
              </label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Employees</option>
                {users.filter(user => user.role === 'employee').map(user => (
                  <option key={user.id} value={user.id}>{user.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-gray-500">
              <thead className="text-xs text-gray-700 uppercase bg-gray-50">
                <tr>
                  <th className="px-6 py-3">Employee</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Clock In</th>
                  <th className="px-6 py-3">Clock Out</th>
                  <th className="px-6 py-3">Hours</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendance
                  .filter(record => record.type === 'clock-out')
                  .map(record => {
                    const clockIn = attendance.find(r => 
                      r.type === 'clock-in' && 
                      r.employeeId === record.employeeId &&
                      r.date === record.date && 
                      r.timestamp < record.timestamp
                    );
                    
                    if (!clockIn) return null;
                    
                    const hours = calculateWorkingHours(clockIn.timestamp, record.timestamp);
                    const status = isLateArrival(clockIn.timestamp) ? 'Late' : 'On Time';
                    
                    return (
                      <tr key={`${record.employeeId}-${record.date}`} className="bg-white border-b hover:bg-gray-50">
                        <td className="px-6 py-4 font-medium text-gray-900">{record.employeeName}</td>
                        <td className="px-6 py-4">{formatDate(record.timestamp)}</td>
                        <td className="px-6 py-4">{formatTime(clockIn.timestamp)}</td>
                        <td className="px-6 py-4">{formatTime(record.timestamp)}</td>
                        <td className="px-6 py-4">{hours.toFixed(2)}h</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            status === 'On Time' 
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}>
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-8 text-white">
        <h2 className="text-3xl font-bold mb-2">Admin Dashboard</h2>
        <p className="text-blue-100 text-lg">Employee Attendance Overview</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Total Employees</p>
              <p className="text-3xl font-bold text-gray-900">{totalEmployees}</p>
            </div>
            <div className="bg-blue-100 p-3 rounded-lg">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Present Today</p>
              <p className="text-3xl font-bold text-gray-900">{presentEmployees}</p>
            </div>
            <div className="bg-green-100 p-3 rounded-lg">
              <Clock className="h-6 w-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Avg Hours/Day</p>
              <p className="text-3xl font-bold text-gray-900">{averageHours.toFixed(1)}h</p>
            </div>
            <div className="bg-purple-100 p-3 rounded-lg">
              <TrendingUp className="h-6 w-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm font-medium">Late Arrivals</p>
              <p className="text-3xl font-bold text-gray-900">{lateArrivals}</p>
            </div>
            <div className="bg-red-100 p-3 rounded-lg">
              <Award className="h-6 w-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Employee List */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Employee Status</h3>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50">
              <tr>
                <th className="px-6 py-3">Employee</th>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Today's Status</th>
                <th className="px-6 py-3">Clock In</th>
                <th className="px-6 py-3">Clock Out</th>
                <th className="px-6 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.filter(user => user.role === 'employee').map(user => {
                const userTodayRecords = todayAttendance.filter(record => record.employeeId === user.id);
                const clockIn = userTodayRecords.find(record => record.type === 'clock-in');
                const clockOut = userTodayRecords.find(record => record.type === 'clock-out');
                
                let status = 'Absent';
                let statusColor = 'bg-red-100 text-red-800';
                
                if (clockIn && clockOut) {
                  status = 'Completed';
                  statusColor = 'bg-green-100 text-green-800';
                } else if (clockIn) {
                  status = 'Present';
                  statusColor = 'bg-blue-100 text-blue-800';
                }

                return (
                  <tr key={user.id} className="bg-white border-b hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">{user.name}</td>
                    <td className="px-6 py-4">{user.department}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusColor}`}>
                        {status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {clockIn ? formatTime(clockIn.timestamp) : '--:--'}
                    </td>
                    <td className="px-6 py-4">
                      {clockOut ? formatTime(clockOut.timestamp) : '--:--'}
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-blue-600 hover:text-blue-800 transition-colors">
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Recent Activity</h3>
        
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
                  <p className="font-medium text-gray-900">{record.employeeName}</p>
                  <p className="text-sm text-gray-500 capitalize">
                    {record.type.replace('-', ' ')} - {formatDate(record.timestamp)}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold text-gray-900">{formatTime(record.timestamp)}</p>
                <p className="text-sm text-gray-500">
                  {record.type === 'clock-in' && isLateArrival(record.timestamp) ? 'Late' : 'On Time'}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;