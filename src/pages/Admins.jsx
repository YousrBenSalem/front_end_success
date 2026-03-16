import React, { useState, useEffect } from 'react';
import { UserPlus, Trash2, Shield, Loader2, X, Search, Edit2, ChevronLeft, ChevronRight, Filter } from 'lucide-react';
import userService from '../services/user';
import toast from 'react-hot-toast';

const Admins = () => {
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);

    // Pagination & Search & Filter
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [totalAdmins, setTotalAdmins] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState(''); // '' means all
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Modal State
    const [showModal, setShowModal] = useState(false);
    const [editingAdmin, setEditingAdmin] = useState(null);

    // Debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setPage(1);
        }, 500);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    // Data Fetching
    const fetchAdmins = async () => {
        try {
            setLoading(true);
            const response = await userService.getAll(page, limit, debouncedSearch, roleFilter);
            const result = response.data || response;

            setAdmins(result.data || []);
            setTotalPages(result.totalPages || 1);
            setTotalAdmins(result.total || 0);
        } catch (error) {
            console.error(error);
            toast.error('Failed to load admins');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAdmins();
    }, [page, limit, debouncedSearch, roleFilter]);

    // Handlers
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this user?')) return;
        try {
            await userService.remove(id);
            toast.success('User deleted');
            fetchAdmins();
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Failed to delete user');
        }
    };

    const handleEditClick = (admin) => {
        setEditingAdmin(admin);
        setShowModal(true);
    };

    const handleSuccess = () => {
        fetchAdmins();
        setShowModal(false);
        setEditingAdmin(null);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
                <button
                    onClick={() => { setEditingAdmin(null); setShowModal(true); }}
                    className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700"
                >
                    <UserPlus className="h-4 w-4" />
                    Add Admin
                </button>
            </div>

            {/* Filters */}
            <div className="flex flex-col gap-4 sm:flex-row">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search name or email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 bg-white"
                    />
                </div>
                <div className="w-full sm:w-48">
                    <select
                        value={roleFilter}
                        onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary-500"
                    >
                        <option value="">All Roles</option>
                        <option value="admin">Admin</option>
                        <option value="super">Super Admin</option>
                    </select>
                </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                            <tr>
                                <th className="px-6 py-4 font-medium">Name</th>
                                <th className="px-6 py-4 font-medium">Email</th>
                                <th className="px-6 py-4 font-medium">Role</th>
                                <th className="px-6 py-4 font-medium">Created At</th>
                                <th className="px-6 py-4 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        <div className="flex justify-center items-center gap-2">
                                            <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
                                            <span>Loading users...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : admins.length === 0 ? (
                                <tr>
                                    <td colSpan="5" className="px-6 py-12 text-center text-slate-500">
                                        No users found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                admins.map(admin => (
                                    <tr key={admin._id} className="hover:bg-slate-50 group">
                                        <td className="px-6 py-4 font-medium text-slate-900">{admin.name}</td>
                                        <td className="px-6 py-4 text-slate-500">{admin.email}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-1.5">
                                                <Shield className="h-4 w-4 text-slate-400" />
                                                <span className="capitalize text-slate-700">{admin.role}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {new Date(admin.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => handleEditClick(admin)} className="text-slate-400 hover:text-primary-600">
                                                    <Edit2 className="h-4 w-4" />
                                                </button>
                                                <button onClick={() => handleDelete(admin._id)} className="text-slate-400 hover:text-red-500">
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
                {/* Pagination */}
                <div className="border-t border-slate-200 px-6 py-4 flex items-center justify-between">
                    <div className="text-sm text-slate-500">
                        Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to <span className="font-medium">{Math.min(page * limit, totalAdmins)}</span> of <span className="font-medium">{totalAdmins}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="text-sm font-medium text-slate-700">Page {page} of {totalPages}</span>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {showModal && (
                <AdminModal
                    onClose={() => { setShowModal(false); setEditingAdmin(null); }}
                    onSuccess={handleSuccess}
                    mode={editingAdmin ? 'edit' : 'create'}
                    initialData={editingAdmin}
                />
            )}
        </div>
    );
};

const AdminModal = ({ onClose, onSuccess, mode = 'create', initialData = null }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        role: 'admin',
    });

    useEffect(() => {
        if (mode === 'edit' && initialData) {
            setForm({
                name: initialData.name,
                email: initialData.email,
                role: initialData.role,
                password: '' // Password blank on edit
            });
        }
    }, [mode, initialData]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            if (mode === 'edit') {
                const payload = { ...form };
                if (!payload.password) delete payload.password; // Don't send empty password
                await userService.update(initialData._id, payload);
                toast.success('User updated successfully');
            } else {
                await userService.create(form);
                toast.success('User created successfully');
            }
            onSuccess();
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Operation failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md overflow-hidden rounded-xl bg-white shadow-2xl">
                <div className="border-b border-slate-100 flex items-center justify-between px-6 py-4">
                    <h3 className="text-lg font-bold text-slate-900">{mode === 'edit' ? 'Edit Admin' : 'Add New Admin'}</h3>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
                </div>
                <div className="p-6">
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700">Name</label>
                            <input
                                type="text" required
                                value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                            <input
                                type="email" required
                                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700">
                                Password {mode === 'edit' && <span className="font-normal text-slate-400">(Leave blank to keep current)</span>}
                            </label>
                            <input
                                type="password"
                                required={mode === 'create'}
                                minLength={6}
                                value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700">Role</label>
                            <select
                                value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            >
                                <option value="admin">Admin</option>
                                <option value="super">Super Admin</option>
                            </select>
                        </div>

                        <div className="flex justify-end gap-3 mt-6">
                            <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">Cancel</button>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50"
                            >
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (mode === 'edit' ? 'Update User' : 'Create User')}
                            </button>
                        </div>
                    </form>
                </div>
            </div >
        </div >
    );
};

export default Admins;
