import { Admin } from '../domain/access';
import type { StatisticsReader } from '../ports/statisticsReader';
import { getStatistics } from './getStatistics';

const admin = Admin.from({ username: 'anna', role: 'admin' });

describe('getting the statistics', () => {
  it('adds up the confirmed bookings of the period asked', async () => {
    const reader: jest.Mocked<StatisticsReader> = {
      findConfirmed: jest.fn().mockResolvedValue([
        { month: '2027-01', language: null, guide: null, lines: [{ tariff: 'full', participants: 2 }], total: 1400 },
      ]),
    };

    const statistics = await getStatistics(admin, reader, '2027-01-10', '2027-02-20');

    expect(reader.findConfirmed).toHaveBeenCalledWith('2027-01-10', '2027-02-20');
    expect(statistics).toMatchObject({ visitors: 2, bookings: 1, revenue: 1400 });
    expect(statistics.months.map(({ month }) => month)).toEqual(['2027-01', '2027-02']);
  });
});
