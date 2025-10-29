import React, { useState } from 'react';
import {
  useGetSubjectsQuery,
  useGetTeachersQuery,
  useCreateSubjectMutation,
  useUpdateSubjectMutation,
  useDeleteSubjectMutation,
} from '../../api/apiSlice';

const SubjectsPage = () => {
  const [showModal, setShowModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    teacherId: '',
    price: '',
  });

  const { data: subjects, isLoading, error } = useGetSubjectsQuery();
  const { data: teachers } = useGetTeachersQuery();
  const [createSubject] = useCreateSubjectMutation();
  const [updateSubject] = useUpdateSubjectMutation();
  const [deleteSubject] = useDeleteSubjectMutation();

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Frontend validation
    if (!formData.name || !formData.name.trim()) {
      alert('Subject Name is required');
      return;
    }
    
    if (!formData.code || !formData.code.trim()) {
      alert('Subject Code is required');
      return;
    }
    
    try {
      // Prepare form data - convert empty strings to null/undefined and parse numbers
      const submitData = {
        name: formData.name.trim(),
        code: formData.code.trim(),
        description: formData.description?.trim() || null,
        teacherId: formData.teacherId ? parseInt(formData.teacherId) : null,
        price: formData.price ? parseFloat(formData.price) : 0.0,
      };

      if (editingSubject) {
        await updateSubject({ id: editingSubject.id, ...submitData }).unwrap();
      } else {
        await createSubject(submitData).unwrap();
      }
      setShowModal(false);
      setEditingSubject(null);
      setFormData({
        name: '',
        code: '',
        description: '',
        teacherId: '',
        price: '',
      });
    } catch (err) {
      console.error('Failed to save subject:', err);
      console.error('Error status:', err.status);
      console.error('Error data:', err.data);
      
      // RTK Query error structure: err.data contains the backend response
      let errorMsg = 'Failed to save subject.';
      
      if (err.data) {
        // Backend ErrorResponse structure
        if (err.data.validationErrors) {
          // Multiple validation errors
          const errors = Object.entries(err.data.validationErrors)
            .map(([field, msg]) => `${field}: ${msg}`)
            .join('\n');
          errorMsg = `Validation errors:\n${errors}`;
        } else if (err.data.message) {
          errorMsg = err.data.message;
        } else if (typeof err.data === 'string') {
          errorMsg = err.data;
        }
      } else if (err.status === 'FETCH_ERROR') {
        errorMsg = 'Cannot connect to backend. Please ensure the server is running on http://localhost:8081';
      } else if (err.status === 400) {
        errorMsg = 'Bad Request: Invalid data provided. Please check all fields.';
      } else if (err.status === 500) {
        errorMsg = 'Server Error: Please try again later.';
      } else if (err.message) {
        errorMsg = err.message;
      }
      
      alert(`Error: ${errorMsg}\n\nStatus: ${err.status || 'Unknown'}\n\nCheck browser console (F12) for more details.`);
    }
  };

  const handleEdit = (subject) => {
    setEditingSubject(subject);
    setFormData({
      name: subject.name,
      code: subject.code,
      description: subject.description,
      teacherId: subject.teacher?.id || '',
      price: subject.price || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this subject?')) {
      try {
        await deleteSubject(id).unwrap();
      } catch (err) {
        console.error('Failed to delete subject:', err);
      }
    }
  };

  const openModal = () => {
    setEditingSubject(null);
    setFormData({
      name: '',
      code: '',
      description: '',
      teacherId: '',
      price: '',
    });
    setShowModal(true);
  };

  if (isLoading) return <div className="p-6">Loading...</div>;
  if (error) {
    console.error('Error loading subjects:', error);
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <h3 className="text-red-800 font-semibold mb-2">Error loading subjects</h3>
          <p className="text-red-600 text-sm">
            {error.status === 'FETCH_ERROR' 
              ? 'Cannot connect to backend. Please ensure the server is running on http://localhost:8081'
              : error.data?.message || error.message || 'Unknown error occurred'}
          </p>
          <p className="text-red-500 text-xs mt-2">Status: {error.status || 'Unknown'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Subjects</h1>
        <button
          onClick={openModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md"
        >
          Add Subject
        </button>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {subjects?.map((subject) => (
            <li key={subject.id}>
              <div className="px-4 py-4 flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-10 w-10">
                    <div className="h-10 w-10 rounded-full bg-yellow-500 flex items-center justify-center">
                      <span className="text-white font-medium">📚</span>
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-900">
                      {subject.name}
                    </div>
                    <div className="text-sm text-gray-500">{subject.description}</div>
                    <div className="text-sm text-gray-500">
                      Teacher: {subject.teacher?.name} • 
                      Code: {subject.code}
                    </div>
                    {subject.price !== undefined && (
                      <div className="text-sm font-semibold text-green-600 mt-1">
                        Price: ${subject.price}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(subject)}
                    className="text-indigo-600 hover:text-indigo-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(subject.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                {editingSubject ? 'Edit Subject' : 'Add New Subject'}
              </h3>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Subject Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Subject Code
                  </label>
                  <input
                    type="text"
                    name="code"
                    value={formData.code}
                    onChange={handleInputChange}
                    required
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    rows={3}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Teacher
                  </label>
                  <select
                    name="teacherId"
                    value={formData.teacherId}
                    onChange={handleInputChange}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                  >
                    <option value="">Select a teacher (optional)</option>
                    {teachers?.map((teacher) => (
                      <option key={teacher.id} value={teacher.id}>
                        {teacher.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Price ($)
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                  />
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                  >
                    {editingSubject ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubjectsPage;


