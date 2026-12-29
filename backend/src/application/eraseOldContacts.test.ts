import type { ContactEraser } from '../ports/contactEraser';
import { eraseOldContacts } from './eraseOldContacts';

describe('erasing the old contacts', () => {
  it('erases those of the visits more than 12 months old and says how many bookings', async () => {
    const eraser: jest.Mocked<ContactEraser> = { eraseBefore: jest.fn().mockResolvedValue(3) };

    // Already the 11th in the museum.
    await expect(eraseOldContacts(eraser, new Date('2028-03-10T23:30:00Z'))).resolves.toBe(3);
    expect(eraser.eraseBefore).toHaveBeenCalledWith('2027-03-11');
  });
});
