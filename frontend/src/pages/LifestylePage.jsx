import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Home,
  Lock,
  LogIn,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { savePreferences } from '../api/preferences';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  CLEANLINESS_SCALE,
  DIET_OPTIONS,
  DRINKING_OPTIONS,
  ELIGIBLE_DEAL_BREAKERS,
  GENDER_PREFERENCE_OPTIONS,
  GUESTS_OPTIONS,
  LOOKING_FOR_OPTIONS,
  NOISE_LEVEL_SCALE,
  SLEEP_SCHEDULE_OPTIONS,
  SMOKING_OPTIONS,
  WORK_MODE_OPTIONS,
  formatBudgetRange,
} from '../utils/preferencesConstants';
import { PageHeading, Surface } from '../components/common/SharedUI';
import { cn } from '../utils/cn';

const SECTIONS = [
  {
    id: 'room-timing',
    step: '1',
    title: 'Room & timing',
    description: 'What you are looking for and when you plan to move.',
    icon: Home,
  },
  {
    id: 'budget',
    step: '2',
    title: 'Monthly budget',
    description: 'The monthly rent range that feels comfortable.',
    icon: Wallet,
  },
  {
    id: 'daily-routine',
    step: '3',
    title: 'Daily routine',
    description: 'Sleep, work mode, cleanliness and noise at home.',
    icon: SlidersHorizontal,
  },
  {
    id: 'food-social',
    step: '4',
    title: 'Food & social life',
    description: 'Food habits, smoking, drinking, guests and flatmate preference.',
    icon: Users,
  },
];

const DEAL_BREAKER_SECTION = {
  sleepSchedule: 'daily-routine',
  cleanliness: 'daily-routine',
  workMode: 'daily-routine',
  noiseLevel: 'daily-routine',
  diet: 'food-social',
  smoking: 'food-social',
  drinking: 'food-social',
  guests: 'food-social',
};

function MustHaveToggle({ fieldKey, label, dealBreakers, onToggle }) {
  const active = dealBreakers.includes(fieldKey);
  const limitReached = !active && dealBreakers.length >= 8;
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      aria-pressed={active}
      aria-label={`Mark ${label} as must-have`}
      disabled={limitReached}
      onClick={() => onToggle(fieldKey)}
      className={cn(
        'min-h-[44px] rounded-full px-3 text-xs transition-colors duration-150',
        active &&
          'border-primary bg-primary-tint text-primary-text shadow-none hover:border-primary hover:bg-primary-tint active:bg-primary-tint-strong'
      )}
      title={
        limitReached
          ? 'You can mark up to 8 must-haves.'
          : 'Treat this preference as a strict filter in matching.'
      }
    >
      {active ? <Check aria-hidden="true" /> : <ShieldAlert aria-hidden="true" />}
      {active ? 'Must-have' : 'Mark must-have'}
    </Button>
  );
}

