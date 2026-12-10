"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import {
  Car,
  ChevronRight,
  MapPin,
  Plus,
  Ticket,
  TriangleAlert,
  Users,
  CalendarDays,
  Clock,
  PoundSterling,
  Timer,
  CircleCheck,
  Circle,
  Info,
} from "lucide-react";

import type { Council } from "@/types/graphql";

import { NumberPlate } from "../components/ui/NumberPlate";
import { Card } from "../components/ui/Card";
import { useLocationStore } from "@/store/locationStore";
import { useHouseholdStore } from "@/store/householdStore";
import { useActivePasses } from "@/hooks/queries/useActivePasses";
import { useHousehold } from "@/hooks/queries/useHousehold";
import { useCouncil } from "@/hooks/queries/useCouncil";
import { usePasses } from "@/hooks/queries/usePasses";
import { useLocations } from "@/hooks/queries/useLocations";
import { useVehicles } from "@/hooks/queries/useVehicles";
import { LocationMapCard } from "../components/map/LocationMapCard";

// Point this straight at the issue flow if it has its own route
const ISSUE_PASS_HREF = "/dashboard/permits";
const ENDING_SOON_MS = 15 * 60 * 1000;

type Step = { label: string; description: string; href: string; done: boolean };

const manageLinks = [
  {
    label: "Permits",
    description: "Upcoming and past passes",
    icon: Ticket,
    href: "/dashboard/permits",
    chip: "bg-accent/15 text-accent",
  },
  {
    label: "Vehicles",
    description: "Saved registrations",
    icon: Car,
    href: "/dashboard/vehicles",
    chip: "bg-plate-yellow/15 text-plate-yellow",
  },
  {
    label: "Household",
    description: "Members and access",
    icon: Users,
    href: "/dashboard/household",
    chip: "bg-household/15 text-household",
  },
];

const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

const buttonPrimary =
  "inline-flex h-11 items-center justify-center gap-2 rounded-control bg-accent-solid px-5 text-sm font-semibold text-white transition-colors hover:bg-accent-solid-hover";

