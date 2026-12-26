import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Heart,
  LogIn,
  ShieldCheck,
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
import { getMyListings, searchListings } from '../api/listings';
import { getLocationSetup } from '../api/location';
import { getMatches } from '../api/matches';
import { getPreferences } from '../api/preferences';
import { getProfile } from '../api/profile';
import { acceptRequest, declineRequest, getIncomingRequests } from '../api/requests';
import AuthDialog from '../components/auth/AuthDialog';
import { InlineNotice, Skeleton } from '../components/common/Feedback';
import AccountMenu from '../components/shell/AccountMenu';
import {
  MobileNavigation,
  SidebarNavigation,
} from '../components/shell/ShellNavigation';
import { Button } from '../components/ui/button';
import DiscoverPage from '../pages/DiscoverPage';
import HostListingsPage from '../pages/HostListingsPage';
import HostOverviewPage from '../pages/HostOverviewPage';
import HostRequestsPage from '../pages/HostRequestsPage';
import LifestylePage from '../pages/LifestylePage';
import ListingFormPage from '../pages/ListingFormPage';
import MatchesPage from '../pages/MatchesPage';
import MatchDetailsPage from '../pages/MatchDetailsPage';
import OnboardingPage from '../pages/OnboardingPage';
import ProfilePage from '../pages/ProfilePage';
import RoomDetailsPage from '../pages/RoomDetailsPage';
import SeekerOverviewPage from '../pages/SeekerOverviewPage';
import { DEFAULT_RADIUS_KM } from '../utils/geo';

