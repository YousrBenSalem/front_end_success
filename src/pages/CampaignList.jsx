import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GetCampaigns } from '../services/campaign';
import { Mail, MessageSquare, Users, ChevronRight, ChevronLeft, Loader2, Plus, Filter, DollarSign } from 'lucide-react';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const CampaignList = () => {
    const navigate = useNavigate();
    const [campaigns, setCampaigns] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // all | campaign | group
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const limit = 9;

    useEffect(() => {
        const fetchCampaigns = async () => {
            setIsLoading(true);
            try {
                const response = await GetCampaigns(page, limit);
                const result = response.data || response;

                if (Array.isArray(result)) {
                    setCampaigns(result);
                    setTotalPages(1);
                } else {
                    setCampaigns(result.data || []);
                    setTotalPages(result.totalPages || 1);
                }
            } catch (error) {
                console.error("Failed to fetch campaigns:", error);
                toast.error("Failed to load campaigns");
            } finally {
                setIsLoading(false);
            }
        };
        fetchCampaigns();
    }, [page]);

    const filteredCampaigns = campaigns.filter(c => {
        if (filter === 'campaign') return !c.isGroup;
        if (filter === 'group') return c.isGroup;
        return true;
    });

    if (isLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Campaigns & Groups</h1>
                    <p className="text-sm text-slate-500">Manage your messaging campaigns and contact groups</p>
                </div>
                <button
                    onClick={() => navigate('/campaigns')}
                    className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-bold text-white transition-all hover:bg-primary-700 shadow-md transform hover:-translate-y-0.5 active:translate-y-0"
                >
                    <Plus className="h-4 w-4" />
                    New Campaign
                </button>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                <button
                    onClick={() => setFilter('all')}
                    className={cn(
                        "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all",
                        filter === 'all' ? "bg-primary-100 text-primary-700 shadow-sm" : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
                    )}
                >
                    All
                </button>

                <button
                    onClick={() => setFilter('group')}
                    className={cn(
                        "whitespace-nowrap rounded-lg px-4 py-1.5 text-sm font-medium transition-all",
                        filter === 'group' ? "bg-primary-100 text-primary-700 shadow-sm" : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
                    )}
                >
                    Campaigns
                </button>
            </div>

            {/* Campaign Grid */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredCampaigns.length === 0 ? (
                    <div className="col-span-full flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white p-12 text-center">
                        <Filter className="mb-4 h-12 w-12 text-slate-300" />
                        <h3 className="text-lg font-semibold text-slate-900">No campaigns found</h3>
                        <p className="mt-1 text-slate-500">Try changing your filters or create a new campaign.</p>
                    </div>
                ) : (
                    filteredCampaigns.map((campaign) => (
                        <div
                            key={campaign._id}
                            onClick={() => navigate(`/campaigns/${campaign._id}`)}
                            className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-primary-300 hover:shadow-md dark:bg-slate-900"
                        >
                            <div className="flex items-start justify-between">
                                <div className={cn(
                                    "flex h-10 w-10 items-center justify-center rounded-lg shadow-sm border",
                                    campaign.isGroup ? "bg-orange-50 text-orange-600 border-orange-100" : "bg-primary-50 text-primary-600 border-primary-100"
                                )}>
                                    {campaign.isGroup ? <Users className="h-5 w-5" /> : (campaign.campaignType === 'email' ? <Mail className="h-5 w-5" /> : <MessageSquare className="h-5 w-5" />)}
                                </div>
                                <span className={cn(
                                    "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                                    campaign.status === 'completed' ? "bg-green-100 text-green-700" : (campaign.status === 'processing' ? "bg-yellow-100 text-yellow-700" : "bg-slate-100 text-slate-600")
                                )}>
                                    {campaign.status}
                                </span>
                            </div>
                            <div className="mt-4">
                                <h3 className="font-bold text-slate-900 group-hover:text-primary-600 transition-colors uppercase truncate">{campaign.name}</h3>
                                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500">
                                    <div className="flex items-center gap-1">
                                        <Users className="h-3 w-3" />
                                        {campaign.contacts?.length || campaign.processedRecipients || 0} Contacts
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <ChevronRight className="h-3 w-3 text-slate-300" />
                                        {campaign.isGroup ? 'Group' : campaign.campaignType?.toUpperCase()}
                                    </div>
                                    {!campaign.isGroup && (
                                        <div className="flex items-center gap-1 text-emerald-600 font-semibold">
                                            <DollarSign className="h-3 w-3" />
                                            {campaign.totalCost || 0} {campaign.currency || 'USD'}
                                        </div>
                                    )}
                                </div>
                            </div>
                            <div className="mt-4 flex items-center justify-between border-t border-slate-50 pt-4 text-[10px] font-medium text-slate-400">
                                <span>Created {new Date(campaign.createdAt).toLocaleDateString()}</span>
                                <ChevronRight className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-all text-primary-500" />
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-200 bg-white px-4 py-3 sm:px-6 rounded-xl shadow-sm mt-6">
                    <div className="flex flex-1 justify-between sm:hidden">
                        <button
                            onClick={() => setPage(p => Math.max(1, p - 1))}
                            disabled={page === 1}
                            className="relative inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <button
                            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                            disabled={page === totalPages}
                            className="relative ml-3 inline-flex items-center rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                    <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                        <div>
                            <p className="text-sm text-slate-700">
                                Showing page <span className="font-medium">{page}</span> of <span className="font-medium">{totalPages}</span>
                            </p>
                        </div>
                        <div>
                            <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                                <button
                                    onClick={() => setPage(p => Math.max(1, p - 1))}
                                    disabled={page === 1}
                                    className="relative inline-flex items-center rounded-l-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                                >
                                    <span className="sr-only">Previous</span>
                                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                                </button>

                                {[...Array(totalPages)].map((_, i) => (
                                    <button
                                        key={i + 1}
                                        onClick={() => setPage(i + 1)}
                                        className={cn(
                                            "relative inline-flex items-center px-4 py-2 text-sm font-semibold ring-1 ring-inset ring-slate-300 focus:z-20 focus:outline-offset-0",
                                            page === i + 1 ? "z-10 bg-primary-600 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600" : "text-slate-900 hover:bg-slate-50"
                                        )}
                                    >
                                        {i + 1}
                                    </button>
                                ))}

                                <button
                                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                                    disabled={page === totalPages}
                                    className="relative inline-flex items-center rounded-r-md px-2 py-2 text-slate-400 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                                >
                                    <span className="sr-only">Next</span>
                                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                                </button>
                            </nav>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CampaignList;
