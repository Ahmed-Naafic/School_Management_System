import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { logout } from '../features/auth/authSlice';

const Navbar = () => {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  // TEMPORARILY BYPASS AUTHENTICATION CHECK - REMOVE FOR PRODUCTION
  // if (!isAuthenticated) {
  //   return null;
  // }

  // Temporary mock user for testing
  const displayUser = user || { email: 'admin@test.com', role: 'ADMIN' };

  return (
    <nav className="bg-gradient-to-b from-blue-900 to-blue-700 shadow-white">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link to="/dashboard" className="flex-shrink-0 flex items-center">
              <span className="text-xl font-bold text-white">
                School Management
              </span>
            </Link>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-white">
              Welcome, {displayUser?.email}
            </span>
            <span className="px-2 py-1 text-xs font-semibold text-indigo-600 bg-indigo-100 rounded-full">
              {displayUser?.role|| 'admin'}
            </span>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-md text-sm font-medium"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;


