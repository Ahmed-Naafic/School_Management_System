import React, { useState, useMemo } from 'react';
import { useGetStudentQuery, useGetExamsQuery, useGetAttendanceByStudentQuery } from '../api/apiSlice';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FaUser, FaPhone, FaEnvelope, FaCalendarAlt, FaChartLine } from 'react-icons/fa';

const StudentDetailsPage = () => {
  const [studentId, setStudentId] = useState('');
  const [searchId, setSearchId] = useState('');

  const { data: student, isLoading: studentLoading, error: studentError } = useGetStudentQuery(searchId, {
    skip: !searchId,
  });

  const { data: exams } = useGetExamsQuery();
  const { data: attendance, isLoading: attendanceLoading } = useGetAttendanceByStudentQuery(searchId, {
    skip: !searchId,
  });

  // Filter exams for this student
  const studentExams = useMemo(() => {
    if (!exams || !searchId) return [];
    return exams.filter(exam => exam.student?.id === parseInt(searchId));
  }, [exams, searchId]);

  // Calculate attendance summary
  const attendanceSummary = useMemo(() => {
    if (!attendance) return { present: 0, absent: 0, total: 0, rate: 0 };
    
    const present = attendance.filter(a => a.status === 'PRESENT').length;
    const absent = attendance.filter(a => a.status === 'ABSENT').length;
    const total = attendance.length;
    const rate = total > 0 ? ((present / total) * 100).toFixed(1) : 0;

    return { present, absent, total, rate };
  }, [attendance]);

  // Prepare exam performance data for chart
  const examPerformanceData = useMemo(() => {
    return studentExams.map(exam => ({
      subject: exam.subject?.name || 'Unknown',
      percentage: exam.totalMarks && exam.obtainedMarks
        ? ((exam.obtainedMarks / exam.totalMarks) * 100).toFixed(1)
        : 0,
      obtainedMarks: exam.obtainedMarks || 0,
      totalMarks: exam.totalMarks || 0,
      date: exam.examDate ? new Date(exam.examDate).toLocaleDateString() : '',
    }));
  }, [studentExams]);

  // Calculate pass/fail ratio
  const passFailData = useMemo(() => {
    const passed = studentExams.filter(exam => 
      exam.obtainedMarks && exam.totalMarks && 
      (exam.obtainedMarks / exam.totalMarks) >= 0.5
    ).length;
    const failed = studentExams.length - passed;
    
    return [
      { name: 'Passed', value: passed, color: '#10b981' },
      { name: 'Failed', value: failed, color: '#ef4444' }
    ];
  }, [studentExams]);

  const handleSearch = () => {
    if (!studentId) {
      alert('Please enter a student ID');
      return;
    }
    setSearchId(studentId);
  };

  const handleReset = () => {
    setStudentId('');
    setSearchId('');
  };

  // Calculate total fees
  const totalFees = useMemo(() => {
    if (!student?.subjects) return 0;
    return student.subjects.reduce((sum, subject) => sum + (subject.price || 0), 0);
  }, [student]);

  const discount = student?.discount || 0;
  const finalAmount = totalFees - discount;

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Student Details</h1>
        
        {/* Search Section */}
        <div className="bg-white shadow rounded-lg p-4 mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="Enter Student ID"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={handleSearch}
              className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md font-medium"
            >
              Search
            </button>
            {searchId && (
              <button
                onClick={handleReset}
                className="px-6 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded-md font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Student Details */}
      {studentLoading ? (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <p className="text-gray-500">Loading student details...</p>
        </div>
      ) : studentError ? (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <p className="text-red-600">Student not found. Please check the ID and try again.</p>
        </div>
      ) : student ? (
        <div className="space-y-6">
          {/* Personal Information */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Personal Information</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center">
                <FaUser className="text-gray-400 mr-3" />
                <div>
                  <div className="text-sm text-gray-500">Name</div>
                  <div className="font-medium text-gray-900">{student.name}</div>
                </div>
              </div>
              <div className="flex items-center">
                <FaEnvelope className="text-gray-400 mr-3" />
                <div>
                  <div className="text-sm text-gray-500">Email</div>
                  <div className="font-medium text-gray-900">{student.email}</div>
                </div>
              </div>
              <div className="flex items-center">
                <FaPhone className="text-gray-400 mr-3" />
                <div>
                  <div className="text-sm text-gray-500">Phone</div>
                  <div className="font-medium text-gray-900">{student.phone || 'N/A'}</div>
                </div>
              </div>
              <div className="flex items-center">
                <FaCalendarAlt className="text-gray-400 mr-3" />
                <div>
                  <div className="text-sm text-gray-500">Date of Birth</div>
                  <div className="font-medium text-gray-900">
                    {student.dateOfBirth ? new Date(student.dateOfBirth).toLocaleDateString() : 'N/A'}
                  </div>
                </div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Class</div>
                <div className="font-medium text-gray-900">{student.class || 'N/A'}</div>
              </div>
              <div>
                <div className="text-sm text-gray-500">Gender</div>
                <div className="font-medium text-gray-900">{student.gender || 'N/A'}</div>
              </div>
              <div className="md:col-span-2">
                <div className="text-sm text-gray-500">Address</div>
                <div className="font-medium text-gray-900">{student.address || 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* Parent Information */}
          {(student.parentName || student.parentPhone) && (
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Parent Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-gray-500">Parent Name</div>
                  <div className="font-medium text-gray-900">{student.parentName || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-500">Parent Phone</div>
                  <div className="font-medium text-gray-900">{student.parentPhone || 'N/A'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Subjects & Fees */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Subjects & Fees</h2>
            {student.subjects && student.subjects.length > 0 ? (
              <>
                <div className="mb-4">
                  {student.subjects.map((subject) => (
                    <div key={subject.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg mb-2">
                      <div>
                        <div className="font-medium text-gray-900">{subject.name}</div>
                        <div className="text-sm text-gray-500">{subject.description || 'No description'}</div>
                      </div>
                      <div className="text-lg font-semibold text-indigo-600">
                        ${subject.price || 0}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Total Fees:</span>
                    <span className="font-medium">${totalFees.toFixed(2)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Discount:</span>
                      <span className="text-red-600">-${discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t">
                    <span className="text-lg font-semibold text-gray-900">Final Amount:</span>
                    <span className="text-xl font-bold text-indigo-600">${finalAmount.toFixed(2)}</span>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-gray-500">No subjects assigned</p>
            )}
          </div>

          {/* Attendance Summary */}
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Attendance Summary</h2>
            {attendanceLoading ? (
              <p className="text-gray-500">Loading attendance...</p>
            ) : attendanceSummary.total > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-700">{attendanceSummary.total}</div>
                  <div className="text-sm text-gray-600">Total Records</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-700">{attendanceSummary.present}</div>
                  <div className="text-sm text-gray-600">Present</div>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-700">{attendanceSummary.absent}</div>
                  <div className="text-sm text-gray-600">Absent</div>
                </div>
                <div className="text-center p-4 bg-indigo-50 rounded-lg">
                  <div className="text-2xl font-bold text-indigo-700">{attendanceSummary.rate}%</div>
                  <div className="text-sm text-gray-600">Attendance Rate</div>
                </div>
              </div>
            ) : (
              <p className="text-gray-500">No attendance records found</p>
            )}
          </div>

          {/* Exam Performance */}
          {studentExams.length > 0 && (
            <div className="space-y-6">
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Exam Performance Chart</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={examPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="subject" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="percentage" fill="#6366f1" name="Percentage (%)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Pass vs Fail Ratio</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={passFailData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {passFailData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Exam Details</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Marks</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Percentage</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {studentExams.map((exam) => {
                        const percentage = exam.totalMarks && exam.obtainedMarks
                          ? ((exam.obtainedMarks / exam.totalMarks) * 100).toFixed(1)
                          : 0;
                        const passed = percentage >= 50;

                        return (
                          <tr key={exam.id}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {exam.subject?.name || 'Unknown'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {exam.examDate ? new Date(exam.examDate).toLocaleDateString() : 'N/A'}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {exam.obtainedMarks || 0} / {exam.totalMarks || 0}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {percentage}%
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              {passed ? (
                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                  Passed
                                </span>
                              ) : (
                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                  Failed
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg p-8 text-center">
          <p className="text-gray-500">Enter a student ID to view details</p>
        </div>
      )}
    </div>
  );
};

export default StudentDetailsPage;

