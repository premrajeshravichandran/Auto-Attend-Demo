import React, { useState, useEffect } from 'react';
import { Users, QrCode, Clock, BarChart3, UserCheck, Shield } from 'lucide-react';
import Login from './components/Login';
import EmployeeDashboard from './components/EmployeeDashboard';
import AdminDashboard from './components/AdminDashboard';
import QRAttendance from './components/QRAttendance';
import { User, AttendanceRecord } from './types';
import { getStoredUsers, getStoredAttendance } from './utils/storage';

function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [currentView, setCurrentView] = useState<'dashboard' | 'qr' | 'reports'>('dashboard');

  useEffect(() => {
    // Load data from localStorage
    const storedUsers = getStoredUsers();
    const storedAttendance = getStoredAttendance();
    
    setUsers(storedUsers);
    setAttendance(storedAttendance);

    // Create default admin if none exists
    if (!storedUsers.some(user => user.role === 'admin')) {
      const defaultAdmin: User = {
        id: 'admin-1',
        name: 'Admin User',
        email: 'admin@company.com',
        role: 'admin',
        department: 'IT',
        qrCode: 'ADMIN-QR-001'
      };
      
      const updatedUsers = [defaultAdmin, ...storedUsers];
      setUsers(updatedUsers);
      localStorage.setItem('autoattend_users', JSON.stringify(updatedUsers));
    }

    // Check for logged in user
    const loggedUser = localStorage.getItem('autoattend_current_user');
    if (loggedUser) {
      setCurrentUser(JSON.parse(loggedUser));
    }
  }, []);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('autoattend_current_user', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('autoattend_current_user');
    setCurrentView('dashboard');
  };

  const updateAttendance = (newRecord: AttendanceRecord) => {
    const updatedAttendance = [newRecord, ...attendance];
    setAttendance(updatedAttendance);
    localStorage.setItem('autoattend_attendance', JSON.stringify(updatedAttendance));
  };

  const updateUsers = (updatedUsers: User[]) => {
    setUsers(updatedUsers);
    localStorage.setItem('autoattend_users', JSON.stringify(updatedUsers));
  };

  if (!currentUser) {
    return <Login onLogin={handleLogin} users={users} setUsers={updateUsers} />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-2 rounded-lg">
                <UserCheck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">AutoAttend</h1>
                <p className="text-xs text-gray-500">Attendance Management</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">{currentUser.name}</p>
                <p className="text-xs text-gray-500 capitalize">{currentUser.role}</p>
              </div>
              <button
                onClick={handleLogout}
                className="bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white/60 backdrop-blur-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            <button
              onClick={() => setCurrentView('dashboard')}
              className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                currentView === 'dashboard'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Dashboard</span>
            </button>
            
            <button
              onClick={() => setCurrentView('qr')}
              className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                currentView === 'qr'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <QrCode className="h-4 w-4" />
              <span>QR Attendance</span>
            </button>

            {currentUser.role === 'admin' && (
              <button
                onClick={() => setCurrentView('reports')}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  currentView === 'reports'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Users className="h-4 w-4" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {currentView === 'dashboard' && (
          currentUser.role === 'admin' ? (
            <AdminDashboard
              users={users}
              attendance={attendance}
              currentUser={currentUser}
            />
          ) : (
            <EmployeeDashboard
              user={currentUser}
              attendance={attendance.filter(record => record.employeeId === currentUser.id)}
            />
          )
        )}
        
        {currentView === 'qr' && (
          <QRAttendance
            currentUser={currentUser}
            users={users}
            onAttendanceUpdate={updateAttendance}
          />
        )}
        
        {currentView === 'reports' && currentUser.role === 'admin' && (
          <AdminDashboard
            users={users}
            attendance={attendance}
            currentUser={currentUser}
            showReports={true}
          />
        )}
      </main>
    </div>
  );
}

export default App;