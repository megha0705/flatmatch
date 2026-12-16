import React from 'react';
import { ArrowRight, Home, Search } from 'lucide-react';
import { PageHeading, Surface } from '../components/common/SharedUI';
import { Button } from '../components/ui/button';

export default function OnboardingPage({ profile, onNavigate, onSelectRoleIntent }) {
  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow="Welcome to roomie"
        title="How will you use roomie?"
        description="Pick whether you're looking for a room or hosting a room. Your workspace will stay tailored to your choice."
      />

      {!profile ? (
        <Surface className="flex flex-wrap items-center justify-between gap-4 border-primary/30 bg-primary/5 p-5">
          <div>
            <p className="font-semibold text-foreground">Step 1: Complete your profile</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add your name, age, gender, city, and occupation before matching or posting rooms.
            </p>
          </div>
          <Button onClick={() => onNavigate('profile')} className="min-h-[44px] rounded-lg">
            Complete profile <ArrowRight aria-hidden="true" />
          </Button>
        </Surface>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Surface className="flex flex-col justify-between space-y-5 p-6">
          <div>
            <div className="mb-4 grid size-11 place-items-center rounded-lg bg-primary/10 text-primary">
              <Search aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              I&apos;m looking for a room (Seeker)
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Browse available rooms, compare commute distances, and see ranked flatmate matches based on your habits and budget.
            </p>
          </div>
          <Button
            onClick={() => onSelectRoleIntent('seeker')}
            className="min-h-[44px] w-fit rounded-lg"
          >
            Continue as Seeker <ArrowRight aria-hidden="true" />
          </Button>
        </Surface>

        <Surface className="flex flex-col justify-between space-y-5 p-6">
          <div>
            <div className="mb-4 grid size-11 place-items-center rounded-lg bg-secondary text-secondary-foreground">
              <Home aria-hidden="true" />
            </div>
            <h2 className="font-display text-xl font-semibold text-foreground">
              I have a room to share (Host)
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Create room listings with photos and map pins, manage availability, and set your house preferences.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => onSelectRoleIntent('host')}
            className="min-h-[44px] w-fit rounded-lg"
          >
            Continue as Host <ArrowRight aria-hidden="true" />
          </Button>
        </Surface>
      </div>
    </div>
  );
}
