
import axiosInstance from "./axiosContext";

export const GetConversations = async () => {
    const response = await axiosInstance.get("/conversations");
    return response.data;
};

export const GetConversationMessages = async (contactId) => {
    const response = await axiosInstance.get(`/conversations/${contactId}`);
    return response.data;
};

export const SendMessage = async (contactId, text) => {
    const response = await axiosInstance.post("/conversations/send", { contactId, text });
    return response.data;
};
export const MarkConversationRead = async (contactId) => {
    const response = await axiosInstance.patch(`/conversations/${contactId}/read`);
    return response.data;
};
