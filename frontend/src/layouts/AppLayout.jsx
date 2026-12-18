import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  FileText,
  Heart,
  Home,
  Inbox,
  LogIn,
  LogOut,
  MessageCircle,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import {
  SESSION_EXPIRED_EVENT,
  checkBackendHealth,
  getCurrentUser,
  getToken,
  getTokenExpiryMs,
  isTokenExpired,
  logoutUser,
} from '../api/auth';
import { getListingById, getMyListings, searchListings } from '../api/listings';
import { getLocationSetup } from '../api/location';
import { getMatches } from '../api/matches';
import { getPreferences } from '../api/preferences';
import { getProfile } from '../api/profile';
import AuthDialog from '../components/auth/AuthDialog';
import { InitialAvatar, Surface } from '../components/common/SharedUI';
import ListingDetailsModal from '../components/listings/ListingDetailsModal';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import DiscoverPage from '../pages/DiscoverPage';
import HostListingsPage from '../pages/HostListingsPage';
import HostOverviewPage from '../pages/HostOverviewPage';
import LifestylePage from '../pages/LifestylePage';
import ListingFormPage from '../pages/ListingFormPage';
import MatchesPage from '../pages/MatchesPage';
import OnboardingPage from '../pages/OnboardingPage';
import ProfilePage from '../pages/ProfilePage';
import SeekerOverviewPage from '../pages/SeekerOverviewPage';

function getNavigationItems(portalMode, { matchesCount, myListingsCount }) {
  if (portalMode === 'guest') {
    return [
      { id: 'overview', label: 'Overview', icon: Home },
      { id: 'discover', label: 'Find a room', icon: Search },
    ];
  }

  if (portalMode === 'onboarding') {
    return [
      { id: 'overview', label: 'Get started', icon: Home },
      { id: 'profile', label: 'My profile', icon: UserRound },
      { id: 'lifestyle', label: 'Lifestyle & budget', icon: SlidersHorizontal },
    ];
  }

  if (portalMode === 'host') {
    return [
      { id: 'overview', label: 'Host overview', icon: Home },
      {
        id: 'listings',
        label: 'My listings',
        icon: FileText,
        count: myListingsCount,
      },
      { id: 'requests', label: 'Room requests', icon: Inbox, comingSoon: true },
      { id: 'messages', label: 'Messages', icon: MessageCircle, comingSoon: true },
      { id: 'profile', label: 'My profile', icon: UserRound },
      { id: 'lifestyle', label: 'Living preferences', icon: SlidersHorizontal },
    ];
  }

  return [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'discover', label: 'Find a room', icon: Search },
    {
      id: 'matches',
      label: 'Flatmate matches',
      icon: Users,
      count: matchesCount,
    },
    { id: 'requests', label: 'Requests', icon: Inbox, comingSoon: true },
    { id: 'messages', label: 'Messages', icon: MessageCircle, comingSoon: true },
    { id: 'profile', label: 'My profile', icon: UserRound },
    { id: 'lifestyle', label: 'Lifestyle & budget', icon: SlidersHorizontal },
  ];
}

