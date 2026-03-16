import React, { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, UserCog, Settings, LogOut, MessageSquare, X, Send, Search, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';

const Sidebar = ({ isOpen, onClose, collapsed }) => {
    const { logout, user } = useAuth();
    const location = useLocation();

    // Close sidebar when route changes on mobile
    useEffect(() => {
        if (isOpen) onClose();
    }, [location.pathname]);

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
        { icon: MessageSquare, label: 'Messages', path: '/messages' },
        { icon: Send, label: 'Campaigns', path: '/campaign-list' },
        { icon: Users, label: 'Contacts', path: '/contacts' },
        { icon: Calendar, label: 'Scheduler', path: '/scheduler' },
    ];

    if (user?.role === 'super') {
        navItems.push({ icon: UserCog, label: 'Admins', path: '/admins' });
    }

    return (
        <aside className={cn(
            "fixed left-0 top-0 z-40 h-screen border-r border-slate-200 bg-white shadow-sm transition-all duration-300 ease-in-out dark:bg-slate-950 dark:border-slate-800",
            collapsed ? "w-20" : "w-64",
            isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}>
            <div className="flex h-full flex-col">
                {/* Logo */}
                <div className={cn(
                    "flex h-16 items-center px-6 border-b border-slate-100 dark:border-slate-800",
                    collapsed ? "justify-center" : "justify-between"
                )}>
                    <div className="flex items-center gap-2 font-bold text-2xl text-slate-900 dark:text-white">
                        <span className="text-3xl">S</span>
                        {!collapsed && <span>uccess</span>}
                    </div>
                    {!collapsed && (
                        <button
                            onClick={onClose}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    )}
                </div>

                {/* User Profile Info - From Screenshot */}
                {!collapsed && (
                    <div className="px-6 py-6 border-b border-slate-100 dark:border-slate-800 text-center">
                        <div className="mx-auto mb-3 h-16 w-16 overflow-hidden rounded-full border-4 border-orange-500 bg-slate-200 dark:bg-slate-800">
                            {/* Placeholder for image from screenshot */}
                            <div className="flex h-full w-full items-center justify-center text-slate-500 font-bold text-xl uppercase">
                                {user?.name?.toString()?.substring(0, 2) || 'JA'}
                            </div>
                        </div>
                        <h3 className="font-bold text-slate-900 dark:text-white">{user?.name || 'Jop Abalos'}</h3>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 capitalize">{user?.role || 'Admin'}</p>
                    </div>
                )}

                {/* Navigation */}
                <nav className="flex-1 overflow-y-auto px-3 py-4 custom-scrollbar">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.label + item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                cn(
                                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                                    isActive
                                        ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-white"
                                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200",
                                    collapsed && "justify-center px-2"
                                )
                            }
                            title={collapsed ? item.label : undefined}
                        >
                            <item.icon className="h-5 w-5 shrink-0" />
                            {!collapsed && <span>{item.label}</span>}
                        </NavLink>
                    ))}

                </nav>
            </div>
        </aside>
    );
};

export default Sidebar;
