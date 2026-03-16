import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import authService from '../services/auth';

const ForgotPassword = () => {
    const [email, setEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            await authService.ForgotPassword(email);
            toast.success('Reset link sent to your email');
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || 'Failed to send reset link');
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
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Forgot password?</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">No worries, we'll send you reset instructions.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Email address</label>
                    <div className="relative">
                        <Mail className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary-500 focus:bg-white focus:ring-1 focus:ring-primary-500 dark:bg-slate-800 dark:border-slate-700 dark:text-white dark:focus:bg-slate-900"
                            placeholder="admin@example.com"
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isLoading}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-primary-600 dark:hover:bg-primary-500"
                >
                    {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send Reset Link'}
                </button>
            </form>

            <div className="mt-6 text-center">
                <Link to="/login" className="flex items-center justify-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-primary-600 dark:text-slate-400 dark:hover:text-primary-400">
                    <ArrowLeft className="h-4 w-4" />
                    Back to log in
                </Link>
            </div>
        </div>
    );
};

export default ForgotPassword;