function AppNavigation({ portalMode, activeView, counts, mobile = false, onNavigate }) {
  const items = getNavigationItems(portalMode, counts);

  return (
    <nav
      aria-label={mobile ? 'Main navigation' : `${portalMode} navigation`}
      className={mobile ? 'flex min-w-max gap-1 px-3 py-2' : 'grid gap-1'}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          activeView === item.id ||
          ((activeView === 'create-listing' || activeView === 'edit-listing') &&
            item.id === 'listings');

        if (item.comingSoon) {
          return (
            <Button
              key={item.id}
              type="button"
              disabled
              aria-disabled="true"
              title="Coming soon"
              variant="ghost"
              className={
                mobile
                  ? 'h-10 rounded-lg px-3 opacity-60'
                  : 'h-11 justify-start rounded-lg px-3 opacity-60'
              }
            >
              <Icon aria-hidden="true" />
              <span className="whitespace-nowrap">{item.label}</span>
              <span className="ml-auto rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                Soon
              </span>
            </Button>
          );
        }

        return (
          <Button
            key={item.id}
            aria-current={active ? 'page' : undefined}
            className={
              mobile
                ? `h-10 rounded-lg px-3 ${active ? '' : 'text-muted-foreground'}`
                : `h-11 justify-start rounded-lg px-3 ${active ? '' : 'text-muted-foreground'}`
            }
            onClick={() => onNavigate(item.id)}
            variant={active ? 'default' : 'ghost'}
          >
            <Icon aria-hidden="true" />
            <span className="whitespace-nowrap">{item.label}</span>
            {item.count != null ? (
              <span
                className={
                  active
                    ? 'ml-auto rounded-full bg-primary-foreground/20 px-2 py-0.5 text-[10px]'
                    : 'ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] text-secondary-foreground'
                }
              >
                {item.count}
              </span>
            ) : null}
          </Button>
        );
      })}
    </nav>
  );
}

function getInitialValidSession() {
  const token = getToken();
  if (!token) return { user: null, expiredOnBoot: false };
  if (isTokenExpired(token)) {
    logoutUser();
    return { user: null, expiredOnBoot: true };
  }
  return { user: getCurrentUser(), expiredOnBoot: false };
}

