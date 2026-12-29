import { render, screen, within } from '@testing-library/react';
import { fetchBooking, fetchBookings } from '../../../api/adminBookings';
import type { BookingDetail } from '../../../api/adminBookings';
import { BookingCard } from './BookingCard';
import { BookingsPage } from './BookingsPage';
import { annaDetail, annaRow, cancelledRow, paoloRow } from './testData';

jest.mock('../../../api/adminBookings');

const listMock = jest.mocked(fetchBookings);
const bookingMock = jest.mocked(fetchBooking);

/** More than 12 months after the visit the server sends the contact empty. */
const erasedDetail: BookingDetail = { ...annaDetail, contact: { name: '', email: '', phone: '' } };

const referent = () => screen.getByRole('region', { name: 'Referente' });
const details = () =>
  within(referent())
    .getAllByRole('term')
    .map((term) => [term.textContent, term.nextElementSibling?.textContent]);

async function openCard(booking: BookingDetail) {
  bookingMock.mockResolvedValue({ status: 'ok', data: booking });
  render(<BookingCard id={booking.id} onBack={jest.fn()} onExpired={jest.fn()} />);
  await screen.findByRole('region', { name: 'Referente' });
}

beforeEach(() => jest.resetAllMocks());

describe('list with erased personal data', () => {
  it('says that the data are erased, in the cell and in the name of «Apri»', async () => {
    listMock.mockResolvedValue({
      status: 'ok',
      data: [{ ...annaRow, contactName: '' }, { ...cancelledRow, contactName: '' }, paoloRow],
    });

    render(<BookingsPage />);
    await screen.findByRole('table', { name: 'Prenotazioni' });

    const [erased, cancelled, normal] = within(screen.getByRole('table')).getAllByRole('row').slice(1);
    expect(within(erased).getByRole('rowheader')).toHaveTextContent(/^Dati eliminati$/);
    expect(within(erased).getByRole('button')).toHaveAccessibleName(
      'Apri la prenotazione con i dati eliminati delle 10:00',
    );
    expect(within(cancelled).getByRole('rowheader')).toHaveTextContent(/^Dati eliminati Cancellata$/);
    expect(within(cancelled).getByRole('button')).toHaveAccessibleName(
      'Apri la prenotazione cancellata con i dati eliminati delle 11:30',
    );
    expect(within(normal).getByRole('rowheader')).toHaveTextContent(/^Paolo Esempio$/);
    expect(within(normal).getByRole('button')).toHaveAccessibleName(
      'Apri la prenotazione di Paolo Esempio delle 11:30',
    );
  });
});

describe('detail with erased personal data', () => {
  it('has no name in the title and one line in the box of the contact', async () => {
    await openCard(erasedDetail);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^Prenotazione$/);
    expect(details()).toEqual([['Dati', 'Eliminati 12 mesi dopo la visita']]);
  });

  it('leaves a booking with its data as it is', async () => {
    await openCard(annaDetail);

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(/^Prenotazione di Anna Prova$/);
    expect(details()).toEqual([
      ['Nome', 'Anna Prova'],
      ['Telefono', '+39 000 0000000'],
      ['Email', 'anna@example.com'],
    ]);
  });
});
