import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import AppLayout from './layouts/AppLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import DirectorDashboard from './pages/DirectorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Profile from './pages/Profile';
import GenericPage from './pages/GenericPage';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="skeleton h-8 w-32" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RoleDashboard() {
  const { user } = useAuth();
  if (user?.role === 'teacher') return <TeacherDashboard />;
  if (user?.role === 'director') return <DirectorDashboard />;
  if (user?.role === 'admin') return <AdminDashboard />;
  return <StudentDashboard />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/app"
          element={
            <Protected>
              <AppLayout />
            </Protected>
          }
        >
          <Route index element={<RoleDashboard />} />
          <Route path="notebooks" element={<GenericPage title="Мои тетради" />} />
          <Route path="homework" element={<GenericPage title="Домашние задания" />} />
          <Route path="grades" element={<GenericPage title="Оценки" />} />
          <Route path="schedule" element={<GenericPage title="Расписание" />} />
          <Route path="attendance" element={<GenericPage title="Посещаемость" />} />
          <Route path="notes" element={<GenericPage title="Заметки" />} />
          <Route path="materials" element={<GenericPage title="Материалы" />} />
          <Route path="messages" element={<GenericPage title="Сообщения" />} />
          <Route path="announcements" element={<GenericPage title="Объявления" />} />
          <Route path="notifications" element={<GenericPage title="Уведомления" />} />
          <Route path="teachers" element={<GenericPage title="Учителя" />} />
          <Route path="classes" element={<GenericPage title="Классы" />} />
          <Route path="schools" element={<GenericPage title="Школы" />} />
          <Route path="users" element={<GenericPage title="Пользователи" />} />
          <Route path="logs" element={<GenericPage title="Audit Logs" />} />
          <Route path="profile" element={<Profile />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
