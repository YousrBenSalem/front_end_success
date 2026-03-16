import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Send, Paperclip, MoreVertical, Phone, Video, Loader2, ArrowLeft, Calendar, Filter } from 'lucide-react';
import { cn } from '../lib/utils';
import { GetConversations, SendMessage, MarkConversationRead } from '../services/conversation';
import { GetCampaigns } from '../services/campaign';
import contactService from '../services/contact';
import { useAuth } from '../context/AuthContext';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';

const Messages = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [contacts, setContacts] = useState([]);
    const [conversations, setConversations] = useState([]);
    const [allCampaigns, setAllCampaigns] = useState([]);
    const [selectedCampaignId, setSelectedCampaignId] = useState('all');
    const [selectedContactId, setSelectedContactId] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [messageInput, setMessageInput] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [showChatMobile, setShowChatMobile] = useState(false);
    const messagesEndRef = useRef(null);
    const socketRef = useRef(null);

    // Fetch conversations and contacts
    useEffect(() => {
        const fetchData = async () => {
            try {
                const [convsData, contactsData, campaignsData] = await Promise.all([
                    GetConversations(),
                    contactService.getAll(1, 100),
                    GetCampaigns(1, 100)
                ]);

                setConversations(convsData || []);
                const campsResult = campaignsData.data || campaignsData;
                setAllCampaigns(Array.isArray(campsResult) ? campsResult : (campsResult.data || []));
                const contactsFromConvs = (convsData || []).map(c => {
                    const contactObj = typeof c.contact === 'object' ? c.contact : null;
                    const contactId = contactObj?._id || c.contact || c.contactId;
                    return {
                        id: String(contactId),
                        name: contactObj ? `${contactObj.firstName || ''} ${contactObj.lastName || ''}` : `Contact ${String(contactId).slice(-4)}`,
                        email: contactObj?.email,
                        mobile: contactObj?.mobile,
                        ...contactObj
                    };
                });

                const allContacts = [...contactsFromConvs];
                const realContacts = contactsData?.data?.data || contactsData?.data || [];

                if (Array.isArray(realContacts)) {
                    realContacts.forEach(c => {
                        if (!allContacts.find(ac => ac.id === c._id)) {
                            allContacts.push({
                                id: c._id,
                                name: `${c.firstName || ''} ${c.lastName || ''}`,
                                email: c.email,
                                mobile: c.mobile,
                                ...c
                            });
                        }
                    });
                }

                setContacts(allContacts);

                if (allContacts.length > 0 && !selectedContactId) {
                    setSelectedContactId(allContacts[0].id);
                }
            } catch (error) {
                console.error("Failed to fetch messages data:", error);
                toast.error("Failed to load conversations");
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, []);

    // Setup Socket.io
    useEffect(() => {
        if (!user?._id && !user?.id) return;

        const userId = user._id || user.id;
        const socket = io(import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000');
        socketRef.current = socket;

        socket.on('connect', () => {
            console.log('Connected to socket');
            socket.emit('join', userId);
        });

        socket.on('messages:update', (data) => {
            console.log('Real-time message update:', data);

            setConversations(prev => {
                const existingIndex = prev.findIndex(c => {
                    const cid = c.contact?._id || c.contact || c.contactId;
                    return String(cid) === String(data.contactId);
                });
                if (existingIndex >= 0) {
                    const updated = [...prev];
                    const conv = { ...updated[existingIndex] }; // Clone to avoid mutation issues

                    // Update the _id if it was a ghost conversation or for sync
                    if (data.conversationId) conv._id = data.conversationId;

                    // Ensure messages array exists
                    if (!conv.messages) conv.messages = [];

                    // Avoid duplicate messages and filter out potential nulls in incoming data
                    if (data.message) {
                        const isNew = !conv.messages.find(m =>
                            m && ((m.timestamp === data.message.timestamp && m.text === data.message.text) ||
                                (m.id && m.id === data.message.id))
                        );

                        if (isNew) {
                            conv.messages = [...conv.messages, data.message];
                        }
                    }

                    // Only update unread if not currently selected
                    if (String(data.contactId) !== String(selectedContactId)) {
                        conv.unreadCount = data.unreadCount;
                    } else {
                        conv.unreadCount = 0;
                    }

                    updated[existingIndex] = conv;
                    return updated;
                }
                return prev;
            });

            if (String(data.contactId) !== String(selectedContactId) && data.message?.sender === 'them') {
                toast(`New message from contact`, { icon: '💬' });
            } else if (String(data.contactId) === String(selectedContactId) && data.message?.sender === 'them') {
                // Automatically mark as read if user is in the chat
                MarkConversationRead(data.contactId);
            }
        });

        return () => {
            socket.disconnect();
        };
    }, [user, selectedContactId]);

    // Mark as read when contact selected
    useEffect(() => {
        if (selectedContactId) {
            MarkConversationRead(selectedContactId);
            setConversations(prev => {
                const updated = [...prev];
                const index = updated.findIndex(c => {
                    const cid = c.contact?._id || c.contact || c.contactId;
                    return String(cid) === String(selectedContactId);
                });
                if (index >= 0) {
                    updated[index].unreadCount = 0;
                }
                return updated;
            });
        }
    }, [selectedContactId]);

    const filteredContacts = contacts.filter(c => {
        const matchesSearch = c.name?.toLowerCase().includes(searchTerm.toLowerCase());
        if (selectedCampaignId === 'all') return matchesSearch;

        const selectedCampaign = allCampaigns.find(camp => camp._id === selectedCampaignId);
        if (!selectedCampaign) return matchesSearch;

        // Check if contact is in campaign.contacts (could be IDs or objects)
        const isMember = selectedCampaign.contacts?.some(contact => {
            const cid = typeof contact === 'object' ? contact._id : contact;
            return String(cid) === String(c.id);
        });

        return matchesSearch && isMember;
    });

    const selectedContact = contacts.find(c => c.id === selectedContactId);

    // Get conversation for selected contact
    // Get conversation for selected contact
    const currentConversation = (conversations.find(c => {
        const contactId = c.contact?._id || c.contact || c.contactId;
        return String(contactId) === String(selectedContactId);
    })?.messages || []).filter(msg => msg !== null && msg !== undefined);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        if (!messageInput.trim() || !selectedContactId) return;

        const text = messageInput;
        setMessageInput('');

        try {
            const result = await SendMessage(selectedContactId, text);
            // Update local state
            setConversations(prev => {
                const existing = prev.findIndex(c => {
                    const cid = c.contact?._id || c.contact || c.contactId;
                    return String(cid) === String(selectedContactId);
                });
                if (existing >= 0) {
                    const updated = [...prev];
                    // Merge messages to avoid losing history if result is incomplete
                    const mergedMessages = [
                        ...(updated[existing].messages || []).filter(m => m !== null && m !== undefined),
                        ...(result.messages || []).filter(rm =>
                            rm !== null && rm !== undefined &&
                            !(updated[existing].messages || []).find(em => em && em.timestamp === rm.timestamp && em.text === rm.text)
                        )
                    ];
                    updated[existing] = { ...result, messages: mergedMessages, unreadCount: 0 };
                    return updated;
                }
                return [...prev, { ...result, unreadCount: 0 }];
            });
        } catch (error) {
            console.error("Failed to send message:", error);
            toast.error("Failed to send message");
        }
    };

    // Auto-scroll to bottom of chat
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [currentConversation]);

    // Handle contact selection on mobile
    const selectContact = (id) => {
        setSelectedContactId(id);
        setShowChatMobile(true);
    };

    if (isLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm">
                <Loader2 className="h-8 w-8 text-primary-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="flex h-[calc(100vh-10rem)] md:h-[calc(100vh-8rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm relative">
            {/* Sidebar: Contact List */}
            <div className={cn(
                "w-full md:w-80 border-r border-slate-200 bg-slate-50 flex flex-col transition-all duration-300",
                showChatMobile ? "hidden md:flex" : "flex"
            )}>
                <div className="p-4 border-b border-slate-200 space-y-3">
                    <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4 text-slate-400" />
                        <select
                            value={selectedCampaignId}
                            onChange={(e) => setSelectedCampaignId(e.target.value)}
                            className="flex-1 bg-transparent text-xs font-bold uppercase text-slate-600 outline-none cursor-pointer hover:text-primary-600 transition-colors"
                        >
                            <option value="all">All Campaigns</option>
                            {allCampaigns.map(camp => (
                                <option key={camp._id} value={camp._id}>{camp.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search messages..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-4 py-2 text-sm outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500"
                        />
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto">
                    {filteredContacts.map(contact => {
                        const conversation = conversations.find(c => {
                            const cid = c.contact?._id || c.contact || c.contactId;
                            return String(cid) === String(contact.id);
                        });
                        const lastMsg = conversation?.messages?.slice(-1)[0];
                        const unreadCount = conversation?.unreadCount || 0;

                        return (
                            <div
                                key={contact.id}
                                onClick={() => selectContact(contact.id)}
                                className={cn(
                                    "cursor-pointer p-4 hover:bg-white transition-colors border-b border-slate-100 last:border-0",
                                    selectedContactId === contact.id ? "bg-white border-l-4 border-l-primary-600" : "border-l-4 border-l-transparent",
                                    contact.optOut && "bg-red-50 hover:bg-red-100 border-l-red-500"
                                )}
                            >
                                <div className="flex justify-between items-start mb-1">
                                    <h4 className={cn("text-sm font-semibold", selectedContactId === contact.id ? (contact.optOut ? "text-red-700" : "text-primary-700") : (contact.optOut ? "text-red-600" : "text-slate-900"))}>
                                        {contact.name} {contact.optOut && <span className="ml-2 text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full uppercase">Opt-out</span>}
                                    </h4>
                                    <div className="flex items-center gap-2">
                                        {unreadCount > 0 && (
                                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                                                {unreadCount}
                                            </span>
                                        )}
                                        {lastMsg && (
                                            <span className="text-xs text-slate-400">
                                                {new Date(lastMsg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        )}
                                    </div>
                                </div>
                                <p className={cn("text-xs truncate", unreadCount > 0 ? "text-slate-900 font-bold" : "text-slate-500")}>
                                    {lastMsg ? (lastMsg.sender === 'me' ? `You: ${lastMsg.text}` : lastMsg.text) : 'No messages yet'}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Main Chat Area */}
            <div className={cn(
                "flex-1 flex flex-col bg-white transition-all duration-300",
                !showChatMobile ? "hidden md:flex" : "flex"
            )}>
                {selectedContact ? (
                    <>
                        {/* Chat Header */}
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 md:px-6 py-4">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => setShowChatMobile(false)}
                                    className="p-1 -ml-1 rounded-lg text-slate-500 hover:bg-slate-100 md:hidden"
                                >
                                    <ArrowLeft className="h-6 w-6" />
                                </button>
                                <div className="h-10 w-10 flex items-center justify-center rounded-full bg-primary-100 text-primary-600 font-bold">
                                    {selectedContact.name?.charAt(0)}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-semibold text-slate-900">{selectedContact.name}</h3>
                                        {selectedContact.optOut && (
                                            <span className="text-[10px] font-bold bg-red-100 text-red-600 px-2 py-0.5 rounded-full uppercase animate-pulse">
                                                Opted Out
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500">{selectedContact.mobile}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 text-slate-400">
                                <button
                                    onClick={() => navigate('/scheduler', { state: { contact: selectedContact } })}
                                    className="p-2 hover:bg-slate-100 rounded-lg transition-all hover:text-primary-600 flex items-center gap-2"
                                    title="Schedule Meeting"
                                >
                                    <Calendar className="h-5 w-5" />
                                    <span className="hidden lg:inline text-xs font-bold uppercase">Schedule Meeting</span>
                                </button>

                            </div>
                        </div>

                        {/* Messages List */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/50">
                            {currentConversation.length === 0 ? (
                                <div className="flex h-full items-center justify-center text-slate-400 text-sm">
                                    No messages yet. Start the conversation!
                                </div>
                            ) : (
                                currentConversation.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className={cn(
                                            "flex w-full",
                                            msg.sender === 'me' ? "justify-end" : "justify-start"
                                        )}
                                    >
                                        <div
                                            className={cn(
                                                "max-w-[70%] rounded-2xl px-4 py-2.5 text-sm shadow-sm",
                                                msg.sender === 'me'
                                                    ? "bg-primary-600 text-white rounded-br-none"
                                                    : "bg-white text-slate-700 border border-slate-100 rounded-bl-none"
                                            )}
                                        >
                                            <p>{msg.text}</p>
                                            <p className={cn(
                                                "mt-1 text-[10px] text-right opacity-70",
                                                msg.sender === 'me' ? "text-primary-100" : "text-slate-400"
                                            )}>
                                                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        {/* Input Area */}
                        <div className="p-4 border-t border-slate-200 bg-white">
                            <form onSubmit={handleSendMessage} className="flex gap-2">
                                {/* <button type="button" className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                                    <Paperclip className="h-5 w-5" />
                                </button> */}
                                <input
                                    type="text"
                                    value={messageInput}
                                    onChange={(e) => setMessageInput(e.target.value)}
                                    placeholder="Type a message..."
                                    className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm outline-none focus:border-primary-500 focus:bg-white focus:ring-1 focus:ring-primary-500 transition-all"
                                />
                                <button
                                    type="submit"
                                    disabled={!messageInput.trim()}
                                    className="rounded-lg bg-primary-600 p-2 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Send className="h-5 w-5" />
                                </button>
                            </form>
                        </div>
                    </>
                ) : (
                    <div className="flex h-full items-center justify-center text-slate-400">
                        Select a contact to start messaging
                    </div>
                )}
            </div>
        </div >
    );
};

export default Messages;
