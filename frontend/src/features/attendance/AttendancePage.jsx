import React, { useState, useMemo } from 'react';
import {
  useGetAttendanceQuery,
  useGetStudentsQuery,
  useGetSubjectsQuery,
  useCreateAttendanceMutation,
} from '../../api/apiSlice';
import { FaCheckCircle, FaTimesCircle, FaSave } from 'react-icons/fa';

const AttendancePage = () => {
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [studentAttendance, setStudentAttendance] = useState({}); // { studentId: 'PRESENT' | 'ABSENT' }
  const [isSaving, setIsSaving] = useState(false);

  const { data: attendance, isLoading: attendanceLoading } = useGetAttendanceQuery();
  const { data: students, isLoading: studentsLoading } = useGetStudentsQuery();
  const { data: subjects, isLoading: subjectsLoading } = useGetSubjectsQuery();
  const [createAttendance] = useCreateAttendanceMutation();

  // Extract unique classes from students
  const classes = useMemo(() => {
    const uniqueClasses = students?.reduce((acc, student) => {
      const studentClass = student.class || `Class ${(student.id % 5) + 1}`;
      if (!acc.includes(studentClass)) {
        acc.push(studentClass);
      }
      return acc;
    }, []) || [];
    return uniqueClasses.length > 0 ? uniqueClasses : ['Class 1', 'Class 2', 'Class 3'];
  }, [students]);

  // Filter students by selected class
  const filteredStudents = useMemo(() => {
    if (!students) return [];
    if (!selectedClass) return [];
    
    return students.filter(student => {
      const studentClass = student.class || `Class ${(student.id % 5) + 1}`;
      return studentClass === selectedClass;
    });
  }, [students, selectedClass]);

  // Calculate summary statistics
  const summary = useMemo(() => {
    const presentCount = Object.values(studentAttendance).filter(status => status === 'PRESENT').length;
    const absentCount = Object.values(studentAttendance).filter(status => status === 'ABSENT').length;
    const total = filteredStudents.length;
    
    return {
      present: presentCount,
      absent: absentCount,
      total: total,
      percentage: total > 0 ? ((presentCount / total) * 100).toFixed(1) : 0,
    };
  }, [studentAttendance, filteredStudents]);

  const handleAttendanceChange = (studentId, status) => {
    setStudentAttendance(prev => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleMarkAll = (status) => {
    const newAttendance = {};
    filteredStudents.forEach(student => {
      newAttendance[student.id] = status;
    });
    setStudentAttendance(newAttendance);
  };

  const handleSaveAll = async () => {
    if (!selectedSubject) {
      alert('Please select a subject first');
      return;
    }

    if (Object.keys(studentAttendance).length === 0) {
      alert('Please mark attendance for at least one student');
      return;
    }

    setIsSaving(true);
    try {
      const attendanceRecords = Object.entries(studentAttendance).map(([studentId, status]) => ({
        studentId: parseInt(studentId),
        subjectId: parseInt(selectedSubject),
        date: attendanceDate,
        status: status,
      }));

      await Promise.all(
        attendanceRecords.map(record => createAttendance(record).unwrap())
      );

      alert(`Successfully saved attendance for ${attendanceRecords.length} student(s)`);
      setStudentAttendance({});
    } catch (err) {
      console.error('Failed to save attendance:', err);
      alert('Failed to save attendance. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  if (studentsLoading || subjectsLoading) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Attendance Management</h1>
        
        {/* Filters */}
        <div className="bg-white shadow rounded-lg p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Class
              </label>
              <select
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setStudentAttendance({}); // Reset attendance when class changes
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select Class</option>
                {classes.map((cls, index) => (
                  <option key={index} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subject
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select Subject</option>
                {subjects?.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Date
              </label>
              <input
                type="date"
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        {selectedClass && filteredStudents.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="bg-white shadow rounded-lg p-4">
              <div className="text-sm text-gray-600">Total Students</div>
              <div className="text-2xl font-bold text-gray-900">{summary.total}</div>
            </div>
            <div className="bg-green-50 shadow rounded-lg p-4">
              <div className="text-sm text-green-600">Present</div>
              <div className="text-2xl font-bold text-green-700">{summary.present}</div>
            </div>
            <div className="bg-red-50 shadow rounded-lg p-4">
              <div className="text-sm text-red-600">Absent</div>
              <div className="text-2xl font-bold text-red-700">{summary.absent}</div>
            </div>
            <div className="bg-blue-50 shadow rounded-lg p-4">
              <div className="text-sm text-blue-600">Attendance Rate</div>
              <div className="text-2xl font-bold text-blue-700">{summary.percentage}%</div>
            </div>
          </div>
        )}
      </div>

      {/* Student List */}
      {selectedClass ? (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900">
              Students in {selectedClass}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => handleMarkAll('PRESENT')}
                className="px-3 py-1 text-sm bg-green-600 hover:bg-green-700 text-white rounded-md"
              >
                Mark All Present
              </button>
              <button
                onClick={() => handleMarkAll('ABSENT')}
                className="px-3 py-1 text-sm bg-red-600 hover:bg-red-700 text-white rounded-md"
              >
                Mark All Absent
              </button>
              {Object.keys(studentAttendance).length > 0 && (
                <button
                  onClick={handleSaveAll}
                  disabled={isSaving}
                  className="px-4 py-1 text-sm bg-indigo-600 hover:bg-indigo-700 text-white rounded-md flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FaSave /> {isSaving ? 'Saving...' : 'Save Attendance'}
                </button>
              )}
            </div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              No students found in this class
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Attendance
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredStudents.map((student) => {
                    const status = studentAttendance[student.id] || '';
                    return (
                      <tr key={student.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {student.name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-500">
                            {student.email}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleAttendanceChange(student.id, 'PRESENT')}
                              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1 ${
                                status === 'PRESENT'
                                  ? 'bg-green-600 text-white'
                                  : 'bg-gray-100 text-gray-700 hover:bg-green-50'
                              }`}
                            >
                              <FaCheckCircle />
                              Present
                            </button>
                            <button
                              onClick={() => handleAttendanceChange(student.id, 'ABSENT')}
                              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1 ${
                                status === 'ABSENT'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-gray-100 text-gray-700 hover:bg-red-50'
                              }`}
                            >
                              <FaTimesCircle />
                              Absent
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <p className="text-gray-500">Please select a class to view students</p>
        </div>
      )}
    </div>
  );
};

export default AttendancePage;
