import axios from "axios";

const API = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

export const initializePayment = async (email: string) => {
  const response = await API.post("/payments/initialize", {
    email,
  });

  return response.data;
};

export const verifyPayment = async (reference: string) => {
  const response = await API.get(
    `/payments/verify/${reference}`
  );

  return response.data;
};