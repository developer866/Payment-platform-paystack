import paystack from "../config/paystack";

interface InitializePaymentData {
  email: string;
  amount: number;
  reference: string;
  callback_url?: string;
}

export const initializeTransaction = async (
  data: InitializePaymentData
) => {
  try {
    const response = await paystack.post(
      "/transaction/initialize",
      data
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};

export const verifyTransaction = async (
  reference: string
) => {
  try {
    const response = await paystack.get(
      `/transaction/verify/${reference}`
    );

    return response.data;
  } catch (error) {
    throw error;
  }
};