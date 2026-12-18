export interface DonationRepository {
    incrementDonationCount(userId: string): Promise<number>;
    getDonationCount(userId: string): Promise<number>;
  }