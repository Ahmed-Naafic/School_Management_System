# School Management System - React Frontend

A complete React frontend for the School Management System built with modern technologies and best practices.

## 🚀 Features

- **Authentication**: JWT-based login/signup with role-based access control
- **Role-based Dashboard**: Different views for Admin, Teacher, and Student roles
- **CRUD Operations**: Full Create, Read, Update, Delete functionality for:
  - Students Management
  - Teachers Management
  - Subjects Management
  - Exams Management
  - Attendance Management
- **Responsive Design**: Clean, modern UI built with Tailwind CSS
- **State Management**: Redux Toolkit with RTK Query for efficient API calls
- **Protected Routes**: Secure navigation with role-based access control

## 🛠️ Tech Stack

- **React 19** - Modern React with hooks
- **React Router v6** - Client-side routing
- **Redux Toolkit** - State management
- **RTK Query** - Data fetching and caching
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client for API calls

## 📁 Project Structure

```
src/
├── api/
│   └── apiSlice.js          # RTK Query API slice with all endpoints
├── components/
│   ├── Navbar.jsx           # Top navigation bar
│   ├── Sidebar.jsx          # Side navigation menu
│   └── ProtectedRoute.jsx   # Route protection component
├── features/
│   ├── auth/
│   │   ├── authSlice.js     # Authentication Redux slice
│   │   ├── LoginPage.jsx    # Login form
│   │   └── SignupPage.jsx   # Registration form
│   ├── students/
│   │   └── StudentsPage.jsx  # Student management CRUD
│   ├── teachers/
│   │   └── TeachersPage.jsx  # Teacher management CRUD
│   ├── subjects/
│   │   └── SubjectsPage.jsx  # Subject management CRUD
│   ├── exams/
│   │   └── ExamsPage.jsx    # Exam management CRUD
│   └── attendance/
│       └── AttendancePage.jsx # Attendance management CRUD
├── pages/
│   ├── Dashboard.jsx        # Role-based dashboard
│   └── NotFound.jsx         # 404 error page
├── store/
│   └── store.js            # Redux store configuration
├── App.jsx                 # Main app component with routing
├── main.jsx               # App entry point
└── index.css              # Global styles with Tailwind
```

## 🔐 Authentication & Authorization

### User Roles
- **ADMIN**: Full access to all features
- **TEACHER**: Access to students, subjects, exams, and attendance
- **STUDENT**: Access to personal exams and attendance records

### Protected Routes
- All routes except `/login` and `/signup` are protected
- Role-based access control for specific features
- Automatic token attachment to API requests
- Secure logout functionality

## 🎨 UI Components

### Design System
- **Color Scheme**: Indigo primary, gray neutrals
- **Typography**: Inter font family
- **Components**: Reusable button styles, form inputs, cards
- **Responsive**: Mobile-first design approach

### Key UI Features
- Clean, modern interface
- Intuitive navigation
- Modal forms for CRUD operations
- Loading states and error handling
- Status indicators and badges

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Backend API running on `http://localhost:8080`

### Installation

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Start development server**:
   ```bash
   npm run dev
   ```

3. **Build for production**:
   ```bash
   npm run build
   ```

### Environment Setup

Make sure your Spring Boot backend is running on `http://localhost:8080` with the following endpoints available:

- `POST /api/auth/login` - User login
- `POST /api/auth/signup` - User registration
- `GET /api/students` - Get all students
- `POST /api/students` - Create student
- `PUT /api/students/{id}` - Update student
- `DELETE /api/students/{id}` - Delete student
- Similar endpoints for teachers, subjects, exams, and attendance

## 📱 Usage

### Authentication Flow
1. Visit the application
2. Register a new account or login with existing credentials
3. Choose your role (Admin, Teacher, or Student)
4. Access role-specific features

### Admin Features
- Manage all students, teachers, subjects, exams, and attendance
- View comprehensive dashboard with statistics
- Full CRUD operations on all entities

### Teacher Features
- View and manage assigned students
- Create and manage subjects
- Record exam results
- Mark attendance

### Student Features
- View personal exam results
- Check attendance records
- Access subject information

## 🔧 API Integration

The frontend uses RTK Query for efficient API communication:

- **Automatic caching** of API responses
- **Optimistic updates** for better UX
- **Error handling** with user-friendly messages
- **Loading states** for all async operations
- **Token management** with automatic header injection

## 🎯 Key Features Implementation

### State Management
- Redux Toolkit for predictable state updates
- RTK Query for server state management
- Local storage for authentication persistence

### Routing
- React Router v6 with protected routes
- Role-based navigation
- Programmatic navigation for auth flows

### Forms
- Controlled components with validation
- Modal-based forms for CRUD operations
- Real-time form validation

### Error Handling
- Global error boundaries
- API error handling with user feedback
- Form validation with error messages

## 🚀 Deployment

The application can be deployed to any static hosting service:

1. **Build the application**:
   ```bash
   npm run build
   ```

2. **Deploy the `dist` folder** to your hosting service

3. **Configure environment variables** if needed

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests and linting
5. Submit a pull request

## 📄 License

This project is part of the School Management System and follows the same licensing terms.

---

**Note**: This frontend is designed to work with the Spring Boot backend. Make sure the backend is running and properly configured before using the frontend application.