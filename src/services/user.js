import axiosContext from './axiosContext';

const getAll = (page = 1, limit = 10, search = '', role = '') => {
    return axiosContext.get(`/users?page=${page}&limit=${limit}&search=${search}&role=${role}`);
};

const create = (data) => {
    return axiosContext.post('/users', data);
};

const update = (id, data) => {
    return axiosContext.patch(`/users/${id}`, data);
};

const changePassword = (id, data) => {
    return axiosContext.patch(`/users/${id}/password`, data);
};

const remove = (id) => {
    return axiosContext.delete(`/users/${id}`);
};

const userService = {
    getAll,
    create,
    update,
    changePassword,
    remove
};

export default userService;
