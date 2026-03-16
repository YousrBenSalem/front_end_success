import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { Send, Mail, MessageSquare, CheckCircle, Loader2, Users } from 'lucide-react';
import { CreateCampaign, GetCampaignStatus, GetCampaigns } from '../services/campaign';
import contactService from '../services/contact';
import { read, utils } from 'xlsx';
import toast from 'react-hot-toast';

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

const Campaigns = () => {
    const { state } = useLocation();
    const navigate = useNavigate();
    const { contacts, addCampaign } = useData();

    // State
    const [step, setStep] = useState(1); // 1: Compose, 2: Sending, 3: Success
    const [formData, setFormData] = useState({
        name: '',
        type: 'sms', // sms | email
        message: '',
        subject: '', // for email
        isGroup: false
    });
    const [recipients, setRecipients] = useState([]);
    const [isSending, setIsSending] = useState(false);
    const [sentRecipientsCount, setSentRecipientsCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [toggles, setToggles] = useState({
        filterChannels: false,
        disableClaims: false,
        timeZoneScheduling: false
    });
    const [isPolling, setIsPolling] = useState(false);
    const [currentCampaignId, setCurrentCampaignId] = useState(null);
    const [allCampaigns, setAllCampaigns] = useState([]);
    const [selectedCampaignToLoad, setSelectedCampaignToLoad] = useState('');

    useEffect(() => {
        const fetchCampaigns = async () => {
            try {
                const response = await GetCampaigns(1, 100);
                const data = response.data || response;
                setAllCampaigns(Array.isArray(data) ? data : (data.data || []));
            } catch (error) {
                console.error("Failed to fetch campaigns:", error);
            }
        };
        fetchCampaigns();
    }, []);

    // Load recipients from navigation state
    useEffect(() => {
        if (state?.selectedContactIds) {
            const selectedIds = state.selectedContactIds;

            // If select all is true, we don't need to filter detailed contacts for display
            // as the backend will handle fetching all of them.
            if (state.isSelectAllTotal) {
                setRecipients([]);
                return;
            }

            // Best effort match
            let matches = contacts.filter(c => selectedIds.includes(c.id || c._id));

            if (matches.length < selectedIds.length) {
                // If we don't have all details, create placeholders for the summary
                const missingIds = selectedIds.filter(id => !matches.find(m => (m.id || m._id) === id));
                const placeholders = missingIds.map(id => ({ _id: id, firstName: 'Selected', lastName: 'Contact' }));
                setRecipients([...matches, ...placeholders]);
            } else {
                setRecipients(matches);
            }
        }
    }, [state, contacts]);

    const handleSend = async () => {
        console.log("Campaign creation started - v2 (Waiting for n8n)");
        if (!formData.name) {
            toast.error("Please enter a campaign name");
            return;
        }
        if (!formData.isGroup && !formData.message) {
            toast.error("Please enter message content");
            return;
        }
        if (recipients.length === 0 && !state?.isSelectAllTotal) {
            toast.error("Please add at least one recipient");
            return;
        }

        setIsSending(true);
        setStep(2);

        try {
            const payload = {
                name: formData.name,
                campaignType: formData.type,
                messageContent: formData.message,
                subject: formData.subject,
                selectedContactIds: recipients.map(r => r.id || r._id),
                filterChannels: toggles.filterChannels,
                disableClaims: toggles.disableClaims,
                timeZoneScheduling: toggles.timeZoneScheduling,
                isSelectAll: state?.isSelectAllTotal || false,
                isGroup: formData.isGroup
            };

            const result = await CreateCampaign(payload);

            if (result.status === 'processing' || result.status === 'pending') {
                setCurrentCampaignId(result.data?._id || result.campaign?._id);
                setIsPolling(true);
                // Keep step 2 (Sending) but we are now polling
            } else {
                // Synchronous success
                setSentRecipientsCount(result.recipientsCount || (state?.isSelectAllTotal ? state.totalCount : recipients.length));
                if (addCampaign) addCampaign(result.data || result.campaign);

                if (formData.isGroup) {
                    toast.success("Contact group saved successfully!");
                    navigate('/campaign-list');
                } else {
                    setStep(3);
                }
                setIsSending(false);
            }
        } catch (error) {
            console.error("Failed to send campaign:", error);
            toast.error(error.response?.data?.message || "Failed to initiate campaign");
            setStep(1);
            setIsSending(false);
        }
    };

    // Polling logic
    useEffect(() => {
        let interval;
        if (isPolling && currentCampaignId) {
            interval = setInterval(async () => {
                try {
                    const response = await GetCampaignStatus(currentCampaignId);
                    const campaign = response.data || response;

                    if (campaign.status === 'completed') {
                        setSentRecipientsCount(campaign.processedRecipients || (state?.isSelectAllTotal ? state.totalCount : recipients.length));
                        if (addCampaign) addCampaign(campaign);
                        setStep(3);
                        setIsPolling(false);
                        setIsSending(false);
                        clearInterval(interval);
                    } else if (campaign.status === 'failed') {
                        toast.error("Campaign processing failed on n8n side.");
                        setStep(1);
                        setIsPolling(false);
                        setIsSending(false);
                        clearInterval(interval);
                    }
                } catch (error) {
                    console.error("Polling error:", error);
                }
            }, 3000);
        }
        return () => clearInterval(interval);
    }, [isPolling, currentCampaignId, recipients.length, addCampaign]);

    if (step === 3) {
        return (
            <div className="flex h-[calc(100vh-8rem)] flex-col items-center justify-center text-center">
                <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-600">
                    <CheckCircle className="h-10 w-10" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">Campaign Sent Successfully!</h2>
                <p className="mt-2 text-slate-500">
                    Your campaign "{formData.name}" has been sent to {sentRecipientsCount} recipients.
                </p>
                <div className="mt-8 flex gap-4">
                    <button
                        onClick={() => navigate('/')}
                        className="rounded-lg bg-slate-100 px-6 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-200"
                    >
                        Go to Dashboard
                    </button>
                    <button
                        onClick={() => {
                            setStep(1);
                            setFormData({ ...formData, name: '', message: '', subject: '' });
                        }}
                        className="rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
                    >
                        Send Another
                    </button>
                </div>
            </div>
        );
    }

    if (step === 2) {
        return (
            <div className="flex h-[calc(100vh-8rem)] flex-col items-center justify-center text-center">
                <div className="mb-4">
                    <Loader2 className="h-12 w-12 text-primary-600 animate-spin mx-auto" />
                </div>
                <h2 className="text-xl font-semibold text-slate-900">
                    {isPolling ? "Processing in Background..." : "Sending Campaign..."}
                </h2>
                <p className="mt-1 text-slate-500">
                    {isPolling
                        ? "The campaign is taking a bit longer to process. You can wait here or check the list later."
                        : "Please wait while we process your request."}
                </p>
                <p className="mt-4 text-sm text-slate-500">
                    Sending {formData.type.toUpperCase()} to {state?.isSelectAllTotal ? state.totalCount : recipients.length} recipients...
                </p>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-4xl space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-slate-900">Create Campaign</h1>
            </div>

            {/* Campaign Options & Upload Contacts Section */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="grid gap-8 md:grid-cols-1">
                    {/* Left side: Upload */}
                    <div className="space-y-6">
                        <div className="space-y-1">
                            <p className="text-sm font-semibold text-orange-400">Upload a list before you send your campaign</p>
                            <button
                                onClick={() => {
                                    const csvContent = "firstName,lastName,email,mobile\nJohn,Doe,john@example.com,1234567890\nJane,Smith,jane@example.com,0987654321";
                                    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                                    const url = URL.createObjectURL(blob);
                                    const link = document.createElement("a");
                                    link.setAttribute("href", url);
                                    link.setAttribute("download", "contact_template.csv");
                                    link.click();
                                }}
                                className="text-sm font-medium text-blue-600 hover:underline"
                            >
                                Download Contact Excel Template
                            </button>
                            <span className="text-slate-300 mx-1">|</span>
                            <button
                                onClick={() => navigate('/contacts')}
                                className="text-sm font-medium text-primary-600 hover:underline"
                            >
                                Select from existing Contacts
                            </button>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700">Load contacts from existing Group/Campaign</label>
                            <select
                                value={selectedCampaignToLoad}
                                onChange={async (e) => {
                                    const campId = e.target.value;
                                    setSelectedCampaignToLoad(campId);
                                    if (campId) {
                                        try {
                                            // Fetch full detail with populated contacts
                                            const response = await GetCampaignStatus(campId);
                                            const selectedCamp = response.data || response;
                                            if (selectedCamp && selectedCamp.contacts) {
                                                const newRecipients = selectedCamp.contacts.map(c => {
                                                    if (typeof c === 'object') return { ...c, id: c._id };
                                                    return { _id: c, id: c, firstName: 'Selected', lastName: 'Contact' };
                                                });
                                                setRecipients(newRecipients);
                                                toast.success(`Loaded ${newRecipients.length} contacts from ${selectedCamp.name}`);
                                            }
                                        } catch (err) {
                                            console.error("Failed to load campaign contacts:", err);
                                            toast.error("Failed to load contacts for this campaign");
                                        }
                                    }
                                }}
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary-500"
                            >
                                <option value="">Select a campaign...</option>
                                {allCampaigns.map(c => (
                                    <option key={c._id} value={c._id}>{c.name} ({c.isGroup ? 'Group' : 'Campaign'})</option>
                                ))}
                            </select>
                        </div>

                        <div className="relative flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 transition-colors hover:border-primary-400 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-800">
                            <input
                                type="file"
                                className="absolute inset-0 opacity-0 cursor-pointer"
                                accept=".csv,.xlsx,.xls"
                                onChange={async (e) => {
                                    const file = e.target.files[0];
                                    if (!file) return;

                                    setIsLoading(true);
                                    const reader = new FileReader();
                                    reader.onload = async (evt) => {
                                        try {
                                            const bstr = evt.target.result;
                                            const wb = read(bstr, { type: 'binary' });
                                            const wsname = wb.SheetNames[0];
                                            const ws = wb.Sheets[wsname];
                                            const data = utils.sheet_to_json(ws);

                                            if (data.length === 0) {
                                                toast.error("The file is empty or invalid.");
                                                return;
                                            }

                                            // Map columns and validate
                                            const rawDataLen = data.length;
                                            const mappedData = data.map(row => ({
                                                firstName: row['First Name'] || row['firstName'] || row['Name'] || 'Contact',
                                                lastName: row['Last Name'] || row['lastName'] || '',
                                                email: row['Email Address'] || row['email'] || '',
                                                mobile: formatPhoneNumber(row['Mobile'] || row['mobile'] || row['phone'] || row['Phone'] || ''),
                                            })).filter(c => c.firstName && c.mobile);

                                            const skippedCount = rawDataLen - mappedData.length;

                                            if (mappedData.length === 0) {
                                                toast.error(`No valid contacts found. All ${rawDataLen} rows were skipped. Check headers (First Name, Mobile) and ensure phone numbers are valid.`);
                                            } else {
                                                // Persist to backend
                                                try {
                                                    const response = await contactService.createBulk(mappedData);
                                                    const savedContacts = response.data?.data || response.data || [];

                                                    const mappedRecipients = savedContacts.map(c => ({
                                                        id: c._id,
                                                        firstName: c.firstName,
                                                        lastName: c.lastName,
                                                        email: c.email,
                                                        mobile: c.mobile
                                                    }));

                                                    setRecipients(mappedRecipients);

                                                    if (skippedCount > 0) {
                                                        toast.success(`${mappedRecipients.length} contacts imported successfully (${skippedCount} skipped due to missing Name/Phone or #ERROR)`);
                                                    } else {
                                                        toast.success(`${mappedRecipients.length} contacts imported and saved successfully`);
                                                    }
                                                } catch (err) {
                                                    console.error("Bulk create error:", err);
                                                    toast.error(err.response?.data?.message || "Failed to save contacts to database");
                                                }
                                            }
                                        } catch (err) {
                                            console.error("Upload error:", err);
                                            toast.error("Failed to parse file. Please use the template.");
                                        } finally {
                                            setIsLoading(false);
                                        }
                                    };
                                    reader.readAsBinaryString(file);
                                }}
                            />
                            <div className="text-center">
                                <h3 className="text-base font-bold text-slate-900 dark:text-white">Upload Contact List</h3>
                                <p className="mt-1 text-sm text-slate-500">Drop your Excel or CSV file here, or click to browse</p>
                                <p className="mt-4 text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                                    Supported formats: Excel, CSV
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Main Form */}
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                    <div className="space-y-6">
                        <div>
                            <label className="mb-1.5 block text-sm font-medium text-slate-700">Campaign Name</label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g. Summer Sale Promo"
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                            />
                        </div>

                        <div>
                            <label className="mb-3 block text-sm font-medium text-slate-700">Campaign Type</label>
                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={() => setFormData({ ...formData, type: 'sms' })}
                                    className={`flex items-center justify-center gap-3 rounded-xl border p-4 transition-all ${formData.type === 'sms'
                                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                                        : 'border-slate-200 bg-white hover:bg-slate-50'
                                        }`}
                                >
                                    <MessageSquare className="h-5 w-5" />
                                    <span className="font-medium">SMS</span>
                                </button>
                                <button
                                    onClick={() => setFormData({ ...formData, type: 'email' })}
                                    className={`flex items-center justify-center gap-3 rounded-xl border p-4 transition-all ${formData.type === 'email'
                                        ? 'border-primary-600 bg-primary-50 text-primary-700'
                                        : 'border-slate-200 bg-white hover:bg-slate-50'
                                        }`}
                                >
                                    <Mail className="h-5 w-5" />
                                    <span className="font-medium">Email</span>
                                </button>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 mt-4 p-3 bg-blue-50 border border-blue-100 rounded-lg">
                            <input
                                type="checkbox"
                                id="isGroup"
                                checked={formData.isGroup}
                                onChange={(e) => setFormData({ ...formData, isGroup: e.target.checked })}
                                className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                            />
                            <label htmlFor="isGroup" className="text-sm font-medium text-blue-900">
                                Save as Contact Group only (Don't send messages now)
                            </label>
                        </div>

                        {!formData.isGroup && formData.type === 'email' && (
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Email Subject</label>
                                <input
                                    type="text"
                                    value={formData.subject}
                                    onChange={e => setFormData({ ...formData, subject: e.target.value })}
                                    placeholder="Enter email subject..."
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                                />
                            </div>
                        )}

                        {!formData.isGroup && (
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-slate-700">Message Content</label>
                                <textarea
                                    value={formData.message}
                                    onChange={e => setFormData({ ...formData, message: e.target.value })}
                                    rows={6}
                                    placeholder={formData.type === 'sms' ? "Type your SMS message here..." : "Type your email content here..."}
                                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                                />
                                <p className="mt-1.5 text-xs text-slate-500 text-right">
                                    {formData.message.length} characters
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Sidebar Summary */}
                <div className="space-y-6">
                    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h3 className="font-semibold text-slate-900">Summary</h3>
                        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Recipients</span>
                                <span className="font-medium text-slate-900">{state?.isSelectAllTotal ? state.totalCount : recipients.length}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Type</span>
                                <span className="font-medium uppercase text-slate-900">{formData.type}</span>
                            </div>
                            {/* <div className="flex justify-between">
                                <span className="text-slate-500">Estimated Cost</span>
                                <span className="font-medium text-slate-900">
                                    {recipients.length * (formData.type === 'sms' ? 0.05 : 0.01)} Credits
                                </span>
                            </div> */}
                        </div>
                        <button
                            onClick={handleSend}
                            disabled={isSending}
                            className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-primary-600 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <Send className="h-4 w-4" />
                            {formData.isGroup ? 'Save Contact Group' : 'Send Campaign'}
                        </button>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
                        <div className="flex gap-3">
                            <Users className="h-5 w-5 text-blue-600" />
                            <div>
                                <h4 className="text-sm font-medium text-blue-900">Target Audience</h4>
                                <p className="mt-1 text-xs text-blue-700">
                                    You are sending this campaign to {state?.isSelectAllTotal ? state.totalCount : recipients.length} selected contacts.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Campaigns;
