import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import FAQ from './pages/FAQ';
import Documents from './pages/Documents';
import AIControl from './pages/AIControl';
import Tickets from './pages/Tickets';
import Departments from './pages/Departments';
import Integrations from './pages/Integrations';
import APINavigator from './pages/APINavigator';
import Chat from './pages/Chat';
import WhatsApp from './pages/WhatsApp';
import Reports from './pages/Reports';

// Korumalı Rota Bileşeni
function ProtectedRoute({ children, allowedRoles }) {
    const { isAuthenticated, user } = useAuth();
    
    if (!isAuthenticated) return <Navigate to="/login" replace />;
    
    // Eğer role bazlı bir limit varsa ve bu dizede yoksa ana ekrana at
    if (allowedRoles && !allowedRoles.includes(user?.role?.toUpperCase())) {
        return <Navigate to="/asistan" replace />;
    }

    return (
        <div className="flex bg-[#0f172a] min-h-screen text-slate-200">
            <Sidebar />
            <main className="flex-1 overflow-y-auto max-h-screen">
                {children}
            </main>
        </div>
    );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Admin Sadece Ekranlar */}
          <Route path="/" element={<ProtectedRoute allowedRoles={['ADMIN']}><Dashboard /></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute allowedRoles={['ADMIN']}><Reports /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute allowedRoles={['ADMIN']}><Users /></ProtectedRoute>} />
          <Route path="/faq" element={<ProtectedRoute allowedRoles={['ADMIN']}><FAQ /></ProtectedRoute>} />
          <Route path="/documents" element={<ProtectedRoute allowedRoles={['ADMIN']}><Documents /></ProtectedRoute>} />
          <Route path="/ai-control" element={<ProtectedRoute allowedRoles={['ADMIN']}><AIControl /></ProtectedRoute>} />
          <Route path="/tickets" element={<ProtectedRoute allowedRoles={['ADMIN']}><Tickets /></ProtectedRoute>} />
          <Route path="/departments" element={<ProtectedRoute allowedRoles={['ADMIN']}><Departments /></ProtectedRoute>} />
          <Route path="/integrations" element={<ProtectedRoute allowedRoles={['ADMIN']}><Integrations /></ProtectedRoute>} />
          <Route path="/api-nav" element={<ProtectedRoute allowedRoles={['ADMIN']}><APINavigator /></ProtectedRoute>} />
          <Route path="/whatsapp" element={<ProtectedRoute allowedRoles={['ADMIN']}><WhatsApp /></ProtectedRoute>} />

          {/* Herkes Girebilir (User + Admin) */}
          <Route path="/asistan" element={<ProtectedRoute><Chat /></ProtectedRoute>} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
