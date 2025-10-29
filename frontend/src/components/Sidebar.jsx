import React from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation } from 'react-router-dom';

const Sidebar = () => {
  const { user } = useSelector((state) => state.auth);
  const location = useLocation();

  const isActive = (path) => {
    return location.pathname === path;
  };

  const getNavItems = () => {
    const baseItems = [
      { path: '/dashboard', label: 'Dashboard', icon: '🏠' },
    ];

    // TEMPORARILY: Use mock user if not authenticated - REMOVE FOR PRODUCTION
    const userRole = user?.role || 'ADMIN';

    if (userRole === 'ADMIN') {
      return [
        ...baseItems,
        { path: '/students', label: 'Students', icon: '👨‍🎓' },
        { path: '/teachers', label: 'Teachers', icon: '👨‍🏫' },
        { path: '/subjects', label: 'Subjects', icon: '📚' },
        { path: '/exams', label: 'Exams', icon: '📝' },
        { path: '/attendance', label: 'Attendance', icon: '📅' },
        { path: '/fees', label: 'Fees', icon: '💰' },
        { path: '/student-details', label: 'Student Details', icon: '🔍' },
      ];
    } else if (userRole === 'TEACHER') {
      return [
        ...baseItems,
        { path: '/students', label: 'Students', icon: '👨‍🎓' },
        { path: '/subjects', label: 'Subjects', icon: '📚' },
        { path: '/exams', label: 'Exams', icon: '📝' },
        { path: '/attendance', label: 'Attendance', icon: '📅' },
      ];
    } else if (userRole === 'STUDENT') {
      return [
        ...baseItems,
        { path: '/exams', label: 'My Exams', icon: '📝' },
        { path: '/attendance', label: 'My Attendance', icon: '📅' },
      ];
    }

    return baseItems;
  };

  const navItems = getNavItems();

  return (
    <div className="bg-gradient-to-b from-blue-900 via-green-500 to-blue-900 text-white w-64 min-h-screen">
      <div className="p-4">
        <h2 className="text-lg font-semibold">Navigation</h2>
      </div>
      <nav className="mt-10">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center px-10 py-2 text-sm font-medium transition-colors duration-200 ${
              isActive(item.path)
                ? 'bg-indigo-600 text-white'
                : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <span className="mr-3 size-10">{item.icon}</span>
           <span className='text-xl'>{item.label}</span> 
          </Link>
        ))}
      </nav>
    </div>
  );
};

export default Sidebar;


