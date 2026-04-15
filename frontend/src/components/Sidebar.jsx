import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  HelpCircle, 
  FileText, 
  Settings, 
  Ticket, 
  LogOut, 
  Building2, 
  Database, 
  Code2, 
  Smartphone, 
  MessageSquare,
  Sparkles,
  BarChart3
} from 'lucide-react';

const Sidebar = () => {
    const menuItems = [
        { name: "Dashboard", path: "/", icon: LayoutDashboard },
        { name: "Raporlar & Analiz", path: "/reports", icon: BarChart3 },
        { name: "Akıllı Asistan", path: "/asistan", icon: MessageSquare },
        { name: "Kullanıcılar", path: "/users", icon: Users },
        { name: "Departmanlar & Şema", path: "/departments", icon: Building2 },
        { name: "SSS Bankası", path: "/faq", icon: HelpCircle },
        { name: "Dökümanlar", path: "/documents", icon: FileText },
        { name: "Entegrasyonlar", path: "/integrations", icon: Database }, 
        { name: "AI Kontrol", path: "/ai-control", icon: Settings },
        { name: "API Navigator", path: "/api-nav", icon: Code2 }, 
        { name: "WhatsApp", path: "/whatsapp", icon: Smartphone }, 
        { name: "Biletler", path: "/tickets", icon: Ticket },
    ];

    return (
        <aside className="w-64 h-screen glass-panel border-r border-white/5 flex flex-col">
            <div className="p-8 flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                    <span className="text-white font-bold text-xs">BT</span>
                </div>
                <h1 className="text-xl font-bold text-white font-outfit tracking-tight">Boğaziçi AI</h1>
            </div>

            <nav className="flex-1 px-4 py-4 space-y-1">
                {menuItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) => 
                            `flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                                isActive 
                                ? 'bg-blue-600/20 text-blue-400 border-l-4 border-blue-500' 
                                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                            }`
                        }
                    >
                        <item.icon size={18} />
                        <span>{item.name}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="p-4 border-t border-white/5">
                <button className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-500 hover:text-red-400 hover:bg-red-400/5 transition-all">
                    <LogOut size={18} />
                    <span>Çıkış Yap</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
