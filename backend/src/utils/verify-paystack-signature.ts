import crypto from "crypto";

export const verifyPaystackSignature = (
  payload: Buffer,
  signature: string
): boolean => {
  const secretKey = process.env.PAYSTACK_SECRET_KEY;

  if (!secretKey || !signature) {
    return false;
  }

  const hash = crypto
    .createHmac("sha512", secretKey)
    .update(payload)
    .digest("hex");

  const hashBuffer = Buffer.from(hash, "hex");
  const signatureBuffer = Buffer.from(signature, "hex");

  if (hashBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(hashBuffer, signatureBuffer);
};