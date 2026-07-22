import { Injectable, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

interface MonnifyTokenResponse {
  responseBody: {
    accessToken: string;
    expiresIn: number;
  };
}

interface MonnifyAccountValidation {
  responseBody: {
    accountNumber: string;
    accountName: string;
    bankName: string;
    bankCode: string;
  };
}

export class MonnifyException extends HttpException {
  constructor(message: string, status: HttpStatus = HttpStatus.BAD_GATEWAY) {
    super(message, status);
  }
}

@Injectable()
export class MonnifyService {
  private readonly httpClient: AxiosInstance;
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;
  private readonly logger = new Logger(MonnifyService.name);

  constructor(private readonly configService: ConfigService) {
    const baseUrl = this.configService.get<string>('monnify.baseUrl') || 'https://sandbox.monnify.com';

    this.httpClient = axios.create({
      baseURL: baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.httpClient.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          this.accessToken = null;
          this.tokenExpiresAt = 0;
        }
        return Promise.reject(error);
      },
    );
  }

  private async ensureAuthenticated(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    const apiKey = this.configService.get<string>('monnify.apiKey');
    const secretKey = this.configService.get<string>('monnify.secretKey');

    if (!apiKey || !secretKey) {
      throw new MonnifyException('Monnify API credentials not configured', HttpStatus.INTERNAL_SERVER_ERROR);
    }

    const credentials = Buffer.from(`${apiKey}:${secretKey}`).toString('base64');

    try {
      const response = await this.httpClient.post<MonnifyTokenResponse>(
        '/api/v1/auth/login',
        {},
        {
          headers: {
            Authorization: `Basic ${credentials}`,
          },
        },
      );

      const { accessToken, expiresIn } = response.data.responseBody;
      this.accessToken = accessToken;
      this.tokenExpiresAt = Date.now() + (expiresIn - 60) * 1000;
      this.logger.log('Monnify authentication successful');

      return this.accessToken!;
    } catch (error: any) {
      this.logger.error(`Monnify auth failed: ${error.message}`);
      throw new MonnifyException('Failed to authenticate with Monnify');
    }
  }

  private async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await this.ensureAuthenticated();
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  async verifyAccount(accountNumber: string, bankCode: string) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.httpClient.get<MonnifyAccountValidation>(
        `/api/v1/disbursements/account/validate`,
        {
          params: { accountNumber, bankCode },
          headers,
        },
      );

      return response.data.responseBody;
    } catch (error: any) {
      this.logger.error(`Account verification failed: ${error.message}`);
      throw new MonnifyException(
        `Account verification failed: ${error.response?.data?.responseMessage || error.message}`,
      );
    }
  }

  async disburseSingle(params: {
    amount: number;
    reference: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    narration: string;
    currency?: string;
  }) {
    const contractCode = this.configService.get<string>('monnify.contractCode');

    try {
      const headers = await this.getAuthHeaders();
      const response = await this.httpClient.post(
        '/api/v2/disbursements/single',
        {
          amount: params.amount,
          reference: params.reference,
          bankCode: params.bankCode,
          accountNumber: params.accountNumber,
          accountName: params.accountName,
          narration: params.narration,
          currency: params.currency || 'NGN',
          contractCode,
        },
        { headers },
      );

      return response.data.responseBody;
    } catch (error: any) {
      this.logger.error(`Disbursement failed: ${error.message}`);
      throw new MonnifyException(
        `Disbursement failed: ${error.response?.data?.responseMessage || error.message}`,
      );
    }
  }

  async getTransactionStatus(reference: string) {
    try {
      const headers = await this.getAuthHeaders();
      const response = await this.httpClient.get(
        `/api/v2/transactions/${encodeURIComponent(reference)}`,
        { headers },
      );

      return response.data.responseBody;
    } catch (error: any) {
      this.logger.error(`Transaction status check failed: ${error.message}`);
      throw new MonnifyException(
        `Transaction status check failed: ${error.response?.data?.responseMessage || error.message}`,
      );
    }
  }
}
