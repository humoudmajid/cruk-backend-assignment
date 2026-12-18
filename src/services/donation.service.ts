import { DonationRepository } from '../repositories/donation.repository';
import { NotificationService } from './notification.service';

export class DonationService {
  constructor(
    private repository: DonationRepository,
    private notificationService: NotificationService
  ) {}

  async recordDonation(userId: string): Promise<number> {
    const count = await this.repository.incrementDonationCount(userId);

    if (count >= 2) {
      await this.notificationService.sendThankYou(userId);
    }

    return count;
  }

  async getDonationCount(userId: string): Promise<number> {
    return this.repository.getDonationCount(userId);
  }
}