import React, { useState, useEffect } from 'react';
import { QrCode, Camera, CheckCircle, XCircle, Clock, MapPin } from 'lucide-react';
import { User, AttendanceRecord } from '../types';

interface QRAttendanceProps {
  currentUser: User;
  users: User[];
  onAttendanceUpdate: (record: AttendanceRecord) => void;
}

const QRAttendance: React.FC<QRAttendanceProps> = ({ 
  currentUser, 
  users, 
  onAttendanceUpdate 
}) => {
  const [scanMode, setScanMode] = useState<'show' | 'scan'>('show');
  const [scanResult, setScanResult] = useState<string>('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Get today's attendance for current user
  const today = new Date().toISOString().split('T')[0];
  const todayAttendance = JSON.parse(localStorage.getItem('autoattend_attendance') || '[]')
    .filter((record: AttendanceRecord) => 
      record.employeeId === currentUser.id && record.date === today
    );
  
  const lastClockIn = todayAttendance.find((record: AttendanceRecord) => record.type === 'clock-in');
  const lastClockOut = todayAttendance.find((record: AttendanceRecord) => record.type === 'clock-out');
  const isCheckedIn = lastClockIn && !lastClockOut;

  const handleQRScan = async () => {
    if (!scanResult.trim()) {
      setMessage({ type: 'error', text: 'Please enter a QR code' });
      return;
    }

    setIsProcessing(true);
    
    // Simulate QR processing delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Find user by QR code
    const targetUser = users.find(user => 
      user.qrCode === scanResult.trim() || 
      user.qrCode.toLowerCase() === scanResult.trim().toLowerCase()
    );

    if (!targetUser) {
      setMessage({ type: 'error', text: 'Invalid QR code. Please try again.' });
      setIsProcessing(false);
      return;
    }

    // Admin can scan any QR code, employees can only scan their own
    if (currentUser.role !== 'admin' && targetUser.id !== currentUser.id) {
      setMessage({ type: 'error', text: 'You can only scan your own QR code.' });
      setIsProcessing(false);
      return;
    }

    // Determine attendance type
    const userTodayAttendance = JSON.parse(localStorage.getItem('autoattend_attendance') || '[]')
      .filter((record: AttendanceRecord) => 
        record.employeeId === targetUser.id && record.date === today
      );
    
    const userLastClockIn = userTodayAttendance.find((record: AttendanceRecord) => record.type === 'clock-in');
    const userLastClockOut = userTodayAttendance.find((record: AttendanceRecord) => record.type === 'clock-out');
    const attendanceType = userLastClockIn && !userLastClockOut ? 'clock-out' : 'clock-in';

    // Create attendance record
    const attendanceRecord: AttendanceRecord = {
      id: `att-${Date.now()}`,
      employeeId: targetUser.id,
      employeeName: targetUser.name,
      type: attendanceType,
      timestamp: new Date().toISOString(),
      date: today,
      qrCode: scanResult.trim(),
      location: 'Office - Main Entrance'
    };

    onAttendanceUpdate(attendanceRecord);
    
    setMessage({ 
      type: 'success', 
      text: `${targetUser.name} successfully ${attendanceType.replace('-', 'ed ')} at ${new Date().toLocaleTimeString()}`
    });
    
    setScanResult('');
    setIsProcessing(false);
  };

  const generateMyQR = () => {
    return currentUser.qrCode;
  };

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">QR Attendance</h2>
        <p className="text-gray-600">
          {currentUser.role === 'admin' 
            ? 'Scan employee QR codes to mark attendance'
            : 'Show your QR code or scan to mark attendance'
          }
        </p>
      </div>

      {/* Current Status */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-white/20 p-3 rounded-lg">
              <Clock className="h-8 w-8" />
            </div>
            <div>
              <h3 className="text-xl font-bold">Current Status</h3>
              <p className="text-blue-100">
                {isCheckedIn 
                  ? `Checked in at ${new Date(lastClockIn.timestamp).toLocaleTimeString()}`
                  : lastClockOut
                    ? `Checked out at ${new Date(lastClockOut.timestamp).toLocaleTimeString()}`
                    : 'Not checked in today'
                }
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">
              {isCheckedIn ? 'Working' : 'Off Duty'}
            </p>
            <p className="text-blue-100 text-sm">
              {isCheckedIn ? 'Ready to Clock Out' : 'Ready to Clock In'}
            </p>
          </div>
        </div>
      </div>

      {/* Mode Selection */}
      <div className="flex justify-center">
        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-2 border border-gray-200">
          <div className="flex space-x-2">
            <button
              onClick={() => setScanMode('show')}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
                scanMode === 'show'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <QrCode className="h-4 w-4" />
              <span>Show QR</span>
            </button>
            <button
              onClick={() => setScanMode('scan')}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all ${
                scanMode === 'scan'
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Camera className="h-4 w-4" />
              <span>Scan QR</span>
            </button>
          </div>
        </div>
      </div>

      {/* QR Display Mode */}
      {scanMode === 'show' && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-200 text-center">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Your QR Code</h3>
          
          <div className="bg-white p-8 rounded-xl shadow-lg inline-block border-4 border-dashed border-gray-300">
            <div className="w-48 h-48 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg flex items-center justify-center mb-4 mx-auto">
              <QrCode className="h-24 w-24 text-blue-600" />
            </div>
            <p className="text-lg font-mono font-bold text-gray-900 mb-2">{generateMyQR()}</p>
            <p className="text-sm text-gray-600">{currentUser.name}</p>
            <p className="text-sm text-gray-500">{currentUser.department}</p>
          </div>

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-blue-800 font-medium mb-2">Instructions:</p>
            <p className="text-blue-700 text-sm">
              Show this QR code to the admin or attendance scanner to mark your attendance.
              Make sure the QR code is clearly visible and not damaged.
            </p>
          </div>
        </div>
      )}

      {/* QR Scan Mode */}
      {scanMode === 'scan' && (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 border border-gray-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Scan QR Code</h3>
          
          <div className="max-w-md mx-auto space-y-6">
            <div className="bg-gray-100 p-8 rounded-xl text-center border-4 border-dashed border-gray-300">
              <Camera className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Camera simulation</p>
              <p className="text-sm text-gray-500">
                Enter QR code manually for demo purposes
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                QR Code
              </label>
              <input
                type="text"
                value={scanResult}
                onChange={(e) => setScanResult(e.target.value)}
                placeholder="Enter QR code (e.g., EMP-123-ABC)"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <button
              onClick={handleQRScan}
              disabled={isProcessing}
              className={`w-full py-3 px-6 rounded-lg font-medium transition-all ${
                isProcessing
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 transform hover:scale-[1.02]'
              } text-white shadow-lg`}
            >
              {isProcessing ? 'Processing...' : 'Mark Attendance'}
            </button>

            {/* Demo QR Codes */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-gray-700 font-medium mb-2">Demo QR Codes:</p>
              <div className="space-y-1 text-sm text-gray-600">
                <p>• Your QR: {currentUser.qrCode}</p>
                {currentUser.role === 'admin' && (
                  <>
                    <p>• Sample Employee: EMP-123-ABC</p>
                    <p>• Sample Employee: EMP-456-DEF</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Success/Error Messages */}
      {message && (
        <div className={`rounded-lg p-4 flex items-center space-x-3 ${
          message.type === 'success' 
            ? 'bg-green-50 border border-green-200' 
            : 'bg-red-50 border border-red-200'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <XCircle className="h-5 w-5 text-red-600" />
          )}
          <p className={`font-medium ${
            message.type === 'success' ? 'text-green-800' : 'text-red-800'
          }`}>
            {message.text}
          </p>
        </div>
      )}

      {/* Location Info */}
      <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-gray-200">
        <div className="flex items-center space-x-2 text-gray-600">
          <MapPin className="h-4 w-4" />
          <span className="text-sm">Location: Office - Main Entrance</span>
        </div>
      </div>
    </div>
  );
};

export default QRAttendance;