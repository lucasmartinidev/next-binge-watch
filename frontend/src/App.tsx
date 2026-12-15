import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminRoute } from './components/auth/AdminRoute';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';
import { AuthProvider } from './hooks/AuthContext';
import { FriendshipSummaryProvider } from './hooks/FriendshipSummaryContext';
import { SeriesShareSummaryProvider } from './hooks/SeriesShareSummaryContext';
import { I18nProvider } from './i18n/I18nContext';
import { GenreThemeProvider } from './styles/GenreThemeContext';
import { AdminStreamingServicesView } from './views/AdminStreamingServicesView';
import { AdminUsersView } from './views/AdminUsersView';
import { ChangePasswordView } from './views/ChangePasswordView';
import { CollaborationsView } from './views/CollaborationsView';
import { FriendsView } from './views/FriendsView';
import { HomeView } from './views/HomeView';
import { ListDetailView } from './views/ListDetailView';
import { LoginView } from './views/LoginView';
import { NotFoundView } from './views/NotFoundView';
import { PersonProfileView } from './views/PersonProfileView';
import { SeriesProfileView } from './views/SeriesProfileView';
import { SharedListDetailView } from './views/SharedListDetailView';
import { SharedWithMeView } from './views/SharedWithMeView';
import { SubscriptionsView } from './views/SubscriptionsView';
import { UserProfileView } from './views/UserProfileView';
import { WatchlistView } from './views/WatchlistView';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeView />} />
      <Route path="/login" element={<LoginView />} />
      <Route path="/series/:id" element={<SeriesProfileView />} />
      <Route path="/people/:id" element={<PersonProfileView />} />
      <Route path="/account/password" element={<ProtectedRoute><ChangePasswordView /></ProtectedRoute>} />
      <Route path="/admin/users" element={<AdminRoute><AdminUsersView /></AdminRoute>} />
      <Route path="/admin/streaming-services" element={<AdminRoute><AdminStreamingServicesView /></AdminRoute>} />
      <Route path="/watchlist" element={<ProtectedRoute><WatchlistView /></ProtectedRoute>} />
      <Route path="/watchlist/:listId" element={<ProtectedRoute><ListDetailView /></ProtectedRoute>} />
      <Route path="/collaborations" element={<ProtectedRoute><CollaborationsView /></ProtectedRoute>} />
      <Route path="/subscriptions" element={<ProtectedRoute><SubscriptionsView /></ProtectedRoute>} />
      <Route path="/friends" element={<ProtectedRoute><FriendsView /></ProtectedRoute>} />
      <Route path="/shared" element={<ProtectedRoute><SharedWithMeView /></ProtectedRoute>} />
      <Route path="/u/:username" element={<ProtectedRoute><UserProfileView /></ProtectedRoute>} />
      <Route path="/u/:username/lists/:listId" element={<ProtectedRoute><SharedListDetailView /></ProtectedRoute>} />
      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <I18nProvider>
        <GenreThemeProvider>
          <BrowserRouter>
            <FriendshipSummaryProvider>
              <SeriesShareSummaryProvider>
                <AppLayout>
                  <AppRoutes />
                </AppLayout>
              </SeriesShareSummaryProvider>
            </FriendshipSummaryProvider>
          </BrowserRouter>
        </GenreThemeProvider>
      </I18nProvider>
    </AuthProvider>
  );
}

export default App;
