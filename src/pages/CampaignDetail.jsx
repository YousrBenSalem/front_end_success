import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { GetCampaignStatus } from '../services/campaign';
import { ChevronLeft, Users, Mail, MessageSquare, ExternalLink, Loader2, UserPlus, DollarSign } from 'lucide-react';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';

const CampaignDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [campaign, setCampaign] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchDetail = async () => {
            try {
                const response = await GetCampaignStatus(id);
                setCampaign(response.data || response);
            } catch (error) {
                console.error("Failed to fetch campaign detail:", error);
                toast.error("Failed to load campaign details");
                navigate('/campaign-list');
            } finally {
                setIsLoading(false);
            }
        };
        fetchDetail();
    }, [id]);

    if (isLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
        );
    }

    if (!campaign) return null;

    const contacts = campaign.contacts || [];

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => navigate('/campaign-list')}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                >
                    <ChevronLeft className="h-5 w-5" />
                </button>
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-2xl font-bold text-slate-900 uppercase">{campaign.name}</h1>
                        <span className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                            campaign.isGroup ? "bg-orange-100 text-orange-700 border border-orange-200" : "bg-primary-100 text-primary-700 border border-primary-200"
                        )}>
                            {campaign.isGroup ? 'Group' : campaign.campaignType}
                        </span>
                    </div>
                    <p className="text-sm text-slate-500">Created on {new Date(campaign.createdAt).toLocaleString()}</p>
                </div>
            </div>

            {/* Stats Card */}
            <div className="grid gap-6 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                            <Users className="h-6 w-6" />
                        </div>
                        <div>
                            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Contacts</p>
                            <h3 className="text-2xl font-bold text-slate-900">{contacts.length}</h3>
                        </div>
                    </div>
                </div>
                {!campaign.isGroup && (
                    <>
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600 border border-green-100">
                                    <MessageSquare className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Status</p>
                                    <h3 className="text-2xl font-bold text-slate-900 capitalize">{campaign.status}</h3>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-purple-600 border border-purple-100">
                                    <Mail className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Type</p>
                                    <h3 className="text-2xl font-bold text-slate-900 uppercase">{campaign.campaignType}</h3>
                                </div>
                            </div>
                        </div>
                        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                            <div className="flex items-center gap-4">
                                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
                                    <DollarSign className="h-6 w-6" />
                                </div>
                                <div>
                                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Cost</p>
                                    <h3 className="text-2xl font-bold text-slate-900">{campaign.totalCost != null ? campaign.totalCost : 0} {campaign.currency || 'USD'}</h3>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </div>

            {/* Contacts Table */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                    <h3 className="font-bold text-slate-900">Associated Contacts</h3>
                    {contacts.length === 0 && (
                        <button
                            onClick={() => navigate('/campaigns')}
                            className="flex items-center gap-2 text-sm font-bold text-primary-600 hover:text-primary-700"
                        >
                            <UserPlus className="h-4 w-4" />
                            Add Contacts
                        </button>
                    )}
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="px-6 py-4">Contact Name</th>
                                <th className="px-6 py-4">Mobile</th>
                                <th className="px-6 py-4">Email</th>
                                <th className="px-6 py-4 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {contacts.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-6 py-12 text-center text-slate-400">
                                        <div className="flex flex-col items-center">
                                            <Users className="mb-2 h-10 w-10 opacity-20" />
                                            <p>No contacts found in this {campaign.isGroup ? 'group' : 'campaign'}.</p>
                                            <button
                                                onClick={() => navigate('/campaigns', { state: { campaignId: id } })}
                                                className="mt-4 text-sm font-bold text-primary-600 hover:underline"
                                            >
                                                Upload contacts now
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                contacts.map((contact) => (
                                    <tr key={contact._id || contact.id} className="group hover:bg-slate-50/80 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-slate-900">{contact.firstName} {contact.lastName}</div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-slate-600">{contact.mobile}</td>
                                        <td className="px-6 py-4 text-sm text-slate-500">{contact.email || '-'}</td>
                                        <td className="px-6 py-4 text-right">
                                            <button
                                                onClick={() => navigate('/messages', { state: { selectedContactId: contact._id || contact.id } })}
                                                className="text-primary-600 hover:text-primary-700 font-bold text-xs uppercase"
                                            >
                                                Send MSG
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {!campaign.isGroup && campaign.messageContent && (
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h3 className="font-bold text-slate-900 border-b border-slate-100 pb-3 mb-4">Message Template</h3>
                    <div className="rounded-lg bg-slate-50 p-4 font-medium text-slate-700 text-sm italic">
                        "{campaign.messageContent}"
                    </div>
                </div>
            )}
        </div>
    );
};

export default CampaignDetail;
