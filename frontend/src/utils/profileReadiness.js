export function getProfileReadiness({
  isAuthenticated,
  profile,
  preferences,
  locationSetup,
}) {
  if (!isAuthenticated) {
    return {
      steps: [],
      completedCount: 0,
      totalCount: 0,
      completeness: 0,
      missingSteps: [],
      nextSteps: [],
    };
  }

  const locationConfigured = Boolean(locationSetup?.locationConfigured);
  const workPinned = profile?.workLat != null && profile?.workLng != null;

  const steps = [
    {
      key: 'profile',
      label: 'Profile basics',
      title: 'Complete your profile',
      description:
        'Add your name, age, city and occupation so people know who they are talking to.',
      done: Boolean(profile),
      actionLabel: 'Open profile',
      target: 'profile',
    },
    {
      key: 'lifestyle',
      label: 'Lifestyle & budget',
      title: 'Set your lifestyle & budget',
      description:
        'Share your routine, monthly budget and must-haves so matches fit your day-to-day life.',
      done: Boolean(preferences),
      actionLabel: 'Open lifestyle & budget',
      target: 'lifestyle',
    },
    {
      key: 'searchArea',
      label: 'Search area',
      title: 'Choose your search area',
      description:
        'Pin where you want to live and choose a 2, 5 or 10 km radius for room recommendations.',
      done: locationConfigured,
      actionLabel: preferences ? 'Open profile' : 'Open lifestyle & budget',
      target: preferences ? 'profile' : 'lifestyle',
    },
    {
      key: 'photo',
      label: 'Profile photo',
      title: 'Add a profile photo',
      description: 'A clear photo helps hosts and flatmates recognise you.',
      done: Boolean(profile?.photoUrl),
      actionLabel: 'Open profile',
      target: 'profile',
    },
    {
      key: 'about',
      label: 'About you',
      title: 'Write a short intro',
      description:
        'Share a little about your routine, hobbies or the kind of home you enjoy.',
      done: Boolean(profile?.bio && profile.bio.trim()),
      actionLabel: 'Open profile',
      target: 'profile',
    },
    {
      key: 'commuteAnchor',
      label: 'Commute anchor',
      title: 'Pin your commute anchor',
      description:
        'Optional: helps show how far rooms are from your workplace or campus.',
      done: workPinned,
      actionLabel: 'Open profile',
      target: 'profile',
    },
  ];

  const completedCount = steps.filter((step) => step.done).length;
  const missingSteps = steps.filter((step) => !step.done);

  return {
    steps,
    completedCount,
    totalCount: steps.length,
    completeness: steps.length
      ? Math.round((completedCount / steps.length) * 100)
      : 0,
    missingSteps,
    nextSteps: missingSteps.slice(0, 3),
  };
}
