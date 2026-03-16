import axios from "axios";

const axiosInstance = axios.create({
    baseURL: 'https://backend-success.onrender.com',
});

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach(prom => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token);
        }
    });
    failedQueue = [];
};

axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('saas_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

axiosInstance.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (error.response?.status === 401 && !originalRequest._retry) {
            if (isRefreshing) {
                return new Promise(function (resolve, reject) {
                    failedQueue.push({ resolve, reject });
                }).then(token => {
                    originalRequest.headers['Authorization'] = 'Bearer ' + token;
                    return axiosInstance(originalRequest);
                }).catch(err => {
                    return Promise.reject(err);
                });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            const refreshToken = localStorage.getItem('saas_refresh_token');
            if (refreshToken) {
                try {
                    const response = await axios.get('http://127.0.0.1:3000/auth/refresh', {
                        headers: { Authorization: `Bearer ${refreshToken}` }
                    });
                    const { accessToken, refreshToken: newRefreshToken } = response.data;
                    localStorage.setItem('saas_token', accessToken);
                    localStorage.setItem('saas_refresh_token', newRefreshToken);

                    isRefreshing = false;
                    processQueue(null, accessToken);

                    // Update header and retry
                    originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                    return axiosInstance(originalRequest);
                } catch (refreshError) {
                    isRefreshing = false;
                    processQueue(refreshError, null);
                    // If refresh fails, clear storage and logout
                    localStorage.removeItem('saas_user');
                    localStorage.removeItem('saas_token');
                    localStorage.removeItem('saas_refresh_token');
                    window.location.href = '/login';
                }
            } else {
                isRefreshing = false;
            }
        }
        return Promise.reject(error);
    }
);

export default axiosInstance;
