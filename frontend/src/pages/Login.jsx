import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, User, KeyRound, MonitorSmartphone, ShieldCheck } from 'lucide-react';

export default function Login() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleLogin = async (e, isSSO = false) => {
        if (e) e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // SSO Simulasyonu (Domain Cihazı ise LDAP-101 admin ver)
            let payload = { username, password };
            
            if (isSSO) {
                payload = { username: "admin", password: "password123" }; 
            }

            const res = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await res.json();

            if (res.ok) {
                login(data.token, data.user);
                // Eğer rol USER ise direk asistan sayfasına, ADMIN ise dashboard'a
                if (data.user?.role === 'ADMIN' || data.user?.role === 'admin') {
                    navigate('/');
                } else {
                    navigate('/asistan');
                }
            } else {
                setError(data.error || 'Giriş Başarısız.');
            }
        } catch (err) {
            setError('Sunucu bağlantı hatası.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 relative overflow-hidden">
            {/* Background Effects */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/30 blur-[120px] rounded-full pointer-events-none"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] rounded-full pointer-events-none"></div>

            <div className="glass-panel p-10 rounded-[32px] border border-white/10 shadow-2xl w-full max-w-md relative z-10">
                <div className="text-center mb-10">
                    <div className="w-16 h-16 bg-blue-600/20 border border-blue-500/30 rounded-2xl mx-auto flex items-center justify-center mb-4">
                        <ShieldCheck size={32} className="text-blue-500" />
                    </div>
                    <h1 className="text-3xl font-black text-white font-outfit tracking-tight">Boğaziçi AI</h1>
                    <p className="text-slate-400 text-sm mt-2">Kurumsal Kimlik Doğrulama Servisi</p>
                </div>

                <form onSubmit={(e) => handleLogin(e, false)} className="space-y-5">
                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm font-bold text-center animate-shake">
                            {error}
                        </div>
                    )}
                    
                    <div className="space-y-4">
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <User size={18} className="text-slate-500" />
                            </div>
                            <input 
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="LDAP Kullanıcı Adı veya ID"
                                className="w-full bg-slate-900/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium"
                                required
                            />
                        </div>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                <Lock size={18} className="text-slate-500" />
                            </div>
                            <input 
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Parola"
                                className="w-full bg-slate-900/50 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium"
                                required
                            />
                        </div>
                    </div>

                    <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold transition-all disabled:opacity-50 active:scale-95 shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2"
                    >
                        <KeyRound size={18} />
                        {loading ? 'Doğrulanıyor...' : 'Giriş Yap'}
                    </button>
                </form>

                <div className="my-8 flex items-center opacity-50">
                    <div className="flex-1 h-px bg-white/20"></div>
                    <span className="px-4 text-xs font-bold text-white uppercase tracking-widest">VEYA</span>
                    <div className="flex-1 h-px bg-white/20"></div>
                </div>

                <button 
                    onClick={() => handleLogin(null, true)}
                    type="button"
                    className="w-full py-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 rounded-xl font-bold transition-all active:scale-95 flex items-center justify-center gap-3"
                >
                    <MonitorSmartphone size={18} className="text-slate-400"/>
                    Domain Cihazı ile Oturum Aç (SSO)
                </button>
                
                <p className="text-center text-slate-500 text-[10px] uppercase tracking-widest mt-8 font-bold">
                    Tüm Hakları Saklıdır © Boğaziçi Yönetim A.Ş.
                </p>
            </div>
        </div>
    );
}
