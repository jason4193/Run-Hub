import type { ReactNode } from "react";
import { currentWeek, goalState } from "../../lib/home";
import type { Loaded } from "../../lib/useLoaded";
import { sydneyToday } from "../../lib/today";
import type { ActivitiesSnapshot, PaceCurveSnapshot } from "../../types/snapshot";
import type { PlanFile, SessionsFile, WeeksFile } from "../../types/training";
import CardSwitcher from "../home/CardSwitcher";
import GoalCard from "../home/GoalCard";
import LatestRun from "../home/LatestRun";
import LifetimeCard from "../home/LifetimeCard";
import NextQuality from "../home/NextQuality";
import SmallPrint from "../home/SmallPrint";

export interface HomeViewProps {
  activities: Loaded<ActivitiesSnapshot>;
  paceCurve: Loaded<PaceCurveSnapshot>;
  plan: Loaded<PlanFile>;
  weeks: Loaded<WeeksFile>;
  sessions: Loaded<SessionsFile>;
  reducedMotion: boolean;
}

const failed = (...files: Loaded<unknown>[]): boolean => files.some((f) => f.error !== null);
const Placeholder = ({ shape }: { shape: "card" | "row" }) => (
  <div className={`skeleton__block skeleton__block--${shape}`} role="status" aria-label="Loading" />
);
const LoadError = ({ what }: { what: string }) => (
  <p className="home-error">{what} could not be loaded. Try reloading the page.</p>
);

/** Home (docs/DESIGN.md §6.1). Each part appears once its own files arrive. */
export default function HomeView({ activities, paceCurve, plan, weeks, sessions, reducedMotion }: HomeViewProps) {
  const now = new Date();
  const today = sydneyToday(now);

  const lifetime: ReactNode = activities.data && paceCurve.data
    ? <LifetimeCard snapshot={activities.data} paceCurve={paceCurve.data} />
    : failed(activities, paceCurve) ? <LoadError what="The lifetime totals" /> : <Placeholder shape="card" />;

  let cards: ReactNode;
  if (plan.data && weeks.data) {
    const state = goalState(plan.data.goals.osaka.date, today);
    cards = state
      ? (
        <CardSwitcher
          labels={["Goal card", "Lifetime card"]}
          reducedMotion={reducedMotion}
          cards={[
            <GoalCard key="goal" plan={plan.data} state={state} week={currentWeek(weeks.data.weeks, today)} today={today} />,
            lifetime,
          ]}
        />
      )
      : lifetime;
  } else if (failed(plan, weeks)) {
    cards = lifetime;
  } else {
    cards = <Placeholder shape="card" />;
  }

  const latest = activities.data?.activities[0] ?? null;
  return (
    <section className="view home" aria-label="Home">
      {cards}
      {latest && sessions.data && plan.data ? (
        <LatestRun
          run={latest}
          session={sessions.data.sessions.find((s) => s.id === latest.id) ?? null}
          plan={plan.data}
          today={today}
        />
      ) : failed(activities, sessions, plan) ? <LoadError what="The latest run" /> : <Placeholder shape="row" />}
      {plan.data && weeks.data ? (
        <NextQuality plan={plan.data} weeks={weeks.data.weeks} today={today} />
      ) : failed(plan, weeks) ? <LoadError what="The Plan" /> : <Placeholder shape="row" />}
      {activities.data && <SmallPrint snapshot={activities.data} now={now} today={today} />}
    </section>
  );
}
