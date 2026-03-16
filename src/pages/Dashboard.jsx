import React, { useState, useEffect } from 'react';
import { Users, Send, Loader2, Download, Mail, Activity, Calendar, Target, TrendingUp, ChevronRight, MessageSquare, DollarSign, X } from 'lucide-react';
import { GetDashboardStats } from '../services/dashboard';
import { GetCampaigns } from '../services/campaign';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const StatCard = ({ title, value, icon: Icon, color, description }) => (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:shadow-lg dark:bg-slate-900 dark:border-slate-800">
        <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-slate-50 opacity-50 transition-transform group-hover:scale-110 dark:bg-slate-800/50"></div>
        <div className="relative flex items-center justify-between">
            <div className="space-y-1">
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
                <h3 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    {value?.toString() || '0'}
                </h3>
                {description && (
                    <p className="text-xs text-slate-400 dark:text-slate-500">{description}</p>
                )}
            </div>
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color} shadow-sm group-hover:scale-110 transition-transform`}>
                <Icon className="h-6 w-6 text-white" />
            </div>
        </div>
    </div>
);

const Dashboard = () => {
    const { user } = useAuth();
    const [stats, setStats] = useState({
        totalContacts: 0,
        totalCampaigns: 0,
        totalEmails: 0,
        totalSentMessages: 0,
        totalMeetings: 0,
        totalAdmins: 0,
        messagesDelivered: '0%',
        creditsRemaining: 0,
        totalCost: 0,
        totalOptOut: 0,
    });
    const [activity, setActivity] = useState([]);
    const [history, setHistory] = useState([]);
    const [communications, setCommunications] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const dashboardData = await GetDashboardStats();

                if (dashboardData?.stats) setStats(dashboardData.stats);
                if (dashboardData?.recentActivity) setActivity(dashboardData.recentActivity);
                if (dashboardData?.history) setHistory(dashboardData.history);
                if (dashboardData?.communications) setCommunications(dashboardData.communications);
            } catch (error) {
                console.error("Failed to fetch dashboard data:", error);
                toast.error("Failed to load dashboard data");
            } finally {
                setIsLoading(false);
            }
        };

        fetchStats();
    }, []);

    if (isLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <div className="relative">
                    <div className="h-12 w-12 rounded-full border-4 border-slate-200 border-t-primary-600 animate-spin"></div>
                    <Loader2 className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-6 w-6 text-primary-600 animate-pulse" />
                </div>
            </div>
        );
    }

    const maxVal = Math.max(...history.map(h => (h.sent || 0) + (h.received || 0)), 1);

    return (
        <div className="space-y-8 pb-8">
            {/* Header Section */}
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back, {user?.firstName || 'User'}!</h1>
                    <p className="text-slate-500 dark:text-slate-400">Your communication performance at a glance.</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-400">
                        <TrendingUp className="h-4 w-4" />
                        <span className="text-sm font-semibold">{stats.totalSentMessages} Total Messages Sent</span>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <StatCard
                    title="Total Contacts"
                    value={stats.totalContacts}
                    icon={Users}
                    color="bg-indigo-500"
                    description="Total audience reach"
                />
                <StatCard
                    title="Sent Emails"
                    value={stats.totalEmails}
                    icon={Mail}
                    color="bg-rose-500"
                    description="Email communications"
                />
                {/* <StatCard
                    title="Total Sent"
                    value={stats.totalSentMessages}
                    icon={Send}
                    color="bg-sky-500"
                    description="Total messages (by me)"
                /> */}
                <StatCard
                    title="Campaigns"
                    value={stats.totalCampaigns}
                    icon={Target}
                    color="bg-emerald-500"
                    description="Marketing campaigns"
                />
                <StatCard
                    title="Scheduled"
                    value={stats.totalMeetings}
                    icon={Calendar}
                    color="bg-blue-500"
                    description="Meetings & Appointments"
                />
                <StatCard
                    title="Admins"
                    value={stats.totalAdmins}
                    icon={Activity}
                    color="bg-slate-700"
                    description="System administrators"
                />
                <StatCard
                    title="Total Cost"
                    value={`$${stats.totalCost != null ? stats.totalCost : 0}`}
                    icon={DollarSign}
                    color="bg-amber-500"
                    description="Total expenditure"
                />
                <StatCard
                    title="Opted Out"
                    value={stats.totalOptOut}
                    icon={X}
                    color="bg-red-500"
                    description="Contacts who unsubscribed"
                />
            </div>

            {/* Mid Section: Charts & Activity */}
            <div className="grid gap-8 lg:grid-cols-3">
                {/* Performance Chart */}
                <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:bg-slate-900 dark:border-slate-800">
                    <div className="flex items-center justify-between mb-8">
                        <div>
                            <h3 className="text-lg font-bold text-slate-900 dark:text-white">Communication Volume</h3>
                            <p className="text-sm text-slate-500">Sent vs Received messages (last 10 days)</p>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-medium uppercase tracking-wider text-slate-400">
                            <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-500"></span> Sent</div>
                            <div className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-slate-300"></span> Received</div>
                        </div>
                    </div>

                    <div className="relative h-64 w-full">
                        <div className="absolute inset-0 flex items-end justify-between px-2">
                            {history.map((h, i) => (
                                <div key={i} className="group relative w-full flex flex-col items-center gap-2">
                                    <div className="flex flex-col-reverse w-10 gap-0.5">
                                        <div
                                            className="rounded-t-sm bg-blue-500 transition-all duration-500 group-hover:opacity-80"
                                            style={{ height: `${((h.sent || 0) / maxVal) * 160}px` }}
                                        ></div>
                                        <div
                                            className="bg-slate-300 transition-all duration-500 group-hover:opacity-80"
                                            style={{ height: `${((h.received || 0) / maxVal) * 160}px` }}
                                        ></div>
                                    </div>
                                    <span className="text-[10px] font-medium text-slate-400">{h.date}</span>

                                    {/* Tooltip */}
                                    <div className="absolute bottom-full mb-4 hidden group-hover:block z-20">
                                        <div className="rounded-lg bg-slate-900 px-3 py-2 text-xs text-white shadow-xl dark:bg-slate-800">
                                            <p className="font-bold border-b border-white/10 mb-1 pb-1">{h.date}</p>
                                            <div className="space-y-1">
                                                <p className="flex justify-between gap-4"><span>Sent:</span> <span>{h.sent}</span></p>
                                                <p className="flex justify-between gap-4"><span>Received:</span> <span>{h.received}</span></p>
                                            </div>
                                        </div>
                                        <div className="mx-auto h-2 w-2 -mt-1 rotate-45 bg-slate-900 dark:bg-slate-800"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Recent Activity */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:bg-slate-900 dark:border-slate-800 flex flex-col">
                    <div className="p-6 border-b border-slate-100 dark:border-slate-800">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Recent Activity</h3>
                        <p className="text-sm text-slate-500">System events log</p>
                    </div>
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {activity.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-400 opacity-50">
                                <Activity className="h-10 w-10 mb-2" />
                                <p className="text-sm italic">No active events</p>
                            </div>
                        ) : (
                            activity.map((item, idx) => (
                                <div key={idx} className="flex gap-4">
                                    <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${item.action.includes('Email') ? 'bg-sky-500' :
                                        item.action.includes('Campaign') ? 'bg-rose-500' :
                                            item.action.includes('Contact') ? 'bg-indigo-500' : 'bg-emerald-500'
                                        }`} />
                                    <div className="space-y-1">
                                        <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.action}</p>
                                        <p className="text-xs text-slate-500 line-clamp-1">{item.target}</p>
                                        <p className="text-[10px] text-slate-400">{item.time}</p>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Communications Table Sections */}
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:bg-slate-900 dark:border-slate-800">
                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/20">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Recent Communications</h3>
                        <p className="text-sm text-slate-500">Latest emails and direct messages</p>
                    </div>
                    <button
                        onClick={() => {
                            const headers = ['Type', 'Contact', 'Content/Subject', 'Time', 'Status'];
                            const rows = communications.map(c => [
                                c.type, c.contact, c.subject, c.time, c.status
                            ]);
                            const csv = [headers, ...rows].map(e => e.join(",")).join("\n");
                            const blob = new Blob([csv], { type: 'text/csv' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement("a");
                            a.href = url; a.download = `communications-${new Date().toISOString().split('T')[0]}.csv`;
                            a.click();
                        }}
                        className="flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                    >
                        <Download className="h-4 w-4" />
                        Export List
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead>
                            <tr className="bg-slate-50/50 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:bg-slate-800/30">
                                <th className="px-6 py-4">Type</th>
                                <th className="px-6 py-4">Contact</th>
                                <th className="px-6 py-4">Content / Subject</th>
                                <th className="px-6 py-4 text-center">Time</th>
                                <th className="px-6 py-4 text-center">Status</th>
                                {/* <th className="px-6 py-4 text-right">Actions</th> */}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {communications.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-12 text-center text-slate-400 italic">
                                        No recent communications found
                                    </td>
                                </tr>
                            ) : (
                                communications.map((c, idx) => (
                                    <tr key={idx} className="group hover:bg-slate-50/50 transition-colors dark:hover:bg-slate-800/40">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                {c.type === 'Email' ? <Mail className="h-4 w-4 text-rose-500" /> : <MessageSquare className="h-4 w-4 text-blue-500" />}
                                                <span className="font-semibold text-slate-700 dark:text-slate-300">{c.type}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="font-bold text-slate-900 dark:text-white">{c.contact}</div>
                                        </td>
                                        <td className="px-6 py-4 max-w-xs transition-all">
                                            <p className="truncate text-slate-500 dark:text-slate-400" title={c.subject}>{c.subject}</p>
                                        </td>
                                        <td className="px-6 py-4 text-center text-xs text-slate-400 font-medium whitespace-nowrap">
                                            {c.time}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${c.status === 'Sent' ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700'
                                                }`}>
                                                {c.status}
                                            </span>
                                        </td>
                                        {/* <td className="px-6 py-4 text-right">
                                            <button className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                                                <ChevronRight className="h-5 w-5" />
                                            </button>
                                        </td> */}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
