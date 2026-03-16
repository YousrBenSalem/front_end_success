import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, Search, Menu, Moon, Sun, Settings, LogOut, ChevronDown } from 'lucide-react';

const Header = ({ title, onMenuClick }) => {
    const { user, logout } = useAuth();
    const [isProfileOpen, setIsProfileOpen] = React.useState(false);
    const [isDark, setIsDark] = React.useState(false);

    React.useEffect(() => {
        if (isDark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [isDark]);

    return (
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/80 px-4 md:px-6 backdrop-blur-sm dark:bg-slate-900/80 dark:border-slate-800">
            <div className="flex items-center gap-3">
                <button
                    onClick={onMenuClick}
                    className="p-2 -ml-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                    <Menu className="h-5 w-5" />
                </button>
            </div>

            <div className="ml-auto flex items-center gap-4">

                {/* Dark Mode Toggle */}
                <button
                    onClick={() => setIsDark(!isDark)}
                    className="flex items-center gap-2 text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                >
                    {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                    <span className="text-sm font-medium hidden md:block">{isDark ? 'Light' : 'Dark'}</span>
                </button>

                {/* Profile Dropdown */}
                <div className="relative border-l border-slate-200 pl-4 dark:border-slate-800">
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className="flex items-center gap-2 hover:bg-slate-50 rounded-lg p-1.5 transition-colors dark:hover:bg-slate-800"
                    >
                        <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-semibold dark:bg-primary-900 dark:text-primary-300">
                            {user?.name?.toString()?.charAt(0) || 'U'}
                        </div>
                        <div className="text-right hidden md:block">
                            {/* <p className="text-sm font-medium text-slate-900">{user?.name}</p> */}
                        </div>
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                    </button>

                    {isProfileOpen && (
                        <>
                            <div
                                className="fixed inset-0 z-10"
                                onClick={() => setIsProfileOpen(false)}
                            />
                            <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg z-20 dark:bg-slate-900 dark:border-slate-800">
                                <div className="px-3 py-2 border-b border-slate-100 mb-1 dark:border-slate-800">
                                    <p className="font-semibold text-slate-900 dark:text-slate-100">{user?.name}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{user?.role || 'User'}</p>
                                </div>
                                <Link
                                    to="/settings"
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                                    onClick={() => setIsProfileOpen(false)}
                                >
                                    <Settings className="h-4 w-4" />
                                    Settings
                                </Link>
                                <button
                                    onClick={logout}
                                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                >
                                    <LogOut className="h-4 w-4" />
                                    Logout
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
};

export default Header;
