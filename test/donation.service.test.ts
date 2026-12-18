import { DonationService } from '../src/services/donation.service';
import { InMemoryDonationRepository } from '../src/repositories/in-memory-donation.repository';

describe('DonationService', () => {
  let repository: InMemoryDonationRepository;
  let notificationService: { sendThankYou: jest.Mock };
  let service: DonationService;

  beforeEach(() => {
    repository = new InMemoryDonationRepository();

    notificationService = {
      sendThankYou: jest.fn().mockResolvedValue(undefined)
    };

    service = new DonationService(
      repository,
      notificationService
    );
  });

  test('returns zero for a new user', async () => {
    const count = await service.getDonationCount('user-1');

    expect(count).toBe(0);
  });

  test('does not send a thank you after the first donation', async () => {
    const count = await service.recordDonation('user-1');

    expect(count).toBe(1);
    expect(notificationService.sendThankYou).not.toHaveBeenCalled();
  });

  test('sends a thank you after the second donation', async () => {
    await service.recordDonation('user-1');
    const count = await service.recordDonation('user-1');

    expect(count).toBe(2);
    expect(notificationService.sendThankYou).toHaveBeenCalledTimes(1);
    expect(notificationService.sendThankYou).toHaveBeenCalledWith('user-1');
  });

  test('sends a thank you for subsequent donations', async () => {
    await service.recordDonation('user-1');
    await service.recordDonation('user-1');
    const count = await service.recordDonation('user-1');

    expect(count).toBe(3);
    expect(notificationService.sendThankYou).toHaveBeenCalledTimes(2);
  });

  test('maintains separate donation counts for different users', async () => {
    await service.recordDonation('user-1');
    await service.recordDonation('user-1');
    await service.recordDonation('user-2');

    expect(await service.getDonationCount('user-1')).toBe(2);
    expect(await service.getDonationCount('user-2')).toBe(1);
    expect(notificationService.sendThankYou).toHaveBeenCalledTimes(1);
    expect(notificationService.sendThankYou).toHaveBeenCalledWith('user-1');
  });
});