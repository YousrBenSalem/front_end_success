import axiosInstance from "./axiosContext";

export const CreateCampaign = async (campaignData) => {
    const response = await axiosInstance.post("/campaigns", campaignData);
    return response.data;
};

export const GetCampaigns = async (page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/campaigns?page=${page}&limit=${limit}`);
    return response.data;
};

export const GetCampaignStatus = async (id) => {
    const response = await axiosInstance.get(`/campaigns/${id}`);
    return response.data;
};
