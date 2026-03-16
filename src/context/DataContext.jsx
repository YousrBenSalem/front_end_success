import React, { createContext, useContext, useState, useEffect } from 'react';

const DataContext = createContext(null);

export const DataProvider = ({ children }) => {
    const [contacts, setContacts] = useState([]);
    const [campaigns, setCampaigns] = useState([]);
    const [admins, setAdmins] = useState([
        { id: '1', name: 'Admin One', email: 'admin@example.com', role: 'Super Admin', status: 'Active' }
    ]);

    const [conversations, setConversations] = useState([]);

    // Load from local storage on mount
    useEffect(() => {
        try {
            const storedContacts = localStorage.getItem('saas_contacts');
            const storedCampaigns = localStorage.getItem('saas_campaigns');
            const storedAdmins = localStorage.getItem('saas_admins');
            const storedConversations = localStorage.getItem('saas_conversations');

            if (storedContacts) {
                setContacts(JSON.parse(storedContacts));
            } else {
                // Dummy data
                setContacts([
                    { id: 1, name: 'John Doe', email: 'john@example.com', phone: '+1 555-0123', status: 'Active', tags: ['VIP'], dateAdded: '2023-10-01' },
                    { id: 2, name: 'Jane Smith', email: 'jane@test.com', phone: '+1 555-0124', status: 'Inactive', tags: ['Lead'], dateAdded: '2023-10-05' },
                ]);
            }
            if (storedCampaigns) setCampaigns(JSON.parse(storedCampaigns));
            if (storedAdmins) setAdmins(JSON.parse(storedAdmins));

            if (storedConversations) {
                setConversations(JSON.parse(storedConversations));
            } else {
                // Mock conversations
                setConversations([
                    {
                        contactId: 1,
                        messages: [
                            { id: 1, text: 'Hello John, checking on the proposal.', sender: 'me', timestamp: '2023-10-25T10:00:00' },
                            { id: 2, text: 'Hi! Yes, I will send it by EOD.', sender: 'them', timestamp: '2023-10-25T10:05:00' },
                        ]
                    }
                ]);
            }
        } catch (error) {
            console.error("Failed to load data from storage:", error);
            // Fallback clear
            localStorage.removeItem('saas_contacts');
            localStorage.removeItem('saas_campaigns');
            localStorage.removeItem('saas_admins');
            localStorage.removeItem('saas_conversations');
        }
    }, []);

    // Save to local storage on change
    useEffect(() => {
        localStorage.setItem('saas_contacts', JSON.stringify(contacts));
    }, [contacts]);

    useEffect(() => {
        localStorage.setItem('saas_campaigns', JSON.stringify(campaigns));
    }, [campaigns]);

    useEffect(() => {
        localStorage.setItem('saas_admins', JSON.stringify(admins));
    }, [admins]);

    useEffect(() => {
        localStorage.setItem('saas_conversations', JSON.stringify(conversations));
    }, [conversations]);

    const addContact = (contact) => {
        const newContact = { ...contact, id: Date.now(), dateAdded: new Date().toISOString().split('T')[0], status: 'Active' };
        setContacts(prev => [newContact, ...prev]);
    };

    const addContactsBulk = (newContacts) => {
        const formattedContacts = newContacts.map((c, i) => ({
            ...c,
            id: Date.now() + i,
            dateAdded: new Date().toISOString().split('T')[0],
            status: 'Active'
        }));
        setContacts(prev => [...formattedContacts, ...prev]);
    };

    const deleteContact = (id) => {
        setContacts(prev => prev.filter(c => c.id !== id));
    };

    const addCampaign = (campaign) => {
        const newCampaign = {
            ...campaign,
            id: Date.now(),
            status: 'Completed',
            dateSent: new Date().toLocaleString()
        };
        setCampaigns(prev => [newCampaign, ...prev]);
    };

    const addAdmin = (admin) => {
        const newAdmin = { ...admin, id: Date.now(), status: 'Active' };
        setAdmins(prev => [...prev, newAdmin]);
    };

    const sendMessage = (contactId, text) => {
        const newMessage = {
            id: Date.now(),
            text,
            sender: 'me',
            timestamp: new Date().toISOString()
        };

        setConversations(prev => {
            const existingConvIndex = prev.findIndex(c => c.contactId === contactId);
            if (existingConvIndex >= 0) {
                const updated = [...prev];
                updated[existingConvIndex] = {
                    ...updated[existingConvIndex],
                    messages: [...updated[existingConvIndex].messages, newMessage]
                };
                return updated;
            } else {
                return [...prev, { contactId, messages: [newMessage] }];
            }
        });
    };

    return (
        <DataContext.Provider value={{
            contacts, addContact, addContactsBulk, deleteContact,
            campaigns, addCampaign,
            admins, addAdmin,
            conversations, sendMessage
        }}>
            {children}
        </DataContext.Provider>
    );
};

export const useData = () => useContext(DataContext);
