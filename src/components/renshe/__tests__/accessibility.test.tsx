/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { fireEvent, render, screen } from '@testing-library/react';
import { AccessibilityProvider, LargeTextToggle } from '../accessibility';

function renderToggle() {
  return render(
    <AccessibilityProvider>
      <LargeTextToggle />
    </AccessibilityProvider>,
  );
}

describe('large text preference', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.elderly;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('restores a persisted preference and updates the document', () => {
    localStorage.setItem('renshe-large-text', 'true');
    renderToggle();

    expect(screen.getByRole('button', { name: /大字模式/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.documentElement).toHaveAttribute('data-elderly', 'true');
  });

  it('toggles the document size and persists it across mounting', () => {
    const first = renderToggle();
    fireEvent.click(screen.getByRole('button', { name: /大字模式/ }));

    expect(document.documentElement).toHaveAttribute('data-elderly', 'true');
    expect(localStorage.getItem('renshe-large-text')).toBe('true');

    first.unmount();
    renderToggle();
    fireEvent.click(screen.getByRole('button', { name: /大字模式/ }));

    expect(document.documentElement).toHaveAttribute('data-elderly', 'false');
    expect(localStorage.getItem('renshe-large-text')).toBe('false');
  });

  it('remains usable when browser storage is disabled', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is disabled', 'SecurityError');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is disabled', 'SecurityError');
    });

    renderToggle();
    fireEvent.click(screen.getByRole('button', { name: /大字模式/ }));

    expect(document.documentElement).toHaveAttribute('data-elderly', 'true');
    expect(screen.getByRole('button', { name: /大字模式/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