/** Ticks on an interval so countdowns stay accurate between refetches. */
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function formatRemaining(ms: number) {
  const totalMinutes = Math.max(0, Math.ceil(ms / 60_000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m left`;
  if (minutes === 0) return `${hours}h left`;
  return `${hours}h ${minutes}m left`;
}

const poundFormatter = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

const formatHour = (h: number) =>
  h === 0 ? "12am" : h < 12 ? `${h}am` : h === 12 ? "12pm" : `${h - 12}pm`;

function GettingStartedCard({ steps }: { steps: Step[] }) {
  const doneCount = steps.filter((s) => s.done).length;
  const nextIndex = steps.findIndex((s) => !s.done);

  return (
    <Card aria-labelledby="getting-started-heading" className="mb-4 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <h2
          id="getting-started-heading"
          className="whitespace-nowrap text-sm font-semibold text-content-primary"
        >
          Get started{" "}
          <span className="font-normal tabular-nums text-content-secondary">
            · {doneCount} of {steps.length}
          </span>
        </h2>

        <ol className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-1">
          {steps.map((step, i) => {
            const isNext = i === nextIndex;
            const icon = step.done ? (
              <CircleCheck
                className="size-4 shrink-0 text-success"
                aria-hidden
              />
            ) : (
              <Circle
                className="size-4 shrink-0 text-content-muted"
                aria-hidden
              />
            );

            return (
              <li
                key={step.label}
                className={isNext ? undefined : "hidden sm:block"}
              >
                {isNext ? (
                  <Link
                    href={step.href}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-0 py-1 text-sm font-medium text-accent transition-colors hover:underline sm:bg-accent/15 sm:px-3 sm:hover:bg-accent/25 sm:hover:no-underline"
                  >
                    {icon}
                    {step.label}
                    <ChevronRight className="size-4" aria-hidden />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm">
                    {icon}
                    <span
                      className={
                        step.done
                          ? "text-content-muted line-through"
                          : "text-content-secondary"
                      }
                    >
                      {step.label}
                    </span>
                    <span className="sr-only">
                      {step.done ? "(done)" : "(not done)"}
                    </span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </Card>
  );
}

type RulesCardProps = {
  council?: Council | null;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
};

function RulesCardShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card aria-labelledby="rules-heading" className="flex flex-col p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2
          id="rules-heading"
          className="text-base font-semibold text-content-primary"
        >
          {title}
        </h2>
        <p className="text-xs text-content-muted">Example rules</p>
      </div>
      {children}
    </Card>
  );
}

function RulesCard({
  council,
  loading = false,
  error = false,
  onRetry,
}: RulesCardProps) {
  if (loading) {
    return (
      <RulesCardShell title="Parking rules">
        <div
          aria-busy="true"
          className="grid flex-1 grid-cols-1 content-between gap-x-6 gap-y-4 sm:grid-cols-2"
        >
          <span className="sr-only">Loading parking rules</span>
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} aria-hidden>
              <div className="h-4 w-28 animate-pulse rounded bg-surface-elevated" />
              <div className="ml-6 mt-0.5 h-5 w-36 animate-pulse rounded bg-surface-elevated" />
            </div>
          ))}
        </div>
      </RulesCardShell>
    );
  }

  if (error) {
    return (
      <RulesCardShell title="Parking rules">
        <div
          role="status"
          className="flex min-h-40 flex-1 flex-col items-center justify-center gap-2 text-center"
        >
          <TriangleAlert className="size-6 text-content-muted" aria-hidden />
          <p className="text-sm text-content-secondary">
            We couldn&apos;t load the rules for this address.
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="text-sm font-medium text-accent hover:text-accent-hover"
            >
              Try again
            </button>
          )}
        </div>
      </RulesCardShell>
    );
  }

  if (!council) {
    return (
      <RulesCardShell title="Parking rules">
        <div className="flex min-h-40 flex-1 flex-col items-center justify-center gap-2 text-center">
          <Info className="size-6 text-content-muted" aria-hidden />
          <p className="text-sm text-content-secondary">
            Rules aren&apos;t available for this address yet.
          </p>
        </div>
      </RulesCardShell>
    );
  }

  const controlledHours =
    council.operatingHoursStart == null || council.operatingHoursEnd == null
      ? "24 hours a day"
      : `${formatHour(council.operatingHoursStart)} to ${formatHour(council.operatingHoursEnd)}`;

  const rules = [
    { icon: Clock, label: "Controlled hours", value: controlledHours },
    {
      icon: PoundSterling,
      label: "Price",
      value: `${poundFormatter.format(council.pricePerHour / 100)} per hour`,
    },
    {
      icon: Timer,
      label: "Longest pass",
      value: `${council.maxHoursPerPass} hours`,
    },
    {
      icon: CalendarDays,
      label: "Monthly allowance",
      value: `${council.monthlyQuotaHours} hours, ${
        council.hoursRollOver ? "unused hours roll over" : "no roll over"
      }`,
    },
    {
      icon: Ticket,
      label: "Pass lengths",
      value: council.availableDurations
        .map((d) => (d === 24 ? "all day" : `${d}h`))
        .join(", "),
    },
    {
      icon: Car,
      label: "Vehicle registration",
      value: council.requiresVehicleReg ? "Required" : "Not required",
    },
  ];

  return (
    <RulesCardShell title={`Parking rules for ${council.name}`}>
      <dl className="grid flex-1 grid-cols-1 content-between gap-x-6 gap-y-4 sm:grid-cols-2">
        {rules.map(({ icon: Icon, label, value }) => (
          <div key={label}>
            <dt className="flex items-center gap-2 text-xs text-content-muted">
              <Icon className="size-4 text-content-secondary" aria-hidden />
              {label}
            </dt>
            <dd className="mt-0.5 pl-6 text-sm font-medium text-content-primary">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </RulesCardShell>
  );
}

export default function DashboardPage() {
  const { activeLocation } = useLocationStore();
  const { household: storedHousehold } = useHouseholdStore();

  const locationId = activeLocation?.id ?? "";
  const householdId = storedHousehold?.id ?? "";

  const { isPending: locationsPending } = useLocations(householdId);

  const {
    data: councilData,
    isPending: councilPending,
    isError: councilError,
    refetch: refetchCouncil,
  } = useCouncil(activeLocation?.councilId ?? "");
  const { data: householdData, isLoading: householdLoading } =
    useHousehold(householdId);
  const { data: activePassesData, isLoading: activeLoading } = useActivePasses(
    locationId,
    householdId,
  );
  const { data: passesData, isLoading: passesLoading } = usePasses(
    locationId,
    householdId,
  );

  const { data: vehiclesData, isLoading: vehiclesLoading } =
    useVehicles(householdId);

  const household = householdData?.household;

  const passesThisMonth = useMemo(() => {
    const now = new Date();
    return (passesData?.passes ?? []).filter((pass) => {
      const start = new Date(pass.startTime);
      return (
        start.getMonth() === now.getMonth() &&
        start.getFullYear() === now.getFullYear()
      );
    }).length;
  }, [passesData]);

  if (locationsPending) return <DashboardSkeleton />;
  if (!activeLocation) return <NoLocationState />;

  const hasPasses = (passesData?.passes ?? []).length > 0;
  const steps: Step[] = [
    {
      label: "Add your address",
      description: "Your council's rules now apply",
      href: "/dashboard",
      done: true,
    },
    {
      label: "Buy visitor hours",
      description: `Up to ${household?.monthlyQuota ?? 0} hours a month`,
      href: "/dashboard/topup",
      done:
        (household?.hoursBalance ?? 0) + (household?.quotaUsedThisMonth ?? 0) >
        0,
    },
    {
      label: "Add a vehicle",
      description: "Save the car your visitors use",
      href: "/dashboard/vehicles",
      done: (vehiclesData?.vehicles ?? []).length > 0,
    },
    {
      label: "Issue your first pass",
      description: "It takes a couple of taps",
      href: ISSUE_PASS_HREF,
      done: hasPasses,
    },
  ];
  const showGettingStarted =
    !passesLoading && !vehiclesLoading && !householdLoading && !hasPasses;

  const subtitle = [councilData?.council?.name, activeLocation.postcode]
    .filter(Boolean)
    .join(", ");

  return (
    <motion.div
      key={activeLocation.id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="mx-auto max-w-6xl"
    >
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight text-content-primary">
            {activeLocation.nickname ?? activeLocation.addressLine1}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-content-secondary">{subtitle}</p>
          )}
        </div>
        <Link
          href={ISSUE_PASS_HREF}
          className={`${buttonPrimary} w-full sm:w-auto`}
        >
          <Plus className="size-4" aria-hidden />
          Issue a pass
        </Link>
      </header>
      {showGettingStarted && <GettingStartedCard steps={steps} />}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <HoursCard
          className="lg:col-span-2"
          loading={householdLoading}
          balance={household?.hoursBalance ?? 0}
          quota={household?.monthlyQuota ?? 0}
          used={household?.quotaUsedThisMonth ?? 0}
          passesThisMonth={passesThisMonth}
          passesLoading={passesLoading}
        />
        <ActivePassesCard
          className="lg:col-span-3"
          loading={activeLoading}
          passes={activePassesData?.activePasses ?? []}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <RulesCard
          council={councilData?.council}
          loading={councilPending && !!activeLocation.councilId}
          error={councilError}
          onRetry={() => refetchCouncil()}
        />

        <LocationMapCard
          postcode={activeLocation.postcode}
          addressLine1={activeLocation.addressLine1}
        />
      </div>

      <nav aria-labelledby="manage-heading" className="mt-4">
        <h2
          id="manage-heading"
          className="mb-3 text-sm font-semibold text-content-secondary"
        >
          Manage
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {manageLinks.map(({ label, description, icon: Icon, href, chip }) => (
            <li key={label}>
              <Link
                href={href}
                className="group flex items-center gap-3 rounded-card border border-border-default bg-surface-secondary p-4 transition-colors hover:border-border-strong hover:bg-surface-hover"
              >
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-control ${chip}`}
                >
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-content-primary">
                    {label}
                  </span>
                  <span className="block truncate text-sm text-content-muted">
                    {description}
                  </span>
                </span>
                <ChevronRight
                  className="size-4 text-content-muted"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </motion.div>
  );
}

