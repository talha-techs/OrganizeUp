import { Suspense, useEffect, useState } from 'react';
import { Routes, Route, Navigate, useParams, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { getMe } from './redux/slices/authSlice';

// Layout (critical path — kept static)
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoadingSpinner from './components/ui/LoadingSpinner';
import ErrorBoundary from './components/ui/ErrorBoundary';

import { getDocsUrl } from './utils/docs';
import lazyWithRetry from './utils/lazyWithRetry';

// Public pages (lazy-loaded with auto-retry on new deployments)
const LandingPage = lazyWithRetry(() => import('./pages/LandingPage'), 'LandingPage');
const LoginPage = lazyWithRetry(() => import('./pages/auth/LoginPage'), 'LoginPage');
const SignupPage = lazyWithRetry(() => import('./pages/auth/SignupPage'), 'SignupPage');
const GoogleSuccess = lazyWithRetry(() => import('./pages/auth/GoogleSuccess'), 'GoogleSuccess');
const DocsPage = lazyWithRetry(() => import('./pages/docs/DocsPage'), 'DocsPage');
const InviteLandingPage = lazyWithRetry(() => import('./pages/InviteLandingPage'), 'InviteLandingPage');

const WorkspaceLegacyRedirect = () => {
  const { id } = useParams();
  return <Navigate to={`/workspaces/${id}`} replace />;
};

const DocsRedirect = () => {
  useEffect(() => {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const topic = params.get('topic') || '';
    window.location.replace(getDocsUrl(topic));
  }, []);

  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return <DocsPage />;
  }

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center">
      <LoadingSpinner size="lg" text="Redirecting to documentation..." />
    </div>
  );
};

// Protected pages (lazy-loaded with auto-retry on new deployments)
const Dashboard = lazyWithRetry(() => import('./pages/Dashboard'), 'Dashboard');
const BooksPage = lazyWithRetry(() => import('./pages/BooksPage'), 'BooksPage');
const BookDetailPage = lazyWithRetry(() => import('./pages/BookDetailPage'), 'BookDetailPage');
const CoursesPage = lazyWithRetry(() => import('./pages/CoursesPage'), 'CoursesPage');
const CourseDetailPage = lazyWithRetry(() => import('./pages/CourseDetailPage'), 'CourseDetailPage');
const ToolsPage = lazyWithRetry(() => import('./pages/ToolsPage'), 'ToolsPage');
const ToolDetailPage = lazyWithRetry(() => import('./pages/ToolDetailPage'), 'ToolDetailPage');
const ProfilePage = lazyWithRetry(() => import('./pages/ProfilePage'), 'ProfilePage');
const AdminPage = lazyWithRetry(() => import('./pages/AdminPage'), 'AdminPage');
const ExplorePage = lazyWithRetry(() => import('./pages/ExplorePage'), 'ExplorePage');
const SectionsPage = lazyWithRetry(() => import('./pages/SectionsPage'), 'SectionsPage');
const SectionDetailPage = lazyWithRetry(() => import('./pages/SectionDetailPage'), 'SectionDetailPage');
const YouTubePlaylistsPage = lazyWithRetry(() => import('./pages/YouTubePlaylistsPage'), 'YouTubePlaylistsPage');
const YouTubePlaylistDetailPage = lazyWithRetry(() => import('./pages/YouTubePlaylistDetailPage'), 'YouTubePlaylistDetailPage');
const SavedLibraryPage = lazyWithRetry(() => import('./pages/SavedLibraryPage'), 'SavedLibraryPage');
const TelegramLibrary = lazyWithRetry(() => import('./pages/telegram/TelegramLibrary'), 'TelegramLibrary');
const DiscordLibrary = lazyWithRetry(() => import('./pages/discord/DiscordLibrary'), 'DiscordLibrary');
const CapturesPage = lazyWithRetry(() => import('./pages/captures/CapturesPage'), 'CapturesPage');
const SuggestionsPage = lazyWithRetry(() => import('./pages/SuggestionsPage'), 'SuggestionsPage');
const NotesPage = lazyWithRetry(() => import('./pages/notes/NotesPage'), 'NotesPage');
const HabitTrackerPage = lazyWithRetry(() => import('./pages/HabitTrackerPage'), 'HabitTrackerPage');

import SplashScreen from './components/layout/SplashScreen';
import InstallPrompt from './components/layout/InstallPrompt';
import QuickCaptureModal from './components/capture/QuickCaptureModal';
import GlobalReminderWatcher from './components/common/GlobalReminderWatcher';
import { openQuickCapture } from './redux/slices/captureSlice';
import { clearAuthRedirect, markKnownUser } from './utils/authRedirect';

