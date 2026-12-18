import { DonationRepository } from './donation.repository';

export class InMemoryDonationRepository implements DonationRepository {
  private donations = new Map<string, number>();

  async incrementDonationCount(userId: string): Promise<number> {
    const count = this.donations.get(userId) ?? 0;
    const newCount = count + 1;

    this.donations.set(userId, newCount);

    return newCount;
  }

  async getDonationCount(userId: string): Promise<number> {
    return this.donations.get(userId) ?? 0;
  }
}