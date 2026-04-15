import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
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

function App() {
  return (
    <Router>
      <div className="flex bg-[#0f172a] min-h-screen text-slate-200">
        <Sidebar />
        <main className="flex-1 overflow-y-auto max-h-screen">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/asistan" element={<Chat />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/users" element={<Users />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/ai-control" element={<AIControl />} />
            <Route path="/tickets" element={<Tickets />} />
            <Route path="/departments" element={<Departments />} />
            <Route path="/integrations" element={<Integrations />} />
            <Route path="/api-nav" element={<APINavigator />} />
            <Route path="/whatsapp" element={<WhatsApp />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
