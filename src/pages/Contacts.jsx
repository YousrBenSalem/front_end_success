import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Plus, Upload, Download, MoreVertical, FileSpreadsheet, Loader2, X, Trash2, Edit2, ChevronLeft, ChevronRight, Calendar, Users } from 'lucide-react';
import * as XLSX from 'xlsx';
import contactService from '../services/contact';
import toast from 'react-hot-toast';
import { cn } from '../lib/utils';

// Utility for date formatting
const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
};

// Utility for phone formatting
const formatPhoneNumber = (phone) => {
    if (!phone) return null;
    const phoneStr = phone.toString();
    if (phoneStr.includes('#ERROR')) return null;

    // Remove all non-digit and non-plus characters
    let cleaned = phoneStr.replace(/[^0-9+]/g, '');

    // Check if it contains at least one digit
    if (!/\d/.test(cleaned)) return null;

    // Ensure it starts with + (fallback to +1 if missing)
    if (!cleaned.startsWith('+')) {
        cleaned = '+1' + cleaned;
    }

    return cleaned;
};

const Contacts = () => {
    // ... (keep usage same)

    // ... (inside ContactModal handleSubmit)

    // Updated handleSubmit in ContactModal
    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        // Format payload
        const payload = {
            ...formData,
            mobile: formatPhoneNumber(formData.mobile)
        };

        try {
            if (mode === 'edit') {
                await contactService.update(initialData._id, payload);
                toast.success('Contact updated');
            } else {
                await contactService.create(payload);
                toast.success('Contact added');
            }
            onSuccess();
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Operation failed');
        } finally {
            setIsLoading(false);
        }
    };

    // Updated handleFileUpload
    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setIsLoading(true);
        const reader = new FileReader();

        reader.onload = async (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                // Map columns
                const rawDataLen = data.length;
                const mappedData = data.map(row => ({
                    firstName: row['First Name'] || row['firstname'] || '',
                    lastName: row['Last Name'] || row['lastname'] || '',
                    mobile: formatPhoneNumber(row['Mobile'] || row['phone'] || ''),
                    companyName: row['Company Name'] || row['company'] || '',
                    email: row['Email Address'] || row['email'] || undefined,
                })).filter(c => c.firstName && c.mobile); // Basic validation

                const skippedCount = rawDataLen - mappedData.length;

                if (mappedData.length === 0) {
                    toast.error(`No valid contacts found. All ${rawDataLen} rows were skipped. Check headers (First Name, Mobile)`);
                } else {
                    const response = await contactService.createBulk(mappedData);
                    // If backend returns data array, use its length, otherwise use mappedData.length
                    const importedCount = response.data?.data?.length || mappedData.length;

                    if (skippedCount > 0) {
                        toast.success(`${importedCount} contacts imported successfully (${skippedCount} skipped due to missing Name/Phone)`);
                    } else {
                        toast.success(`${importedCount} contacts imported successfully`);
                    }

                    onSuccess();
                }
            } catch (error) {
                console.error(error);
                toast.error('Upload failed. Check file format.');
            } finally {
                setIsLoading(false);
            }
        };
        reader.readAsBinaryString(file);
    };
    // State
    const [contacts, setContacts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [searchField, setSearchField] = useState('all'); // Added state
    const [groupFilter, setGroupFilter] = useState(''); // NEW
    const [availableGroups, setAvailableGroups] = useState([]); // NEW

    // Debounce search term
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm]);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [totalContacts, setTotalContacts] = useState(0);

    // Filter & Modal State
    const [showFilter, setShowFilter] = useState(false);
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [optOutFilter, setOptOutFilter] = useState(false); // Added state
    const [showAddModal, setShowAddModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingContact, setEditingContact] = useState(null);
    const [selectedContacts, setSelectedContacts] = useState([]);
    const [isSelectAllTotal, setIsSelectAllTotal] = useState(false);

    const navigate = useNavigate();


    // ...

    // Fetch Data
    const fetchContacts = async () => {
        try {
            setLoading(true);
            const response = await contactService.getAll(
                page,
                limit,
                debouncedSearch,
                searchField === 'all' ? '' : searchField,
                startDate,
                endDate,
                optOutFilter ? 'true' : '', // Pass optOut filter if backend supports it or filter locally
                groupFilter // NEW
            );
            // Handling the new response structure { data, total, page, limit, totalPages }
            // Check if response.data exists (axios wrapper) or if response is the data
            const result = response.data || response;

            setContacts(result.data || []);
            setTotalPages(result.totalPages || 1);
            setTotalContacts(result.total || 0);
        } catch (error) {
            console.error("Failed to fetch contacts", error);
            toast.error("Failed to load contacts");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchContacts();
    }, [page, limit, debouncedSearch, searchField, optOutFilter, groupFilter]);

    useEffect(() => {
        const fetchGroups = async () => {
            try {
                const response = await contactService.getGroups();
                setAvailableGroups(response.data?.data || response.data || []);
            } catch (e) {
                console.error("Failed to fetch groups", e);
            }
        };
        fetchGroups();
    }, [showAddModal, showEditModal]);

    const applyFilters = () => {
        setPage(1);
        fetchContacts();
        setShowFilter(false);
    };

    const resetFilters = () => {
        setStartDate('');
        setEndDate('');
        setOptOutFilter(false);
        setGroupFilter('');
        setPage(1);
        fetchContacts(); // Fetch with empty dates
        setShowFilter(false);
    };

    // Handlers
    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this contact?')) return;
        try {
            await contactService.remove(id);
            toast.success('Contact deleted');
            fetchContacts();
            setSelectedContacts(prev => prev.filter(cid => cid !== id));
        } catch (error) {
            console.error(error);
            toast.error('Failed to delete contact');
        }
    };

    const handleBulkDelete = async () => {
        if (!window.confirm(`Are you sure you want to delete ${selectedContacts.length} contacts?`)) return;
        try {
            await contactService.removeBulk(selectedContacts);
            toast.success(`${selectedContacts.length} contacts deleted`);
            setSelectedContacts([]);
            fetchContacts();
        } catch (error) {
            console.error(error);
            toast.error('Failed to delete selected contacts');
        }
    };

    const handleEditClick = (contact) => {
        setEditingContact(contact);
        setShowEditModal(true);
    };

    const handleSelectContact = (id) => {
        setIsSelectAllTotal(false); // Any manual single change breaks "select all total"
        setSelectedContacts(prev =>
            prev.includes(id) ? prev.filter(cid => cid !== id) : [...prev, id]
        );
    };

    const handleSelectAllOnPage = () => {
        const contactIds = contacts.map(c => c._id);
        const allOnPageSelected = contactIds.every(id => selectedContacts.includes(id));

        if (allOnPageSelected) {
            setSelectedContacts(prev => prev.filter(id => !contactIds.includes(id)));
            setIsSelectAllTotal(false);
        } else {
            setSelectedContacts(prev => [...new Set([...prev, ...contactIds])]);
        }
    };

    const handleSelectAllTotal = () => {
        setIsSelectAllTotal(true);
        // We don't necessarily need to fetch all IDs here if the backend supports the flag,
        // but we'll fill selectedContacts with current page IDs for visual feedback
        const contactIds = contacts.map(c => c._id);
        setSelectedContacts(contactIds);
        toast.success(`All ${totalContacts} contacts selected`);
    };

    const handleGoToCampaign = () => {
        if (selectedContacts.length === 0 && !isSelectAllTotal) {
            toast.error("Please select at least one contact");
            return;
        }
        navigate('/campaigns', {
            state: {
                selectedContactIds: isSelectAllTotal ? [] : selectedContacts,
                isSelectAllTotal: isSelectAllTotal,
                totalCount: totalContacts
            }
        });
    };

    const handleExport = async () => {
        try {
            const response = await contactService.getAll(1, 10000, debouncedSearch, searchField === 'all' ? '' : searchField, startDate, endDate, optOutFilter ? 'true' : '', groupFilter);
            const allMatch = response.data?.data || response.data || [];
            if(allMatch.length === 0) return toast.error('No contacts to export');
            
            const exportData = allMatch.map(c => ({
                'First Name': c.firstName,
                'Last Name': c.lastName,
                'Email Address': c.email || '',
                'Mobile': c.mobile,
                'Company Name': c.companyName || '',
                'Group': c.group || '',
                'Opt Out': c.optOut ? 'Yes' : 'No',
                'Opt Out Reason': c.optOutReason || '',
                'Date Created': new Date(c.createdAt).toLocaleDateString()
            }));

            const ws = XLSX.utils.json_to_sheet(exportData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Contacts");
            XLSX.writeFile(wb, "Contacts_Export.xlsx");
            toast.success('Contacts exported successfully!');
        } catch (error) {
            console.error('Export failed', error);
            toast.error('Failed to export contacts');
        }
    };



    return (
        <div className="space-y-6">
            {/* Header Actions */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:max-w-md flex items-center">
                    <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400 z-10" />
                    <select
                        value={searchField}
                        onChange={(e) => setSearchField(e.target.value)}
                        className="absolute left-10 top-1.5 h-8 text-xs font-medium text-slate-600 bg-slate-100 border-none rounded focus:ring-0 cursor-pointer outline-none"
                        style={{ width: '85px' }}
                    >
                        <option value="all">All</option>
                        <option value="name">Name</option>
                        <option value="email">Email</option>
                        <option value="company">Company</option>
                        <option value="phone">msg/phone</option>
                    </select>
                    <input
                        type="text"
                        placeholder="Search..."
                        className="w-full rounded-lg border border-slate-200 py-2.5 pl-32 pr-4 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="flex gap-3 relative">


                    {/* Filter Button & Dropdown */}
                    <div className="relative">
                        <button
                            onClick={() => setShowFilter(!showFilter)}
                            className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors ${showFilter || (startDate || endDate) ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}
                        >
                            <Filter className="h-4 w-4" />
                            Filters {(startDate || endDate || optOutFilter) && '(Active)'}
                        </button>

                        {showFilter && (
                            <div className="absolute right-0 top-12 z-50 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                                <div className="mb-4">
                                    <h3 className="text-sm font-semibold text-slate-900">Filter by Date</h3>
                                </div>
                                <div className="space-y-3">
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-slate-500">Start Date</label>
                                        <input
                                            type="date"
                                            value={startDate}
                                            onChange={(e) => setStartDate(e.target.value)}
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-slate-500">End Date</label>
                                        <input
                                            type="date"
                                            value={endDate}
                                            onChange={(e) => setEndDate(e.target.value)}
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-slate-500">Group</label>
                                        <select
                                            value={groupFilter}
                                            onChange={(e) => setGroupFilter(e.target.value)}
                                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 bg-white"
                                        >
                                            <option value="">All Groups</option>
                                            {availableGroups.map((g, i) => (
                                                <option key={i} value={g}>{g}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="flex items-center gap-2 py-2">
                                        <input
                                            type="checkbox"
                                            id="optOutFilter"
                                            checked={optOutFilter}
                                            onChange={(e) => setOptOutFilter(e.target.checked)}
                                            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 h-4 w-4"
                                        />
                                        <label htmlFor="optOutFilter" className="text-sm font-medium text-slate-700 cursor-pointer">
                                            Show Opt-out Only
                                        </label>
                                    </div>
                                    <div className="flex gap-2 pt-2">
                                        <button
                                            onClick={resetFilters}
                                            className="flex-1 rounded-lg border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                                        >
                                            Clear
                                        </button>
                                        <button
                                            onClick={applyFilters}
                                            className="flex-1 rounded-lg bg-primary-600 py-2 text-xs font-medium text-white hover:bg-primary-700"
                                        >
                                            Apply
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <button
                        onClick={handleExport}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        <Download className="h-4 w-4" />
                        Export
                    </button>

                    <button
                        onClick={() => setShowAddModal(true)}
                        className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
                    >
                        <Plus className="h-4 w-4" />
                        Add Contact
                    </button>
                </div>
            </div>

            {/* Select All Total Banner */}
            {!loading && contacts.length > 0 && contacts.every(c => selectedContacts.includes(c._id)) && totalContacts > contacts.length && !isSelectAllTotal && (
                <div className="bg-primary-50 border border-primary-100 rounded-lg px-6 py-3 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center gap-2 text-sm text-primary-800">
                        <Users className="h-4 w-4" />
                        <span>All {contacts.length} contacts on this page are selected.</span>
                    </div>
                    <button
                        onClick={handleSelectAllTotal}
                        className="text-sm font-semibold text-primary-600 hover:text-primary-700 underline underline-offset-4"
                    >
                        Select all {totalContacts} contacts in the database
                    </button>
                </div>
            )}

            {isSelectAllTotal && (
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg px-6 py-3 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                    <div className="flex items-center gap-2 text-sm text-indigo-800">
                        <Users className="h-4 w-4" />
                        <span>All {totalContacts} contacts are currently selected.</span>
                    </div>
                    <button
                        onClick={() => {
                            setIsSelectAllTotal(false);
                            setSelectedContacts([]);
                        }}
                        className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 underline underline-offset-4"
                    >
                        Clear selection
                    </button>
                </div>
            )}

            {/* Contacts Table */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500">
                            <tr>
                                <th className="px-6 py-4 font-medium w-12 border-r border-slate-100">
                                    <div className="flex justify-center">
                                        <input
                                            type="checkbox"
                                            className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer h-4 w-4"
                                            checked={contacts.length > 0 && contacts.every(c => selectedContacts.includes(c._id))}
                                            onChange={handleSelectAllOnPage}
                                        />
                                    </div>
                                </th>
                                <th className="px-6 py-4 font-medium">Name</th>
                                <th className="px-6 py-4 font-medium">Company</th>
                                <th className="px-6 py-4 font-medium">Email</th>
                                <th className="px-6 py-4 font-medium">Group</th>
                                <th className="px-6 py-4 font-medium">Mobile</th>
                                <th className="px-6 py-4 font-medium flex items-center gap-1">
                                    Date Created
                                </th>
                                <th className="px-6 py-4 font-medium w-20">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {loading ? (
                                <tr>
                                    <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                                        <div className="flex justify-center items-center gap-2">
                                            <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
                                            <span>Loading contacts...</span>
                                        </div>
                                    </td>
                                </tr>
                            ) : contacts.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="px-6 py-12 text-center text-slate-500">
                                        No contacts found.
                                    </td>
                                </tr>
                            ) : (
                                contacts.map((contact) => (
                                    <tr key={contact._id} className={cn(
                                        "group transition-colors border-l-4",
                                        selectedContacts.includes(contact._id) ? 'bg-primary-50/50' : 'hover:bg-slate-50',
                                        contact.optOut ? "bg-red-50/50 hover:bg-red-50 border-l-red-500" : "border-l-transparent"
                                    )}>
                                        <td className="px-6 py-4 border-r border-slate-100">
                                            <div className="flex justify-center">
                                                <input
                                                    type="checkbox"
                                                    className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 cursor-pointer h-4 w-4"
                                                    checked={selectedContacts.includes(contact._id)}
                                                    onChange={() => handleSelectContact(contact._id)}
                                                />
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 font-medium text-slate-900">
                                            {contact.firstName} {contact.lastName}
                                            {contact.optOut && (
                                                <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-medium text-red-600 uppercase">
                                                    Opted Out
                                                </span>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">{contact.companyName || '-'}</td>
                                        <td className="px-6 py-4 text-slate-500">{contact.email}</td>
                                        <td className="px-6 py-4 text-slate-500">
                                            {contact.group ? (
                                                <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                                                    {contact.group}
                                                </span>
                                            ) : '-'}
                                        </td>
                                        <td className="px-6 py-4 text-slate-500">{contact.mobile}</td>
                                        <td className="px-6 py-4 text-slate-500 text-xs">
                                            {formatDate(contact.createdAt)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => handleEditClick(contact)} className="text-slate-400 hover:text-primary-600">
                                                    <Edit2 className="h-4 w-4" />
                                                </button>
                                                <button onClick={() => handleDelete(contact._id)} className="text-slate-400 hover:text-red-500">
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
                        Showing <span className="font-medium">{(page - 1) * limit + 1}</span> to <span className="font-medium">{Math.min(page * limit, totalContacts)}</span> of <span className="font-medium">{totalContacts}</span> results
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

            {/* Selection Action Bar */}
            {selectedContacts.length > 0 && (
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-40 flex items-center gap-6 rounded-full bg-slate-900 px-6 py-3 shadow-2xl animate-in fade-in slide-in-from-bottom-4">
                    <div className="flex items-center gap-3 border-r border-slate-700 pr-6">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-600 text-[10px] font-bold text-white">
                            {isSelectAllTotal ? totalContacts : selectedContacts.length}
                        </span>
                        <span className="text-sm font-medium text-white">Contacts selected</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={handleBulkDelete}
                            className="flex items-center gap-2 rounded-lg bg-red-600/20 text-red-500 hover:bg-red-600 hover:text-white px-4 py-2 text-sm font-semibold transition-all active:scale-95"
                        >
                            <Trash2 className="h-4 w-4" />
                            <span>Delete</span>
                        </button>
                        <button
                            onClick={() => setSelectedContacts([])}
                            className="text-sm font-medium text-slate-400 hover:text-white transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleGoToCampaign}
                            className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-primary-700 active:scale-95"
                        >
                            <span>Go to Campaigns</span>
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Modals */}
            {showAddModal && (
                <ContactModal
                    isOpen={showAddModal}
                    onClose={() => setShowAddModal(false)}
                    onSuccess={(newIds) => {
                        setShowAddModal(false);
                        if (newIds && Array.isArray(newIds)) {
                            setSelectedContacts(prev => [...new Set([...prev, ...newIds])]);
                        }
                        fetchContacts();
                    }}
                    mode="add"
                />
            )}

            {showEditModal && editingContact && (
                <ContactModal
                    isOpen={showEditModal}
                    onClose={() => {
                        setShowEditModal(false);
                        setEditingContact(null);
                    }}
                    onSuccess={() => {
                        setShowEditModal(false);
                        setEditingContact(null);
                        fetchContacts();
                    }}
                    mode="edit"
                    initialData={editingContact}
                />
            )}
        </div>
    );
};

// Reusable Contact Modal (Add/Edit)
const ContactModal = ({ isOpen, onClose, onSuccess, mode = 'add', initialData = null }) => {
    const [activeTab, setActiveTab] = useState('upload');
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        firstName: '', lastName: '', companyName: '', email: '', mobile: '', optOut: false, optOutReason: '', group: ''
    });

    useEffect(() => {
        if (mode === 'edit' && initialData) {
            setFormData({
                firstName: initialData.firstName || '',
                lastName: initialData.lastName || '',
                companyName: initialData.companyName || '',
                email: initialData.email || '',
                mobile: initialData.mobile || '',
                optOut: initialData.optOut || false,
                optOutReason: initialData.optOutReason || '',
                group: initialData.group || ''
            });
            setActiveTab('manual'); // Edit is always manual
        }
    }, [mode, initialData]);

    const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        // Format payload
        const payload = {
            ...formData,
            mobile: formatPhoneNumber(formData.mobile)
        };
        if (!payload.email) delete payload.email;

        try {
            if (mode === 'edit') {
                await contactService.update(initialData._id, payload);
                toast.success('Contact updated');
                onSuccess();
            } else {
                const result = await contactService.create(payload);
                toast.success('Contact added');
                // Pass the new contact ID back, handle both axios response styles
                const newId = result?.data?._id || result?._id;
                onSuccess(newId ? [newId] : []);
            }
        } catch (error) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Operation failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setIsLoading(true);
        const reader = new FileReader();

        reader.onload = async (evt) => {
            try {
                const bstr = evt.target.result;
                const wb = XLSX.read(bstr, { type: 'binary' });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];
                const data = XLSX.utils.sheet_to_json(ws);

                // Map columns
                const mappedData = data.map(row => ({
                    firstName: row['First Name'] || row['firstname'] || '',
                    lastName: row['Last Name'] || row['lastname'] || '',
                    mobile: formatPhoneNumber(row['Mobile'] || row['phone'] || ''),
                    companyName: row['Company Name'] || row['company'] || '',
                    email: row['Email Address'] || row['email'] || undefined,
                })).filter(c => c.firstName && c.mobile);

                const response = await contactService.createBulk(mappedData);
                const resultData = response.data?.data || response.data || response;
                const newIds = Array.isArray(resultData) ? resultData.map(c => c._id) : [];

                toast.success(`${mappedData.length} contacts imported`);
                onSuccess(newIds);
            } catch (error) {
                console.error(error);
                toast.error('Upload failed');
            } finally {
                setIsLoading(false);
            }
        };
        reader.readAsBinaryString(file);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden">
                <div className="border-b border-slate-100 flex items-center justify-between px-6 py-4">
                    <h2 className="text-lg font-semibold text-slate-900">{mode === 'edit' ? 'Edit Contact' : 'Add New Contact'}</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button>
                </div>

                {mode === 'add' && (
                    <div className="border-b border-slate-100 px-6">
                        <div className="flex gap-6">

                            <button
                                className={`border-b-2 py-3 text-sm font-medium transition-colors ${activeTab === 'upload' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                                onClick={() => setActiveTab('upload')}
                            >
                                Upload Excel
                            </button>
                            <button
                                className={`border-b-2 py-3 text-sm font-medium transition-colors ${activeTab === 'manual' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                                onClick={() => setActiveTab('manual')}
                            >
                                Manual Entry
                            </button>
                        </div>
                    </div>
                )}

                <div className="p-6">
                    {activeTab === 'manual' ? (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">First Name</label>
                                    <input name="firstName" value={formData.firstName} onChange={handleInputChange} required type="text" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500" />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Last Name</label>
                                    <input name="lastName" value={formData.lastName} onChange={handleInputChange} required type="text" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500" />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Company Name</label>
                                    <input name="companyName" value={formData.companyName} onChange={handleInputChange} type="text" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500" />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Mobile</label>
                                    <input name="mobile" value={formData.mobile} onChange={handleInputChange} required type="text" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500" />
                                </div>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Email Address</label>
                                <input name="email" value={formData.email} onChange={handleInputChange} type="email" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500" />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Group (Optional)</label>
                                <input name="group" value={formData.group} onChange={handleInputChange} type="text" placeholder="e.g. VIP, Prospects" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500" />
                            </div>
                            <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-50 border border-slate-100">
                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="optOut"
                                        name="optOut"
                                        checked={formData.optOut}
                                        onChange={(e) => setFormData({ ...formData, optOut: e.target.checked, optOutDate: e.target.checked ? new Date() : null })}
                                        className="rounded border-slate-300 text-red-600 focus:ring-red-500 h-4 w-4"
                                    />
                                    <label htmlFor="optOut" className="text-sm font-semibold text-slate-900 cursor-pointer">
                                        Opt-out this contact
                                    </label>
                                </div>
                                {formData.optOut && (
                                    <input
                                        name="optOutReason"
                                        value={formData.optOutReason}
                                        onChange={handleInputChange}
                                        placeholder="Reason (e.g. STOP)"
                                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                                    />
                                )}
                            </div>
                            <div className="pt-2">
                                <button type="submit" disabled={isLoading} className="w-full rounded-lg bg-primary-600 py-2.5 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
                                    {isLoading ? <Loader2 className="mx-auto h-5 w-5 animate-spin" /> : (mode === 'edit' ? 'Update Contact' : 'Save Contact')}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 py-12 text-center">
                            <div className="mb-4 rounded-full bg-primary-50 p-3 text-primary-600"><FileSpreadsheet className="h-6 w-6" /></div>
                            <h3 className="text-sm font-medium text-slate-900">Upload Contact List</h3>
                            <label className="mt-4 cursor-pointer rounded-lg bg-white px-4 py-2 text-sm font-medium text-primary-600 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50">
                                Browse Files
                                <input type="file" className="hidden" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} />
                            </label>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Contacts;
