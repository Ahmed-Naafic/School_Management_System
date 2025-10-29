import React, { useState, useMemo } from 'react';
import { useGetSubjectsQuery, useGetStudentsQuery, useGetFeesQuery, useUpdateFeeMutation, useUpdateFeeStatusMutation } from '../../api/apiSlice';
import { FaDollarSign, FaCheckCircle, FaFileAlt, FaTags, FaGift, FaMoneyBillWave, FaCalendarAlt } from 'react-icons/fa';
import axios from 'axios';

const FeeManagementPage = () => {
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  const [discountType, setDiscountType] = useState('percentage'); // 'percentage' or 'fixed'
  const [discountValue, setDiscountValue] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  
  // For fee reports
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7) // YYYY-MM format
  );
  const [editingFeeId, setEditingFeeId] = useState(null);
  const [editDiscountType, setEditDiscountType] = useState('percentage');
  const [editDiscountValue, setEditDiscountValue] = useState('');

  const { data: subjects, isLoading: subjectsLoading } = useGetSubjectsQuery();
  const { data: students, isLoading: studentsLoading } = useGetStudentsQuery();
  const { data: fees, isLoading: feesLoading, error: feesError, refetch: refetchFees } = useGetFeesQuery();
  const [updateFee] = useUpdateFeeMutation();
  const [updateFeeStatus] = useUpdateFeeStatusMutation();

  // Calculate totals for form
  const totalAmount = useMemo(() => {
    return selectedSubjects.reduce((sum, subjectId) => {
      const subject = subjects?.find(s => s.id === parseInt(subjectId));
      return sum + (subject?.price || 0);
    }, 0);
  }, [selectedSubjects, subjects]);

  const discountAmount = useMemo(() => {
    if (!discountValue) return 0;
    const value = parseFloat(discountValue);
    if (isNaN(value)) return 0;
    
    if (discountType === 'percentage') {
      return (totalAmount * value) / 100;
    } else {
      return Math.min(value, totalAmount);
    }
  }, [discountValue, discountType, totalAmount]);

  const finalAmount = totalAmount - discountAmount;

  // Group fees by student for reports
  const feesByStudent = useMemo(() => {
    if (!fees || !Array.isArray(fees)) {
      console.log('Fees data:', fees, 'Is array:', Array.isArray(fees));
      return {};
    }
    
    const grouped = {};
    fees.forEach(fee => {
      const studentId = fee.student?.id || fee.studentId;
      if (!studentId) {
        console.warn('Fee without student ID:', fee);
        return;
      }
      if (!grouped[studentId]) {
        grouped[studentId] = {
          student: fee.student,
          fees: [],
          totalPaid: 0,
          totalDiscount: 0,
          totalFinal: 0,
        };
      }
      grouped[studentId].fees.push(fee);
      grouped[studentId].totalPaid += fee.finalAmount || 0;
      grouped[studentId].totalDiscount += (fee.discountValue || 0);
      grouped[studentId].totalFinal += fee.finalAmount || 0;
    });
    return grouped;
  }, [fees]);

  // Categorize students
  const studentsWithDiscounts = useMemo(() => {
    return Object.values(feesByStudent).filter(studentData => 
      studentData.fees.some(fee => fee.discountValue && fee.discountValue > 0)
    );
  }, [feesByStudent]);

  const studentsFullyPaid = useMemo(() => {
    return Object.values(feesByStudent).filter(studentData => 
      studentData.student && 
      studentData.fees.length > 0 &&
      studentData.fees.every(fee => fee.status === 'PAID')
    );
  }, [feesByStudent]);

  const freeStudents = useMemo(() => {
    return students?.filter(student => {
      const studentFees = feesByStudent[student.id];
      return !studentFees || studentFees.totalFinal === 0;
    }) || [];
  }, [students, feesByStudent]);

  // Monthly report calculations
  const monthlyReport = useMemo(() => {
    if (!fees || !Array.isArray(fees)) return { collected: 0, payable: 0, fees: [] };
    
    const [year, month] = selectedMonth.split('-').map(Number);
    const monthlyFees = fees.filter(fee => {
      if (!fee.paymentDate) return false;
      const feeDate = new Date(fee.paymentDate);
      return feeDate.getFullYear() === year && feeDate.getMonth() + 1 === month;
    });
    
    const collected = monthlyFees
      .filter(fee => fee.status === 'PAID')
      .reduce((sum, fee) => sum + (fee.finalAmount || 0), 0);
    
    const payable = monthlyFees
      .reduce((sum, fee) => sum + (fee.finalAmount || 0), 0);
    
    return { collected, payable, fees: monthlyFees };
  }, [fees, selectedMonth]);

  const handleSubjectToggle = (subjectId) => {
    setSelectedSubjects(prev => {
      if (prev.includes(subjectId)) {
        return prev.filter(id => id !== subjectId);
      } else {
        return [...prev, subjectId];
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!selectedStudent) {
      alert('Please select a student');
      return;
    }

    if (selectedSubjects.length === 0) {
      alert('Please select at least one subject');
      return;
    }

    const feeData = {
      studentId: parseInt(selectedStudent),
      subjectIds: selectedSubjects.map(id => parseInt(id)),
      totalAmount: totalAmount,
      discountType: discountType,
      discountValue: discountValue ? parseFloat(discountValue) : 0,
      finalAmount: finalAmount,
      paymentDate: paymentDate,
    };

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:8081/api/fees', feeData, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      
      alert('Fee payment recorded successfully!');
      refetchFees();
      // Reset form
      setSelectedStudent('');
      setSelectedSubjects([]);
      setDiscountValue('');
      setPaymentDate(new Date().toISOString().split('T')[0]);
    } catch (err) {
      console.error('Failed to save fee:', err);
      alert('Failed to record fee payment. Please try again.');
    }
  };

  const handleEditDiscount = (fee) => {
    setEditingFeeId(fee.id);
    setEditDiscountType(fee.discountType || 'percentage');
    setEditDiscountValue(fee.discountValue?.toString() || '0');
  };

  const handleSaveDiscount = async () => {
    if (!editingFeeId) return;
    
    const fee = fees.find(f => f.id === editingFeeId);
    if (!fee) return;

    const discountVal = parseFloat(editDiscountValue) || 0;
    let newFinalAmount = fee.totalAmount;
    
    if (discountVal > 0) {
      if (editDiscountType === 'percentage') {
        const discountAmount = (fee.totalAmount * discountVal) / 100;
        newFinalAmount = fee.totalAmount - discountAmount;
      } else {
        const discountAmount = Math.min(discountVal, fee.totalAmount);
        newFinalAmount = fee.totalAmount - discountAmount;
      }
    }

    try {
      await updateFee({
        id: editingFeeId,
        discountType: editDiscountType,
        discountValue: discountVal,
      }).unwrap();
      
      alert('Discount updated successfully!');
      setEditingFeeId(null);
      refetchFees();
    } catch (err) {
      console.error('Failed to update discount:', err);
      alert('Failed to update discount. Please try again.');
    }
  };

  const handleMonthlyPaymentToggle = async (feeId) => {
    const fee = fees.find(f => f.id === feeId);
    if (!fee) return;

    const newStatus = fee.status === 'PAID' ? 'PENDING' : 'PAID';
    
    try {
      await updateFeeStatus({
        id: feeId,
        status: newStatus,
      }).unwrap();
      
      refetchFees();
    } catch (err) {
      console.error('Failed to update fee status:', err);
      alert('Failed to update payment status. Please try again.');
    }
  };

  if (subjectsLoading || studentsLoading || feesLoading) {
    return <div className="p-6">Loading...</div>;
  }

  if (feesError) {
    console.error('Error loading fees:', feesError);
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Fee Management</h1>
        <p className="mt-2 text-gray-600">Record student fee payments and view reports</p>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button className="border-b-2 border-indigo-500 py-4 px-1 text-sm font-medium text-indigo-600">
            Fee Payment
          </button>
          <button className="border-b-2 border-transparent py-4 px-1 text-sm font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300">
            Fee Reports
          </button>
        </nav>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Form Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Fee Payment Form</h2>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Student
              </label>
              <select
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select a student</option>
                {students?.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.name} - {student.email}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Payment Date
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Subjects
              </label>
              <div className="border border-gray-300 rounded-md p-3 max-h-60 overflow-y-auto">
                {subjects?.length === 0 ? (
                  <p className="text-gray-500 text-sm">No subjects available</p>
                ) : (
                  subjects?.map((subject) => (
                    <label
                      key={subject.id}
                      className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedSubjects.includes(String(subject.id))}
                        onChange={() => handleSubjectToggle(String(subject.id))}
                        className="mr-3 h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900">
                          {subject.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {subject.description || 'No description'}
                        </div>
                      </div>
                      <div className="text-sm font-semibold text-indigo-600">
                        ${subject.price || 0}
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div className="border-t pt-4">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Total Amount:</span>
                  <span className="text-lg font-bold text-gray-900">${totalAmount.toFixed(2)}</span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Discount (Optional)
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={discountType}
                      onChange={(e) => setDiscountType(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount ($)</option>
                    </select>
                    <input
                      type="number"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(e.target.value)}
                      placeholder={discountType === 'percentage' ? '0' : '0.00'}
                      min="0"
                      max={discountType === 'percentage' ? '100' : totalAmount}
                      step={discountType === 'percentage' ? '1' : '0.01'}
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                {discountValue && (
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-gray-600">Discount Amount:</span>
                    <span className="font-medium text-red-600">-${discountAmount.toFixed(2)}</span>
                  </div>
                )}

                <div className="flex justify-between items-center pt-2 border-t">
                  <span className="text-lg font-semibold text-gray-900">Final Amount:</span>
                  <span className="text-2xl font-bold text-indigo-600">${finalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-3 rounded-md font-medium flex items-center justify-center"
            >
              <FaCheckCircle className="mr-2" />
              Record Payment
            </button>
          </form>
        </div>

        {/* Summary Section */}
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Subjects & Pricing</h2>
          
          <div className="space-y-3">
            {subjects?.map((subject) => (
              <div
                key={subject.id}
                className="flex items-center justify-between p-3 border border-gray-200 rounded-lg hover:border-indigo-300 transition-colors"
              >
                <div>
                  <div className="font-medium text-gray-900">{subject.name}</div>
                  <div className="text-sm text-gray-500">
                    {subject.description || 'No description'}
                  </div>
                </div>
                <div className="flex items-center">
                  <FaDollarSign className="text-green-600 mr-1" />
                  <span className="text-lg font-bold text-gray-900">
                    ${subject.price || 0}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {selectedSubjects.length > 0 && (
            <div className="mt-6 p-4 bg-indigo-50 rounded-lg">
              <h3 className="font-semibold text-gray-900 mb-2">Selected Subjects:</h3>
              <div className="space-y-1">
                {selectedSubjects.map((subjectId) => {
                  const subject = subjects?.find(s => s.id === parseInt(subjectId));
                  return subject ? (
                    <div key={subjectId} className="text-sm text-gray-700">
                      • {subject.name} - ${subject.price || 0}
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Fee Reports Section */}
      <div className="mt-8 space-y-6">
        {/* Error Message */}
        {feesError && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h3 className="text-red-800 font-semibold mb-2">Error Loading Fee Reports</h3>
            <p className="text-red-600 text-sm">
              {feesError.status === 'FETCH_ERROR' 
                ? 'Unable to connect to the backend. Please make sure the server is running on http://localhost:8081'
                : `Error: ${feesError.data?.message || feesError.message || 'Unknown error'}`}
            </p>
            <button
              onClick={() => refetchFees()}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Monthly Report */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900 flex items-center">
              <FaCalendarAlt className="mr-2" />
              Monthly Report
            </h2>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Cash Collected</p>
                  <p className="text-2xl font-bold text-green-700">
                    ${monthlyReport.collected.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <FaMoneyBillWave className="text-green-600 text-3xl" />
              </div>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Payable Amount</p>
                  <p className="text-2xl font-bold text-blue-700">
                    ${monthlyReport.payable.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
                <FaFileAlt className="text-blue-600 text-3xl" />
              </div>
            </div>
          </div>
        </div>

        {/* Fee Reports Tabs */}
        {!feesError && (
          <div className="bg-white shadow rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Fee Reports</h2>
            
            {(!fees || fees.length === 0) ? (
              <div className="text-center py-8">
                <p className="text-gray-500 text-lg">No fee records found.</p>
                <p className="text-gray-400 text-sm mt-2">Start by recording a fee payment above.</p>
              </div>
            ) : (
              <div className="space-y-6">
            {/* Students with Discounts */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                <FaTags className="mr-2 text-yellow-600" />
                Students with Discounts ({studentsWithDiscounts.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Discount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Final Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {studentsWithDiscounts.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="px-4 py-4 text-center text-gray-500">No students with discounts</td>
                      </tr>
                    ) : (
                      studentsWithDiscounts.map((studentData) =>
                        studentData.fees
                          .filter(fee => fee.discountValue && fee.discountValue > 0)
                          .map((fee) => (
                            <tr key={fee.id} className="hover:bg-gray-50">
                              <td className="px-4 py-3 text-sm text-gray-900">
                                {fee.student?.name || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {fee.student?.className || fee.student?.class || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {fee.subject?.name || 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                ${fee.totalAmount?.toFixed(2) || '0.00'}
                              </td>
                              <td className="px-4 py-3 text-sm text-yellow-600 font-medium">
                                {fee.discountType === 'percentage' 
                                  ? `${fee.discountValue}%` 
                                  : `$${fee.discountValue?.toFixed(2)}`}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-900 font-semibold">
                                ${fee.finalAmount?.toFixed(2) || '0.00'}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {fee.paymentDate ? new Date(fee.paymentDate).toLocaleDateString() : 'N/A'}
                              </td>
                              <td className="px-4 py-3 text-sm">
                                {editingFeeId === fee.id ? (
                                  <div className="flex items-center gap-2">
                                    <select
                                      value={editDiscountType}
                                      onChange={(e) => setEditDiscountType(e.target.value)}
                                      className="text-xs px-2 py-1 border rounded"
                                    >
                                      <option value="percentage">%</option>
                                      <option value="fixed">$</option>
                                    </select>
                                    <input
                                      type="number"
                                      value={editDiscountValue}
                                      onChange={(e) => setEditDiscountValue(e.target.value)}
                                      className="w-20 text-xs px-2 py-1 border rounded"
                                      placeholder="0"
                                    />
                                    <button
                                      onClick={handleSaveDiscount}
                                      className="text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingFeeId(null)}
                                      className="text-xs px-2 py-1 bg-gray-600 text-white rounded hover:bg-gray-700"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => handleEditDiscount(fee)}
                                    className="text-xs px-2 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700"
                                  >
                                    Edit Discount
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Fully Paid Students */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                <FaCheckCircle className="mr-2 text-green-600" />
                Fully Paid Students ({studentsFullyPaid.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Total Paid</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fees Count</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {studentsFullyPaid.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-4 text-center text-gray-500">No fully paid students</td>
                      </tr>
                    ) : (
                      studentsFullyPaid.map((studentData) => (
                        <tr key={studentData.student?.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {studentData.student?.name || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {studentData.student?.className || studentData.student?.class || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm text-green-600 font-semibold">
                            ${studentData.totalPaid.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {studentData.fees.length}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                              PAID
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Free Students */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                <FaGift className="mr-2 text-purple-600" />
                Free Students ({freeStudents.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Class</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {freeStudents.length === 0 ? (
                      <tr>
                        <td colSpan="4" className="px-4 py-4 text-center text-gray-500">No free students</td>
                      </tr>
                    ) : (
                      freeStudents.map((student) => (
                        <tr key={student.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {student.name}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {student.className || student.class || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {student.email}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-purple-100 text-purple-800">
                              FREE
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Monthly Fee Payments */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                <FaMoneyBillWave className="mr-2 text-blue-600" />
                Monthly Fee Payments ({monthlyReport.fees.length} records)
              </h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Paid</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subject</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Date</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {monthlyReport.fees.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="px-4 py-4 text-center text-gray-500">
                          No fees for selected month
                        </td>
                      </tr>
                    ) : (
                      monthlyReport.fees.map((fee) => (
                        <tr key={fee.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-sm">
                            <input
                              type="checkbox"
                              checked={fee.status === 'PAID'}
                              onChange={() => handleMonthlyPaymentToggle(fee.id)}
                              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                            />
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900">
                            {fee.student?.name || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {fee.subject?.name || 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-900 font-semibold">
                            ${fee.finalAmount?.toFixed(2) || '0.00'}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600">
                            {fee.paymentDate ? new Date(fee.paymentDate).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                              fee.status === 'PAID' 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {fee.status || 'PENDING'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FeeManagementPage;
