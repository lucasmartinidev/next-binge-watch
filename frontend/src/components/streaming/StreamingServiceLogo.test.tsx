import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '@/i18n/I18nContext';
import { StreamingServiceLogo } from './StreamingServiceLogo';

function renderLogo(name: string, logoUrl: string | null) {
  return render(
    <I18nProvider>
      <StreamingServiceLogo name={name} logoUrl={logoUrl} />
    </I18nProvider>,
  );
}

describe('StreamingServiceLogo (UT-10)', () => {
  it('renders an image with descriptive alt text when logoUrl is valid', () => {
    renderLogo('Viki Rakuten', 'https://cdn.example.com/viki.png');
    const img = screen.getByRole('img', { name: 'Viki Rakuten logo' });
    expect(img.tagName).toBe('IMG');
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/viki.png');
  });

  it('falls back to accessible monogram when logoUrl is null or fails to load', () => {
    renderLogo('Prime Video', null);
    const monogram = screen.getByRole('img', { name: 'Prime Video logo' });
    expect(monogram.tagName).toBe('SPAN');
    expect(monogram).toHaveTextContent('PV');

    renderLogo('Netflix', 'https://broken.example.com/logo.png');
    const brokenImg = screen.getByRole('img', { name: 'Netflix logo' });
    fireEvent.error(brokenImg);
    const fallback = screen.getByRole('img', { name: 'Netflix logo' });
    expect(fallback.tagName).toBe('SPAN');
    expect(fallback).toHaveTextContent('NE');
  });
});
