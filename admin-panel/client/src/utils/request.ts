import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { message } from 'antd';
import type { ApiResponse } from '@/types';

const request = axios.create({ baseURL: '/api', timeout: 30000 });

request.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('tks_token');
  if (token && config.headers) config.headers.Authorization = `Bearer ${token}`;
  return config;
}, (error) => Promise.reject(error));

request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    const { data } = response;
    if (data.code === 401) {
      localStorage.removeItem('tks_token'); localStorage.removeItem('tks_user');
      window.location.href = '/login';
      return Promise.reject(new Error(data.message || '未登录'));
    }
    if (data.code && data.code !== 200 && data.code !== 201) {
      message.error(data.message || '请求失败');
      return Promise.reject(new Error(data.message || '请求失败'));
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('tks_token'); localStorage.removeItem('tks_user');
      window.location.href = '/login';
    }
    message.error(error.response?.data?.message || '网络错误');
    return Promise.reject(error);
  }
);

export default request;