const App = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  // Only show splash screen on mobile devices (width < 768px)
  const [showSplash, setShowSplash] = useState(window.innerWidth < 768);

  // Validate session cookie on mount — getMe handles 401 gracefully
  useEffect(() => {
    dispatch(getMe());
  }, [dispatch]);

  // Keep known-user marker in sync and clean stale auth redirect / ?shared=1 when already logged in
  useEffect(() => {
    if (!user) return;
    markKnownUser();
    const authPages = ['/login', '/signup', '/auth/google/success'];
    if (!authPages.includes(location.pathname)) {
      clearAuthRedirect();
      if (location.search) {
        const sp = new URLSearchParams(location.search);
        if (sp.has('shared')) {
          sp.delete('shared');
          const nextSearch = sp.toString();
          navigate(
            `${location.pathname}${nextSearch ? `?${nextSearch}` : ''}${location.hash || ''}`,
            { replace: true },
          );
        }
      }
    }
  }, [user, location.pathname, location.search, location.hash, navigate]);

  // Global shortcut listeners (Ctrl+K, Ctrl+Shift+S, N for notes, custom event)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || (e.shiftKey && (e.key === 's' || e.key === 'S')))) {
        // Prevent default browser search/save
        e.preventDefault();
        dispatch(openQuickCapture());
        return;
      }

      // Quick Notes shortcut: 'N' or 'n'
      // Rules: Ignore modifier keys, inputs, textareas, contenteditable, and logged-out pages
      if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        if (!user) return;

        const currentPath = location.pathname;
        const publicPaths = ['/', '/login', '/signup', '/auth/google/success', '/docs', '/invite'];
        const isPublicPage = publicPaths.some(
          (p) => currentPath === p || currentPath.startsWith('/docs') || currentPath.startsWith('/invite')
        );
        if (isPublicPage) return;

        const target = e.target;
        const tag = target?.tagName?.toLowerCase();
        const isEditable =
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target?.isContentEditable ||
          target?.closest?.('[contenteditable="true"]');

        if (!isEditable) {
          e.preventDefault();
          navigate('/notes?new=true');
        }
      }
    };

    const handleCustomOpen = (e) => {
      dispatch(openQuickCapture(e.detail));
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('open-quick-capture', handleCustomOpen);

    // Handle PWA share target query params (?text=...&url=...&title=...)
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedText = params.get('text');
      const sharedUrl = params.get('url');
      const sharedTitle = params.get('title');

      if (sharedText || sharedUrl || sharedTitle) {
        dispatch(
          openQuickCapture({
            text: sharedText || '',
            url: sharedUrl || '',
            title: sharedTitle || '',
          })
        );
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    } catch {
      // Ignore if URLSearchParams is unavailable
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('open-quick-capture', handleCustomOpen);
    };
  }, [dispatch, navigate, user, location.pathname]);

  // Check if current hostname is the docs subdomain
  const isDocsSubdomain = typeof window !== 'undefined' && (
    window.location.hostname === 'docs.organizeup.app' ||
    window.location.hostname === 'docs.organizeup.com' ||
    window.location.hostname.startsWith('docs.')
  );

  if (isDocsSubdomain) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner text="Loading documentation..." />}>
          <Routes>
            <Route path="/*" element={<DocsPage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  return (
    <>
      <InstallPrompt />
      <QuickCaptureModal />
      <GlobalReminderWatcher />
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/docs" element={<DocsRedirect />} />
            <Route path="/docs/*" element={<DocsRedirect />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/auth/google/success" element={<GoogleSuccess />} />
            <Route path="/invite/:token" element={<InviteLandingPage />} />

            {/* Protected routes with layout */}
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/explore" element={<ExplorePage />} />
              <Route path="/books" element={<BooksPage />} />
              <Route path="/books/:id" element={<BookDetailPage />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/courses/:id" element={<CourseDetailPage />} />
              <Route path="/tools" element={<ToolsPage />} />
              <Route path="/tools/:id" element={<ToolDetailPage />} />
              {/* Workspaces (formerly Custom Sections) */}
              <Route path="/workspaces" element={<SectionsPage />} />
              <Route path="/workspaces/:id" element={<SectionDetailPage />} />
              <Route path="/notes" element={<NotesPage />} />
              <Route path="/habits" element={<HabitTrackerPage />} />
              <Route path="/sections" element={<Navigate to="/workspaces" replace />} />
              <Route path="/sections/:id" element={<WorkspaceLegacyRedirect />} />
              <Route path="/youtube-playlists" element={<YouTubePlaylistsPage />} />
              <Route path="/youtube-playlists/:id" element={<YouTubePlaylistDetailPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/saved" element={<SavedLibraryPage />} />
              <Route path="/telegram-inbox" element={<TelegramLibrary />} />
              <Route path="/discord-inbox" element={<DiscordLibrary />} />
              <Route path="/captures" element={<CapturesPage />} />
              <Route path="/suggestions" element={<SuggestionsPage />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminPage />
                  </ProtectedRoute>
                }
              />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  );
};

export default App;
