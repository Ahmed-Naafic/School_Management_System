import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store/store';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './features/auth/LoginPage';
import SignupPage from './features/auth/SignupPage';
import Dashboard from './pages/Dashboard';
import StudentsPage from './features/students/StudentsPage';
import TeachersPage from './features/teachers/TeachersPage';
import SubjectsPage from './features/subjects/SubjectsPage';
import ExamsPage from './features/exams/ExamsPage';
import AttendancePage from './features/attendance/AttendancePage';
import FeeManagementPage from './features/fees/FeeManagementPage';
import StudentDetailsPage from './pages/StudentDetailsPage';
import NotFound from './pages/NotFound';

function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <Router>
          <div className="min-h-screen bg-gradient-to-b from-blue-700 via-green-400 to-blue-700">
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            
            {/* Protected routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <Dashboard />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/students"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <StudentsPage />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/teachers"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <TeachersPage />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/subjects"
              element={
                <ProtectedRoute>
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <SubjectsPage />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/exams"
              element={
                <ProtectedRoute>
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <ExamsPage />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/attendance"
              element={
                <ProtectedRoute>
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <AttendancePage />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/fees"
              element={
                <ProtectedRoute requiredRole="ADMIN">
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <FeeManagementPage />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/student-details"
              element={
                <ProtectedRoute>
                  <div className="flex">
                    <Sidebar />
                    <div className="flex-1">
                      <Navbar />
                      <StudentDetailsPage />
                    </div>
                  </div>
                </ProtectedRoute>
              }
            />
            
            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            
            {/* 404 route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          </div>
        </Router>
      </Provider>
    </ErrorBoundary>
  );
}

export default App;
