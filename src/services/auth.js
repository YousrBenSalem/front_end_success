import axiosContext from "./axiosContext";
const SignIn = (data) => {
    return axiosContext.post('/auth/signin', data)
}

const logOut = (token) => {
    return axiosContext.post('/auth/logout', {
        token // Envoyer le token dans le `body`
    }, {
        headers: { Authorization: `Bearer ${token}` }
    });
}

const ForgotPassword = (email) => {
    return axiosContext.post('/auth/forgot-password', { email });
}

const ResetPassword = (token, password) => {
    return axiosContext.post('/auth/reset-password', { token, password });
}

export default { SignIn, logOut, ForgotPassword, ResetPassword };