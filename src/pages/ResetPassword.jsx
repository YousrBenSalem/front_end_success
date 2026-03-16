import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Lock, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import authService from '../services/auth';

const ResetPassword = () => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { token } = useParams();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        setIsLoading(true);

        try {
            await authService.ResetPassword(token, password);
            toast.success('Password reset successfully');
            navigate('/login');
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || 'Failed to reset password');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="bg-white px-8 py-10 border border-slate-200 shadow-sm sm:rounded-xl md:px-12 dark:bg-slate-900 dark:border-slate-800">
            <div className="mb-8 text-center">
                <div className="flex items-center justify-center gap-2 font-bold text-2xl text-slate-900 dark:text-white mb-2">
                    <span className="text-3xl">S</span>
                    <span>uccess</span>
                </div>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Set new password</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Must be at least 8 characters.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">New Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            minLength={6}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary-500 focus:bg-white focus:ring-1 focus:ring-primary-500 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:bg-slate-900"
                            placeholder="••••••••"
                        />
                    </div>
                </div>

                <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Confirm Password</label>
                    <div className="relative">
                        <Lock className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                        <input
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                            minLength={6}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary-500 focus:bg-white focus:ring-1 focus:ring-primary-500 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:bg-slate-900"
                            placeholder="••••••••"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-primary-600 dark:hover:bg-primary-500"
                >
                    {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Reset password'}
                </button>
            </form>
        </div>
    );
};

export default ResetPassword;
