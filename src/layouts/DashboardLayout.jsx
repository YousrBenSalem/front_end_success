import React, { useState } from 'react';
import { Outlet, useLocation, Navigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

const DashboardLayout = () => {
    const { user, loading } = useAuth();
    const location = useLocation();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center bg-slate-50">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    const toggleSidebar = () => {
        if (window.innerWidth >= 1024) {
            setIsSidebarCollapsed(!isSidebarCollapsed);
        } else {
            setIsSidebarOpen(!isSidebarOpen);
        }
    };

    const getTitle = () => {
        switch (location.pathname) {
            case '/': return 'Dashboard';
            case '/contacts': return 'Contact Management';
            case '/messages': return 'Messages';
            case '/campaigns': return 'Campaigns';
            case '/admins': return 'Admin Management';
            case '/settings': return 'Settings';
            case '/scheduler': return 'Meetings Scheduler';
            default: return 'Dashboard';
        }
    };

    return (
        <div className="flex h-screen bg-slate-50 overflow-hidden">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                collapsed={isSidebarCollapsed}
            />

            {/* Overlay for mobile */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            <div className={`flex flex-1 flex-col min-w-0 transition-all duration-300 dark:bg-slate-950 ${isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
                <Header title={getTitle()} onMenuClick={toggleSidebar} />
                <main className="flex-1 overflow-y-auto p-4 md:p-6">
                    <div className="flex items-center gap-2 mb-6">
                        <h2 className="text-2xl font-bold text-[#1e293b] dark:text-white">{getTitle()}</h2>
                        <div className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-500 cursor-help dark:bg-slate-800 dark:text-slate-400">
                            <span className="text-[10px] font-bold">?</span>
                        </div>
                    </div>
                    <Outlet />
                </main>
            </div>
        </div>
    );
};

export default DashboardLayout;
