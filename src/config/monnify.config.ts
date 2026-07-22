import { registerAs } from '@nestjs/config';

export default registerAs('monnify', () => ({
  baseUrl: process.env.MONNIFY_BASE_URL || 'https://sandbox.monnify.com',
  apiKey: process.env.MONNIFY_API_KEY || '',
  secretKey: process.env.MONNIFY_SECRET_KEY || '',
  contractCode: process.env.MONNIFY_CONTRACT_CODE || '',
}));
