import axiosInstance from "./axiosContext";

const GetMeetings = async () => {
    try {
        const response = await axiosInstance.get('/meetings');
        return response.data;
    } catch (error) {
        throw error;
    }
};

const CreateMeeting = async (data) => {
    try {
        const response = await axiosInstance.post('/meetings', data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export { GetMeetings, CreateMeeting };
