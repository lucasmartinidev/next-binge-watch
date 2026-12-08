import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { AuthContext } from '@/hooks/authContextValue';
import { I18nProvider } from '@/i18n/I18nContext';
import * as api from '@/services/streamingServiceApi';
import type { StreamingService } from '@/types/streamingService';
import { AdminStreamingServicesView } from './AdminStreamingServicesView';

const BASE_SERVICES: StreamingService[] = [
  { id: 's-1', name: 'Netflix', websiteUrl: 'https://www.netflix.com', logoUrl: null, countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' },
  { id: 's-2', name: 'OldService', websiteUrl: 'https://old.test', logoUrl: null, countries: ['BR'], isActive: false, createdAt: '', updatedAt: '' },
];
const GRID_TRACKS = 'md:grid-cols-[44px_minmax(0,1fr)_minmax(0,1.25fr)_84px_76px_280px]';

vi.mock('@/services/streamingServiceApi', () => ({
  listActiveStreamingServices: vi.fn(),
  listAdminStreamingServices: vi.fn(),
  createStreamingService: vi.fn(),
  updateStreamingService: vi.fn(),
  deleteStreamingService: vi.fn(),
}));

function renderWithRole(role: 'ADMIN' | 'USER', node: ReactNode) {
  return render(
    <AuthContext.Provider value={{ user: { id: 'u1', username: 'actor', email: 'a@e.com', role, isActive: true, createdAt: '' }, loading: false, isAuthenticated: true, login: vi.fn(), loginAsDev: vi.fn(), logout: vi.fn(), refreshSession: vi.fn() }}>
      <I18nProvider><MemoryRouter>{node}</MemoryRouter></I18nProvider>
    </AuthContext.Provider>,
  );
}

describe('AdminStreamingServicesView (UT-11, UT-12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.listAdminStreamingServices).mockImplementation(async (filter) => {
      const q = (filter.query ?? '').toLowerCase();
      return BASE_SERVICES.filter((s) => (filter.status === 'active' ? s.isActive : filter.status === 'inactive' ? !s.isActive : true)).filter((s) => !q || s.name.toLowerCase().includes(q));
    });
  });

  it('UT-11a: filters by status and name, aligns desktop columns with rows, edits, and toggles active flag', async () => {
    const user = userEvent.setup();
    vi.mocked(api.updateStreamingService).mockResolvedValueOnce({ ...BASE_SERVICES[0], name: 'Netflix BR', isActive: true }).mockResolvedValueOnce({ ...BASE_SERVICES[1], isActive: true });
    renderWithRole('ADMIN', <AdminStreamingServicesView />);
    const netflix = await screen.findByText('Netflix');
    expect(screen.getByTestId('streaming-table-header').className).toContain(GRID_TRACKS);
    expect(netflix.closest('li')?.className).toContain(GRID_TRACKS);
    await user.click(screen.getByRole('button', { name: 'Inactive' }));
    await waitFor(() => expect(screen.queryByText('Netflix')).not.toBeInTheDocument());
    await user.click(screen.getByRole('button', { name: 'All' }));
    await user.type(screen.getByLabelText(/search streaming services/i), 'Net');
    await waitFor(() => expect(api.listAdminStreamingServices).toHaveBeenLastCalledWith({ status: 'all', query: 'Net' }, 'en', expect.anything()));
    await user.clear(screen.getByLabelText(/search streaming services/i));
    await user.click(screen.getByRole('button', { name: 'Edit Netflix' }));
    await user.clear(screen.getByLabelText(/service name/i));
    await user.type(screen.getByLabelText(/service name/i), 'Netflix BR');
    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText('Netflix BR')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /reactivate oldservice/i }));
    expect(api.updateStreamingService).toHaveBeenLastCalledWith('s-2', { isActive: true }, 'en');
  });

  it('UT-11b: validates form fields inline, handles modal server error, and creates service', async () => {
    const user = userEvent.setup();
    vi.mocked(api.createStreamingService).mockRejectedValueOnce(new Error('Already exists')).mockResolvedValueOnce({ id: 's-3', name: 'Viki Rakuten', websiteUrl: 'https://www.viki.com', logoUrl: 'https://cdn.test/viki.png', countries: ['BR'], isActive: true, createdAt: '', updatedAt: '' });
    renderWithRole('ADMIN', <AdminStreamingServicesView />);
    expect(await screen.findByText('Netflix')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /add streaming service/i }));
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
    expect(await screen.findByText('Viki Rakuten')).toBeInTheDocument();
  });

  it('UT-12 & RBAC: deletes service after confirmation, surfaces inUse error, and restricts menu by role', async () => {
    const user = userEvent.setup();
    vi.mocked(api.deleteStreamingService).mockRejectedValueOnce(new Error('Service is in use. Deactivate it instead.')).mockResolvedValueOnce(undefined);
    const { unmount } = renderWithRole('USER', <AccountMenu />);
    expect(screen.queryByRole('link', { name: /streaming services/i })).not.toBeInTheDocument();
    unmount();
    renderWithRole('ADMIN', <><AccountMenu /><AdminStreamingServicesView /></>);
    expect(screen.getByRole('link', { name: /streaming services/i })).toHaveAttribute('href', '/admin/streaming-services');
    expect(await screen.findByText('Netflix')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Delete Netflix' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /delete service/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/in use/i);
    await user.click(screen.getByRole('button', { name: 'Delete OldService' }));
    await user.click(screen.getByRole('button', { name: /delete service/i }));
    await waitFor(() => expect(screen.queryByText('OldService')).not.toBeInTheDocument());
  });
});
