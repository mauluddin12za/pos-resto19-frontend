import axios from "axios";
import axiosInstance from "./axiosInstance";

const API_BASE_URL = process.env.NEXT_PUBLIC_MY_BACKEND_URL as string;

export const refreshAccessToken = async (): Promise<void> => {
   await axios.post(`${API_BASE_URL}/auth/token`, {}, { withCredentials: true });
};

// Login user
export const login = async (username:string, password:string) => {
   try {
      const response = await axios.post(
         `${process.env.NEXT_PUBLIC_MY_BACKEND_URL}/auth/login`,
         { username, password },
         { withCredentials: true }
      );

      return response;
   } catch (error: any) {
      throw new Error(error.response?.data?.message || "An error occurred.");
   }
};

// Logout user
export const logout = async (): Promise<void> => {
   try {
      await axiosInstance.delete(`/auth/logout`, {});
   } catch (error: any) {
      console.warn("Logout request failed", error.message || error);
   }
};
