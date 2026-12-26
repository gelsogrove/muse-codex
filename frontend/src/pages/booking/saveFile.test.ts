import { saveFile } from './saveFile';

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('saveFile', () => {
  it('downloads the file in the same tab and frees its address after a minute', () => {
    jest.useFakeTimers();
    URL.createObjectURL = jest.fn().mockReturnValue('blob:file');
    URL.revokeObjectURL = jest.fn();
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation();

    saveFile('visit.pdf', new Uint8Array([37, 80]), 'application/pdf');

    expect(click.mock.contexts[0]).toMatchObject({ href: 'blob:file', download: 'visit.pdf', target: '' });
    expect(jest.mocked(URL.createObjectURL).mock.calls[0][0]).toMatchObject({ size: 2, type: 'application/pdf' });
    jest.advanceTimersByTime(59_000);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1_000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:file');
  });
});
