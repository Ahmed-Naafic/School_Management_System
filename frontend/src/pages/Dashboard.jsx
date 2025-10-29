import React from 'react';
import { useSelector } from 'react-redux';
import { useGetStudentsQuery, useGetTeachersQuery, useGetSubjectsQuery, useGetExamsQuery, useGetAttendanceQuery, useGetFeesQuery } from '../api/apiSlice';
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { FaUsers, FaChalkboardTeacher, FaDollarSign, FaGraduationCap, FaChartLine, FaSchool } from 'react-icons/fa';

const Dashboard = () => {
  const { user: authUser } = useSelector((state) => state.auth);
  
  // TEMPORARILY: Use mock user if not authenticated - REMOVE FOR PRODUCTION
  const user = authUser || { email: 'admin@test.com', role: 'ADMIN' };
  
  // Fetch data based on user role with error handling
  // Default to ADMIN role if role is undefined (for testing purposes)
  const userRole = user?.role || 'ADMIN';
  
  const { data: students, isLoading: studentsLoading, error: studentsError } = useGetStudentsQuery(undefined, {
    skip: userRole !== 'ADMIN' && userRole !== 'TEACHER'
  });
  
  const { data: teachers, isLoading: teachersLoading, error: teachersError } = useGetTeachersQuery(undefined, {
    skip: userRole !== 'ADMIN'
  });
  
  const { data: subjects, isLoading: subjectsLoading, error: subjectsError } = useGetSubjectsQuery(undefined, {
    skip: userRole === 'STUDENT'
  });
  
  const { data: exams, isLoading: examsLoading, error: examsError } = useGetExamsQuery();
  const { data: attendance, isLoading: attendanceLoading, error: attendanceError } = useGetAttendanceQuery();
  const { data: fees, isLoading: feesLoading, error: feesError } = useGetFeesQuery(undefined, {
    skip: userRole !== 'ADMIN'
  });
  
  // Log errors and data for debugging
  if (studentsError) console.error('Students API Error:', studentsError);
  if (teachersError) console.error('Teachers API Error:', teachersError);
  if (subjectsError) console.error('Subjects API Error:', subjectsError);
  if (examsError) console.error('Exams API Error:', examsError);
  if (attendanceError) console.error('Attendance API Error:', attendanceError);
  if (feesError) console.error('Fees API Error:', feesError);
  
  // Debug: Log data to see what we're getting
  console.log('Dashboard Data:', {
    students: students,
    studentsLoading,
    studentsError,
    teachers: teachers,
    teachersLoading,
    teachersError,
    subjects: subjects,
    subjectsLoading,
    subjectsError,
    fees: fees,
    feesLoading,
    feesError,
    userRole: user?.role,
    actualUserRole: userRole
  });

  // Calculate statistics with safe defaults
  const totalStudents = Array.isArray(students) ? students.length : (students === undefined ? '...' : 0);
  const totalTeachers = Array.isArray(teachers) ? teachers.length : (teachers === undefined ? '...' : 0);
  const totalExams = Array.isArray(exams) ? exams.length : (exams === undefined ? '...' : 0);
  
  // Calculate total classes (unique class names from students)
  const totalClasses = Array.isArray(students) ? new Set(
    students
      .filter(student => student && (student.className || student.class))
      .map(student => student.className || student.class)
      .filter(className => className && className.trim() !== '')
  ).size : (students === undefined ? '...' : 0);

  // Calculate pass/fail ratio
  const passedExams = Array.isArray(exams) ? exams.filter(exam => 
    exam && exam.obtainedMarks && exam.totalMarks && 
    (exam.obtainedMarks / exam.totalMarks) >= 0.5
  ).length : 0;
  const failedExams = Math.max(0, totalExams - passedExams);
  const passFailData = [
    { name: 'Passed', value: passedExams, color: '#10b981' },
    { name: 'Failed', value: failedExams, color: '#ef4444' }
  ];

  // Calculate attendance rate
  const totalAttendance = Array.isArray(attendance) ? attendance.length : 0;
  const presentCount = Array.isArray(attendance) ? attendance.filter(a => a && a.status === 'PRESENT').length : 0;
  const attendanceRate = totalAttendance > 0 
    ? ((presentCount / totalAttendance) * 100).toFixed(1) 
    : 0;

  // Calculate total fees that all students should pay (based on their enrolled subjects)
  // This includes student-level discounts applied to the total
  const totalFeesOwed = Array.isArray(students) && Array.isArray(subjects) ? students.reduce((total, student) => {
    if (!student || !student.subjects || !Array.isArray(student.subjects)) return total;
    
    // Sum the price of all subjects enrolled by this student
    const studentGrossFees = student.subjects.reduce((sum, subject) => {
      if (subject && subject.price) {
        return sum + parseFloat(subject.price);
      }
      return sum;
    }, 0);
    
    // Apply student discount if it exists
    const studentDiscount = student.discount ? parseFloat(student.discount) : 0;
    const studentNetFees = studentGrossFees > 0 && studentDiscount > 0 
      ? Math.max(0, studentGrossFees - studentDiscount) 
      : studentGrossFees;
    
    return total + studentNetFees;
  }, 0) : 0;
  // Exam performance over time (group by month) with safe defaults
  const examPerformanceData = Array.isArray(exams) ? exams.reduce((acc, exam) => {
    if (!exam || !exam.examDate) return acc;
    try {
      const date = new Date(exam.examDate);
      if (isNaN(date.getTime())) return acc; // Invalid date
      
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!acc[monthKey]) {
        acc[monthKey] = { month: monthKey, passed: 0, failed: 0 };
      }
      
      const percentage = exam.obtainedMarks && exam.totalMarks 
        ? (exam.obtainedMarks / exam.totalMarks) 
        : 0;
      
      if (percentage >= 0.5) {
        acc[monthKey].passed++;
      } else {
        acc[monthKey].failed++;
      }
      
      return acc;
    } catch (e) {
      console.error('Error processing exam data:', e);
      return acc;
    }
  }, {}) : {};

  const examChartData = Object.values(examPerformanceData).slice(-6); // Last 6 months

  const getDashboardContent = () => {
    // Debug: Log user to see what we're getting
    console.log('Dashboard - User object:', user);
    console.log('Dashboard - User role:', user?.role);
    console.log('Dashboard - Actual userRole used:', userRole);
    
    switch (userRole) {
      case 'ADMIN':
        return (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-indigo-500 rounded-md flex items-center justify-center">
                        <FaUsers className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Students
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {studentsLoading ? '...' : totalStudents}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-green-500 rounded-md flex items-center justify-center">
                        <FaChalkboardTeacher className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Teachers
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {teachersLoading ? '...' : totalTeachers}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-yellow-500 rounded-md flex items-center justify-center">
                        <FaDollarSign className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Fees
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {studentsLoading || subjectsLoading ? '...' : (studentsError || subjectsError ? 'Error' : `$${totalFeesOwed.toLocaleString()}`)}
                        </dd>
                        {(studentsError || subjectsError) && (
                          <dd className="text-xs text-red-500 mt-1">
                            {(studentsError?.status === 'FETCH_ERROR' || subjectsError?.status === 'FETCH_ERROR') ? 'Backend not reachable' : 'Failed to load'}
                          </dd>
                        )}
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-purple-500 rounded-md flex items-center justify-center">
                        <FaChartLine className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Attendance Rate
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {attendanceLoading ? '...' : `${attendanceRate}%`}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-blue-500 rounded-md flex items-center justify-center">
                        <FaSchool className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Classes
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {studentsLoading ? '...' : totalClasses}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Pass/Fail Ratio Chart */}
              <div className="bg-white shadow rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Pass vs Fail Ratio</h3>
                {examsLoading ? (
                  <div className="flex items-center justify-center h-64">Loading...</div>
                ) : examsError ? (
                  <div className="flex items-center justify-center h-64 text-red-600">
                    Error loading exam data
                  </div>
                ) : totalExams === 0 ? (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    No exam data available
                  </div>
                ) : (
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
                )}
              </div>

              {/* Exam Performance Over Time */}
              <div className="bg-white shadow rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Exam Performance (Last 6 Months)</h3>
                {examsLoading ? (
                  <div className="flex items-center justify-center h-64">Loading...</div>
                ) : examsError ? (
                  <div className="flex items-center justify-center h-64 text-red-600">
                    Error loading exam data
                  </div>
                ) : examChartData.length === 0 ? (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    No exam performance data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={examChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="passed" stroke="#10b981" name="Passed" />
                      <Line type="monotone" dataKey="failed" stroke="#ef4444" name="Failed" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Attendance Summary */}
            <div className="bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Summary</h3>
              {attendanceLoading ? (
                <div>Loading...</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-700">{presentCount}</div>
                    <div className="text-sm text-gray-600">Present</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-700">{totalAttendance - presentCount}</div>
                    <div className="text-sm text-gray-600">Absent</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-700">{totalAttendance}</div>
                    <div className="text-sm text-gray-600">Total Records</div>
                  </div>
                </div>
              )}
            </div>
          </>
        );

      case 'TEACHER':
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-indigo-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-bold">👨‍🎓</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        My Students
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {studentsLoading ? '...' : students?.length || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-yellow-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-bold">📚</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        My Subjects
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {subjectsLoading ? '...' : subjects?.length || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-bold">📝</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        My Exams
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {examsLoading ? '...' : exams?.length || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'STUDENT':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-purple-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-bold">📝</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        My Exams
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        {examsLoading ? '...' : exams?.length || 0}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-green-500 rounded-md flex items-center justify-center">
                      <span className="text-white text-sm font-bold">📅</span>
                    </div>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        Attendance Record
                      </dt>
                      <dd className="text-lg font-medium text-gray-900">
                        View Records
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        // If no role or unknown role, default to ADMIN view
        console.warn('Dashboard - Unknown role:', user?.role, 'Defaulting to ADMIN view');
        // Return ADMIN view as fallback
        return (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-indigo-500 rounded-md flex items-center justify-center">
                        <FaUsers className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Students
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {studentsLoading ? '...' : totalStudents}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-green-500 rounded-md flex items-center justify-center">
                        <FaChalkboardTeacher className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Teachers
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {teachersLoading ? '...' : totalTeachers}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-yellow-500 rounded-md flex items-center justify-center">
                        <FaDollarSign className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Fees
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {studentsLoading || subjectsLoading ? '...' : (studentsError || subjectsError ? 'Error' : `$${totalFeesOwed.toLocaleString()}`)}
                        </dd>
                        {(studentsError || subjectsError) && (
                          <dd className="text-xs text-red-500 mt-1">
                            {(studentsError?.status === 'FETCH_ERROR' || subjectsError?.status === 'FETCH_ERROR') ? 'Backend not reachable' : 'Failed to load'}
                          </dd>
                        )}
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-purple-500 rounded-md flex items-center justify-center">
                        <FaChartLine className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Attendance Rate
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {attendanceLoading ? '...' : `${attendanceRate}%`}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-lg transition-shadow">
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div className="w-12 h-12 bg-blue-500 rounded-md flex items-center justify-center">
                        <FaSchool className="text-white text-xl" />
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          Total Classes
                        </dt>
                        <dd className="text-2xl font-bold text-gray-900">
                          {studentsLoading ? '...' : totalClasses}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Pass/Fail Ratio Chart */}
              <div className="bg-white shadow rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Pass vs Fail Ratio</h3>
                {examsLoading ? (
                  <div className="flex items-center justify-center h-64">Loading...</div>
                ) : examsError ? (
                  <div className="flex items-center justify-center h-64 text-red-600">
                    Error loading exam data
                  </div>
                ) : totalExams === 0 ? (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    No exam data available
                  </div>
                ) : (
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
                )}
              </div>

              {/* Exam Performance Over Time */}
              <div className="bg-white shadow rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Exam Performance (Last 6 Months)</h3>
                {examsLoading ? (
                  <div className="flex items-center justify-center h-64">Loading...</div>
                ) : examsError ? (
                  <div className="flex items-center justify-center h-64 text-red-600">
                    Error loading exam data
                  </div>
                ) : examChartData.length === 0 ? (
                  <div className="flex items-center justify-center h-64 text-gray-500">
                    No exam performance data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={examChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="passed" stroke="#10b981" name="Passed" />
                      <Line type="monotone" dataKey="failed" stroke="#ef4444" name="Failed" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Attendance Summary */}
            <div className="bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Attendance Summary</h3>
              {attendanceLoading ? (
                <div>Loading...</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-700">{presentCount}</div>
                    <div className="text-sm text-gray-600">Present</div>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <div className="text-2xl font-bold text-red-700">{totalAttendance - presentCount}</div>
                    <div className="text-sm text-gray-600">Absent</div>
                  </div>
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-700">{totalAttendance}</div>
                    <div className="text-sm text-gray-600">Total Records</div>
                  </div>
                </div>
              )}
            </div>
          </>
        );
    }
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">
          Welcome back, {user?.email || 'User'}!
        </h1>
        <p className="mt-2 text-white">
          Here's an overview of your {user?.role?.toLowerCase() || 'dashboard'} dashboard.
        </p>
      </div>

      {/* Show API errors at the top */}
      {(studentsError || teachersError || subjectsError || feesError) && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <h3 className="text-red-800 font-semibold mb-2">API Connection Issues</h3>
          <ul className="text-red-600 text-sm space-y-1">
            {studentsError && (
              <li>Students: {studentsError.status === 'FETCH_ERROR' ? 'Backend not reachable (check if server is running on http://localhost:8081)' : `Error: ${studentsError.data?.message || studentsError.message}`}</li>
            )}
            {teachersError && (
              <li>Teachers: {teachersError.status === 'FETCH_ERROR' ? 'Backend not reachable' : `Error: ${teachersError.data?.message || teachersError.message}`}</li>
            )}
            {subjectsError && (
              <li>Subjects: {subjectsError.status === 'FETCH_ERROR' ? 'Backend not reachable' : `Error: ${subjectsError.data?.message || subjectsError.message}`}</li>
            )}
            {feesError && (
              <li>Fees: {feesError.status === 'FETCH_ERROR' ? 'Backend not reachable' : `Error: ${feesError.data?.message || feesError.message}`}</li>
            )}
          </ul>
        </div>
      )}

      {getDashboardContent()}
    </div>
  );
};

export default Dashboard;
