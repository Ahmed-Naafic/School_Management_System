import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  useGetStudentsQuery,
  useGetSubjectsQuery,
} from '../../api/apiSlice';
import { FaCheckCircle, FaTimesCircle } from 'react-icons/fa';
import axios from 'axios';

const ExamsPage = () => {
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'passed', 'failed'
  const [studentScores, setStudentScores] = useState({}); // { studentId: { totalMarks, obtainedMarks } }
  const [examDate, setExamDate] = useState(new Date().toISOString().split('T')[0]);
  const [studentsByClass, setStudentsByClass] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { data: students, isLoading: studentsLoading } = useGetStudentsQuery();
  const { data: subjects, isLoading: subjectsLoading } = useGetSubjectsQuery();

  // Extract unique classes from students
  const classes = useMemo(() => {
    const uniqueClasses = students?.reduce((acc, student) => {
      // Handle both 'class' (JSON property) and 'className' (Java field)
      const studentClass = student.class || student.className || `Class ${(student.id % 5) + 1}`;
      if (studentClass && !acc.includes(studentClass)) {
        acc.push(studentClass);
      }
      return acc;
    }, []) || [];
    return uniqueClasses.length > 0 ? uniqueClasses : ['Class 1', 'Class 2', 'Class 3'];
  }, [students]);

  // Fetch students by class when class is selected
  useEffect(() => {
    if (selectedClass) {
      setLoadingStudents(true);
      const token = localStorage.getItem('token');
      axios.get(`http://localhost:8081/api/students/class/${encodeURIComponent(selectedClass)}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      })
        .then(response => {
          setStudentsByClass(response.data || []);
          setLoadingStudents(false);
        })
        .catch(err => {
          console.error('Error fetching students by class:', err);
          // Fallback to filtering from all students
          const filtered = students?.filter(student => {
            const studentClass = student.class || student.className || `Class ${(student.id % 5) + 1}`;
            return studentClass === selectedClass;
          }) || [];
          setStudentsByClass(filtered);
          setLoadingStudents(false);
        });
    } else {
      setStudentsByClass([]);
    }
  }, [selectedClass, students]);

  // Filter students by selected class
  const filteredStudents = useMemo(() => {
    if (!selectedClass) return [];
    return studentsByClass;
  }, [selectedClass, studentsByClass]);

  // Calculate pass/fail for each student
  const getStudentStatus = useCallback((studentId) => {
    const score = studentScores[studentId];
    if (!score || !score.totalMarks || score.obtainedMarks === undefined) return null;
    const percentage = (score.obtainedMarks / score.totalMarks) * 100;
    return percentage >= 50 ? 'passed' : 'failed';
  }, [studentScores]);

  // Filter students based on filter type
  const displayStudents = useMemo(() => {
    if (filter === 'all') return filteredStudents;
    return filteredStudents.filter(student => {
      const status = getStudentStatus(student.id);
      return status === filter;
    });
  }, [filteredStudents, filter, getStudentStatus]);

  const handleScoreChange = (studentId, field, value) => {
    setStudentScores(prev => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [field]: value ? parseInt(value) : '',
      }
    }));
  };

  const handleSaveAll = async () => {
    if (!selectedSubject) {
      alert('Please select a subject first');
      return;
    }

    const examsToCreate = Object.entries(studentScores)
      .filter(([, score]) => 
        score.totalMarks && score.obtainedMarks !== undefined
      )
      .map(([studentId, score]) => ({
        studentId: parseInt(studentId),
        totalMarks: score.totalMarks,
        obtainedMarks: score.obtainedMarks,
      }));

    if (examsToCreate.length === 0) {
      alert('Please enter scores for at least one student');
      return;
    }

    try {
      setIsSaving(true);
      // Use bulk endpoint for better performance
      const token = localStorage.getItem('token');
      const bulkRequest = {
        subjectId: parseInt(selectedSubject),
        examDate: examDate,
        studentExams: examsToCreate
      };

      await axios.post('http://localhost:8081/api/exams/bulk', bulkRequest, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Content-Type': 'application/json',
        },
      });

      alert(`Successfully saved ${examsToCreate.length} exam result(s)`);
      setStudentScores({});
    } catch (err) {
      console.error('Failed to save exams:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to save exam results. Please try again.';
      alert(`Error: ${errorMsg}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (studentsLoading || subjectsLoading || loadingStudents) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">Exam Management</h1>
        
        {/* Filters */}
        <div className="bg-white shadow rounded-lg p-4 mb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                Class
              </label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Classes</option>
                {classes.map((cls, index) => (
                  <option key={index} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Exam Date
              </label>
              <input
                type="date"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Filter Buttons */}
        {selectedClass && filteredStudents.length > 0 && (
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                filter === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              All ({filteredStudents.length})
            </button>
            <button
              onClick={() => setFilter('passed')}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                filter === 'passed'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Passed ({filteredStudents.filter(s => getStudentStatus(s.id) === 'passed').length})
            </button>
            <button
              onClick={() => setFilter('failed')}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                filter === 'failed'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Failed ({filteredStudents.filter(s => getStudentStatus(s.id) === 'failed').length})
            </button>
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
            {Object.keys(studentScores).length > 0 && (
              <button
                onClick={handleSaveAll}
                disabled={isSaving}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? 'Saving...' : 'Save Exam Results'}
              </button>
            )}
          </div>

          {displayStudents.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              {selectedClass ? 'No students found in this class' : 'Please select a class'}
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
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Marks
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Obtained Marks
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Percentage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {displayStudents.map((student) => {
                    const score = studentScores[student.id] || {};
                    const totalMarks = score.totalMarks || '';
                    const obtainedMarks = score.obtainedMarks !== undefined ? score.obtainedMarks : '';
                    const percentage = totalMarks && obtainedMarks !== '' 
                      ? ((obtainedMarks / totalMarks) * 100).toFixed(1) 
                      : '';
                    const status = getStudentStatus(student.id);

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
                          <input
                            type="number"
                            placeholder="Total"
                            value={totalMarks}
                            onChange={(e) => handleScoreChange(student.id, 'totalMarks', e.target.value)}
                            className="w-24 px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <input
                            type="number"
                            placeholder="Obtained"
                            value={obtainedMarks}
                            onChange={(e) => handleScoreChange(student.id, 'obtainedMarks', e.target.value)}
                            className="w-24 px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {percentage ? `${percentage}%` : '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {status === 'passed' && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                              <FaCheckCircle className="mr-1" /> Passed
                            </span>
                          )}
                          {status === 'failed' && (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                              <FaTimesCircle className="mr-1" /> Failed
                            </span>
                          )}
                          {!status && (
                            <span className="text-sm text-gray-400">-</span>
                          )}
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

export default ExamsPage;