export default function AppLayout() {
  const initialSession = useMemo(() => getInitialValidSession(), []);

  const [user, setUser] = useState(initialSession.user);
  const [profile, setProfile] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [locationSetup, setLocationSetup] = useState(null);
  const [profileLoading, setProfileLoading] = useState(Boolean(initialSession.user));
  const [preferencesLoading, setPreferencesLoading] = useState(Boolean(initialSession.user));
  const [locationLoading, setLocationLoading] = useState(Boolean(initialSession.user));

  const [activeView, setActiveView] = useState('overview');
  const [notice, setNotice] = useState(
    initialSession.expiredOnBoot ? 'Your previous session expired. Please sign in again.' : ''
  );
  const [backendOnline, setBackendOnline] = useState(true);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('login');

  const [overviewListings, setOverviewListings] = useState([]);
  const [overviewListingsLoading, setOverviewListingsLoading] = useState(true);
  const [overviewListingsError, setOverviewListingsError] = useState('');

  const [overviewMatches, setOverviewMatches] = useState([]);
  const [overviewMatchesLoading, setOverviewMatchesLoading] = useState(false);
  const [matchesCount, setMatchesCount] = useState(null);
  const [matchesRefreshKey, setMatchesRefreshKey] = useState(0);

  const [myListings, setMyListings] = useState([]);
  const [myListingsLoading, setMyListingsLoading] = useState(false);
  const [myListingsError, setMyListingsError] = useState('');
  const [editingListing, setEditingListing] = useState(null);

  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState(null);
  const [listingDetailsLoading, setListingDetailsLoading] = useState(false);
  const [listingDetailsError, setListingDetailsError] = useState('');
  const [listingDetailsErrorStatus, setListingDetailsErrorStatus] = useState(null);
  const [pendingListingId, setPendingListingId] = useState(null);

  const isAuthenticated = Boolean(user && getToken() && !isTokenExpired(getToken()));
  const effectiveMode = preferences?.lookingFor || locationSetup?.lookingFor || null;

  const portalMode = useMemo(() => {
    if (!isAuthenticated) return 'guest';
    if (
      locationSetup &&
      !locationSetup.locationConfigured &&
      !preferences &&
      myListings.length === 0
    ) {
      return 'onboarding';
    }
    if (effectiveMode === 'HAVE_ROOM') return 'host';
    if (effectiveMode === 'NEED_ROOM') return 'seeker';
    if (!preferencesLoading && !locationLoading && myListings.length > 0) return 'host';
    return 'onboarding';
  }, [isAuthenticated, effectiveMode, preferences, preferencesLoading, locationSetup, locationLoading, myListings.length]);

  const handleLogout = useCallback((expiredMessage = '') => {
    logoutUser();
    setUser(null);
    setProfile(null);
    setPreferences(null);
    setLocationSetup(null);
    setMyListings([]);
    setOverviewMatches([]);
    setMatchesCount(null);
    setEditingListing(null);
    setDetailsModalOpen(false);
    setActiveView('overview');
    if (expiredMessage) {
      setNotice(expiredMessage);
      setAuthMode('login');
      setAuthOpen(true);
    } else {
      setNotice('');
    }
  }, []);

  useEffect(() => {
    const onSessionExpired = () => {
      handleLogout('Your session has expired. Please sign in again.');
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);

    const checkExpiryNow = () => {
      const token = getToken();
      if (user && (!token || isTokenExpired(token))) {
        onSessionExpired();
      }
    };

    window.addEventListener('focus', checkExpiryNow);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkExpiryNow();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let timerId;
    if (user) {
      const token = getToken();
      const expiryMs = getTokenExpiryMs(token);
      if (!token || expiryMs === null || Date.now() >= expiryMs) {
        onSessionExpired();
      } else {
        const delay = Math.min(expiryMs - Date.now(), 2147483647);
        timerId = setTimeout(onSessionExpired, delay);
      }
    }

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, onSessionExpired);
      window.removeEventListener('focus', checkExpiryNow);
      document.removeEventListener('visibilitychange', onVisibility);
      if (timerId) clearTimeout(timerId);
    };
  }, [user, handleLogout]);

  useEffect(() => {
    if (profileLoading || preferencesLoading) return;

    if (portalMode === 'guest' && !['overview', 'discover'].includes(activeView)) {
      setActiveView('overview');
    } else if (
      portalMode === 'onboarding' &&
      !['overview', 'profile', 'lifestyle'].includes(activeView)
    ) {
      setActiveView('overview');
    } else if (
      portalMode === 'seeker' &&
      ['listings', 'create-listing', 'edit-listing'].includes(activeView)
    ) {
      setActiveView('overview');
    } else if (portalMode === 'host' && ['discover', 'matches'].includes(activeView)) {
      setActiveView('overview');
    }
  }, [portalMode, activeView, profileLoading, preferencesLoading]);

  const loadUserContext = useCallback(async () => {
    const token = getToken();
    if (!token || isTokenExpired(token)) {
      setProfile(null);
      setPreferences(null);
      setLocationSetup(null);
      setProfileLoading(false);
      setPreferencesLoading(false);
      setLocationLoading(false);
      return null;
    }

    setProfileLoading(true);
    setPreferencesLoading(true);
    setLocationLoading(true);

    try {
      const [profRes, prefRes, locRes] = await Promise.allSettled([
        getProfile(),
        getPreferences(),
        getLocationSetup(),
      ]);

      const nextProfile =
        profRes.status === 'fulfilled' && profRes.value.exists ? profRes.value.profile : null;
      const nextPrefs =
        prefRes.status === 'fulfilled' && prefRes.value.exists ? prefRes.value.preferences : null;
      const nextLoc = locRes.status === 'fulfilled' ? locRes.value : null;

      if (profRes.status === 'fulfilled') setProfile(nextProfile);
      if (prefRes.status === 'fulfilled') setPreferences(nextPrefs);
      if (locRes.status === 'fulfilled') setLocationSetup(nextLoc);

      return { profile: nextProfile, preferences: nextPrefs, locationSetup: nextLoc };
    } finally {
      setProfileLoading(false);
      setPreferencesLoading(false);
      setLocationLoading(false);
    }
  }, []);

  const loadOverviewListings = useCallback(async () => {
    setOverviewListingsLoading(true);
    setOverviewListingsError('');
    try {
      const res = await searchListings({}, 0, 3, 'newest', 'desc');
      setOverviewListings(Array.isArray(res.content) ? res.content : []);
    } catch (err) {
      setOverviewListingsError(err?.message || 'Could not load rooms.');
    } finally {
      setOverviewListingsLoading(false);
    }
  }, []);

  const loadMyListings = useCallback(async () => {
    const token = getToken();
    if (!token || isTokenExpired(token)) {
      setMyListings([]);
      return;
    }
    setMyListingsLoading(true);
    setMyListingsError('');
    try {
      const res = await getMyListings(0, 50);
      setMyListings(Array.isArray(res.content) ? res.content : []);
    } catch (err) {
      setMyListingsError(err?.message || 'Unable to load your listings.');
    } finally {
      setMyListingsLoading(false);
    }
  }, []);

  const loadOverviewMatches = useCallback(async () => {
    if (!isAuthenticated || !profile || effectiveMode !== 'NEED_ROOM') {
      setOverviewMatches([]);
      return;
    }
    setOverviewMatchesLoading(true);
    try {
      const pageData = await getMatches(0, 2);
      setOverviewMatches(Array.isArray(pageData.content) ? pageData.content : []);
      if (typeof pageData.totalElements === 'number') {
        setMatchesCount(pageData.totalElements);
      }
    } catch {
      setOverviewMatches([]);
    } finally {
      setOverviewMatchesLoading(false);
    }
  }, [isAuthenticated, profile, effectiveMode]);

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline);
    loadOverviewListings();
    if (isAuthenticated) {
      loadUserContext();
      loadMyListings();
    }
  }, [isAuthenticated, loadOverviewListings, loadUserContext, loadMyListings]);

  useEffect(() => {
    loadOverviewMatches();
  }, [loadOverviewMatches, matchesRefreshKey]);

  useEffect(() => {
    if (isAuthenticated && locationSetup?.locationConfigured) {
      loadOverviewListings();
    }
  }, [
    isAuthenticated,
    locationSetup?.locationConfigured,
    locationSetup?.latitude,
    locationSetup?.longitude,
    locationSetup?.radiusKm,
    locationSetup?.lookingFor,
    loadOverviewListings,
  ]);

  const openAuth = (mode = 'login') => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  const handleAuthSuccess = async (authenticatedUser) => {
    setUser(authenticatedUser);
    setNotice('Signed in successfully.');
    const ctx = await loadUserContext();
    await loadMyListings();
    await loadOverviewListings();
    setMatchesRefreshKey((k) => k + 1);

    if (ctx?.locationSetup && !ctx.locationSetup.locationConfigured && !ctx.preferences) {
      setActiveView('overview');
      setNotice('Welcome! Choose whether you are looking for a room or hosting one.');
      return;
    }

    if (!ctx?.profile) {
      setActiveView('profile');
      setNotice('Welcome! Complete your profile to get started.');
    }
  };

  const handleOpenRoomById = async (listingId) => {
    if (!listingId) return;
    setPendingListingId(listingId);
    setSelectedListing(null);
    setListingDetailsError('');
    setListingDetailsErrorStatus(null);
    setListingDetailsLoading(true);
    setDetailsModalOpen(true);

    try {
      const full = await getListingById(listingId);
      setSelectedListing(full);
    } catch (err) {
      setListingDetailsError(err?.message || 'Unable to load room details.');
      setListingDetailsErrorStatus(err?.status || null);
    } finally {
      setListingDetailsLoading(false);
    }
  };

  const navigate = (view) => {
    if (view !== 'edit-listing') {
      setEditingListing(null);
    }
    setActiveView(view);
    setNotice('');
  };

  const workLocation = useMemo(() => {
    if (profile?.workLat != null && profile?.workLng != null) {
      return {
        lat: Number(profile.workLat),
        lng: Number(profile.workLng),
        label: profile.workLabel || 'Work / College',
      };
    }
    return null;
  }, [profile]);

  const displayName = profile?.name || user?.name || user?.email?.split('@')[0] || 'Account';

  const portalInfo = (() => {
    if (portalMode === 'host') {
      return {
        badge: 'Host',
        label: 'Hosting a room',
        subtitle: 'Manage your rooms and living preferences.',
      };
    }
    if (portalMode === 'seeker') {
      return {
        badge: 'Seeker',
        label: 'Looking for a room',
        subtitle: 'Find a home and people who fit.',
      };
    }
    if (portalMode === 'onboarding') {
      return {
        badge: 'Setup',
        label: 'Getting started',
        subtitle: 'Choose how you will use roomie, then set your location.',
      };
    }
    return {
      badge: 'Explore',
      label: 'Browse rooms',
      subtitle: 'Sign in to unlock matching or post a room.',
    };
  })();

  const visiblePage = (() => {
    if (isAuthenticated && (profileLoading || preferencesLoading || locationLoading)) {
      return (
        <div className="space-y-6" aria-busy="true">
          <div className="h-9 w-64 animate-pulse rounded bg-muted" />
          <Surface className="h-56 animate-pulse bg-muted/40" />
        </div>
      );
    }

    if (portalMode === 'onboarding' && activeView === 'overview') {
      return (
        <OnboardingPage
          initialLocation={locationSetup}
          mode={effectiveMode}
          onCompleted={(savedLocation) => {
            setLocationSetup(savedLocation);
            loadOverviewListings();
            setMatchesRefreshKey((k) => k + 1);
            setActiveView(savedLocation?.lookingFor === 'NEED_ROOM' ? 'discover' : 'overview');
          }}
          onNotice={setNotice}
        />
      );
    }

    if (activeView === 'discover' && (portalMode === 'seeker' || portalMode === 'guest')) {
      return (
        <DiscoverPage
          isAuthenticated={isAuthenticated}
          mode={effectiveMode}
          locationSetup={locationSetup}
          onLocationUpdated={(savedLocation) => {
            setLocationSetup(savedLocation);
            loadOverviewListings();
            setMatchesRefreshKey((k) => k + 1);
          }}
          workLocation={workLocation}
          defaultCity={locationSetup?.city || profile?.city || ''}
          onViewListing={handleOpenRoomById}
        />
      );
    }

    if (activeView === 'matches' && portalMode === 'seeker') {
      return (
        <MatchesPage
          isAuthenticated={isAuthenticated}
          refreshKey={matchesRefreshKey}
          onOpenAuth={() => openAuth('login')}
          onGoToProfile={() => navigate('profile')}
          onGoToLifestyle={() => navigate('lifestyle')}
          onGoToListings={() => navigate('overview')}
          onViewRoom={handleOpenRoomById}
          onMatchCountChange={setMatchesCount}
        />
      );
    }

    if (activeView === 'listings' && portalMode === 'host') {
      return (
        <HostListingsPage
          isAuthenticated={isAuthenticated}
          listings={myListings}
          loading={myListingsLoading}
          error={myListingsError}
          onRetry={loadMyListings}
          onOpenAuth={() => openAuth('login')}
          onCreateNew={() => {
            if (!profile) {
              navigate('profile');
              setNotice('Complete your profile before posting a room.');
            } else {
              setEditingListing(null);
              navigate('create-listing');
            }
          }}
          onEdit={(listing) => {
            setEditingListing(listing);
            navigate('edit-listing');
          }}
          onPreview={handleOpenRoomById}
          onListingsChanged={setMyListings}
          onNotice={setNotice}
        />
      );
    }

    if (
      (activeView === 'create-listing' || activeView === 'edit-listing') &&
      portalMode === 'host'
    ) {
      return (
        <ListingFormPage
          key={editingListing?.id || 'new'}
          initialListing={editingListing}
          locationSetup={locationSetup}
          defaultCity={locationSetup?.city || profile?.city || 'Bengaluru'}
          onCancel={() => navigate('listings')}
          onSaved={(saved, wasEdit) => {
            setMyListings((prev) =>
              wasEdit ? prev.map((l) => (l.id === saved.id ? saved : l)) : [saved, ...prev]
            );
            loadOverviewListings();
            setEditingListing(null);
            setActiveView('listings');
          }}
          onNotice={setNotice}
        />
      );
    }

    if (activeView === 'profile' && isAuthenticated) {
      return (
        <ProfilePage
          isAuthenticated={isAuthenticated}
          userEmail={user?.email || ''}
          profile={profile}
          mode={effectiveMode}
          locationSetup={locationSetup}
          loading={profileLoading}
          onProfileUpdated={(updated) => {
            setProfile(updated);
            setMatchesRefreshKey((k) => k + 1);
          }}
          onLocationUpdated={(savedLocation) => {
            setLocationSetup(savedLocation);
            loadOverviewListings();
            setMatchesRefreshKey((k) => k + 1);
          }}
          onOpenAuth={() => openAuth('login')}
          onLogout={() => handleLogout()}
          onNotice={setNotice}
        />
      );
    }

    if (activeView === 'lifestyle' && isAuthenticated) {
      return (
        <LifestylePage
          isAuthenticated={isAuthenticated}
          preferences={preferences}
          loading={preferencesLoading}
          mode={effectiveMode}
          onSaved={(savedPrefs) => {
            setPreferences(savedPrefs);
            setMatchesRefreshKey((k) => k + 1);
            setActiveView('overview');
            if (savedPrefs?.lookingFor) {
              setLocationSetup((prev) =>
                prev ? { ...prev, lookingFor: savedPrefs.lookingFor } : prev
              );
              getLocationSetup()
                .then((savedLocation) => {
                  setLocationSetup(savedLocation);
                  loadOverviewListings();
                  setMatchesRefreshKey((k) => k + 1);
                })
                .catch(() => {});
            }
          }}
          onOpenAuth={() => openAuth('login')}
          onNotice={setNotice}
        />
      );
    }

    if (portalMode === 'host') {
      return (
        <HostOverviewPage
          profile={profile}
          myListings={myListings}
          loading={myListingsLoading}
          onNavigate={navigate}
          onViewRoom={handleOpenRoomById}
        />
      );
    }

    return (
      <SeekerOverviewPage
        isAuthenticated={isAuthenticated}
        profile={profile}
        preferences={preferences}
        workLocation={workLocation}
        overviewListings={overviewListings}
        listingsLoading={overviewListingsLoading}
        listingsError={overviewListingsError}
        overviewMatches={overviewMatches}
        matchesLoading={overviewMatchesLoading}
        onNavigate={navigate}
        onOpenAuth={openAuth}
        onViewRoom={handleOpenRoomById}
        onRetryListings={loadOverviewListings}
      />
    );
  })();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 backdrop-blur">
        <div className="mx-auto grid h-16 max-w-[1480px] grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            className="flex min-w-0 items-center gap-2 text-left"
            onClick={() => navigate('overview')}
            type="button"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <Heart aria-hidden="true" className="size-5 fill-current" />
            </span>
            <span className="truncate font-display text-xl font-bold text-foreground">
              roomie<span className="text-primary">.</span>
            </span>
          </button>

          <Badge variant="secondary" className="px-3 py-1 text-xs font-semibold">
            {portalInfo.badge}
          </Badge>

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Button
                aria-label="Open profile"
                className="h-10 rounded-full border border-border bg-background px-2 sm:px-3"
                onClick={() => navigate('profile')}
                variant="outline"
              >
                <InitialAvatar name={displayName} photoUrl={profile?.photoUrl} size="sm" />
                <span className="hidden max-w-[110px] truncate text-xs font-semibold sm:inline">
                  {displayName}
                </span>
              </Button>
              <Button
                aria-label="Sign out"
                title="Sign out"
                size="icon"
                variant="ghost"
                onClick={() => handleLogout()}
                className="hidden sm:inline-flex size-10 rounded-full"
              >
                <LogOut className="size-4" aria-hidden="true" />
              </Button>
            </div>
          ) : (
            <Button
              onClick={() => openAuth('login')}
              className="h-10 rounded-full px-4 text-xs sm:text-sm"
            >
              <LogIn aria-hidden="true" />
              <span>Sign in</span>
            </Button>
          )}
        </div>
      </header>

      <div className="sticky top-16 z-20 overflow-x-auto border-b border-border bg-card lg:hidden">
        <AppNavigation
          activeView={activeView}
          counts={{
            matchesCount,
            myListingsCount: isAuthenticated ? myListings.length : null,
          }}
          mobile
          onNavigate={navigate}
          portalMode={portalMode}
        />
      </div>

      <div className="mx-auto grid w-full max-w-[1480px] flex-1 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] flex-col border-r border-border px-4 py-6 lg:flex">
          <div className="mb-6 rounded-lg bg-secondary/70 p-4">
            <p className="text-xs font-bold uppercase text-primary">Your roomie mode</p>
            <p className="mt-1 font-semibold text-foreground">{portalInfo.label}</p>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">{portalInfo.subtitle}</p>
          </div>

          <AppNavigation
            activeView={activeView}
            counts={{
              matchesCount,
              myListingsCount: isAuthenticated ? myListings.length : null,
            }}
            onNavigate={navigate}
            portalMode={portalMode}
          />

          <div className="mt-auto border-t border-border pt-4 space-y-2">
            <p className="text-xs leading-5 text-muted-foreground">
              A thoughtful housemate makes all the difference.
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span
                className={`size-2 rounded-full ${
                  backendOnline ? 'bg-success-foreground' : 'bg-destructive'
                }`}
              />
              <span>{backendOnline ? 'Connected to API' : 'Backend unreachable'}</span>
            </div>
          </div>
        </aside>

        <main className="min-w-0 px-4 pb-12 pt-6 sm:px-6 sm:pt-8 lg:px-9 lg:pt-9">
          {notice ? (
            <div
              aria-live="polite"
              className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-success-foreground/25 bg-success/30 px-4 py-3 text-sm text-success-foreground"
              role="status"
            >
              <span className="flex min-w-0 items-start gap-2">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {notice}
              </span>
              <Button
                aria-label="Dismiss message"
                className="-mr-2 -mt-2 size-8 shrink-0"
                onClick={() => setNotice('')}
                size="icon"
                variant="ghost"
              >
                <X aria-hidden="true" />
              </Button>
            </div>
          ) : null}

          {visiblePage}
        </main>
      </div>

      <footer className="border-t border-border bg-card px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>
            roomie<span className="text-primary">.</span> · Your next place starts with your people.
          </span>
          <span className="flex items-center gap-1">
            <ShieldCheck aria-hidden="true" className="size-3.5 text-success-foreground" />
            Respectful homes, better together.
          </span>
        </div>
      </footer>

      <AuthDialog
        open={authOpen}
        initialMode={authMode}
        onOpenChange={setAuthOpen}
        onAuthSuccess={handleAuthSuccess}
      />

      <ListingDetailsModal
        listing={selectedListing}
        workLocation={workLocation}
        isOpen={detailsModalOpen}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedListing(null);
          setListingDetailsError('');
          setListingDetailsErrorStatus(null);
        }}
        loading={listingDetailsLoading}
        error={listingDetailsError}
        errorStatus={listingDetailsErrorStatus}
        onRetry={() => handleOpenRoomById(pendingListingId)}
        onRequireLogin={() => {
          setDetailsModalOpen(false);
          openAuth('login');
        }}
      />
    </div>
  );
}
