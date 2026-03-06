
import React, { useState } from 'react';
import { 
  Plus, 
  Settings, 
  ShieldAlert, 
  CheckCircle2, 
  Power,
  Layers,
  Database,
  Palette,
  Layout as LayoutIcon,
  Image as ImageIcon,
  Save,
  Trash2,
  ExternalLink,
  X,
  Edit2,
  Users,
  UserPlus,
  ShieldCheck,
  Mail,
  UserCog,
  Monitor,
  LogOut
} from 'lucide-react';
import { ReportType, TenantConfig, Report, User, UserRole } from '../types';
import { useApp } from '../App';

export const Admin: React.FC = () => {
  const { config, setConfig, reports, setReports, users, setUsers, currentUser, isSyncing, firebaseUser } = useApp();
  const [activeTab, setActiveTab] = useState<'reports' | 'users' | 'whitelabel' | 'capacity' | 'firebase'>('reports');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [capacityActive, setCapacityActive] = useState(true);
  const [editingReport, setEditingReport] = useState<Partial<Report> | null>(null);
  const [editingUser, setEditingUser] = useState<Partial<User> | null>(null);
  const [newUser, setNewUser] = useState<Partial<User>>({
    name: '',
    email: '',
    role: UserRole.VIEWER,
    avatarUrl: ''
  });

  // Password Protection
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState(false);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = config.adminPassword || '112233';
    if (password === correctPassword) {
      setIsAuthenticated(true);
      setPasswordError(false);
    } else {
      setPasswordError(true);
      setPassword('');
    }
  };

  // Estados locais para o form de White Label
  const [formConfig, setFormConfig] = useState<TenantConfig>(config);

  React.useEffect(() => {
    setFormConfig(config);
  }, [config]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto mt-20 p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl animate-in zoom-in-95 duration-300">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-16 h-16 bg-sky-100 dark:bg-sky-900/30 rounded-2xl flex items-center justify-center mb-4">
            <ShieldAlert className="w-8 h-8 text-sky-600" />
          </div>
          <h2 className="text-2xl font-bold dark:text-white">Área Restrita</h2>
          <p className="text-slate-500 text-sm mt-2">Insira a senha de administrador para acessar as configurações.</p>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha de acesso"
              className={`w-full px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-2 outline-none transition-all dark:text-white ${
                passwordError ? 'border-rose-500 focus:ring-rose-500' : 'border-transparent focus:border-sky-500'
              }`}
              autoFocus
            />
            {passwordError && (
              <p className="text-rose-500 text-xs font-bold mt-2 ml-1">Senha incorreta. Tente novamente.</p>
            )}
          </div>
          <button 
            type="submit"
            className="w-full py-3 bg-sky-600 text-white font-bold rounded-xl shadow-lg hover:bg-sky-500 transition-all active:scale-95"
            style={{ backgroundColor: config.primaryColor }}
          >
            Acessar Painel
          </button>
        </form>
      </div>
    );
  }

  const handleSaveWhiteLabel = async () => {
    const success = await setConfig(formConfig);
    if (success) {
      alert('Configurações de marca salvas com sucesso!');
    } else {
      alert('Erro ao salvar. Verifique se você está logado com o Google e se o domínio está autorizado.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (limit to 1MB for base64 safety in Firestore)
      if (file.size > 1024 * 1024) {
        alert('A imagem é muito grande. Por favor, escolha uma imagem menor que 1MB.');
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Max dimensions for thumbnails
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 600;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Compress as JPEG
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
          callback(compressedBase64);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveReport = async (id: string) => {
    if(confirm('Tem certeza que deseja remover este relatório?')) {
      const success = await setReports(reports.filter(r => r.id !== id));
      if (!success) alert('Erro ao remover relatório. Verifique seu login.');
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const userToSave = editingUser || newUser;
    
    if (!userToSave.name || !userToSave.email) {
      alert('Nome e E-mail são obrigatórios.');
      return;
    }

    // Use a seeded avatar if none provided to avoid random changes
    const avatarUrl = userToSave.avatarUrl || `https://i.pravatar.cc/150?u=${encodeURIComponent(userToSave.email)}`;

    let updatedUsers: User[];
    
    if (editingUser && editingUser.id) {
      updatedUsers = users.map(u => u.id === editingUser.id ? { ...u, ...editingUser, avatarUrl } as User : u);
    } else {
      const userToAdd = {
        ...userToSave,
        id: `u-${Math.random().toString(36).substr(2, 9)}`,
        tenantId: 't1',
        avatarUrl
      } as User;
      updatedUsers = [...users, userToAdd];
    }

    const success = await setUsers(updatedUsers);
    if (success) {
      setIsUserModalOpen(false);
      setEditingUser(null);
      setNewUser({ name: '', email: '', role: UserRole.VIEWER, avatarUrl: '' });
      alert(editingUser ? 'Usuário atualizado com sucesso.' : `Usuário ${userToSave.name} adicionado com sucesso.`);
    } else {
      alert('Erro ao salvar usuário. Verifique se você está logado com o Google e se o Firebase está configurado.');
    }
  };

  const handleRemoveUser = async (id: string) => {
    if (id === currentUser.id) {
      alert("Você não pode remover a si mesmo.");
      return;
    }
    if(confirm('Remover este usuário impedirá seu acesso aos BI´s. Confirmar?')) {
      const success = await setUsers(users.filter(u => u.id !== id));
      if (!success) alert('Erro ao remover usuário. Verifique seu login.');
    }
  };

  const handleSaveReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReport) return;
    
    let success = false;
    if (editingReport.id) {
      success = await setReports(reports.map(r => r.id === editingReport.id ? { ...r, ...editingReport } as Report : r)) as any;
    } else {
      const newReport = { ...editingReport, id: `rep-${Date.now()}`, tenantId: 't1', isFavorite: false, tags: [], riskLevel: 'BAIXO' } as Report;
      success = await setReports([...reports, newReport]) as any;
    }

    if (success) {
      setIsModalOpen(false);
      setEditingReport(null);
    } else {
      alert('Erro ao salvar relatório. Verifique se você está logado com o Google.');
    }
  };

  // Fix: Added missing handleToggleCapacity function
  const handleToggleCapacity = () => {
    setCapacityActive(!capacityActive);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsAuthenticated(false)}
            className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-slate-500 hover:text-rose-500 transition-colors"
            title="Sair do Painel"
          >
            <LogOut className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <Settings className="w-6 h-6" style={{ color: config.primaryColor }} /> Painel de Administração
            </h1>
            <p className="text-slate-500 text-sm mt-1">Gestão de infraestrutura, marca e governança de acessos.</p>
          </div>
        </div>
        
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl overflow-x-auto max-w-full">
          {!firebaseUser && (
            <div className="flex items-center gap-2 px-4 py-2 text-amber-500 text-xs font-bold animate-pulse">
              <ShieldAlert className="w-4 h-4" /> Login Necessário para Salvar
            </div>
          )}
          {[
            { id: 'reports', label: 'Relatórios', icon: Database },
            { id: 'users', label: 'Usuários', icon: Users },
            { id: 'whitelabel', label: 'Marca', icon: Palette },
            { id: 'capacity', label: 'Capacidade', icon: Power },
            { id: 'firebase', label: 'Firebase', icon: ShieldCheck },
          ].map((tab) => (
            <button 
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === tab.id 
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm' 
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'users' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="flex justify-between items-center">
             <h2 className="text-xl font-bold dark:text-white">Usuários com Acesso</h2>
             <button 
               onClick={() => setIsUserModalOpen(true)}
               className="flex items-center gap-2 px-6 py-2.5 text-white rounded-xl text-sm font-bold shadow-lg transition-transform active:scale-95"
               style={{ backgroundColor: config.primaryColor }}
             >
               <UserPlus className="w-4 h-4" /> Adicionar Usuário
             </button>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
             <table className="w-full text-left">
               <thead>
                 <tr className="bg-slate-50 dark:bg-slate-800/50">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Usuário</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">E-mail</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Cargo</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Status BI</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Ações</th>
                 </tr>
               </thead>
               <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                 {users.map(u => (
                   <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <img src={u.avatarUrl} className="w-8 h-8 rounded-full object-cover" alt="" />
                          <span className="text-sm font-bold dark:text-white">{u.name} {u.id === currentUser.id && <span className="text-[10px] bg-sky-100 text-sky-600 px-1.5 rounded ml-1 font-bold uppercase">Admin Master</span>}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-500">{u.email}</td>
                      <td className="px-6 py-4">
                         <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                           u.role === UserRole.ADMIN ? 'bg-indigo-100 text-indigo-700' :
                           u.role === UserRole.EDITOR ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                         }`}>
                           {u.role}
                         </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                           <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                           <span className="text-xs text-emerald-600 font-bold italic">Online</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <div className="flex justify-center gap-2">
                          <button 
                            onClick={() => {
                              setEditingUser(u);
                              setIsUserModalOpen(true);
                            }}
                            className="p-2 text-slate-400 hover:text-sky-500 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleRemoveUser(u.id)} className="p-2 text-slate-400 hover:text-rose-500 transition-colors"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                   </tr>
                 ))}
               </tbody>
             </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <button 
              onClick={() => {
                setEditingReport({
                  name: '',
                  type: ReportType.EMBEDDED,
                  category: 'Comercial',
                  thumbnailUrl: 'https://images.unsplash.com/photo-1551288049-bbbda536339a?auto=format&fit=crop&q=80&w=400'
                });
                setIsModalOpen(true);
              }}
              className="h-48 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-all group"
              style={{ borderColor: config.primaryColor + '40' }}
            >
              <div className="w-12 h-12 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform" style={{ backgroundColor: config.primaryColor + '20' }}>
                <Plus className="w-6 h-6" style={{ color: config.primaryColor }} />
              </div>
              <span className="font-bold" style={{ color: config.primaryColor }}>Cadastrar Novo Relatório</span>
            </button>

            {reports.map((report) => (
              <div key={report.id} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm relative group">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 bg-sky-50 dark:bg-sky-900/30 rounded-lg flex items-center justify-center">
                    <Database className="w-5 h-5 text-sky-600" />
                  </div>
                  <span className={`px-2 py-1 text-[10px] font-bold rounded ${report.type === ReportType.EMBEDDED ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {report.type}
                  </span>
                </div>
                <h4 className="font-bold dark:text-white truncate">{report.name}</h4>
                <div className="mt-6 flex justify-between gap-3">
                  <button onClick={() => { setEditingReport(report); setIsModalOpen(true); }} className="flex-1 py-2 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-colors dark:text-white">Editar</button>
                  <button onClick={() => handleRemoveReport(report.id)} className="p-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition-colors"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'whitelabel' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2 dark:text-white">
                <Palette className="w-5 h-5 text-indigo-500" /> Identidade Visual & White Label
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Nome da Plataforma</label>
                    <input 
                      type="text" 
                      value={formConfig.companyName}
                      onChange={e => setFormConfig({...formConfig, companyName: e.target.value})}
                      className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Subtítulo (Ex: Viação UNI)</label>
                    <input 
                      type="text" 
                      value={formConfig.subtitle || ''}
                      onChange={e => setFormConfig({...formConfig, subtitle: e.target.value})}
                      className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                      placeholder="Ex: Viação UNI"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">URL do Logo (Barra Superior)</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={formConfig.logoUrl}
                      onChange={e => setFormConfig({...formConfig, logoUrl: e.target.value})}
                      className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                    />
                    <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                      <ImageIcon className="w-5 h-5 text-slate-500" />
                      <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setFormConfig({...formConfig, logoUrl: b}))} />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Favicon URL</label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={formConfig.faviconUrl}
                      onChange={e => setFormConfig({...formConfig, faviconUrl: e.target.value})}
                      className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                    />
                    <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                      <ImageIcon className="w-5 h-5 text-slate-500" />
                      <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setFormConfig({...formConfig, faviconUrl: b}))} />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Cor Primária</label>
                  <div className="flex gap-3">
                    <input 
                      type="color" 
                      value={formConfig.primaryColor}
                      onChange={e => setFormConfig({...formConfig, primaryColor: e.target.value})}
                      className="h-11 w-20 rounded-lg overflow-hidden border-none cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={formConfig.primaryColor}
                      onChange={e => setFormConfig({...formConfig, primaryColor: e.target.value})}
                      className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none text-sm dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Cor Secundária</label>
                  <div className="flex gap-3">
                    <input 
                      type="color" 
                      value={formConfig.secondaryColor}
                      onChange={e => setFormConfig({...formConfig, secondaryColor: e.target.value})}
                      className="h-11 w-20 rounded-lg overflow-hidden border-none cursor-pointer"
                    />
                    <input 
                      type="text" 
                      value={formConfig.secondaryColor}
                      onChange={e => setFormConfig({...formConfig, secondaryColor: e.target.value})}
                      className="flex-1 bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none text-sm dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-2 uppercase">Senha do Painel Admin</label>
                  <div className="flex gap-3">
                    <input 
                      type="text" 
                      value={formConfig.adminPassword || ''}
                      onChange={e => setFormConfig({...formConfig, adminPassword: e.target.value})}
                      className="w-full bg-slate-50 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 focus:ring-indigo-500 text-sm dark:text-white"
                      placeholder="Senha de acesso"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button 
                  onClick={handleSaveWhiteLabel}
                  disabled={isSyncing}
                  className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-all flex items-center gap-2 shadow-lg shadow-indigo-500/20 active:scale-95 disabled:opacity-50"
                  style={{ backgroundColor: config.primaryColor }}
                >
                  {isSyncing ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Save className="w-4 h-4" />}
                  {isSyncing ? 'Salvando...' : 'Salvar Alterações'}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
               <h3 className="text-sm font-bold mb-4 dark:text-white uppercase tracking-wider">Preview Mobile</h3>
               <div className="aspect-[9/16] bg-white dark:bg-slate-950 rounded-[2.5rem] border-[8px] border-slate-900 overflow-hidden relative shadow-2xl">
                  <div className="h-12 flex items-center px-4 gap-2" style={{ backgroundColor: formConfig.primaryColor }}>
                     <img src={formConfig.logoUrl} className="w-6 h-6 rounded-lg bg-white p-0.5 object-contain" alt="" />
                     <span className="text-xs font-bold text-white uppercase truncate">{formConfig.companyName}</span>
                  </div>
                  <div className="p-4 space-y-4">
                    <div className="h-32 bg-slate-100 dark:bg-slate-800 rounded-2xl shadow-inner flex items-center justify-center">
                       <ImageIcon className="w-8 h-8 text-slate-300" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-full" />
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full" />
                      <div className="h-2 w-3/4 bg-slate-100 dark:bg-slate-800 rounded-full" />
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-2">
                       <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700" />
                       <div className="h-24 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700" />
                    </div>
                  </div>
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-24 h-1 bg-slate-800 rounded-full" />
               </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'firebase' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-xl font-bold dark:text-white mb-4 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-sky-500" /> Configuração do Firebase
            </h3>
            <p className="text-slate-500 text-sm mb-8">
              Para sincronização em tempo real e autenticação segura, configure seu próprio projeto Firebase.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-sm dark:text-white mb-4 uppercase tracking-wider">Domínios Autorizados</h4>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                    Se você estiver recebendo o erro <code className="bg-rose-100 text-rose-600 px-1 rounded">auth/unauthorized-domain</code> (comum após deploy no Netlify ou Vercel), 
                    adicione os seguintes domínios no Console do Firebase (Autenticação &gt; Configurações &gt; Domínios):
                  </p>
                  <div className="space-y-2">
                    {[
                      window.location.hostname,
                      "ais-dev-kha77y4s3g4ioum4mgemum-16341618901.us-east1.run.app",
                      "ais-pre-kha77y4s3g4ioum4mgemum-16341618901.us-east1.run.app"
                    ].map(domain => (
                      <div key={domain} className="flex items-center justify-between p-2 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700">
                        <code className="text-[10px] text-sky-500 font-mono">{domain}</code>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(domain);
                            alert('Copiado!');
                          }}
                          className="text-[10px] text-slate-400 hover:text-sky-500 font-bold"
                        >
                          COPIAR
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <h4 className="font-bold text-sm dark:text-white mb-4 uppercase tracking-wider">Regras de Segurança (Firestore)</h4>
                  <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                    Para que o salvamento funcione, você deve configurar as regras no Console do Firebase (Firestore Database &gt; Regras):
                  </p>
                  <pre className="text-[9px] bg-slate-900 p-3 rounded-lg text-emerald-500 font-mono overflow-x-auto">
{`match /databases/{database}/documents {
  match /settings/global {
    allow read: if true;
    allow write: if request.auth != null;
  }
  match /users/{userId} {
    allow read, write: if request.auth != null 
      && request.auth.uid == userId;
  }
}`}
                  </pre>
                </div>

                <div className="p-6 bg-amber-50 dark:bg-amber-900/10 rounded-2xl border border-amber-100 dark:border-amber-900/30">
                  <h4 className="font-bold text-sm text-amber-700 dark:text-amber-400 mb-2 uppercase tracking-wider">Aviso de Segurança</h4>
                  <p className="text-xs text-amber-600 dark:text-amber-500 leading-relaxed">
                    O projeto atual está usando chaves de demonstração. Para produção, você DEVE configurar suas próprias variáveis de ambiente no arquivo <code className="bg-amber-100 dark:bg-amber-900/30 px-1 rounded">.env</code> ou no painel da plataforma.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-sm dark:text-white uppercase tracking-wider">Variáveis Necessárias</h4>
                <div className="space-y-3">
                  {[
                    'VITE_FIREBASE_API_KEY',
                    'VITE_FIREBASE_AUTH_DOMAIN',
                    'VITE_FIREBASE_PROJECT_ID',
                    'VITE_FIREBASE_STORAGE_BUCKET',
                    'VITE_FIREBASE_MESSAGING_SENDER_ID',
                    'VITE_FIREBASE_APP_ID'
                  ].map(v => (
                    <div key={v} className="flex flex-col gap-1">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">{v}</label>
                      <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-[10px] font-mono text-slate-400 truncate">
                        {import.meta.env[v] ? '✓ Configurado' : '✗ Não configurado (usando fallback)'}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-4">
                  <a 
                    href="https://console.firebase.google.com/" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-3 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-all"
                  >
                    Abrir Console do Firebase <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'capacity' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-bold dark:text-white">Capacidade Power BI Embedded (Azure)</h3>
                <p className="text-slate-500 text-sm">Monitore o consumo da SKU A1 e custos estimados.</p>
              </div>
              <button 
                onClick={handleToggleCapacity}
                className={`flex items-center gap-2 px-6 py-2 rounded-full text-sm font-bold transition-all shadow-md active:scale-95 ${
                  capacityActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                <Power className="w-4 h-4" /> {capacityActive ? 'Capacidade Ativa' : 'Capacidade Pausada'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
               <StatCardSmall label="SKU Atual" value="A1" color={config.primaryColor} />
               <StatCardSmall label="Uso de Memória" value="1.4 GB / 3GB" />
               <StatCardSmall label="Consumo Mensal" value="R$ 3.840,00" />
               <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sincronização</p>
                 <p className="text-sm font-bold text-emerald-500 mt-3 flex items-center gap-2">
                   <CheckCircle2 className="w-4 h-4" /> Azure SDK OK
                 </p>
               </div>
            </div>

            <div className="mt-12 p-8 bg-sky-50 dark:bg-sky-900/20 border border-dashed rounded-3xl relative overflow-hidden" style={{ borderColor: config.primaryColor + '40' }}>
               <div className="flex gap-6 relative z-10">
                 <div className="w-16 h-16 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-xl shrink-0">
                    <ShieldAlert className="w-8 h-8" style={{ color: config.primaryColor }} />
                 </div>
                 <div>
                   <h4 className="font-bold text-lg text-slate-900 dark:text-white">Otimização de Custos Inteligente</h4>
                   <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
                     Detectamos baixa atividade entre 22:00 e 06:00. <br />Ativar o <strong>Auto-Pause</strong> pode gerar uma economia de até <strong>R$ 1.200,00/mês</strong>.
                   </p>
                   <button className="mt-6 px-8 py-3 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:shadow-xl transition-all active:scale-95" style={{ backgroundColor: config.primaryColor }}>
                     Ativar Auto-Pause Agora
                   </button>
                 </div>
               </div>
               <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 -mr-10 -mt-10 rounded-full blur-3xl" />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-bold dark:text-white">Status do Banco de Dados (Firebase)</h3>
                <p className="text-slate-500 text-sm">Infraestrutura de dados e sincronização em tempo real.</p>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">
                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                Firebase Online
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Projeto Atual</p>
                 <p className="text-sm font-mono text-slate-900 dark:text-white break-all">
                   {import.meta.env.VITE_FIREBASE_PROJECT_ID || 'biexplorer-pro-demo'}
                 </p>
                 <div className="mt-4 flex gap-2">
                    <span className="px-2 py-0.5 bg-sky-100 text-sky-700 text-[10px] font-bold rounded uppercase">Spark (Grátis)</span>
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded uppercase">Ativo</span>
                 </div>
               </div>

               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Consumo Estimado (Free Tier)</p>
                 <div className="space-y-3 mt-4">
                    <div>
                      <div className="flex justify-between text-[10px] font-bold mb-1">
                        <span className="text-slate-500">ARMAZENAMENTO</span>
                        <span className="text-slate-900 dark:text-white">12%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-sky-500 rounded-full" style={{ width: '12%' }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] font-bold mb-1">
                        <span className="text-slate-500">LEITURAS/DIA</span>
                        <span className="text-slate-900 dark:text-white">4.2k / 50k</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 rounded-full" style={{ width: '8.4%' }} />
                      </div>
                    </div>
                 </div>
               </div>

               <div className="p-6 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 flex flex-col justify-between">
                 <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Atalhos de Configuração</p>
                 <div className="grid grid-cols-2 gap-2">
                    <a href="https://console.firebase.google.com/project/_/database" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">FIRESTORE</a>
                    <a href="https://console.firebase.google.com/project/_/authentication" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">AUTH</a>
                    <a href="https://console.firebase.google.com/project/_/storage" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">STORAGE</a>
                    <a href="https://console.firebase.google.com/project/_/usage" target="_blank" className="p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-bold text-center hover:bg-slate-50 transition-colors dark:text-white">USO</a>
                 </div>
               </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Adicionar/Editar Usuário */}
      {isUserModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold dark:text-white">{editingUser ? 'Editar Usuário' : 'Adicionar Usuário'}</h2>
              <button 
                onClick={() => {
                  setIsUserModalOpen(false);
                  setEditingUser(null);
                }} 
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleAddUser} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Nome Completo</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Users className="w-4 h-4 text-slate-400" />
                  </span>
                  <input 
                    required 
                    type="text" 
                    value={editingUser ? editingUser.name : newUser.name} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, name: e.target.value}) : setNewUser({...newUser, name: e.target.value})} 
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any} 
                    placeholder="Ex: Rodrigo Bueno" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">E-mail</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <Mail className="w-4 h-4 text-slate-400" />
                  </span>
                  <input 
                    required 
                    type="email" 
                    value={editingUser ? editingUser.email : newUser.email} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, email: e.target.value}) : setNewUser({...newUser, email: e.target.value})} 
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any} 
                    placeholder="rodrigo@exemplo.com" 
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Cargo / Perfil</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2">
                    <UserCog className="w-4 h-4 text-slate-400" />
                  </span>
                  <select 
                    value={editingUser ? editingUser.role : newUser.role} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, role: e.target.value as UserRole}) : setNewUser({...newUser, role: e.target.value as UserRole})} 
                    className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white appearance-none outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any}
                  >
                    <option value={UserRole.VIEWER}>Visualizador</option>
                    <option value={UserRole.EDITOR}>Editor</option>
                    <option value={UserRole.ADMIN}>Administrador</option>
                  </select>
                </div>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">URL do Avatar (Opcional)</label>
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={editingUser ? editingUser.avatarUrl : newUser.avatarUrl} 
                    onChange={e => editingUser ? setEditingUser({...editingUser, avatarUrl: e.target.value}) : setNewUser({...newUser, avatarUrl: e.target.value})} 
                    className="flex-1 px-4 py-3 bg-slate-100 dark:bg-slate-800 rounded-xl border-none text-sm dark:text-white outline-none focus:ring-2" 
                    style={{'--tw-ring-color': config.primaryColor} as any} 
                    placeholder="https://..." 
                  />
                  <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                    <ImageIcon className="w-5 h-5 text-slate-500" />
                    <input 
                      type="file" 
                      className="hidden" 
                      accept="image/*" 
                      onChange={e => handleFileUpload(e, (b) => editingUser ? setEditingUser({...editingUser, avatarUrl: b}) : setNewUser({...newUser, avatarUrl: b}))} 
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 bg-sky-50 dark:bg-sky-900/20 rounded-2xl flex gap-3 items-start border border-sky-100 dark:border-sky-800">
                 <ShieldCheck className="w-5 h-5 text-sky-600 shrink-0" />
                 <p className="text-[10px] text-sky-700 dark:text-sky-300 leading-tight">
                   {editingUser ? 'As alterações serão aplicadas imediatamente ao perfil do usuário.' : 'O usuário receberá um convite por e-mail com as credenciais de acesso ao BI Explorer Pro.'}
                 </p>
              </div>

              <div className="flex gap-4 pt-4">
                 <button 
                  type="button" 
                  onClick={() => {
                    setIsUserModalOpen(false);
                    setEditingUser(null);
                  }} 
                  className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl transition-colors"
                >
                  Cancelar
                </button>
                 <button type="submit" className="flex-1 py-3 text-white font-bold rounded-xl shadow-lg active:scale-95 transition-transform" style={{ backgroundColor: config.primaryColor }}>
                   {editingUser ? 'Salvar' : 'Adicionar'}
                 </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Relatórios (Restauração da funcionalidade Editar/Salvar) */}
      {isModalOpen && editingReport && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold dark:text-white">{editingReport.id ? 'Editar Relatório' : 'Registrar Relatório'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleSaveReport} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Nome do Relatório</label>
                  <input type="text" required value={editingReport.name} onChange={e => setEditingReport({...editingReport, name: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" style={{ '--tw-ring-color': config.primaryColor } as any} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Descrição (Texto sobre a imagem)</label>
                  <textarea 
                    value={editingReport.description} 
                    onChange={e => setEditingReport({...editingReport, description: e.target.value})} 
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white h-20 resize-none" 
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                    placeholder="Descreva o relatório aqui..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tipo</label>
                  <select value={editingReport.type} onChange={e => setEditingReport({...editingReport, type: e.target.value as ReportType})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white appearance-none">
                    <option value={ReportType.EMBEDDED}>Power BI Embedded</option>
                    <option value={ReportType.PUBLIC}>Link Público</option>
                    <option value={ReportType.EXTERNAL}>Dashboard Externo</option>
                    <option value={ReportType.APP}>Aplicação Web</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Categoria</label>
                  <select value={editingReport.category} onChange={e => setEditingReport({...editingReport, category: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white appearance-none">
                    <option>Comercial</option>
                    <option>Financeiro</option>
                    <option> RH</option>
                    <option>Logística</option>
                    <option>Operacional</option>
                    <option>Apps</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">URL Pública ou do App</label>
                  <input type="text" value={editingReport.publicUrl} onChange={e => setEditingReport({...editingReport, publicUrl: e.target.value})} className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" style={{ '--tw-ring-color': config.primaryColor } as any} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Tags (Separadas por vírgula)</label>
                  <input 
                    type="text" 
                    value={editingReport.tags?.join(', ')} 
                    onChange={e => setEditingReport({...editingReport, tags: e.target.value.split(',').map(t => t.trim()).filter(t => t !== '')})} 
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" 
                    style={{ '--tw-ring-color': config.primaryColor } as any} 
                    placeholder="Ex: BI, PowerBI, Operacional"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Thumbnail URL</label>
                  <div className="flex gap-2">
                    <input type="text" value={editingReport.thumbnailUrl} onChange={e => setEditingReport({...editingReport, thumbnailUrl: e.target.value})} className="flex-1 bg-slate-100 dark:bg-slate-800 p-3 rounded-xl border-none outline-none focus:ring-2 text-sm dark:text-white" style={{ '--tw-ring-color': config.primaryColor } as any} />
                    <label className="cursor-pointer p-3 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                      <ImageIcon className="w-5 h-5 text-slate-500" />
                      <input type="file" className="hidden" accept="image/*" onChange={e => handleFileUpload(e, (b) => setEditingReport({...editingReport, thumbnailUrl: b}))} />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl">Cancelar</button>
                <button type="submit" disabled={isSyncing} className="flex-1 py-3 text-white font-bold rounded-xl shadow-lg transition-transform active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2" style={{ backgroundColor: config.primaryColor }}>
                  {isSyncing && <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {isSyncing ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const StatCardSmall = ({ label, value, color }: any) => (
  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{label}</p>
    <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1" style={color ? {color} : {}}>{value}</p>
  </div>
);
