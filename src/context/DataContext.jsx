import { createContext, useContext, useState, useEffect } from 'react';
import { recentLogs, trustedDevices as initialTrusted, mockAlerts } from '../utils/mockData';

const DataContext = createContext();

export const useData = () => useContext(DataContext);

export const DataProvider = ({ children }) => {
  const [logs, setLogs] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [devices, setDevices] = useState([]);
  const [modalState, setModalState] = useState(null);

  // Initialize from LocalStorage and API
  useEffect(() => {
    const storedLogs = JSON.parse(localStorage.getItem('activityLogs')) || recentLogs;
    const storedDevices = JSON.parse(localStorage.getItem('hd_devices')) || initialTrusted;

    setLogs(storedLogs);
    setDevices(storedDevices);
    
    // Fetch alerts from backend
    fetch('http://localhost:5000/api/alerts')
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data) && data.length > 0) {
          setAlerts(data);
        } else {
          // If empty, load mock
          setAlerts(mockAlerts);
        }
      })
      .catch(err => {
        console.error('Failed to fetch alerts from backend:', err);
        const storedAlerts = JSON.parse(localStorage.getItem('alerts')) || mockAlerts;
        setAlerts(storedAlerts);
      });
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    localStorage.setItem('activityLogs', JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem('alerts', JSON.stringify(alerts));
  }, [alerts]);

  useEffect(() => {
    localStorage.setItem('hd_devices', JSON.stringify(devices));
  }, [devices]);

  const resolveAlert = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/alerts/${id}`, { method: 'PUT' });
      if (res.ok) {
        setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'Resolved', resolved: true } : a));
      }
    } catch (err) {
      console.error('Failed to resolve alert on backend:', err);
      // Fallback
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'Resolved', resolved: true } : a));
    }
  };

  const resolveAllAlerts = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/alerts/resolve-all`, { method: 'PUT' });
      if (res.ok) {
        setAlerts(prev => prev.map(a => ({ ...a, status: 'Resolved', resolved: true })));
      }
    } catch (err) {
      console.error('Failed to resolve all alerts on backend:', err);
      // Fallback
      setAlerts(prev => prev.map(a => ({ ...a, status: 'Resolved', resolved: true })));
    }
  };

  const clearAlerts = async () => {
    try {
      const res = await fetch(`http://localhost:5000/api/alerts`, { method: 'DELETE' });
      if (res.ok) {
        setAlerts([]);
      }
    } catch (err) {
      console.error('Failed to clear alerts on backend:', err);
      // Fallback
      setAlerts([]);
    }
  };

  const markLogsResolved = (email) => {
    setLogs(prev => prev.map(log => log.email === email && log.isSuspicious ? { ...log, isSuspicious: false } : log));
  };

  const addActivityLog = (log) => {
    setLogs(prev => [log, ...prev]);
  };

  const addAlert = async (alert) => {
    try {
      const res = await fetch(`http://localhost:5000/api/alerts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(alert)
      });
      
      if (res.ok) {
        const newAlert = await res.json();
        setAlerts(prev => {
          const updated = [newAlert, ...prev];
          return updated.slice(0, 50); // limit to last 50
        });
      }
    } catch (err) {
      console.error('Failed to add alert to backend:', err);
      // Fallback
      setAlerts(prev => {
        const updated = [alert, ...prev];
        return updated.slice(0, 50);
      });
    }
  };

  const showModal = (title, message) => {
    setModalState({ title, message });
  };

  const closeModal = () => {
    setModalState(null);
  };

  return (
    <DataContext.Provider value={{ 
      logs, 
      alerts, 
      devices,
      resolveAlert,
      resolveAllAlerts,
      clearAlerts,
      markLogsResolved,
      addActivityLog,
      addAlert,
      modalState,
      showModal,
      closeModal
    }}>
      {children}
    </DataContext.Provider>
  );
};
