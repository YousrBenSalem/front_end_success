
import axiosInstance from "./axiosContext";

export const GetDashboardStats = async () => {
    const response = await axiosInstance.get("/dashboard/stats");
    return response.data;
};
