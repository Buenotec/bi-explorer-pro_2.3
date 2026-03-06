
import React, { useState, createContext, useContext, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './views/Dashboard';
import { Admin } from './views/Admin';
import { Governance } from './views/Governance';
import { ReportView } from './views/ReportView';
import { AppsView } from './views/AppsView';
import { ReportsView } from './views/ReportsView';
import { INITIAL_CONFIG, MOCK_REPORTS, MOCK_USER, MOCK_USERS } from './constants';
import { TenantConfig, Report, User, Notification } from './types';
import { auth, db, doc, setDoc, onSnapshot, onAuthStateChanged, isFirebaseConfigured } from './services/firebase';

interface AppContextType {
  config: TenantConfig;
  setConfig: (c: TenantConfig) => void;
  reports: Report[];
  setReports: (r: Report[]) => void;
  currentUser: User;
  setCurrentUser: (u: User) => void;
  users: User[];
  setUsers: (u: User[]) => void;
  loading: boolean;
  firebaseUser: any;
  isFirebaseConfigured: boolean;
  isSyncing: boolean;
  notifications: Notification[];
  addNotification: (n: Omit<Notification, 'id' | 'time'>) => void;
  clearNotifications: () => void;
  logs: any[];
  setLogs: (l: any[]) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

const App: React.FC = () => {
  const [config, setConfig] = useState<TenantConfig>(() => {
    const saved = localStorage.getItem('bi_config');
    return saved ? JSON.parse(saved) : INITIAL_CONFIG;
  });
  const [reports, setReports] = useState<Report[]>(() => {
    const saved = localStorage.getItem('bi_reports');
    return saved ? JSON.parse(saved) : MOCK_REPORTS;
  });
  const [currentUser, setCurrentUser] = useState<User>(MOCK_USER);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [loading, setLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [logs, setLogs] = useState<any[]>(() => {
    const saved = localStorage.getItem('bi_audit_logs');
    if (saved) return JSON.parse(saved);
    return [
      { id: 1, user: 'Rodrigo Bueno', report: 'Performance Vendas', time: 'Hoje, 10:20', duration: '15 min', status: 'MFA VERIFICADO', ip: '177.12.84.10', accessCount: 155 },
    ];
  });

  useEffect(() => {
    localStorage.setItem('bi_audit_logs', JSON.stringify(logs));
  }, [logs]);

  const addNotification = (n: Omit<Notification, 'id' | 'time'>) => {
    const newNotif: Notification = {
      ...n,
      id: Date.now(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 10));
  };

  const clearNotifications = () => setNotifications([]);

  useEffect(() => {
    document.documentElement.style.setProperty('--primary-color', config.primaryColor);
    document.documentElement.style.setProperty('--secondary-color', config.secondaryColor);
    localStorage.setItem('bi_config', JSON.stringify(config));

    // Update favicon
    if (config.faviconUrl) {
      let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.getElementsByTagName('head')[0].appendChild(link);
      }
      link.href = config.faviconUrl;
    }
  }, [config]);

  useEffect(() => {
    localStorage.setItem('bi_reports', JSON.stringify(reports));
  }, [reports]);

  // Sync with Firebase Auth
  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        addNotification({
          title: 'Acesso Detectado',
          desc: `${user.displayName || user.email} entrou no sistema`,
          icon: 'ShieldCheck',
          color: 'sky'
        });
      } else {
        // Reset to defaults if logged out
        setConfig(INITIAL_CONFIG);
        setReports(MOCK_REPORTS);
        setUsers(MOCK_USERS);
        setCurrentUser(MOCK_USER);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync Global Settings (Config, Reports, Users)
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const globalDocRef = doc(db, 'settings', 'global');
    
    const unsubscribe = onSnapshot(globalDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.config) setConfig(data.config);
        if (data.reports) setReports(data.reports);
        if (data.users) setUsers(data.users);
      } else if (firebaseUser) {
        // Only initialize global settings if they don't exist AND we have an authenticated user
        // This prevents "insufficient permissions" errors for guests
        setDoc(globalDocRef, {
          config: INITIAL_CONFIG,
          reports: MOCK_REPORTS,
          users: MOCK_USERS
        }).catch(err => console.warn("Could not initialize global settings:", err));
      }
      setLoading(false);
    }, (error) => {
      // If we get a permission error, we just stay with local data
      if (error.code === 'permission-denied') {
        console.warn("Firestore: Acesso negado às configurações globais. Usando dados locais.");
      } else {
        console.error("Global sync error:", error);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [firebaseUser]); // Added firebaseUser to dependencies to retry initialization when logging in

  // Sync User Profile
  useEffect(() => {
    if (!firebaseUser || !isFirebaseConfigured) return;

    const userDocRef = doc(db, 'users', firebaseUser.uid);
    
    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.profile) setCurrentUser(data.profile);
      } else {
        const initialProfile: User = {
          ...MOCK_USER,
          id: firebaseUser.uid,
          email: firebaseUser.email || MOCK_USER.email,
          name: firebaseUser.displayName || MOCK_USER.name,
          avatarUrl: firebaseUser.photoURL || MOCK_USER.avatarUrl
        };
        setDoc(userDocRef, { profile: initialProfile });
      }
    });

    return () => unsubscribe();
  }, [firebaseUser]);

  const saveGlobal = async (newData: any): Promise<boolean> => {
    if (!isFirebaseConfigured) return false;
    if (!firebaseUser) {
      console.warn("Tentativa de salvar sem usuário autenticado no Firebase.");
      return false;
    }
    setIsSyncing(true);
    try {
      const globalDocRef = doc(db, 'settings', 'global');
      await setDoc(globalDocRef, newData, { merge: true });
      return true;
    } catch (error) {
      console.error("Error saving global data:", error);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const saveUserProfile = async (profile: User): Promise<boolean> => {
    if (!firebaseUser || !isFirebaseConfigured) return false;
    setIsSyncing(true);
    try {
      const userDocRef = doc(db, 'users', firebaseUser.uid);
      await setDoc(userDocRef, { profile }, { merge: true });
      return true;
    } catch (error) {
      console.error("Error saving user profile:", error);
      return false;
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSetConfig = async (newConfig: TenantConfig) => {
    setConfig(newConfig);
    return await saveGlobal({ config: newConfig });
  };

  const handleSetReports = async (newReports: Report[]) => {
    setReports(newReports);
    return await saveGlobal({ reports: newReports });
  };

  const handleSetUsers = async (newUsers: User[]) => {
    setUsers(newUsers);
    return await saveGlobal({ users: newUsers });
  };

  const handleSetCurrentUser = async (newUser: User) => {
    setCurrentUser(newUser);
    return await saveUserProfile(newUser);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sky-500 font-bold animate-pulse">Sincronizando rbTecX...</p>
        </div>
      </div>
    );
  }

  if (!config || !reports || !currentUser) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center">
          <p className="text-xl font-bold mb-4">Erro ao carregar dados.</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-sky-600 rounded-xl font-bold"
          >
            Recarregar Página
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ 
      config, setConfig: handleSetConfig, 
      reports, setReports: handleSetReports, 
      currentUser, setCurrentUser: handleSetCurrentUser,
      users, setUsers: handleSetUsers,
      loading,
      firebaseUser,
      isFirebaseConfigured,
      isSyncing,
      notifications,
      addNotification,
      clearNotifications,
      logs,
      setLogs
    }}>
      <Router>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/relatorios" element={<ReportsView />} />
            <Route path="/apps" element={<AppsView />} />
            <Route path="/administracao" element={<Admin />} />
            <Route path="/governanca" element={<Governance />} />
            <Route path="/visualizar/:id" element={<ReportView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </Router>
    </AppContext.Provider>
  );
};

export default App;
