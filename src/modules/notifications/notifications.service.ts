import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async send(params: {
    userId: string;
    title: string;
    message: string;
    channels?: string[];
  }) {
    this.logger.log(
      `[NOTIFICATION] User ${params.userId}: ${params.title} - ${params.message}`,
    );
  }
}
