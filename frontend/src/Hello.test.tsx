import { render, screen } from '@testing-library/react';
import { Hello } from './Hello';

describe('Hello', () => {
  it('shows hello world', () => {
    render(<Hello />);

    expect(screen.getByText('hello world')).toBeInTheDocument();
  });
});