const INCOMING_REQUESTS_PAGE_SIZE = 10;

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
  const [overviewMatchesError, setOverviewMatchesError] = useState('');
  const [matchesCount, setMatchesCount] = useState(null);
  const [matchesRefreshKey, setMatchesRefreshKey] = useState(0);
  const [requestsRefreshKey, setRequestsRefreshKey] = useState(0);

  const [myListings, setMyListings] = useState([]);
  const [myListingsLoading, setMyListingsLoading] = useState(false);
  const [myListingsError, setMyListingsError] = useState('');
  const [editingListing, setEditingListing] = useState(null);

  const [incomingRequests, setIncomingRequests] = useState([]);
  const [incomingRequestsLoading, setIncomingRequestsLoading] = useState(false);
  const [incomingRequestsError, setIncomingRequestsError] = useState('');
  const [incomingRequestsPage, setIncomingRequestsPage] = useState(0);
  const [incomingRequestsTotalPages, setIncomingRequestsTotalPages] = useState(0);
  const [incomingRequestsTotalElements, setIncomingRequestsTotalElements] = useState(0);

  const [detailStack, setDetailStack] = useState([]);
  const detailKeyRef = useRef(0);
  const prevDetailCountRef = useRef(0);
  const pendingScrollRef = useRef(null);

  const isAuthenticated = Boolean(user && getToken() && !isTokenExpired(getToken()));
  const effectiveMode = preferences?.lookingFor || locationSetup?.lookingFor || null;

  const overviewListingsCriteria = useMemo(() => {
    const criteria = {};
    if (!isAuthenticated || effectiveMode !== 'NEED_ROOM') return criteria;

    if (preferences?.budgetMin != null && Number.isFinite(Number(preferences.budgetMin))) {
      criteria.minRent = Number(preferences.budgetMin);
    }
    if (preferences?.budgetMax != null && Number.isFinite(Number(preferences.budgetMax))) {
      criteria.maxRent = Number(preferences.budgetMax);
    }

    const lat = Number(locationSetup?.latitude);
    const lng = Number(locationSetup?.longitude);
    if (locationSetup?.locationConfigured && Number.isFinite(lat) && Number.isFinite(lng)) {
      const radius = Number(locationSetup?.radiusKm);
      criteria.lat = lat;
      criteria.lng = lng;
      criteria.radiusKm =
        Number.isFinite(radius) && radius > 0 ? radius : DEFAULT_RADIUS_KM;
      criteria.useMyLocation = true;
    } else {
      const city = locationSetup?.city || profile?.city;
      if (city && String(city).trim()) criteria.city = String(city).trim();
      criteria.useMyLocation = false;
    }

    return criteria;
  }, [isAuthenticated, effectiveMode, preferences, locationSetup, profile]);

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
    setOverviewListings([]);
    setOverviewListingsError('');
    setOverviewMatches([]);
    setOverviewMatchesError('');
    setOverviewMatchesLoading(false);
    setMatchesCount(null);
    setRequestsRefreshKey(0);
    setEditingListing(null);
    setIncomingRequests([]);
    setIncomingRequestsLoading(false);
    setIncomingRequestsError('');
    setIncomingRequestsPage(0);
    setIncomingRequestsTotalPages(0);
    setIncomingRequestsTotalElements(0);
    setDetailStack([]);
    pendingScrollRef.current = null;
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
      ['listings', 'create-listing', 'edit-listing', 'requests'].includes(activeView)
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
      const res = await searchListings(overviewListingsCriteria, 0, 3, 'newest', 'desc');
      setOverviewListings(Array.isArray(res.content) ? res.content : []);
    } catch (err) {
      setOverviewListingsError(err?.message || 'Could not load rooms.');
    } finally {
      setOverviewListingsLoading(false);
    }
  }, [overviewListingsCriteria]);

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

  const loadIncomingRequests = useCallback(async (page = 0) => {
    const token = getToken();
    if (!token || isTokenExpired(token)) {
      setIncomingRequests([]);
      setIncomingRequestsLoading(false);
      setIncomingRequestsPage(0);
      setIncomingRequestsTotalPages(0);
      setIncomingRequestsTotalElements(0);
      return;
    }
    setIncomingRequestsLoading(true);
    setIncomingRequestsError('');
    try {
      const res = await getIncomingRequests(page, INCOMING_REQUESTS_PAGE_SIZE);
      const content = Array.isArray(res.content) ? res.content : [];
      setIncomingRequests(content);
      setIncomingRequestsPage(typeof res.page === 'number' ? res.page : page);
      setIncomingRequestsTotalPages(
        typeof res.totalPages === 'number' ? res.totalPages : 0
      );
      setIncomingRequestsTotalElements(
        typeof res.totalElements === 'number' ? res.totalElements : content.length
      );
    } catch (err) {
      setIncomingRequestsError(err?.message || 'Unable to load room requests.');
    } finally {
      setIncomingRequestsLoading(false);
    }
  }, []);

  const handleAcceptRequest = useCallback(async (requestId) => {
    const updated = await acceptRequest(requestId);
    setIncomingRequests((prev) =>
      prev.map((request) => (request.id === updated.id ? updated : request))
    );
    setNotice('Request accepted. Chat will be available soon.');
    return updated;
  }, []);

  const handleDeclineRequest = useCallback(async (requestId) => {
    const updated = await declineRequest(requestId);
    setIncomingRequests((prev) =>
      prev.map((request) => (request.id === updated.id ? updated : request))
    );
    setNotice('Request declined.');
    return updated;
  }, []);

  const loadOverviewMatches = useCallback(async () => {
    if (!isAuthenticated || !profile || !preferences || effectiveMode !== 'NEED_ROOM') {
      setOverviewMatches([]);
      setOverviewMatchesError('');
      setOverviewMatchesLoading(false);
      return;
    }
    setOverviewMatchesLoading(true);
    setOverviewMatchesError('');
    try {
      const pageData = await getMatches(0, 2);
      setOverviewMatches(Array.isArray(pageData.content) ? pageData.content : []);
      if (typeof pageData.totalElements === 'number') {
        setMatchesCount(pageData.totalElements);
      }
    } catch (err) {
      setOverviewMatches([]);
      setOverviewMatchesError(
        err?.message || 'Could not load recommended flatmates right now.'
      );
    } finally {
      setOverviewMatchesLoading(false);
    }
  }, [isAuthenticated, profile, preferences, effectiveMode]);

  useEffect(() => {
    checkBackendHealth().then(setBackendOnline);
  }, []);

  useEffect(() => {
    loadOverviewListings();
  }, [loadOverviewListings]);

  useEffect(() => {
    if (isAuthenticated) {
      loadUserContext();
      loadMyListings();
    }
  }, [isAuthenticated, loadUserContext, loadMyListings]);

  useEffect(() => {
    loadOverviewMatches();
  }, [loadOverviewMatches, matchesRefreshKey]);

  useEffect(() => {
    if (isAuthenticated && effectiveMode === 'HAVE_ROOM') {
      loadIncomingRequests(0);
    } else {
      setIncomingRequests([]);
      setIncomingRequestsLoading(false);
      setIncomingRequestsError('');
      setIncomingRequestsPage(0);
      setIncomingRequestsTotalPages(0);
      setIncomingRequestsTotalElements(0);
    }
  }, [isAuthenticated, effectiveMode, loadIncomingRequests]);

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

  const openDetailView = (entry) => {
    if (!entry) return;
    const returnScrollY = window.scrollY;
    detailKeyRef.current += 1;
    setDetailStack((prev) => [
      ...prev,
      {
        ...entry,
        key: `detail-${detailKeyRef.current}`,
        originView: prev.length === 0 ? activeView : null,
        returnScrollY,
      },
    ]);
  };

  const openRoomDetails = (listingId) => {
    if (!listingId) return;
    openDetailView({ type: 'room', id: listingId });
  };

  const openMatchDetails = (userId) => {
    if (!userId) return;
    openDetailView({ type: 'match', id: userId });
  };

  const closeDetailView = () => {
    if (detailStack.length === 0) return;
    const popped = detailStack[detailStack.length - 1];
    pendingScrollRef.current = popped.returnScrollY;
    setDetailStack((prev) => prev.slice(0, -1));
  };

  const navigate = (view) => {
    if (view !== 'edit-listing') {
      setEditingListing(null);
    }
    setDetailStack([]);
    pendingScrollRef.current = null;
    setActiveView(view);
    setNotice('');
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    setDetailStack((prev) => (prev.length > 0 ? [] : prev));
  }, [activeView]);

  useEffect(() => {
    const count = detailStack.length;
    const prevCount = prevDetailCountRef.current;
    prevDetailCountRef.current = count;

    const pending = pendingScrollRef.current;
    if (pending !== null) {
      pendingScrollRef.current = null;
      window.scrollTo({ top: pending, left: 0, behavior: 'instant' });
      return;
    }

    if (count > prevCount) {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [detailStack]);

  const detailBackLabel = (entry, index) => {
    if (index > 0) {
      return detailStack[index - 1]?.type === 'match' ? 'Back to match' : 'Back to room';
    }
    if (entry.originView === 'discover') return 'Back to rooms';
    if (entry.originView === 'matches') return 'Back to matches';
    if (entry.originView === 'listings') return 'Back to your listings';
    return 'Back to overview';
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
        <div className="space-y-8" aria-busy="true">
          <div className="space-y-3">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-5 w-80 max-w-full" />
          </div>
          <Skeleton className="h-56 w-full rounded-card" />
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
          onViewListing={openRoomDetails}
        />
      );
    }

    if (activeView === 'matches' && portalMode === 'seeker') {
      return (
        <MatchesPage
          isAuthenticated={isAuthenticated}
          refreshKey={matchesRefreshKey}
          workLocation={workLocation}
          onOpenAuth={() => openAuth('login')}
          onGoToProfile={() => navigate('profile')}
          onGoToLifestyle={() => navigate('lifestyle')}
          onGoToListings={() => navigate('overview')}
          onViewRoom={openRoomDetails}
          onOpenMatch={openMatchDetails}
          onMatchCountChange={setMatchesCount}
        />
      );
    }

    if (activeView === 'requests' && portalMode === 'host') {
      return (
        <HostRequestsPage
          requests={incomingRequests}
          loading={incomingRequestsLoading}
          error={incomingRequestsError}
          page={incomingRequestsPage}
          totalPages={incomingRequestsTotalPages}
          totalElements={incomingRequestsTotalElements}
          onRetry={() => loadIncomingRequests(incomingRequestsPage)}
          onPageChange={(nextPage) => loadIncomingRequests(nextPage)}
          onAccept={handleAcceptRequest}
          onDecline={handleDeclineRequest}
          onViewRoom={openRoomDetails}
          onNavigateToListings={() => navigate('listings')}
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
          onPreview={openRoomDetails}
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
          preferences={preferences}
          mode={effectiveMode}
          locationSetup={locationSetup}
          loading={profileLoading}
          onNavigate={navigate}
          onProfileUpdated={(updated) => {
            setProfile(updated);
            loadOverviewListings();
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
          error={myListingsError}
          incomingRequests={incomingRequests}
          incomingLoading={incomingRequestsLoading}
          incomingError={incomingRequestsError}
          onRetry={loadMyListings}
          onRetryIncoming={() => loadIncomingRequests(0)}
          onNavigate={navigate}
          onViewRoom={openRoomDetails}
        />
      );
    }

    return (
      <SeekerOverviewPage
        isAuthenticated={isAuthenticated}
        mode={effectiveMode}
        requestsRefreshKey={requestsRefreshKey}
        profile={profile}
        preferences={preferences}
        locationSetup={locationSetup}
        workLocation={workLocation}
        overviewListings={overviewListings}
        listingsLoading={overviewListingsLoading}
        listingsError={overviewListingsError}
        overviewMatches={overviewMatches}
        matchesLoading={overviewMatchesLoading}
        matchesError={overviewMatchesError}
        matchesCount={matchesCount}
        onNavigate={navigate}
        onOpenAuth={openAuth}
        onViewRoom={openRoomDetails}
        onOpenMatch={openMatchDetails}
        onRetryListings={loadOverviewListings}
        onRetryMatches={loadOverviewMatches}
      />
    );
  })();

  const navigationCounts = {
    matchesCount,
    myListingsCount: isAuthenticated ? myListings.length : null,
    pendingRequestsCount:
      incomingRequestsTotalPages <= 1
        ? incomingRequests.filter((request) => request.status === 'PENDING').length
        : null,
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-control focus:border focus:border-line-strong focus:bg-card focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-foreground focus:shadow-modal focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
        href="#main-content"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 h-16 border-b border-line bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 xl:px-9">
          <button
            aria-label="roomie. Go to overview"
            className="group -ml-2 inline-flex min-h-[44px] items-center gap-2.5 rounded-control px-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            onClick={() => navigate('overview')}
            type="button"
          >
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-control bg-primary text-primary-foreground transition-colors duration-150 ease-out group-hover:bg-primary-hover group-active:bg-primary-pressed"
            >
              <Heart className="size-[18px] fill-current" />
            </span>
            <span
              aria-hidden="true"
              className="font-display text-[1.375rem] font-bold leading-none tracking-[-0.02em] text-foreground"
            >
              roomie<span className="text-primary">.</span>
            </span>
          </button>

          {isAuthenticated ? (
            <AccountMenu
              activeView={activeView}
              displayName={displayName}
              email={user?.email || ''}
              onOpenProfile={() => navigate('profile')}
              onSignOut={() => handleLogout()}
              photoUrl={profile?.photoUrl}
            />
          ) : (
            <Button
              className="rounded-full px-4"
              onClick={() => openAuth('login')}
              variant="default"
            >
              <LogIn aria-hidden="true" />
              <span>Sign in</span>
            </Button>
          )}
        </div>
      </header>

      <MobileNavigation
        activeView={activeView}
        counts={navigationCounts}
        onNavigate={navigate}
        portalMode={portalMode}
      />

      <div className="mx-auto grid w-full max-w-[1440px] flex-1 lg:grid-cols-[216px_minmax(0,1fr)]">
        <SidebarNavigation
          activeView={activeView}
          backendOnline={backendOnline}
          counts={navigationCounts}
          onNavigate={navigate}
          portalInfo={portalInfo}
          portalMode={portalMode}
        />

        <div className="flex min-w-0 flex-col">
          <main
            className="min-w-0 flex-1 px-4 pb-12 pt-6 focus:outline-none sm:px-6 sm:pb-14 sm:pt-8 lg:px-8 lg:pb-16 lg:pt-8 xl:px-9"
            id="main-content"
            tabIndex={-1}
          >
            {notice ? (
              <InlineNotice
                action={
                  <Button
                    aria-label="Dismiss message"
                    className="-mr-1 -my-0.5 size-11 shrink-0"
                    onClick={() => setNotice('')}
                    size="icon"
                    variant="ghost"
                  >
                    <X aria-hidden="true" />
                  </Button>
                }
                className="mb-6"
                tone="success"
              >
                {notice}
              </InlineNotice>
            ) : null}

            <div
              key={activeView}
              className="app-view-enter"
              hidden={detailStack.length > 0}
            >
              {visiblePage}
            </div>

            {detailStack.map((entry, index) => {
              const isTop = index === detailStack.length - 1;
              return (
                <div
                  key={entry.key}
                  className={isTop ? 'app-view-enter' : undefined}
                  hidden={!isTop}
                >
                  {entry.type === 'room' ? (
                    <RoomDetailsPage
                      listingId={entry.id}
                      workLocation={workLocation}
                      isAuthenticated={isAuthenticated}
                      mode={effectiveMode}
                      onRequestSent={() => setRequestsRefreshKey((key) => key + 1)}
                      onBack={closeDetailView}
                      backLabel={detailBackLabel(entry, index)}
                      onRequireLogin={() => openAuth('login')}
                    />
                  ) : (
                    <MatchDetailsPage
                      userId={entry.id}
                      isAuthenticated={isAuthenticated}
                      workLocation={workLocation}
                      onBack={closeDetailView}
                      backLabel={detailBackLabel(entry, index)}
                      onViewRoom={openRoomDetails}
                      onRequireLogin={() => openAuth('login')}
                    />
                  )}
                </div>
              );
            })}
          </main>

          <footer className="border-t border-line bg-card px-4 py-6 sm:px-6 lg:px-8 xl:px-9">
            <div className="mx-auto flex max-w-[1440px] flex-col gap-3 text-sm leading-5 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <p>
                roomie<span className="text-primary">.</span> Your next place starts with your people.
              </p>
              <p className="flex items-center gap-1.5">
                <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                Respectful homes, better together.
              </p>
            </div>
          </footer>
        </div>
      </div>

      <AuthDialog
        open={authOpen}
        initialMode={authMode}
        onOpenChange={setAuthOpen}
        onAuthSuccess={handleAuthSuccess}
      />
    </div>
  );
}
