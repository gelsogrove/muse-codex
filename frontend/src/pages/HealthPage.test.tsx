import { render, screen } from '@testing-library/react';
import { fetchHealth } from '../api/health';
import { HealthPage } from './HealthPage';

jest.mock('../api/health');

const fetchHealthMock = jest.mocked(fetchHealth);

describe('HealthPage', () => {
  it('shows a loading state while waiting for the answer', () => {
    fetchHealthMock.mockReturnValue(new Promise(() => {}));

    render(<HealthPage />);

    expect(screen.getByRole('status')).toHaveTextContent('loading');
  });

  it('shows ok when the system works', async () => {
    fetchHealthMock.mockResolvedValue('ok');

    render(<HealthPage />);

    expect(await screen.findByText('ok')).toBeInTheDocument();
  });

  it('says when the system is not available', async () => {
    fetchHealthMock.mockResolvedValue('unavailable');

    render(<HealthPage />);

    expect(await screen.findByText('unavailable')).toBeInTheDocument();
  });
});
