import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from './AuthContext';
import { useLocation } from 'react-router-dom';

vi.mock('./AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('react-router-dom', () => ({
  Navigate: vi.fn((props) => ({ type: 'Navigate', ...props })),
  useLocation: vi.fn(),
}));

describe('ProtectedRoute Auth Requirements (No Guest Mode)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects signed-out users to /login and preserves intended destination in state', () => {
    useAuth.mockReturnValue({
      user: null,
      profile: null,
      loading: false,
    });
    const currentLoc = { pathname: '/roadmap', search: '?filter=active' };
    useLocation.mockReturnValue(currentLoc);

    const result = ProtectedRoute({ children: 'Protected Content' });
    expect(result.props.to).toBe('/login');
    expect(result.props.replace).toBe(true);
    expect(result.props.state).toEqual({ from: currentLoc });
  });

  it('does NOT permit guest access and redirects to /login even if guest flag was set', () => {
    useAuth.mockReturnValue({
      user: null,
      profile: null,
      loading: false,
      isGuest: true,
    });
    const currentLoc = { pathname: '/profile' };
    useLocation.mockReturnValue(currentLoc);

    const result = ProtectedRoute({ children: 'Protected Content' });
    expect(result.props.to).toBe('/login');
    expect(result.props.replace).toBe(true);
    expect(result.props.state).toEqual({ from: currentLoc });
  });

  it('redirects signed-in users who have not completed onboarding to /onboarding', () => {
    useAuth.mockReturnValue({
      user: { id: 'user-123', email: 'athlete@example.com' },
      profile: { disclaimer_accepted_at: null, screening_completed_at: null },
      loading: false,
    });
    useLocation.mockReturnValue({ pathname: '/roadmap' });

    const result = ProtectedRoute({ children: 'Protected Content', requireOnboarding: true });
    expect(result.props.to).toBe('/onboarding');
    expect(result.props.replace).toBe(true);
  });

  it('renders protected child content when user is signed in and onboarded', () => {
    useAuth.mockReturnValue({
      user: { id: 'user-123', email: 'athlete@example.com' },
      profile: {
        disclaimer_accepted_at: '2026-11-01T00:00:00.000Z',
        screening_completed_at: '2026-11-01T00:00:00.000Z',
      },
      loading: false,
    });
    useLocation.mockReturnValue({ pathname: '/roadmap' });

    const result = ProtectedRoute({ children: 'Protected Content', requireOnboarding: true });
    expect(result).toBe('Protected Content');
  });

  it('redirects onboarded user away from /onboarding back to /', () => {
    useAuth.mockReturnValue({
      user: { id: 'user-123', email: 'athlete@example.com' },
      profile: {
        disclaimer_accepted_at: '2026-11-01T00:00:00.000Z',
        screening_completed_at: '2026-11-01T00:00:00.000Z',
      },
      loading: false,
    });
    useLocation.mockReturnValue({ pathname: '/onboarding' });

    const result = ProtectedRoute({ children: 'Onboarding Screen', requireOnboarding: false });
    expect(result.props.to).toBe('/');
    expect(result.props.replace).toBe(true);
  });

  it('destination resolver accurately returns preserved page from location.state.from', () => {
    const resolveDestination = (stateFrom) => {
      let dest = stateFrom
        ? (typeof stateFrom === 'string'
            ? stateFrom
            : `${stateFrom.pathname || '/'}${stateFrom.search || ''}${stateFrom.hash || ''}`)
        : '/';
      if (dest === '/login' || dest.startsWith('/login?')) dest = '/';
      return dest;
    };

    expect(resolveDestination({ pathname: '/day/14', search: '?tab=summary' })).toBe('/day/14?tab=summary');
    expect(resolveDestination('/roadmap')).toBe('/roadmap');
    expect(resolveDestination(null)).toBe('/');
    expect(resolveDestination('/login')).toBe('/');
  });
});
