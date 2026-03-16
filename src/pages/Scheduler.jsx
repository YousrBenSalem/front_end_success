import React, { useState, useEffect } from 'react';
import { Calendar as CalendarIcon, Clock, Users, Plus, ChevronLeft, ChevronRight, X, Loader2 } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import toast from 'react-hot-toast';
import { GetMeetings, CreateMeeting } from '../services/meeting';

const Scheduler = () => {
    const location = useLocation();
    const [view, setView] = useState('month'); // month, week, day
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [showMeetingModal, setShowMeetingModal] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [meetings, setMeetings] = useState([]);

    const [newMeeting, setNewMeeting] = useState({
        title: '',
        date: new Date().toISOString().split('T')[0],
        time: '10:00',
        contact: location.state?.contact?.name || (location.state?.contact?.firstName ? `${location.state.contact.firstName} ${location.state.contact.lastName}` : ''),
        email: location.state?.contact?.email || '',
        type: 'Video Call'
    });

    useEffect(() => {
        fetchMeetings();
        if (location.state?.contact) {
            setShowMeetingModal(true);
        }
    }, []);

    const fetchMeetings = async () => {
        try {
            setIsLoading(true);
            const response = await GetMeetings();
            const fetchedMeetings = (response.data || []).map(m => ({
                ...m,
                date: new Date(m.date)
            }));
            setMeetings(fetchedMeetings);
        } catch (error) {
            console.error("Failed to fetch meetings:", error);
            toast.error("Failed to load meetings");
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateMeeting = async () => {
        console.log("Attempting to create meeting with payload:", newMeeting);
        try {
            if (!newMeeting.title || !newMeeting.date || !newMeeting.time || !newMeeting.contact || !newMeeting.email) {
                toast.error("Please fill all required fields");
                return;
            }
            setIsLoading(true);
            const result = await CreateMeeting(newMeeting);
            console.log("Meeting creation success:", result);
            toast.success('Meeting scheduled successfully!');
            setShowMeetingModal(false);
            setNewMeeting({
                title: '',
                date: new Date().toISOString().split('T')[0],
                time: '10:00',
                contact: '',
                email: '',
                type: 'Video Call'
            });
            fetchMeetings();
        } catch (error) {
            console.error("Failed to create meeting:", error);
            const errorMessage = error.response?.data?.message || error.message || "Failed to schedule meeting";
            toast.error(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

    const renderCalendar = () => {
        const year = selectedDate.getFullYear();
        const month = selectedDate.getMonth();
        const daysCount = daysInMonth(year, month);
        const firstDay = firstDayOfMonth(year, month);

        const days = [];
        // Empty cells for days before the 1st
        for (let i = 0; i < firstDay; i++) {
            days.push(<div key={`empty-${i}`} className="h-28 border-b border-r border-slate-100 bg-slate-50/50" />);
        }

        // Days of the month
        for (let day = 1; day <= daysCount; day++) {
            const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
            const dateMeetings = meetings.filter(m => m.date.getDate() === day && m.date.getMonth() === month && m.date.getFullYear() === year);

            days.push(
                <div key={day} className="h-28 border-b border-r border-slate-100 p-2 group hover:bg-slate-50 transition-colors">
                    <div className="flex justify-between items-start">
                        <span className={cn(
                            "text-sm font-semibold h-7 w-7 flex items-center justify-center rounded-full text-slate-700",
                            isToday && "bg-primary-600 text-white"
                        )}>
                            {day}
                        </span>
                        <button className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-all">
                            <Plus className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="mt-2 space-y-1">
                        {dateMeetings.map(meeting => (
                            <div key={meeting._id} className="text-[10px] px-1.5 py-1 rounded bg-primary-100 text-primary-700 font-medium truncate">
                                {meeting.time} - {meeting.title}
                            </div>
                        ))}
                    </div>
                </div>
            );
        }

        return days;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-end">
                <button
                    onClick={() => setShowMeetingModal(true)}
                    className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 shadow-sm transition-all"
                >
                    <Plus className="h-4 w-4" />
                    Schedule Meeting
                </button>
            </div>

            {/* Calendar Container */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden dark:bg-slate-900 dark:border-slate-800">
                {/* Calendar Header */}
                <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800">
                    <div className="flex items-center gap-4">
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                        </h2>
                        <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-1 dark:border-slate-800">
                            <button className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button className="px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded dark:text-slate-300 dark:hover:bg-slate-800">Today</button>
                            <button className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800">
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
                        {['Month', 'Week', 'Day'].map(v => (
                            <button
                                key={v}
                                onClick={() => setView(v.toLowerCase())}
                                className={cn(
                                    "px-3 py-1.5 text-xs font-bold rounded-md transition-all",
                                    view === v.toLowerCase() ? "bg-white text-primary-600 shadow-sm dark:bg-slate-900" : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                )}
                            >
                                {v}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="py-3 text-center text-xs font-bold text-slate-500 uppercase tracking-wider">
                            {day}
                        </div>
                    ))}
                </div>
                <div className="grid grid-cols-7 dark:bg-slate-900">
                    {renderCalendar()}
                </div>
            </div>

            {/* Upcoming Meetings List */}
            <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:bg-slate-900 dark:border-slate-800">
                    <h3 className="text-sm font-bold uppercase text-slate-900 dark:text-white mb-4">Upcoming Meetings</h3>
                    <div className="space-y-4">
                        {meetings.length === 0 ? (
                            <p className="text-sm text-slate-500 italic">No upcoming meetings.</p>
                        ) : (
                            meetings.slice(0, 5).map(meeting => (
                                <div key={meeting._id} className="flex items-center gap-4 rounded-xl border border-slate-100 p-4 hover:border-primary-200 hover:bg-primary-50/20 transition-all dark:border-slate-800">
                                    <div className="h-12 w-12 flex items-center justify-center rounded-xl bg-primary-100 text-primary-600 dark:bg-slate-800">
                                        <CalendarIcon className="h-6 w-6" />
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-slate-900 dark:text-white">{meeting.title}</h4>
                                        <div className="flex items-center gap-3 mt-1">
                                            <div className="flex items-center gap-1 text-xs text-slate-500">
                                                <Clock className="h-3 w-3" />
                                                {meeting.time}
                                            </div>
                                            <div className="flex items-center gap-1 text-xs text-slate-500">
                                                <Users className="h-3 w-3" />
                                                {meeting.contact}
                                            </div>
                                        </div>
                                    </div>
                                    <button className="p-2 text-slate-400 hover:text-primary-600 rounded-lg hover:bg-white transition-all">
                                        <ChevronRight className="h-5 w-5" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:bg-slate-900 dark:border-slate-800">
                    <h3 className="text-sm font-bold uppercase text-slate-900 dark:text-white mb-4">Quick Stats</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-900/10">
                            <p className="text-xs font-medium text-blue-600 uppercase">Total Meetings</p>
                            <h4 className="mt-1 text-2xl font-bold text-blue-900 dark:text-blue-100">{meetings.length}</h4>
                        </div>
                        <div className="rounded-xl bg-purple-50 p-4 dark:bg-purple-900/10">
                            <p className="text-xs font-medium text-purple-600 uppercase">This Month</p>
                            <h4 className="mt-1 text-2xl font-bold text-purple-900 dark:text-purple-100">
                                {meetings.filter(m => m.date.getMonth() === new Date().getMonth()).length}
                            </h4>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mock Modal */}
            {showMeetingModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md bg-white rounded-xl shadow-2xl overflow-hidden animate-in zoom-in-95">
                        <div className="border-b border-slate-100 flex items-center justify-between px-6 py-4">
                            <h2 className="text-lg font-bold text-slate-900">Schedule New Meeting</h2>
                            <button onClick={() => setShowMeetingModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors"><X className="h-5 w-5" /></button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Meeting Title</label>
                                <input
                                    type="text"
                                    value={newMeeting.title}
                                    onChange={(e) => setNewMeeting({ ...newMeeting, title: e.target.value })}
                                    placeholder="e.g. Follow-up Call"
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Contact Name</label>
                                <input
                                    type="text"
                                    value={newMeeting.contact}
                                    onChange={(e) => setNewMeeting({ ...newMeeting, contact: e.target.value })}
                                    placeholder="Enter contact name"
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                                />
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Contact Email</label>
                                <input
                                    type="email"
                                    value={newMeeting.email}
                                    onChange={(e) => setNewMeeting({ ...newMeeting, email: e.target.value })}
                                    placeholder="Enter contact email"
                                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Date</label>
                                    <input
                                        type="date"
                                        value={newMeeting.date}
                                        onChange={(e) => setNewMeeting({ ...newMeeting, date: e.target.value })}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold uppercase text-slate-500">Time</label>
                                    <input
                                        type="time"
                                        value={newMeeting.time}
                                        onChange={(e) => setNewMeeting({ ...newMeeting, time: e.target.value })}
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                                    />
                                </div>
                            </div>
                            <button
                                onClick={handleCreateMeeting}
                                disabled={isLoading}
                                className="w-full rounded-lg bg-primary-600 py-2.5 text-sm font-bold text-white hover:bg-primary-700 shadow-md transition-all active:scale-[0.98] disabled:opacity-50"
                            >
                                {isLoading ? <Loader2 className="h-5 w-5 animate-spin mx-auto" /> : 'Schedule Meeting'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Scheduler;
