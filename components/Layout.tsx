
import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ShieldCheck, 
  Settings, 
  Search, 
  Bell, 
  Menu, 
  X, 
  ChevronRight,
  Database,
  PieChart,
  AppWindow,
  User as UserIcon,
  LogOut,
  Camera,
  Check,
  TrendingUp,
  LogIn,
  Download,
  Eye,
  Info
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../App';
import { auth, googleProvider, signInWithPopup, signOut } from '../services/firebase';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { config, currentUser, setCurrentUser, firebaseUser, isFirebaseConfigured, notifications, clearNotifications } = useApp();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const location = useLocation();

  const iconMap: Record<string, any> = {
    ShieldCheck,
    TrendingUp,
    PieChart,
    Eye,
    Bell,
    Info
  };

  // PWA Install logic
  React.useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent Chrome 67 and earlier from automatically showing the prompt
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
      // Update UI notify the user they can install the PWA
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    window.addEventListener('appinstalled', () => {
      // Log install to analytics
      console.log('INSTALL: Success');
      setIsInstallable(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    // Show the install prompt
    deferredPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    // Optionally, send analytics event with outcome of user choice
    console.log(`User response to the install prompt: ${outcome}`);
    // We've used the prompt, and can't use it again, throw it away
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  // Estado local para edição de perfil
  const [profileForm, setProfileForm] = useState(currentUser);

  React.useEffect(() => {
    if (isProfileModalOpen) {
      setProfileForm(currentUser);
    }
  }, [isProfileModalOpen, currentUser]);

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { name: 'Relatórios', icon: PieChart, path: '/relatorios' },
    { name: 'Apps Web', icon: AppWindow, path: '/apps' },
    { name: 'Governança', icon: ShieldCheck, path: '/governanca', adminOnly: true },
    { name: 'Administração', icon: Settings, path: '/administracao', adminOnly: true },
  ];

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await setCurrentUser(profileForm);
    if (success) {
      setIsProfileModalOpen(false);
      alert('Perfil atualizado com sucesso!');
    } else {
      alert('Erro ao atualizar perfil. Verifique se você está logado com o Google.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

          // Max dimensions for avatars
          const MAX_WIDTH = 300;
          const MAX_HEIGHT = 300;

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
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.8);
          setProfileForm({ ...profileForm, avatarUrl: compressedBase64 });
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleNotificationClick = (title: string) => {
    alert(`Visualizando detalhes de: ${title}`);
    setIsNotificationsOpen(false);
  };

  const handleClearNotifications = () => {
    clearNotifications();
  };

  const handleLogin = async () => {
    if (!isFirebaseConfigured) {
      alert("Firebase não configurado. Verifique as variáveis de ambiente.");
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login error:", error);
      if (error.code === 'auth/unauthorized-domain') {
        const currentDomain = window.location.hostname;
        const appUrl = "https://ais-dev-kha77y4s3g4ioum4mgemum-16341618901.us-east1.run.app";
        const sharedUrl = "https://ais-pre-kha77y4s3g4ioum4mgemum-16341618901.us-east1.run.app";
        
        alert(`ERRO DE DOMÍNIO NÃO AUTORIZADO:
        
O domínio "${currentDomain}" não está autorizado no seu projeto Firebase.

Para corrigir:
1. Vá ao Console do Firebase (console.firebase.google.com)
2. Selecione seu projeto
3. Vá em Autenticação > Configurações > Domínios Autorizados
4. Adicione os seguintes domínios:
   - ${currentDomain} (Domínio Atual)
   - ${new URL(appUrl).hostname}
   - ${new URL(sharedUrl).hostname}

Se você estiver usando o projeto padrão, considere configurar seu próprio projeto Firebase nas variáveis de ambiente.`);
      } else if (error.code === 'auth/popup-blocked') {
        alert("Erro: O popup de login foi bloqueado pelo navegador. Por favor, permita popups para este site.");
      } else if (error.code === 'auth/operation-not-allowed') {
        alert("Erro: O provedor Google não está ativado no seu projeto Firebase. Ative-o em Autenticação > Provedores de Login.");
      } else {
        alert(`Erro ao entrar com Google: ${error.message || 'Erro desconhecido'}`);
      }
    }
  };

  const handleLogout = async () => {
    if (!isFirebaseConfigured) return;
    try {
      await signOut(auth);
      window.location.reload();
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 transition-colors duration-300">
      <aside 
        className={`${isSidebarOpen ? 'w-64' : 'w-20'} h-full bg-slate-900 border-r border-slate-800 transition-all duration-300 flex flex-col z-50`}
      >
        <div className="p-6 flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-xl transition-transform hover:scale-105" style={{ backgroundColor: config.primaryColor }}>
            <img src={config.logoUrl} alt="Logo" className="w-10 h-10 object-contain" />
          </div>
          {isSidebarOpen && (
            <div className="flex flex-col items-center overflow-hidden">
              <span className="font-bold text-lg tracking-tight text-white truncate w-full text-center">
                {config.companyName}
              </span>
              {config.subtitle && (
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] -mt-1">
                  {config.subtitle}
                </span>
              )}
            </div>
          )}
        </div>

        <nav className="flex-1 px-4 space-y-1 mt-10">
          {navItems.map((item) => {
            if (item.adminOnly && currentUser.role !== 'ADMIN') return null;
            const isActive = location.pathname === item.path || (item.path === '/' && location.pathname === '');
            return (
              <Link
                key={item.name}
                to={item.path}
                className={`flex items-center gap-4 px-3 py-3 rounded-xl transition-all group ${
                  isActive 
                    ? 'bg-sky-900/20 shadow-sm border border-sky-800/50' 
                    : 'text-slate-400 hover:bg-slate-800/50'
                }`}
                style={isActive ? { color: config.primaryColor } : {}}
              >
                <item.icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'animate-pulse' : ''}`} />
                {isSidebarOpen && <span className="font-medium">{item.name}</span>}
                {isActive && isSidebarOpen && <ChevronRight className="ml-auto w-4 h-4" />}
              </Link>
            );
          })}

          {isFirebaseConfigured && !firebaseUser && (
            <div className="pt-4 mt-4 border-t border-slate-800">
              <button 
                onClick={handleLogin}
                className="flex items-center gap-4 px-3 py-3 w-full rounded-xl text-white font-bold transition-all active:scale-95 shadow-lg"
                style={{ backgroundColor: config.primaryColor }}
              >
                <LogIn className="w-5 h-5" />
                {isSidebarOpen && <span className="font-medium">Entrar com Google</span>}
              </button>
            </div>
          )}

          {isInstallable && (
            <div className="pt-4 mt-4 border-t border-slate-800">
              <button 
                onClick={handleInstallClick}
                className="flex items-center gap-4 px-3 py-3 w-full rounded-xl text-emerald-400 font-bold transition-all active:scale-95 hover:bg-emerald-400/10 border border-emerald-400/20"
              >
                <Download className="w-5 h-5" />
                {isSidebarOpen && <span className="font-medium">Instalar App</span>}
              </button>
            </div>
          )}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-900">
          {!isFirebaseConfigured && isSidebarOpen && (
            <div className="px-3 py-2 bg-amber-900/20 border border-amber-800 rounded-xl mb-2">
              <p className="text-[10px] text-amber-400 font-medium">Firebase não configurado</p>
            </div>
          )}
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="flex items-center gap-4 px-3 py-3 w-full rounded-xl text-slate-400 hover:bg-slate-800 transition-all active:scale-95"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            {isSidebarOpen && <span className="font-medium">Recolher</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden bg-slate-950">
        <header 
          className="h-16 border-b flex items-center justify-between px-8 sticky top-0 z-40 shadow-lg backdrop-blur-md transition-all"
          style={{ 
            backgroundColor: '#0f172a', // slate-900 to match sidebar
            borderBottomColor: `${config.primaryColor}40` // 25% opacity primary color
          }}
        >
          <div className="flex items-center gap-4 w-1/3">
            <div className="relative w-full max-w-md hidden md:block group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 group-focus-within:text-white transition-colors" />
              <input 
                type="text" 
                placeholder="Pesquisar relatórios..."
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-full text-sm text-white placeholder:text-slate-500 focus:bg-white/10 focus:ring-2 focus:ring-white/20 outline-none transition-all"
                style={{ '--tw-ring-color': config.primaryColor } as any}
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div 
              className="relative"
              onMouseEnter={() => setIsNotificationsOpen(true)}
              onMouseLeave={() => setIsNotificationsOpen(false)}
            >
              <button className="text-slate-400 hover:text-white relative transition-all active:scale-90 group p-2 rounded-full hover:bg-white/5">
                <Bell className="w-5 h-5 group-hover:animate-[wiggle_0.5s_ease-in-out_infinite]" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] flex items-center justify-center rounded-full border-2 border-slate-900 shadow-sm">
                    {notifications.length}
                  </span>
                )}
              </button>
                
              {isNotificationsOpen && (
                <div className="absolute top-full right-0 mt-2 w-72 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between mb-4">
                       <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Notificações</h4>
                       <button 
                         onClick={handleClearNotifications}
                         className="text-[10px] text-sky-500 hover:underline cursor-pointer"
                       >
                         Limpar tudo
                       </button>
                    </div>
                    <div className="space-y-3">
                      {notifications.length === 0 ? (
                        <p className="text-center py-4 text-xs text-slate-500">Nenhuma notificação</p>
                      ) : (
                        notifications.map(notif => (
                          <div 
                            key={notif.id}
                            onClick={() => handleNotificationClick(notif.title)}
                            className={`p-3 bg-white/5 hover:bg-white/10 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-white/10`}
                          >
                            <div className="flex gap-3">
                               <div className={`w-8 h-8 rounded-full bg-sky-500/20 flex items-center justify-center shrink-0`}>
                                  {(() => {
                                    const IconComponent = iconMap[notif.icon] || Bell;
                                    return <IconComponent className={`w-4 h-4 text-sky-400`} />;
                                  })()}
                               </div>
                               <div>
                                  <p className="text-xs font-bold text-white">{notif.title}</p>
                                  <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">{notif.desc}</p>
                               </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                </div>
              )}
            </div>

            <div className="h-6 w-[1px] bg-white/10" />
            
            <button 
              onClick={() => {
                setProfileForm(currentUser);
                setIsProfileModalOpen(true);
              }}
              className="flex items-center gap-3 group hover:bg-white/5 p-1.5 pr-4 rounded-full transition-all border border-transparent hover:border-white/10"
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-white leading-none">{currentUser.name}</p>
                <p className="text-[9px] text-slate-400 mt-1 uppercase font-bold tracking-widest">{currentUser.role} MASTER</p>
              </div>
              <div className="relative">
                <img 
                  src={currentUser.avatarUrl} 
                  alt="User" 
                  className="w-10 h-10 rounded-full border-2 group-hover:scale-105 transition-transform object-cover shadow-md" 
                  style={{ borderColor: config.primaryColor }} 
                />
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-slate-900 rounded-full shadow-sm" />
              </div>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-950">
          {children}
        </div>
      </main>

      {/* Modal de Perfil */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl p-8 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold dark:text-white flex items-center gap-3">
                <UserIcon className="w-6 h-6 text-sky-500" /> Meu Perfil
              </h2>
              <button onClick={() => setIsProfileModalOpen(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <form onSubmit={handleUpdateProfile} className="space-y-6">
              <div className="flex flex-col items-center gap-4 mb-6">
                <div className="relative group cursor-pointer">
                  <img src={profileForm.avatarUrl} className="w-28 h-28 rounded-full object-cover border-4 border-slate-100 dark:border-slate-800 shadow-2xl transition-transform group-hover:scale-105" alt="" />
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Camera className="text-white w-8 h-8" />
                  </div>
                </div>
                <div className="w-full">
                   <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wider">URL da Foto de Perfil</label>
                   <div className="flex gap-2">
                     <input 
                       type="text"
                       value={profileForm.avatarUrl}
                       onChange={e => setProfileForm({...profileForm, avatarUrl: e.target.value})}
                       className="flex-1 bg-slate-100 dark:bg-slate-800 p-2.5 rounded-xl text-xs border-none focus:ring-2 dark:text-white"
                       style={{ '--tw-ring-color': config.primaryColor } as any}
                     />
                     <label className="cursor-pointer p-2.5 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 transition-colors">
                       <Camera className="w-4 h-4 text-slate-500" />
                       <input type="file" className="hidden" accept="image/*" onChange={handleFileUpload} />
                     </label>
                   </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">Nome Completo</label>
                  <input 
                    type="text" 
                    value={profileForm.name}
                    onChange={e => setProfileForm({...profileForm, name: e.target.value})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3.5 rounded-xl border-none focus:ring-2 text-sm dark:text-white"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase tracking-wider">E-mail Corporativo</label>
                  <input 
                    type="email" 
                    value={profileForm.email}
                    onChange={e => setProfileForm({...profileForm, email: e.target.value})}
                    className="w-full bg-slate-100 dark:bg-slate-800 p-3.5 rounded-xl border-none focus:ring-2 text-sm dark:text-white"
                    style={{ '--tw-ring-color': config.primaryColor } as any}
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                {firebaseUser && (
                  <button 
                    type="button" 
                    onClick={handleLogout}
                    className="flex items-center justify-center gap-2 px-4 py-3.5 text-rose-500 font-bold hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-2xl transition-colors"
                  >
                    <LogOut className="w-5 h-5" /> Sair
                  </button>
                )}
                <button type="button" onClick={() => setIsProfileModalOpen(false)} className="flex-1 py-3.5 text-slate-500 font-bold hover:bg-slate-100 dark:hover:bg-slate-800 rounded-2xl transition-colors">Voltar</button>
                <button type="submit" className="flex-1 py-3.5 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-xl active:scale-95 transition-transform" style={{ backgroundColor: config.primaryColor }}>
                  <Check className="w-5 h-5" /> Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes wiggle {
          0%, 100% { transform: rotate(0deg); }
          25% { transform: rotate(12deg); }
          75% { transform: rotate(-12deg); }
        }
      `}} />
    </div>
  );
};