function PreferenceChoices({
  label,
  description,
  value,
  options,
  onChange,
  headerAction = null,
  columns = 'sm:grid-cols-2',
}) {
  const labelId = React.useId();
  return (
    <div className="min-w-0" role="group" aria-labelledby={labelId}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            id={labelId}
            className="text-[0.9375rem] font-semibold leading-5 text-foreground"
          >
            {label}
          </p>
          {description ? (
            <p className="mt-1 text-sm leading-5 text-muted-foreground">{description}</p>
          ) : null}
        </div>
        {headerAction}
      </div>
      <div className={cn('grid gap-2', columns)}>
        {options.map((option) => {
          const optValue = typeof option === 'object' ? option.value : option;
          const optLabel = typeof option === 'object' ? option.label : option;
          const optDescription =
            typeof option === 'object' ? option.description : null;
          const selected = value === optValue;

          return (
            <button
              key={optValue}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(optValue)}
              className={cn(
                'flex min-h-[56px] w-full items-start gap-2.5 rounded-control border px-3 py-2.5 text-left transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                selected
                  ? 'border-primary bg-primary-tint'
                  : 'border-line-strong bg-card hover:border-[#C9B9AA] hover:bg-inset'
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border',
                  selected
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-line-strong bg-card'
                )}
              >
                {selected ? <Check className="size-3" /> : null}
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    'block text-sm font-semibold leading-5',
                    selected ? 'text-primary-text' : 'text-foreground'
                  )}
                >
                  {optLabel}
                </span>
                {optDescription ? (
                  <span className="mt-0.5 block text-sm leading-5 text-muted-foreground">
                    {optDescription}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ScaleField({ label, value, scale, onChange, mustHaveControl }) {
  return (
    <div className="min-w-0 rounded-inset bg-inset p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[0.9375rem] font-semibold leading-5 text-foreground">{label}</p>
            <span className="inline-flex min-h-[24px] items-center rounded-full bg-card px-2.5 text-xs font-semibold tabular-nums text-primary-text">
              {value} / 5
            </span>
          </div>
          <p className="mt-1 text-sm leading-5 text-muted-foreground">{scale.labels[value]}</p>
        </div>
        {mustHaveControl}
      </div>
      <div
        role="group"
        aria-label={label}
        className="mt-4 grid grid-cols-5 gap-2"
      >
        {[1, 2, 3, 4, 5].map((val) => {
          const selected = value === val;
          return (
            <button
              key={val}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(val)}
              className={cn(
                'flex min-h-[44px] items-center justify-center rounded-control border text-sm font-semibold tabular-nums transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                selected
                  ? 'border-primary bg-primary-tint text-primary-text'
                  : 'border-line-strong bg-card text-muted-foreground hover:border-[#C9B9AA] hover:text-foreground'
              )}
            >
              {val}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between gap-3 text-sm leading-5 text-muted-foreground">
        <span>1: {scale.minLabel}</span>
        <span>5: {scale.maxLabel}</span>
      </div>
    </div>
  );
}

function SectionIntro({ section, status }) {
  const Icon = section.icon;
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-inset text-primary-text">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold text-primary-text">Section {section.step}</p>
            {status === 'completed' ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-success-foreground">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Completed
              </span>
            ) : status === 'active' ? (
              <span className="text-xs font-medium text-primary-text">Current step</span>
            ) : (
              <span className="text-xs font-medium text-muted-foreground">Upcoming</span>
            )}
          </div>
          <h2 className="font-display text-xl font-semibold leading-7 text-foreground">
            {section.title}
          </h2>
          <p className="mt-0.5 text-sm leading-5 text-muted-foreground">{section.description}</p>
        </div>
      </div>
    </div>
  );
}

export default function RoomieLifestyleView({
  isAuthenticated,
  preferences,
  loading,
  mode = null,
  onSaved,
  onOpenAuth,
  onNotice,
}) {
  const [lookingFor, setLookingFor] = useState(
    preferences?.lookingFor || mode || null
  );
  const [sleepSchedule, setSleepSchedule] = useState(preferences?.sleepSchedule || 'NORMAL');
  const [cleanliness, setCleanliness] = useState(
    preferences?.cleanliness != null ? preferences.cleanliness : 3
  );
  const [noiseLevel, setNoiseLevel] = useState(
    preferences?.noiseLevel != null ? preferences.noiseLevel : 3
  );
  const [diet, setDiet] = useState(preferences?.diet || 'NO_PREFERENCE');
  const [smoking, setSmoking] = useState(preferences?.smoking || 'NO');
  const [drinking, setDrinking] = useState(preferences?.drinking || 'NO');
  const [guests, setGuests] = useState(preferences?.guests || 'SOMETIMES');
  const [workMode, setWorkMode] = useState(preferences?.workMode || 'HYBRID');
  const [budgetMin, setBudgetMin] = useState(
    preferences?.budgetMin != null ? String(preferences.budgetMin) : '12000'
  );
  const [budgetMax, setBudgetMax] = useState(
    preferences?.budgetMax != null ? String(preferences.budgetMax) : '24000'
  );
  const [genderPreference, setGenderPreference] = useState(
    preferences?.genderPreference || 'ANY'
  );
  const [moveInDate, setMoveInDate] = useState(preferences?.moveInDate || '');
  const [dealBreakers, setDealBreakers] = useState(preferences?.dealBreakers || []);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeSection, setActiveSection] = useState(SECTIONS[0].id);
  const [visitedSections, setVisitedSections] = useState(
    () =>
      new Set(
        preferences ? SECTIONS.map((section) => section.id) : [SECTIONS[0].id]
      )
  );
  const sectionRefs = useRef({});
  const savingRef = useRef(false);

  const todayStr = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (preferences) {
      setLookingFor(preferences.lookingFor || mode || null);
      setSleepSchedule(preferences.sleepSchedule || 'NORMAL');
      setCleanliness(preferences.cleanliness != null ? preferences.cleanliness : 3);
      setNoiseLevel(preferences.noiseLevel != null ? preferences.noiseLevel : 3);
      setDiet(preferences.diet || 'NO_PREFERENCE');
      setSmoking(preferences.smoking || 'NO');
      setDrinking(preferences.drinking || 'NO');
      setGuests(preferences.guests || 'SOMETIMES');
      setWorkMode(preferences.workMode || 'HYBRID');
      setBudgetMin(preferences.budgetMin != null ? String(preferences.budgetMin) : '12000');
      setBudgetMax(preferences.budgetMax != null ? String(preferences.budgetMax) : '24000');
      setGenderPreference(preferences.genderPreference || 'ANY');
      setMoveInDate(preferences.moveInDate || '');
      setDealBreakers(Array.isArray(preferences.dealBreakers) ? preferences.dealBreakers : []);
      setVisitedSections(new Set(SECTIONS.map((section) => section.id)));
    } else if (mode) {
      setLookingFor(mode);
    }
  }, [preferences, mode]);

  useEffect(() => {
    if (!isAuthenticated || loading) return undefined;
    if (typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target?.id) {
          setActiveSection(visible.target.id);
        }
      },
      { rootMargin: '-150px 0px -55% 0px', threshold: [0, 0.15] }
    );

    Object.values(sectionRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [isAuthenticated, loading]);

  if (!isAuthenticated) {
    return (
      <div className="max-w-[1120px]">
        <PageHeading
          eyebrow="The things that make a home"
          title="Your lifestyle & budget"
          description="Sign in to save your habits, monthly budget, and must-haves for compatibility matching."
        />
        <Surface className="mx-auto max-w-xl space-y-4 p-8 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">Sign in to save preferences</h2>
          <p className="text-sm text-muted-foreground">
            Your answers power the server compatibility score and filter rooms within your budget.
          </p>
          <Button onClick={onOpenAuth} className="min-h-[44px] rounded-control">
            <LogIn aria-hidden="true" /> Sign in or sign up
          </Button>
        </Surface>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-[1120px]">
        <PageHeading
          eyebrow="The things that make a home"
          title="Your lifestyle & budget"
          description="Loading your saved preferences..."
        />
        <Surface className="animate-pulse space-y-4 p-6 sm:p-8">
          <div className="h-16 rounded-control bg-muted" />
          <div className="h-28 rounded-control bg-muted" />
          <div className="h-28 rounded-control bg-muted" />
        </Surface>
      </div>
    );
  }

  const markVisited = (sectionId) => {
    setVisitedSections((prev) => {
      if (prev.has(sectionId)) return prev;
      const next = new Set(prev);
      next.add(sectionId);
      return next;
    });
  };

  const updateChoice = (setter, sectionId) => (value) => {
    setter(value);
    if (error) setError('');
    markVisited(sectionId);
  };

  const toggleDealBreaker = (key) => {
    setDealBreakers((prev) => {
      if (prev.includes(key)) return prev.filter((item) => item !== key);
      if (prev.length >= 8) return prev;
      return [...prev, key];
    });
    if (DEAL_BREAKER_SECTION[key]) {
      markVisited(DEAL_BREAKER_SECTION[key]);
    }
  };

  const jumpToSection = (id) => {
    markVisited(id);
    setActiveSection(id);
    const el = sectionRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || savingRef.current) return;
    setError('');

    const minVal = Number(budgetMin);
    const maxVal = Number(budgetMax);

    if (!lookingFor) {
      setError('Choose whether you are looking for a room or hosting one.');
      return;
    }
    if (budgetMin === '' || Number.isNaN(minVal) || minVal < 0 || minVal > 1000000) {
      setError('Minimum budget must be between ₹0 and ₹10,00,000.');
      return;
    }
    if (budgetMax === '' || Number.isNaN(maxVal) || maxVal < 0 || maxVal > 1000000) {
      setError('Maximum budget must be between ₹0 and ₹10,00,000.');
      return;
    }
    if (maxVal < minVal) {
      setError('Maximum budget cannot be less than minimum budget.');
      return;
    }
    if (moveInDate && moveInDate < todayStr) {
      setError('Move-in date cannot be in the past.');
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const res = await savePreferences({
        lookingFor,
        sleepSchedule,
        cleanliness: Number(cleanliness),
        noiseLevel: Number(noiseLevel),
        diet,
        smoking,
        drinking,
        guests,
        workMode,
        budgetMin: minVal,
        budgetMax: maxVal,
        genderPreference,
        moveInDate: moveInDate || null,
        dealBreakers,
      });
      onSaved(res.preferences);
      onNotice('Your lifestyle & budget preferences have been saved.');
    } catch (err) {
      setError(err?.message || 'Failed to save preferences.');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const isSectionComplete = (id) => {
    if (id === 'room-timing') {
      return Boolean(lookingFor) && (!moveInDate || moveInDate >= todayStr);
    }
    if (id === 'budget') {
      const minVal = Number(budgetMin);
      const maxVal = Number(budgetMax);
      return (
        budgetMin !== '' &&
        budgetMax !== '' &&
        Number.isFinite(minVal) &&
        Number.isFinite(maxVal) &&
        minVal >= 0 &&
        maxVal <= 1000000 &&
        maxVal >= minVal
      );
    }
    if (id === 'daily-routine') {
      return Boolean(
        sleepSchedule &&
          workMode &&
          cleanliness >= 1 &&
          cleanliness <= 5 &&
          noiseLevel >= 1 &&
          noiseLevel <= 5
      );
    }
    if (id === 'food-social') {
      return Boolean(diet && smoking && drinking && guests && genderPreference);
    }
    return false;
  };

  const sectionStatus = (id) => {
    if (activeSection === id) return 'active';
    if (visitedSections.has(id) && isSectionComplete(id)) return 'completed';
    return 'upcoming';
  };

  const activeIndex = Math.max(
    0,
    SECTIONS.findIndex((section) => section.id === activeSection)
  );
  const completedCount = SECTIONS.filter(
    (section) =>
      section.id !== activeSection &&
      visitedSections.has(section.id) &&
      isSectionComplete(section.id)
  ).length;

  const selectedMustHaves = ELIGIBLE_DEAL_BREAKERS.filter((item) =>
    dealBreakers.includes(item.key)
  );
  const maxMustHavesReached = dealBreakers.length >= 8;

  return (
    <div className="max-w-[1120px] pb-16 sm:pb-20">
      <PageHeading
        eyebrow="The things that make a home"
        title="Your lifestyle & budget"
        description="Your everyday habits help roomie suggest people who’ll feel right at home."
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-inset bg-inset p-3.5">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success-foreground" />
        <p className="text-sm leading-5 text-muted-foreground">
          Your answers are used to explain compatibility, not to judge it. Mark up to 8 items as
          must-have filters.
        </p>
      </div>

      <form className="grid min-w-0 gap-5" onSubmit={handleSubmit}>
        <nav aria-label="Preference sections" className="min-w-0 lg:sticky lg:top-16 lg:z-20">
          <Surface className="p-2">
            <div className="mb-1.5 flex items-center justify-between gap-2 px-2 pt-1">
              <p className="text-xs font-medium text-muted-foreground">
                Step {activeIndex + 1} of {SECTIONS.length}
              </p>
              <p className="text-xs font-medium text-muted-foreground">
                {completedCount} of {SECTIONS.length} done
              </p>
            </div>
            <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
                {SECTIONS.map((section) => {
                  const status = sectionStatus(section.id);
                  const isActive = status === 'active';
                  const isCompleted = status === 'completed';
                  return (
                    <button
                      key={section.id}
                      type="button"
                      aria-current={isActive ? 'step' : undefined}
                      onClick={() => jumpToSection(section.id)}
                      className={cn(
                        'flex min-h-[52px] w-full min-w-0 items-center gap-2 rounded-control border px-2.5 py-1.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                        isActive
                          ? 'border-primary bg-primary-tint'
                          : isCompleted
                            ? 'border-success-foreground/20 bg-card hover:bg-inset'
                            : 'border-line/70 bg-card hover:border-line hover:bg-inset'
                      )}
                    >
                      <span
                        className={cn(
                          'grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums',
                          isActive
                            ? 'bg-primary text-primary-foreground'
                            : isCompleted
                              ? 'bg-success text-success-foreground'
                              : 'bg-inset text-muted-foreground'
                        )}
                        aria-hidden="true"
                      >
                        {isCompleted ? <Check className="size-4" /> : section.step}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={cn(
                            'block text-sm font-semibold leading-5',
                            isActive ? 'text-primary-text' : 'text-foreground'
                          )}
                        >
                          {section.title}
                        </span>
                        <span
                          className={cn(
                            'block text-xs leading-4',
                            isCompleted
                              ? 'text-success-foreground'
                              : isActive
                                ? 'text-primary-text'
                                : 'text-muted-foreground'
                          )}
                        >
                          {isActive
                            ? 'Current step'
                            : isCompleted
                              ? 'Completed'
                              : 'Upcoming'}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
          </Surface>
        </nav>

        <section
          id="room-timing"
          ref={(el) => {
            sectionRefs.current['room-timing'] = el;
          }}
          className="scroll-mt-32 lg:scroll-mt-36"
        >
          <Surface className="p-5 sm:p-6">
            <SectionIntro section={SECTIONS[0]} status={sectionStatus('room-timing')} />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
              <PreferenceChoices
                label="What are you looking for?"
                value={lookingFor}
                options={LOOKING_FOR_OPTIONS}
                onChange={updateChoice(setLookingFor, 'room-timing')}
              />
              <label
                className="grid gap-2 text-sm font-semibold text-foreground"
                htmlFor="pref-movein"
              >
                <span className="flex items-center gap-2">
                  <CalendarDays className="size-4 text-primary-text" aria-hidden="true" />
                  Target move-in date (optional)
                </span>
                <Input
                  id="pref-movein"
                  type="date"
                  min={todayStr}
                  value={moveInDate}
                  onChange={(e) => {
                    setMoveInDate(e.target.value);
                    if (error) setError('');
                    markVisited('room-timing');
                  }}
                  className="h-11 rounded-control"
                />
                <span className="text-sm font-normal leading-5 text-muted-foreground">
                  Leave blank if your move-in timing is flexible.
                </span>
              </label>
            </div>
          </Surface>
        </section>

        <section
          id="budget"
          ref={(el) => {
            sectionRefs.current.budget = el;
          }}
          className="scroll-mt-32 lg:scroll-mt-36"
        >
          <Surface className="p-5 sm:p-6">
            <SectionIntro section={SECTIONS[1]} status={sectionStatus('budget')} />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium" htmlFor="budget-min">
                Minimum (₹ / month)
                <Input
                  className="h-11 rounded-control tabular-nums"
                  id="budget-min"
                  min="0"
                  max="1000000"
                  required
                  onChange={(e) => {
                    setBudgetMin(e.target.value);
                    if (error) setError('');
                    markVisited('budget');
                  }}
                  type="number"
                  value={budgetMin}
                />
              </label>
              <label className="grid gap-2 text-sm font-medium" htmlFor="budget-max">
                Maximum (₹ / month)
                <Input
                  className="h-11 rounded-control tabular-nums"
                  id="budget-max"
                  min="0"
                  max="1000000"
                  required
                  onChange={(e) => {
                    setBudgetMax(e.target.value);
                    if (error) setError('');
                    markVisited('budget');
                  }}
                  type="number"
                  value={budgetMax}
                />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-inset bg-inset p-4">
              <span className="text-sm text-muted-foreground">Monthly range</span>
              <span className="font-display text-lg font-semibold tabular-nums text-foreground">
                {formatBudgetRange(budgetMin || 0, budgetMax || 0)}
              </span>
            </div>
            <p className="mt-2 text-sm leading-5 text-muted-foreground">
              Per person, per month in Indian rupees. Budget-filtered room recommendations use this
              range.
            </p>
          </Surface>
        </section>

        <section
          id="daily-routine"
          ref={(el) => {
            sectionRefs.current['daily-routine'] = el;
          }}
          className="scroll-mt-32 lg:scroll-mt-36"
        >
          <Surface className="p-5 sm:p-6">
            <SectionIntro section={SECTIONS[2]} status={sectionStatus('daily-routine')} />
            <div className="grid gap-6">
              <PreferenceChoices
                label="Sleep schedule"
                value={sleepSchedule}
                options={SLEEP_SCHEDULE_OPTIONS}
                onChange={updateChoice(setSleepSchedule, 'daily-routine')}
                columns="sm:grid-cols-3"
                headerAction={
                  <MustHaveToggle
                    fieldKey="sleepSchedule"
                    label="sleep schedule"
                    dealBreakers={dealBreakers}
                    onToggle={toggleDealBreaker}
                  />
                }
              />

              <PreferenceChoices
                label="Work mode"
                value={workMode}
                options={WORK_MODE_OPTIONS}
                onChange={updateChoice(setWorkMode, 'daily-routine')}
                columns="sm:grid-cols-3"
                headerAction={
                  <MustHaveToggle
                    fieldKey="workMode"
                    label="work mode"
                    dealBreakers={dealBreakers}
                    onToggle={toggleDealBreaker}
                  />
                }
              />

              <div className="grid gap-4 lg:grid-cols-2">
                <ScaleField
                  label="Cleanliness (1–5)"
                  value={cleanliness}
                  scale={CLEANLINESS_SCALE}
                  onChange={updateChoice(setCleanliness, 'daily-routine')}
                  mustHaveControl={
                    <MustHaveToggle
                      fieldKey="cleanliness"
                      label="cleanliness"
                      dealBreakers={dealBreakers}
                      onToggle={toggleDealBreaker}
                    />
                  }
                />
                <ScaleField
                  label="Noise tolerance (1–5)"
                  value={noiseLevel}
                  scale={NOISE_LEVEL_SCALE}
                  onChange={updateChoice(setNoiseLevel, 'daily-routine')}
                  mustHaveControl={
                    <MustHaveToggle
                      fieldKey="noiseLevel"
                      label="noise tolerance"
                      dealBreakers={dealBreakers}
                      onToggle={toggleDealBreaker}
                    />
                  }
                />
              </div>
            </div>
          </Surface>
        </section>

        <section
          id="food-social"
          ref={(el) => {
            sectionRefs.current['food-social'] = el;
          }}
          className="scroll-mt-32 lg:scroll-mt-36"
        >
          <Surface className="p-5 sm:p-6">
            <SectionIntro section={SECTIONS[3]} status={sectionStatus('food-social')} />
            <div className="grid gap-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <PreferenceChoices
                  label="Food at home"
                  value={diet}
                  options={DIET_OPTIONS}
                  onChange={updateChoice(setDiet, 'food-social')}
                  headerAction={
                    <MustHaveToggle
                      fieldKey="diet"
                      label="food at home"
                      dealBreakers={dealBreakers}
                      onToggle={toggleDealBreaker}
                    />
                  }
                />
                <PreferenceChoices
                  label="Smoking"
                  value={smoking}
                  options={SMOKING_OPTIONS}
                  onChange={updateChoice(setSmoking, 'food-social')}
                  headerAction={
                    <MustHaveToggle
                      fieldKey="smoking"
                      label="smoking"
                      dealBreakers={dealBreakers}
                      onToggle={toggleDealBreaker}
                    />
                  }
                />
                <PreferenceChoices
                  label="Drinking"
                  value={drinking}
                  options={DRINKING_OPTIONS}
                  onChange={updateChoice(setDrinking, 'food-social')}
                  headerAction={
                    <MustHaveToggle
                      fieldKey="drinking"
                      label="drinking"
                      dealBreakers={dealBreakers}
                      onToggle={toggleDealBreaker}
                    />
                  }
                />
                <PreferenceChoices
                  label="Guests at home"
                  value={guests}
                  options={GUESTS_OPTIONS}
                  onChange={updateChoice(setGuests, 'food-social')}
                  headerAction={
                    <MustHaveToggle
                      fieldKey="guests"
                      label="guests at home"
                      dealBreakers={dealBreakers}
                      onToggle={toggleDealBreaker}
                    />
                  }
                />
              </div>

              <PreferenceChoices
                label="Flatmate gender preference"
                description="Shown as a preference, never used to infer anything about you."
                value={genderPreference}
                options={GENDER_PREFERENCE_OPTIONS}
                onChange={updateChoice(setGenderPreference, 'food-social')}
                columns="sm:grid-cols-2 lg:grid-cols-4"
              />
            </div>
          </Surface>
        </section>

        <Surface className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold leading-7 text-foreground">
                Your must-haves
              </h2>
              <p className="mt-1 text-sm leading-5 text-muted-foreground">
                Strict filters you marked above. Up to 8 can be active at once.
              </p>
            </div>
            <span className="text-sm font-semibold tabular-nums text-muted-foreground">
              {dealBreakers.length} of 8 selected
            </span>
          </div>

          {selectedMustHaves.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {selectedMustHaves.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => toggleDealBreaker(item.key)}
                  aria-label={`Remove ${item.label} must-have`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary bg-primary-tint px-3.5 text-sm font-medium text-primary-text transition-colors duration-150 hover:bg-primary-tint-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  {item.label}
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-inset bg-inset p-4 text-sm leading-5 text-muted-foreground">
              No must-haves selected yet. Use “Mark must-have” on any eligible preference to make
              it a strict filter.
            </div>
          )}

          {dealBreakers.length > 3 ? (
            <div className="mt-4 flex items-start gap-2 rounded-inset border border-warning-foreground/25 bg-warning p-3 text-sm leading-5 text-warning-foreground">
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>
                You have {dealBreakers.length} must-haves selected (
                {selectedMustHaves.map((d) => d.question).join(', ')}). Too many strict filters can
                narrow your matches.
              </span>
            </div>
          ) : null}

          {maxMustHavesReached ? (
            <p className="mt-3 text-sm leading-5 text-muted-foreground">
              Limit of 8 must-haves reached. Remove one to mark another preference.
            </p>
          ) : null}
        </Surface>

        <div className="sticky bottom-2 z-20 flex justify-end sm:bottom-3">
          <div className="w-full rounded-card border border-line bg-card/95 p-2.5 shadow-elevation backdrop-blur sm:w-auto sm:max-w-[560px]">
            {error ? (
              <div
                role="alert"
                className="mb-2.5 flex items-start gap-2 rounded-control border border-destructive/30 bg-destructive-soft p-2.5 text-sm leading-5 text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-end">
              <Button
                type="submit"
                disabled={saving}
                aria-busy={saving || undefined}
                className="min-h-[44px] w-full rounded-control sm:w-auto"
              >
                {saving ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                    Saving preferences...
                  </>
                ) : (
                  <>
                    Save preferences <Check aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