type HoursCardProps = {
  className?: string;
  loading: boolean;
  balance: number;
  quota: number;
  used: number;
  passesThisMonth: number;
  passesLoading: boolean;
};

function HoursCard({
  className = "",
  loading,
  balance,
  quota,
  used,
  passesThisMonth,
  passesLoading,
}: HoursCardProps) {
  const now = new Date();
  const resetLabel = shortDateFormatter.format(
    new Date(now.getFullYear(), now.getMonth() + 1, 1),
  );

  const buyable = Math.max(quota - used - balance, 0);
  const usedPct = quota > 0 ? Math.min((used / quota) * 100, 100) : 0;
  const availablePct =
    quota > 0 ? Math.min((balance / quota) * 100, 100 - usedPct) : 0;
  const isEmpty = balance <= 0;
  const isLow = !isEmpty && balance <= 2;

  // White fill reads cleanly on sign blue; amber takes over when hours are short
  const barColour = isLow || isEmpty ? "bg-warning" : "bg-white";

  const legend = [
    { label: "Used", value: used, dot: "bg-household" },
    { label: "Available", value: balance, dot: barColour },
    {
      label: "Left to buy",
      value: buyable,
      dot: "border bg-black/25 ring-1 ring-white/40",
    },
  ];

  return (
    <section
      aria-labelledby="hours-heading"
      className={`@container flex flex-col rounded-card bg-sign-blue p-5 text-white shadow-card ${className}`}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="hours-heading" className="text-sm font-medium text-white/80">
          Hours available
        </h2>
        <p className="text-xs text-white/80">
          {quota} hr cap · resets {resetLabel}
        </p>
      </div>

      {loading ? (
        <div className="mt-3 space-y-4 pb-6" aria-busy="true">
          <div className="h-12 w-32 animate-pulse rounded-control bg-white/15" />
          <div className="h-2 animate-pulse rounded-full bg-white/15" />
        </div>
      ) : (
        <>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="text-6xl font-bold tracking-tight tabular-nums">
              {balance}
            </span>
            <span className="text-lg font-medium text-white/80">hrs</span>
          </p>

          {isLow && (
            <p className="mt-3 inline-flex w-fit items-center gap-2 rounded-full bg-black/25 px-3 py-1 text-sm font-medium">
              <TriangleAlert className="size-4 text-warning" aria-hidden />
              Running low
            </p>
          )}

          <div className="mt-5 pb-6">
            <div
              role="progressbar"
              aria-label="Monthly allowance"
              aria-valuemin={0}
              aria-valuemax={quota}
              aria-valuenow={used + balance}
              aria-valuetext={`${used} used, ${balance} available, ${buyable} left to buy`}
              className="flex h-2 overflow-hidden rounded-full bg-black/25"
            >
              <div
                className="h-full bg-household transition-[width] duration-500"
                style={{ width: `${usedPct}%` }}
              />
              <div
                className={`h-full transition-[width] duration-500 ${barColour}`}
                style={{ width: `${availablePct}%` }}
              />
            </div>

            <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs @sm:gap-x-8">
              {legend.map(({ label, value, dot }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <dt className="flex items-center gap-1.5 text-white/80">
                    <span
                      aria-hidden
                      className={`size-2 shrink-0 rounded-full ${dot}`}
                    />
                    {label}
                  </dt>
                  <dd className="text-sm font-semibold tabular-nums">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </>
      )}

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-3 border-t border-white/15 pt-4">
        <p className="whitespace-nowrap text-sm text-white/80">
          {passesLoading ? (
            <span className="inline-block h-4 w-28 animate-pulse rounded bg-white/15 align-middle" />
          ) : (
            <>
              <span className="font-semibold tabular-nums text-white">
                {passesThisMonth}
              </span>{" "}
              {passesThisMonth === 1 ? "pass" : "passes"}
              <span className="hidden @sm:inline"> used</span> this month
            </>
          )}
        </p>
        <Link
          href="/dashboard/topup"
          aria-label="Top up hours"
          className="ml-auto inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-control bg-white px-3 text-sm font-semibold text-sign-blue transition-colors hover:bg-white/90 @xs:px-4"
        >
          <span>
            Top up<span className="hidden @xs:inline"> hours</span>
          </span>
        </Link>
      </div>
    </section>
  );
}

type ActivePass = {
  id: string;
  registration: string;
  startTime: string | number | Date;
  endTime: string | number | Date;
};

type ActivePassesCardProps = {
  className?: string;
  loading: boolean;
  passes: ActivePass[];
};

function ActivePassesCard({
  className = "",
  loading,
  passes,
}: ActivePassesCardProps) {
  const now = useNow();

  // Hide passes that expired since the last fetch rather than showing "0m left"
  const live = passes.filter((pass) => new Date(pass.endTime).getTime() > now);

  return (
    <Card aria-labelledby="active-heading" className={`p-5 ${className}`}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2
            id="active-heading"
            className="text-base font-semibold text-content-primary"
          >
            Active passes
          </h2>
          {!loading && live.length > 0 && (
            <span className="rounded-full bg-surface-elevated px-2 py-0.5 text-xs font-medium tabular-nums text-content-secondary">
              {live.length}
            </span>
          )}
        </div>
        <Link
          href="/dashboard/permits"
          className="-m-2 rounded-control p-2 text-sm font-medium text-accent transition-colors hover:text-accent-hover"
        >
          View all
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3 pt-2" aria-busy="true">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded-control bg-surface-elevated"
            />
          ))}
        </div>
      ) : live.length === 0 ? (
        <div className="flex flex-col items-center py-10 text-center">
          <span className="grid size-10 place-items-center rounded-full bg-surface-elevated">
            <Car className="size-5 text-content-muted" aria-hidden />
          </span>
          <p className="mt-3 text-sm font-medium text-content-primary">
            No visitors parked right now
          </p>
          <p className="mt-1 max-w-xs text-sm text-content-muted">
            Passes you issue for this address will show here while they&apos;re
            running.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border-subtle">
          {live.map((pass) => {
            const start = new Date(pass.startTime).getTime();
            const end = new Date(pass.endTime).getTime();
            const remaining = end - now;
            const remainingRatio =
              end > start
                ? Math.min(Math.max(remaining / (end - start), 0), 1)
                : 0;
            const endingSoon = remaining <= ENDING_SOON_MS;
            const endLabel = timeFormatter.format(end);

            return (
              <li key={pass.id} className="flex items-center gap-4 py-3">
                <NumberPlate registration={pass.registration} />
                <div className="min-w-0 flex-1">
                  <div
                    aria-hidden
                    className="h-1 overflow-hidden rounded-full bg-surface-elevated"
                  >
                    <div
                      className={`h-full rounded-full ${endingSoon ? "bg-warning" : "bg-success"}`}
                      style={{ width: `${remainingRatio * 100}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-sm text-content-muted">
                    {endingSoon
                      ? `Ending soon, at ${endLabel}`
                      : `Until ${endLabel}`}
                  </p>
                </div>
                <p
                  className={`shrink-0 text-sm font-medium tabular-nums ${
                    endingSoon ? "text-warning" : "text-content-primary"
                  }`}
                >
                  {formatRemaining(remaining)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

function NoLocationState() {
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center py-24 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-surface-elevated">
        <MapPin className="size-6 text-content-secondary" aria-hidden />
      </span>
      <h1 className="mt-4 text-xl font-semibold text-content-primary">
        Choose a location
      </h1>
      <p className="mt-2 text-sm text-content-muted">
        Pick an address from the location switcher to see its active passes and
        hours.
      </p>
    </div>
  );
}

function DashboardSkeleton() {
  const block =
    "animate-pulse rounded-card border border-border-default bg-surface-secondary";

  return (
    <div aria-busy="true" className="mx-auto max-w-6xl">
      <span role="status" className="sr-only">
        Loading dashboard
      </span>

      {/* header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="h-8 w-56 animate-pulse rounded bg-surface-elevated" />
          <div className="mt-2 h-4 w-40 animate-pulse rounded bg-surface-elevated" />
        </div>
        <div className="h-11 w-full animate-pulse rounded-control bg-surface-elevated sm:w-36" />
      </div>

      {/* hours + active passes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className={`${block} h-72 lg:col-span-2`} />
        <div className={`${block} h-72 lg:col-span-3`} />
      </div>

      {/* rules + map */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={`${block} h-56`} />
        <div className={`${block} h-56`} />
      </div>

      {/* manage links */}
      <div className="mt-4">
        <div className="mb-3 h-5 w-16 animate-pulse rounded bg-surface-elevated" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${block} h-18`} />
          ))}
        </div>
      </div>
    </div>
  );
}
