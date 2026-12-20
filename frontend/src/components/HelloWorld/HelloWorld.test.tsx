import { render, screen } from '@testing-library/react';
import { HelloWorld } from '..';

describe('HelloWorld', () => {
  it('shows the greeting it receives', () => {
    render(<HelloWorld greeting="hello world" />);

    expect(screen.getByText('hello world')).toBeInTheDocument();
  });
});
