import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import { StreamingServiceModal } from './StreamingServiceModal';

describe('StreamingServiceModal (UT-11 validation & server errors)', () => {
  it('validates required name, http(s) websiteUrl, optional logoUrl, and surfaces submit errors', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onSubmit = vi.fn().mockRejectedValueOnce(new Error('Already exists')).mockResolvedValueOnce(undefined);
    render(
      <I18nProvider>
        <StreamingServiceModal isOpen={true} service={null} onClose={onClose} onSubmit={onSubmit} />
      </I18nProvider>,
    );
    await user.click(screen.getByRole('button', { name: /create service/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/1–120 characters/i);
    await user.type(screen.getByLabelText(/service name/i), 'Viki Rakuten');
    await user.type(screen.getByLabelText(/website url/i), 'javascript:alert(1)');
    await user.click(screen.getByRole('button', { name: /create service/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/website url/i);
    await user.clear(screen.getByLabelText(/website url/i));
    await user.type(screen.getByLabelText(/website url/i), 'https://www.viki.com');
    await user.type(screen.getByLabelText(/logo url/i), 'not-url');
    await user.click(screen.getByRole('button', { name: /create service/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/logo url/i);
    await user.clear(screen.getByLabelText(/logo url/i));
    await user.type(screen.getByLabelText(/logo url/i), 'https://cdn.test/viki.png');
    await user.click(screen.getByRole('button', { name: /create service/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already exists/i);
    await user.click(screen.getByRole('button', { name: /create service/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
