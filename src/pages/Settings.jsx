import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import userService from '../services/user';
import toast from 'react-hot-toast';
import { User, Lock, Save, Loader2 } from 'lucide-react';

const Settings = () => {
    const { user, updateUser } = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    // Profile Form
    const [profileForm, setProfileForm] = useState({
        name: '',
        email: ''
    });

    // Password Form
    const [passwordForm, setPasswordForm] = useState({
        password: '',
        confirmPassword: ''
    });

    useEffect(() => {
        if (user) {
            setProfileForm({
                name: user.name || '',
                email: user.email || ''
            });
        }
    }, [user]);

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            const response = await userService.update(user._id, {
                name: profileForm.name
            });

            // Extract the updated fields from the backend response
            const updatedData = response.data || response;

            // Update the AuthContext (and localStorage)
            updateUser({ name: updatedData.name || profileForm.name });

            toast.success('Profile updated successfully');
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to update profile');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdatePassword = async (e) => {
        e.preventDefault();

        if (passwordForm.password.length < 6) {
            return toast.error('Password must be at least 6 characters');
        }
        if (passwordForm.password !== passwordForm.confirmPassword) {
            return toast.error('Passwords do not match');
        }

        setIsLoading(true);
        try {
            await userService.update(user._id, {
                password: passwordForm.password
            });
            toast.success('Password updated successfully');
            setPasswordForm({ password: '', confirmPassword: '' });
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to update password');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="space-y-6 max-w-4xl mx-auto">

            {/* Profile Section */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
                    <User className="h-5 w-5 text-primary-600" />
                    <h2 className="text-lg font-semibold text-slate-800">Profile Information</h2>
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-lg">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Display Name</label>
                        <input
                            type="text"
                            value={profileForm.name}
                            onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Email Address</label>
                        <input
                            type="email"
                            value={profileForm.email}
                            disabled
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none bg-slate-50 text-slate-500 cursor-not-allowed"
                        />
                        <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
                    >
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Save Changes
                    </button>
                </form>
            </div>

            {/* Password Section */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm p-6">
                <div className="flex items-center gap-2 mb-6 border-b border-slate-100 pb-4">
                    <Lock className="h-5 w-5 text-primary-600" />
                    <h2 className="text-lg font-semibold text-slate-800">Change Password</h2>
                </div>

                <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-lg">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">New Password</label>
                        <input
                            type="password"
                            value={passwordForm.password}
                            onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            placeholder="Min 6 characters"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Confirm Password</label>
                        <input
                            type="password"
                            value={passwordForm.confirmPassword}
                            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            placeholder="Confirm new password"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Update Password
                    </button>
                </form>
            </div>
        </div>
    );
};

export default Settings;
