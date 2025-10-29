import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

const baseQuery = fetchBaseQuery({
  baseUrl: 'http://localhost:8081/api', // Updated to match backend port
  prepareHeaders: (headers) => {
    const token = localStorage.getItem('token');
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);
  
  if (result.error) {
    // Log error for debugging
    console.error('API Error:', result.error);
    
    // Handle 401 errors (unauthorized)
    if (result.error.status === 401) {
      // Token expired or invalid, clear auth data
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    
    // Handle network errors (backend not running)
    if (result.error.status === 'FETCH_ERROR') {
      console.error('Backend connection failed. Is the server running on http://localhost:8081?');
    }
  }
  
  return result;
};

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Student', 'Teacher', 'Subject', 'Exam', 'Attendance', 'Fee'],
  endpoints: (builder) => ({
    // Auth endpoints
    login: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
    }),
    signupAdmin: builder.mutation({
      query: (userData) => ({
        url: '/auth/signup/admin',
        method: 'POST',
        body: userData,
      }),
    }),
    signupTeacher: builder.mutation({
      query: (userData) => ({
        url: '/auth/signup/teacher',
        method: 'POST',
        body: userData,
      }),
    }),
    signupStudent: builder.mutation({
      query: (userData) => ({
        url: '/auth/signup/student',
        method: 'POST',
        body: userData,
      }),
    }),

    // Student endpoints
    getStudents: builder.query({
      query: () => '/students',
      providesTags: ['Student'],
    }),
    getStudent: builder.query({
      query: (id) => `/students/${id}`,
      providesTags: (result, error, id) => [{ type: 'Student', id }],
    }),
    createStudent: builder.mutation({
      query: (student) => ({
        url: '/students',
        method: 'POST',
        body: student,
      }),
      invalidatesTags: ['Student'],
    }),
    updateStudent: builder.mutation({
      query: ({ id, ...student }) => ({
        url: `/students/${id}`,
        method: 'PUT',
        body: student,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Student', id }],
    }),
    deleteStudent: builder.mutation({
      query: (id) => ({
        url: `/students/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Student'],
    }),

    // Teacher endpoints
    getTeachers: builder.query({
      query: () => '/teachers',
      providesTags: ['Teacher'],
    }),
    getTeacher: builder.query({
      query: (id) => `/teachers/${id}`,
      providesTags: (result, error, id) => [{ type: 'Teacher', id }],
    }),
    createTeacher: builder.mutation({
      query: (teacher) => ({
        url: '/teachers',
        method: 'POST',
        body: teacher,
      }),
      invalidatesTags: ['Teacher'],
    }),
    updateTeacher: builder.mutation({
      query: ({ id, ...teacher }) => ({
        url: `/teachers/${id}`,
        method: 'PUT',
        body: teacher,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Teacher', id }],
    }),
    deleteTeacher: builder.mutation({
      query: (id) => ({
        url: `/teachers/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Teacher'],
    }),

    // Subject endpoints
    getSubjects: builder.query({
      query: () => '/subjects',
      providesTags: ['Subject'],
    }),
    getSubject: builder.query({
      query: (id) => `/subjects/${id}`,
      providesTags: (result, error, id) => [{ type: 'Subject', id }],
    }),
    createSubject: builder.mutation({
      query: (subject) => ({
        url: '/subjects',
        method: 'POST',
        body: subject,
      }),
      invalidatesTags: ['Subject'],
    }),
    updateSubject: builder.mutation({
      query: ({ id, ...subject }) => ({
        url: `/subjects/${id}`,
        method: 'PUT',
        body: subject,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Subject', id }],
    }),
    deleteSubject: builder.mutation({
      query: (id) => ({
        url: `/subjects/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Subject'],
    }),

    // Exam endpoints
    getExams: builder.query({
      query: () => '/exams',
      providesTags: ['Exam'],
    }),
    getExam: builder.query({
      query: (id) => `/exams/${id}`,
      providesTags: (result, error, id) => [{ type: 'Exam', id }],
    }),
    createExam: builder.mutation({
      query: (exam) => ({
        url: '/exams',
        method: 'POST',
        body: exam,
      }),
      invalidatesTags: ['Exam'],
    }),
    updateExam: builder.mutation({
      query: ({ id, ...exam }) => ({
        url: `/exams/${id}`,
        method: 'PUT',
        body: exam,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Exam', id }],
    }),
    deleteExam: builder.mutation({
      query: (id) => ({
        url: `/exams/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Exam'],
    }),

    // Attendance endpoints
    getAttendance: builder.query({
      query: () => '/attendance',
      providesTags: ['Attendance'],
    }),
    getAttendanceByStudent: builder.query({
      query: (studentId) => `/attendance/student/${studentId}`,
      providesTags: (result, error, studentId) => [{ type: 'Attendance', studentId }],
    }),
    createAttendance: builder.mutation({
      query: (attendance) => ({
        url: '/attendance',
        method: 'POST',
        body: attendance,
      }),
      invalidatesTags: ['Attendance'],
    }),
    updateAttendance: builder.mutation({
      query: ({ id, ...attendance }) => ({
        url: `/attendance/${id}`,
        method: 'PUT',
        body: attendance,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Attendance', id }],
    }),
    deleteAttendance: builder.mutation({
      query: (id) => ({
        url: `/attendance/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Attendance'],
    }),

    // Fee endpoints
    createFee: builder.mutation({
      query: (fee) => ({
        url: '/fees',
        method: 'POST',
        body: fee,
      }),
      invalidatesTags: ['Fee'],
    }),
    getFees: builder.query({
      query: () => '/fees',
      providesTags: ['Fee'],
    }),
    getFee: builder.query({
      query: (id) => `/fees/${id}`,
      providesTags: (result, error, id) => [{ type: 'Fee', id }],
    }),
    updateFee: builder.mutation({
      query: ({ id, ...fee }) => ({
        url: `/fees/${id}`,
        method: 'PUT',
        body: fee,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Fee', id }, 'Fee'],
    }),
    updateFeeStatus: builder.mutation({
      query: ({ id, ...fee }) => ({
        url: `/fees/${id}/status`,
        method: 'PATCH',
        body: fee,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Fee', id }, 'Fee'],
    }),
    deleteFee: builder.mutation({
      query: (id) => ({
        url: `/fees/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Fee'],
    }),
  }),
});

export const {
  useLoginMutation,
  useSignupAdminMutation,
  useSignupTeacherMutation,
  useSignupStudentMutation,
  useGetStudentsQuery,
  useGetStudentQuery,
  useCreateStudentMutation,
  useUpdateStudentMutation,
  useDeleteStudentMutation,
  useGetTeachersQuery,
  useGetTeacherQuery,
  useCreateTeacherMutation,
  useUpdateTeacherMutation,
  useDeleteTeacherMutation,
  useGetSubjectsQuery,
  useGetSubjectQuery,
  useCreateSubjectMutation,
  useUpdateSubjectMutation,
  useDeleteSubjectMutation,
  useGetExamsQuery,
  useGetExamQuery,
  useCreateExamMutation,
  useUpdateExamMutation,
  useDeleteExamMutation,
  useGetAttendanceQuery,
  useGetAttendanceByStudentQuery,
  useCreateAttendanceMutation,
  useUpdateAttendanceMutation,
  useDeleteAttendanceMutation,
  useCreateFeeMutation,
  useGetFeesQuery,
  useGetFeeQuery,
  useUpdateFeeMutation,
  useUpdateFeeStatusMutation,
  useDeleteFeeMutation,
} = apiSlice;
