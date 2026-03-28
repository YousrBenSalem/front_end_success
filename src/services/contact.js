import axiosContext from "./axiosContext";

const create = (data) => {
    return axiosContext.post('/contacts', data);
};

const createBulk = (data) => {
    return axiosContext.post('/contacts/bulk', data);
};

// getAll now accepts search, date range, optOut status, and group
const getAll = (page = 1, limit = 10, search = '', searchBy = '', startDate = '', endDate = '', optOut = '', group = '') => {
    let url = `/contacts?page=${page}&limit=${limit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (searchBy) url += `&searchBy=${encodeURIComponent(searchBy)}`;
    if (startDate) url += `&startDate=${startDate}`;
    if (endDate) url += `&endDate=${endDate}`;
    if (optOut) url += `&optOut=${optOut}`;
    if (group) url += `&group=${encodeURIComponent(group)}`;

    return axiosContext.get(url);
};

const getGroups = () => {
    return axiosContext.get('/contacts/groups');
};

const update = (id, data) => {
    return axiosContext.patch(`/contacts/${id}`, data);
};

const remove = (id) => {
    return axiosContext.delete(`/contacts/${id}`);
};

const removeBulk = (ids) => {
    return axiosContext.post('/contacts/bulk-delete', { ids });
};

export default { create, createBulk, getAll, getGroups, update, remove, removeBulk };
