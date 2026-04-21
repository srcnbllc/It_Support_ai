import React, { useState, useEffect } from "react";
import { Users, UserPlus, Search, Edit3, Trash2, Mail, Shield, Building2, Check, X, Filter, Power, PowerOff } from "lucide-react";

const API = '/admin';

export default function UserManagement() {
  const [users, setUsers] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", role: "USER", department: "", isLdap: true });
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setNewUser] = useState({ userId: "", name: "", department: "", role: "USER", isLdap: true, password: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API}/users`);
      if (res.ok) setUsers(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (id, user) => {
    setEditingId(id);
    setEditForm({ ...user });
  };

  const handleSave = async (id) => {
    // We treat POST /users as an upsert in the backenduserService
    try {
      const res = await fetch(`${API}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: id, ...editForm })
      });
      if (res.ok) {
        setEditingId(null);
        fetchUsers();
      }
    } catch (e) { console.error(e); }
  };

  const handleAddUser = async () => {
    if (!newUser.userId || !newUser.name) return;
    setSaving(true);
    try {
      const res = await fetch(`${API}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser)
      });
      if (res.ok) {
        setShowAddModal(false);
        setNewUser({ userId: "", name: "", department: "", role: "USER", isLdap: true, password: "" });
        fetchUsers();
      }
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const action = currentStatus === false ? "Aktifleştirmek" : "Askıya Almak (Pasif)";
    if (!window.confirm(`Bu kullanıcının hesabını ${action} istediğinize emin misiniz?`)) return;
    try {
      const res = await fetch(`${API}/users/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: currentStatus === false ? true : false })
      });
      if (res.ok) fetchUsers();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`"${users[id]?.name}" kullanıcısını tamamen silmek istediğinize emin misiniz? (Tavsiye edilmez, Pasife alabilirsiniz)`)) return;
    try {
      const res = await fetch(`${API}/users/${id}`, { method: "DELETE" });
      if (res.ok) fetchUsers();
    } catch (e) { console.error(e); }
  };

  const userList = Object.entries(users).filter(([id, u]) => 
    u.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8 animate-fade">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-100 font-outfit">Kullanıcı Yönetimi</h1>
          <p className="text-slate-400 text-sm mt-1">Personel yetkileri, departman atamaları ve erişim kontrolü.</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg shadow-blue-500/20 transition-all">
            <UserPlus size={18} />
            YENİ PERSONEL EKLE
        </button>
      </div>

      {/* Control Bar */}
      <div className="flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[300px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
          <input 
            type="text" 
            placeholder="İsim veya Sicil No ile ara..." 
            className="w-full bg-slate-900 border border-slate-700 rounded-2xl py-3 pl-12 pr-4 text-sm text-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button className="p-3 bg-slate-800 text-slate-400 rounded-xl border border-slate-700 hover:text-white transition-all">
            <Filter size={18} />
        </button>
      </div>

      {/* User Table */}
      <div className="glass-panel rounded-[32px] border border-slate-700/50 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-800/50 text-slate-500 text-[10px] uppercase tracking-widest font-bold border-b border-slate-700/50">
            <tr>
              <th className="px-8 py-5">Personel / Sicil</th>
              <th className="px-8 py-5">Departman</th>
              <th className="px-8 py-5">Yetki Seviyesi</th>
              <th className="px-8 py-5 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/30">
            {loading ? (
                <tr><td colSpan={4} className="px-8 py-20 text-center text-slate-600 animate-pulse">Kullanıcı verileri yükleniyor...</td></tr>
            ) : userList.length === 0 ? (
                <tr><td colSpan={4} className="px-8 py-20 text-center text-slate-600">Arama kriterlerine uygun personel bulunamadı.</td></tr>
            ) : userList.map(([id, user]) => (
              <tr key={id} className="hover:bg-slate-800/20 transition-all group">
                <td className="px-8 py-5">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 border border-slate-700 group-hover:border-blue-500/50 transition-all">
                        <Users size={18} />
                    </div>
                    <div>
                        {editingId === id ? (
                            <input className="bg-slate-900 border border-slate-700 rounded p-1 text-sm text-white" value={editForm.name} onChange={e => setEditForm({...editForm, name: e.target.value})} />
                        ) : (
                            <h4 className="text-slate-100 font-bold">{user.name}</h4>
                        )}
                        <p className="font-mono text-[10px] text-slate-500">{id}</p>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-5">
                    <div className="flex items-center gap-2 text-slate-400">
                        <Building2 size={14} className="text-blue-500/50" />
                        {editingId === id ? (
                            <input className="bg-slate-900 border border-slate-700 rounded p-1 text-sm text-white w-32" value={editForm.department} onChange={e => setEditForm({...editForm, department: e.target.value})} />
                        ) : (
                            <span className="text-sm">{user.department}</span>
                        )}
                    </div>
                </td>
                <td className="px-8 py-5">
                    {editingId === id ? (
                        <select className="bg-slate-900 border border-slate-700 rounded p-1 text-sm text-white" value={editForm.role} onChange={e => setEditForm({...editForm, role: e.target.value})}>
                            <option value="ADMIN">ADMIN</option>
                            <option value="USER">USER</option>
                        </select>
                    ) : (
                        <div className="flex flex-col gap-2 items-start">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${user.role === 'ADMIN' ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20' : 'bg-slate-700/50 text-slate-400'}`}>
                                <Shield size={10} />
                                {user.role}
                            </span>
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${user.isActive !== false ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                                {user.isActive !== false ? 'AKTİF HESAP' : 'ASKIYA ALINDI (PASİF)'}
                            </span>
                        </div>
                    )}
                </td>
                <td className="px-8 py-5 text-right">
                  <div className="flex justify-end gap-2">
                    {editingId === id ? (
                        <>
                            <button onClick={() => handleSave(id)} title="Kaydet" className="p-2 text-green-400 hover:bg-green-400/10 rounded-xl transition-all"><Check size={18} /></button>
                            <button onClick={() => setEditingId(null)} title="İptal" className="p-2 text-slate-500 hover:bg-slate-500/10 rounded-xl transition-all"><X size={18} /></button>
                        </>
                    ) : (
                        <>
                            <button onClick={() => handleToggleStatus(id, user.isActive)} className={`p-2 rounded-xl transition-all ${user.isActive !== false ? 'text-amber-500 hover:bg-amber-500/10' : 'text-emerald-500 hover:bg-emerald-500/10'}`} title={user.isActive !== false ? "Hesabı Pasife Al (Suspend)" : "Hesabı Aktifleştir"}>
                                {user.isActive !== false ? <PowerOff size={18} /> : <Power size={18} />}
                            </button>
                            <button onClick={() => handleEdit(id, user)} className="p-2 text-slate-500 hover:text-blue-400 hover:bg-blue-400/5 rounded-xl transition-all" title="Düzenle">
                                <Edit3 size={18} />
                            </button>
                            <button onClick={() => handleDelete(id)} className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/5 rounded-xl transition-all" title="Kalıcı Sil">
                                <Trash2 size={18} />
                            </button>
                        </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-xl">
          <div className="glass-panel w-full max-w-lg p-10 rounded-[40px] border border-white/10 shadow-2xl space-y-8 animate-fade text-white">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-blue-600/20 text-blue-400 rounded-2xl flex items-center justify-center">
                  <UserPlus size={28} />
                </div>
                <div>
                  <h3 className="text-2xl font-black font-outfit">Yeni Personel Ekle</h3>
                  <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mt-1">Kullanıcı Kaydı</p>
                </div>
              </div>
              <button onClick={() => setShowAddModal(false)} className="text-slate-500 hover:text-white transition-colors"><X size={28} /></button>
            </div>

            <div className="space-y-5">
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Sicil No / Kullanıcı ID *</label>
                <input className="w-full bg-[#0f172a] border border-white/10 rounded-2xl p-4 text-white font-bold focus:border-blue-500 outline-none"
                  value={newUser.userId} onChange={e => setNewUser({...newUser, userId: e.target.value})} placeholder="ör: LDAP-205 veya 0505..." />
              </div>
              <div>
                <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Ad Soyad *</label>
                <input className="w-full bg-[#0f172a] border border-white/10 rounded-2xl p-4 text-white font-bold focus:border-blue-500 outline-none"
                  value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} placeholder="Adı Soyadı" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Departman</label>
                  <input className="w-full bg-[#0f172a] border border-white/10 rounded-2xl p-4 text-white font-bold focus:border-blue-500 outline-none"
                    value={newUser.department} onChange={e => setNewUser({...newUser, department: e.target.value})} placeholder="BT Müdürlüğü" />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Kurumsal Yetki Rolü</label>
                  <select className="w-full bg-[#0f172a] border border-white/10 rounded-2xl p-4 text-white font-bold outline-none"
                    value={newUser.role} onChange={e => setNewUser({...newUser, role: e.target.value})}>
                    <option value="USER">USER (Sadece Chat)</option>
                    <option value="ADMIN">ADMIN (Web Panel Dahil)</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                  <label className="flex items-center gap-3 cursor-pointer">
                      <input type="checkbox" checked={newUser.isLdap} onChange={e => setNewUser({...newUser, isLdap: e.target.checked})} className="w-5 h-5 rounded border-white/20 bg-slate-900 text-blue-500 focus:ring-blue-500 focus:ring-offset-slate-900" />
                      <span className="text-sm font-bold text-white">LDAP Kullanıcısı (Active Directory SSO)</span>
                  </label>
              </div>

              {!newUser.isLdap && (
                  <div className="animate-fade">
                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest block mb-2">Giriş Parolası (LDAP Dışı) *</label>
                      <input type="text" className="w-full bg-[#0f172a] border border-red-500/30 rounded-2xl p-4 text-white font-bold focus:border-red-500 outline-none"
                        value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} placeholder="Geçici Parola Belirleyin" />
                  </div>
              )}
            </div>

            <div className="flex gap-4">
              <button disabled={saving || !newUser.userId || !newUser.name} onClick={handleAddUser}
                className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-black py-4 rounded-2xl transition-all shadow-xl shadow-blue-500/30">
                {saving ? 'Kaydediliyor...' : 'PERSONEL EKLE'}
              </button>
              <button onClick={() => setShowAddModal(false)} className="px-10 py-4 bg-slate-800 text-slate-400 font-black rounded-2xl hover:bg-slate-700 transition-all">
                İPTAL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
