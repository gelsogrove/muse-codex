import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Booking } from '../../api/bookings';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { Confirmation } from './Confirmation';
import { LanguageSelector } from './LanguageSelector';
import { readQr } from '../../../../backend/src/shared/qrTestReader';
import { saveFile } from './saveFile';

jest.mock('./saveFile');

const saveFileMock = jest.mocked(saveFile);

const booking: Booking = {
  day: '2027-01-13',
  start: '10:00',
  language: 'it',
  participants: 4,
  total: 4600,
  guideName: 'Maria',
  code: '7K3M-9QXT-2BFW',
};

const button = (name: string) => screen.getByRole('button', { name });
const download = () => button('Download the QR code as a PDF');

function show() {
  const user = userEvent.setup();
  const view = render(
    <LanguageProvider>
      <LanguageSelector />
      <Confirmation booking={booking} contacts={false} />
    </LanguageProvider>,
  );
  return { user, ...view };
}

beforeEach(() => {
  localStorage.clear();
  saveFileMock.mockReset();
});

describe('Confirmation', () => {
  it('shows the QR code, with the code written below', () => {
    show();

    const qr = screen.getByRole('img', { name: 'QR code of your booking' });
    const side = Number(qr.getAttribute('viewBox')!.split(' ')[2]);
    const drawn = [...qr.querySelector('path')!.getAttribute('d')!.matchAll(/M(\d+) (\d+)h(\d+)v1/g)];
    expect(readQr(drawn.map(([, x, y, length]) => [Number(x), Number(y), Number(length), 1]), side)).toBe(booking.code);
    expect(qr.compareDocumentPosition(screen.getByText(booking.code))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('asks to download the QR code and to show it at the entrance', () => {
    show();

    const entrance = screen.getByText('Show the QR code at the entrance.');
    const now = screen.getByText(
      'You will also receive an email with the PDF. It may end up in your spam folder or not arrive: download the QR code now.',
    );
    expect(download().compareDocumentPosition(entrance)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(entrance.compareDocumentPosition(now)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('downloads the PDF from the keyboard, keeps the focus and says what to do if it is not found', async () => {
    const { user } = show();
    download().focus();

    await user.keyboard('{Enter}');

    expect(saveFileMock).toHaveBeenCalledWith('museo-codex-2027-01-13.pdf', expect.any(Uint8Array));
    expect(download()).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent(
      'If you cannot find the PDF, take a photo of the QR code: that is enough at the entrance.',
    );
  });

  it('says when the PDF cannot be created, and no longer once it can', async () => {
    saveFileMock.mockImplementationOnce(() => {
      throw new Error('not supported');
    });
    const { user } = show();

    await user.click(download());

    expect(screen.getByRole('alert')).toHaveTextContent(
      'The PDF could not be created. Take a photo of the QR code: that is enough at the entrance.',
    );
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    await user.click(download());

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).not.toBeEmptyDOMElement();
  });

  // A message that stays is not read again by screen readers.
  it('says it again when the PDF cannot be created a second time', async () => {
    saveFileMock.mockImplementation(() => {
      throw new Error('not supported');
    });
    const { user } = show();
    await user.click(download());
    const first = screen.getByRole('alert');

    await user.click(download());

    expect(first).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('The PDF could not be created.');
  });

  it('follows the language of the page, in the texts and in the PDF, with the same code', async () => {
    const { user } = show();

    await user.click(button('Italiano'));
    await user.click(button('Scarica il QR code in PDF'));

    const content = saveFileMock.mock.calls[0][1];
    expect(String.fromCharCode(...content)).toContain('(Prenotazione confermata) Tj');
    expect(screen.getByRole('img', { name: 'QR code della prenotazione' })).toBeInTheDocument();
    expect(screen.getByText(booking.code)).toBeInTheDocument();
  });
});
