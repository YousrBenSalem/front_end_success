import axiosContext from "./axiosContext";

const create = (data) => {
    return axiosContext.post('/contacts', data);
};

const createBulk = (data) => {
    return axiosContext.post('/contacts/bulk', data);
};

// getAll now accepts search, date range, and optOut status
const getAll = (page = 1, limit = 10, search = '', searchBy = '', startDate = '', endDate = '', optOut = '') => {
    let url = `/contacts?page=${page}&limit=${limit}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (searchBy) url += `&searchBy=${encodeURIComponent(searchBy)}`;
    if (startDate) url += `&startDate=${startDate}`;
    if (endDate) url += `&endDate=${endDate}`;
    if (optOut) url += `&optOut=${optOut}`;

    return axiosContext.get(url);
};

const update = (id, data) => {
    return axiosContext.patch(`/contacts/${id}`, data);
};

const remove = (id) => {
    return axiosContext.delete(`/contacts/${id}`);
};

export default { create, createBulk, getAll, update, remove };
