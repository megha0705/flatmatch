import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Lock,
  LogIn,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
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
import { ChoiceGroup, PageHeading, SectionHeading, Surface } from '../components/common/SharedUI';

function MustHaveToggle({ fieldKey, dealBreakers, onToggle }) {
  const active = dealBreakers.includes(fieldKey);
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? 'default' : 'outline'}
      aria-pressed={active}
      onClick={() => onToggle(fieldKey)}
      className="min-h-[36px] rounded-full px-3 text-xs"
      title="Treat this preference as a strict must-have filter"
    >
      <ShieldAlert aria-hidden="true" className="size-3.5" />
      {active ? 'Must-have ✓' : 'Mark must-have'}
    </Button>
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
    } else if (mode) {
      setLookingFor(mode);
    }
  }, [preferences, mode]);

  if (!isAuthenticated) {
    return (
      <div>
        <PageHeading
          eyebrow="The things that make a home"
          title="Your lifestyle & budget"
          description="Sign in to save your habits, monthly budget, and must-haves for compatibility matching."
        />
        <Surface className="mx-auto max-w-xl p-8 text-center space-y-4">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Lock aria-hidden="true" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">Sign in to save preferences</h2>
          <p className="text-sm text-muted-foreground">
            Your answers power the server compatibility score and filter rooms within your budget.
          </p>
          <Button onClick={onOpenAuth} className="min-h-[44px] rounded-lg">
            <LogIn aria-hidden="true" /> Sign in or sign up
          </Button>
        </Surface>
      </div>
    );
  }

  if (loading) {
    return (
      <div>
        <PageHeading
          eyebrow="The things that make a home"
          title="Your lifestyle & budget"
          description="Loading your saved preferences..."
        />
        <Surface className="p-8 animate-pulse space-y-4">
          <div className="h-6 w-48 rounded bg-muted" />
          <div className="h-24 rounded-lg bg-muted" />
          <div className="h-24 rounded-lg bg-muted" />
        </Surface>
      </div>
    );
  }

  const toggleDealBreaker = (key) => {
    setDealBreakers((prev) => {
      if (prev.includes(key)) return prev.filter((item) => item !== key);
      if (prev.length >= 8) return prev;
      return [...prev, key];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeading
        eyebrow="The things that make a home"
        title="Your lifestyle & budget"
        description="Your everyday habits help roomie suggest people who’ll feel right at home."
      />

      <div className="mb-6 flex items-start gap-3 border-y border-border py-4">
        <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success-foreground" />
        <p className="text-sm leading-5 text-muted-foreground">
          Your answers are used to explain compatibility, not to judge it. Mark up to 8 items as must-have filters.
        </p>
      </div>

      <form className="grid gap-8" onSubmit={handleSubmit}>
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        ) : null}

        <section className="grid gap-6 sm:grid-cols-2">
          <ChoiceGroup
            label="What are you looking for?"
            value={lookingFor}
            options={LOOKING_FOR_OPTIONS}
            onChange={setLookingFor}
          />

          <label className="grid gap-2 text-sm font-semibold text-foreground" htmlFor="pref-movein">
            Target move-in date (optional)
            <Input
              id="pref-movein"
              type="date"
              min={todayStr}
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
              className="h-11 max-w-xs rounded-lg"
            />
            <span className="text-xs font-normal text-muted-foreground">
              Leave blank if your move-in timing is flexible.
            </span>
          </label>
        </section>

        <section className="border-t border-border pt-7">
          <SectionHeading
            title="Monthly budget"
            action={
              <span className="text-sm font-bold text-primary">
                {formatBudgetRange(budgetMin || 0, budgetMax || 0)}
              </span>
            }
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-medium" htmlFor="budget-min">
              From (₹ / month)
              <Input
                className="h-11 rounded-lg"
                id="budget-min"
                min="0"
                max="1000000"
                required
                onChange={(e) => setBudgetMin(e.target.value)}
                type="number"
                value={budgetMin}
              />
            </label>
            <label className="grid gap-2 text-sm font-medium" htmlFor="budget-max">
              Up to (₹ / month)
              <Input
                className="h-11 rounded-lg"
                id="budget-max"
                min="0"
                max="1000000"
                required
                onChange={(e) => setBudgetMax(e.target.value)}
                type="number"
                value={budgetMax}
              />
            </label>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Per person, per month in Indian rupees.
          </p>
        </section>

        <section className="grid gap-7 border-t border-border pt-7 sm:grid-cols-2">
          <ChoiceGroup
            label="Sleep schedule"
            value={sleepSchedule}
            options={SLEEP_SCHEDULE_OPTIONS}
            onChange={setSleepSchedule}
            headerAction={
              <MustHaveToggle
                fieldKey="sleepSchedule"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            }
          />

          <ChoiceGroup
            label="Work mode"
            value={workMode}
            options={WORK_MODE_OPTIONS}
            onChange={setWorkMode}
            headerAction={
              <MustHaveToggle
                fieldKey="workMode"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            }
          />

          <Surface className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">Cleanliness (1–5)</p>
                <p className="text-xs text-muted-foreground">
                  {CLEANLINESS_SCALE.labels[cleanliness]}
                </p>
              </div>
              <MustHaveToggle
                fieldKey="cleanliness"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((val) => (
                <Button
                  key={val}
                  type="button"
                  aria-pressed={cleanliness === val}
                  onClick={() => setCleanliness(val)}
                  variant={cleanliness === val ? 'default' : 'outline'}
                  className="min-h-[44px] rounded-lg"
                >
                  {val}
                </Button>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>1 · {CLEANLINESS_SCALE.minLabel}</span>
              <span>5 · {CLEANLINESS_SCALE.maxLabel}</span>
            </div>
          </Surface>

          <Surface className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">Noise tolerance (1–5)</p>
                <p className="text-xs text-muted-foreground">
                  {NOISE_LEVEL_SCALE.labels[noiseLevel]}
                </p>
              </div>
              <MustHaveToggle
                fieldKey="noiseLevel"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((val) => (
                <Button
                  key={val}
                  type="button"
                  aria-pressed={noiseLevel === val}
                  onClick={() => setNoiseLevel(val)}
                  variant={noiseLevel === val ? 'default' : 'outline'}
                  className="min-h-[44px] rounded-lg"
                >
                  {val}
                </Button>
              ))}
            </div>
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>1 · {NOISE_LEVEL_SCALE.minLabel}</span>
              <span>5 · {NOISE_LEVEL_SCALE.maxLabel}</span>
            </div>
          </Surface>

          <ChoiceGroup
            label="Food at home"
            value={diet}
            options={DIET_OPTIONS}
            onChange={setDiet}
            headerAction={
              <MustHaveToggle
                fieldKey="diet"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            }
          />

          <ChoiceGroup
            label="Smoking"
            value={smoking}
            options={SMOKING_OPTIONS}
            onChange={setSmoking}
            headerAction={
              <MustHaveToggle
                fieldKey="smoking"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            }
          />

          <ChoiceGroup
            label="Drinking"
            value={drinking}
            options={DRINKING_OPTIONS}
            onChange={setDrinking}
            headerAction={
              <MustHaveToggle
                fieldKey="drinking"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            }
          />

          <ChoiceGroup
            label="Guests at home"
            value={guests}
            options={GUESTS_OPTIONS}
            onChange={setGuests}
            headerAction={
              <MustHaveToggle
                fieldKey="guests"
                dealBreakers={dealBreakers}
                onToggle={toggleDealBreaker}
              />
            }
          />

          <div className="sm:col-span-2">
            <ChoiceGroup
              label="Flatmate gender preference"
              value={genderPreference}
              options={GENDER_PREFERENCE_OPTIONS}
              onChange={setGenderPreference}
            />
          </div>
        </section>

        {dealBreakers.length > 3 ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              You have {dealBreakers.length} must-haves selected ({ELIGIBLE_DEAL_BREAKERS.filter((d) => dealBreakers.includes(d.key)).map((d) => d.question).join(', ')}). Too many strict filters can narrow your matches.
            </span>
          </div>
        ) : null}

        <div className="border-t border-border pt-5">
          <Button type="submit" disabled={saving} className="min-h-[44px] rounded-lg">
            {saving ? (
              <>
                <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                Saving preferences...
              </>
            ) : (
              <>
                Save my preferences <Check aria-hidden="true" />
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
