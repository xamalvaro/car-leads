import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DealerDesk } from "@/dealers/DealerDesk";
import { listDealers, type Dealer } from "@/dealers/dealers";
import { isLanguage, type Language } from "@/language/language";
import { leadCounts, type LeadCounts } from "@/leads/leadCounts";
import { BarGraph, BarGraphChoices } from "@/office/BarGraph";
import { Office } from "@/office/Office";
import graphs from "@/office/graphs.module.css";
import office from "@/office/office.module.css";
import { signInAddress } from "@/signIn/sendSignInLink";
import { requireRole } from "@/signIn/session";
import { fill, wordsFor } from "@/words/words";

type Props = PageProps<"/[language]/admin">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  return { title: wordsFor(language).admin.title, description: null };
}

/** How many of these dealers serve each ZIP code, the most first. */
function perZipCode(dealers: Dealer[]) {
  const counts = new Map<string, number>();
  for (const zipCode of dealers.flatMap(({ zipCodes }) => zipCodes)) {
    counts.set(zipCode, (counts.get(zipCode) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

const HOUR = 60 * 60 * 1000;

/** How long ago this was, in one unit, such as "3 hours". */
function timeSince(moment: Date, language: Language, now = Date.now()) {
  const hours = (now - moment.getTime()) / HOUR;
  const [amount, unit] =
    hours < 1 ? [hours * 60, "minute"] : hours < 48 ? [hours, "hour"] : [hours / 24, "day"];
  return new Intl.NumberFormat(`${language}-US`, {
    style: "unit", unit, unitDisplay: "long", maximumFractionDigits: 0, roundingMode: "floor",
  }).format(Math.max(amount, 1));
}

export default async function AdminPage({ params, searchParams }: Props) {
  const { language } = await params;
  if (!isLanguage(language)) notFound();
  const { admin, signIn, languageNames } = wordsFor(language);
  const { session, user } = await requireRole("admin", language);
  const listed = await listDealers(session);
  const counts = await leadCounts(session, listed.map(({ id }) => id));
  const longestWait = ({ oldestNew, maybeOlder }: LeadCounts) =>
    oldestNew &&
    fill(maybeOlder ? admin.longestWaitAtLeast : admin.longestWait, {
      time: timeSince(oldestNew, language),
    });
  const dealers = listed.map((dealer, index) => {
    const { thisWeek, stillNew } = counts[index];
    return { ...dealer, leads: { thisWeek, stillNew, longestWait: longestWait(counts[index]) } };
  });
  const total = (kind: "thisWeek" | "stillNew") =>
    counts.reduce((sum, count) => sum + count[kind], 0);
  const active = dealers.filter(({ paused }) => !paused);
  const paused = dealers.filter(({ paused }) => paused);
  const zipCodes = perZipCode(active);
  const served = new Set(zipCodes.map(({ label }) => label));
  const onlyPaused = perZipCode(paused)
    .map(({ label }) => label)
    .filter((zipCode) => !served.has(zipCode))
    .sort();

  const { show } = await searchParams;
  const shown = show === "active" ? active : show === "paused" ? paused : dealers;
  // On a phone the dealers are below the graphs, so a tap also moves the page to them.
  const link = (query = "") => `/${language}/admin${query}#dealers`;

  return (
    <Office
      language={language}
      words={signIn}
      email={user.email}
      graphs={
        <>
          <BarGraphChoices
            title={admin.title}
            total={{
              href: link(),
              label: admin.all,
              count: dealers.length,
              current: shown === dealers,
            }}
            bars={[
              {
                href: link("?show=active"),
                label: admin.active,
                count: active.length,
                current: shown === active,
              },
              {
                href: link("?show=paused"),
                label: admin.paused,
                count: paused.length,
                current: shown === paused,
              },
            ]}
          />
          {zipCodes.length > 0 && (
            <BarGraph
              title={admin.perZipCode}
              bars={zipCodes}
              showAll={fill(admin.showAll, { count: String(zipCodes.length) })}
              showFewer={admin.showFewer}
            />
          )}
          {onlyPaused.length > 0 && (
            <section className={graphs.graph}>
              <h2 className={graphs.title}>{admin.onlyPaused}</h2>
              <p className={graphs.codes}>{onlyPaused.join(", ")}</p>
            </section>
          )}
        </>
      }
    >
      <div id="dealers" className={office.heading}>
        <h1 className={office.title}>{admin.title}</h1>
        <dl className={office.facts}>
          <div>
            <dt>{admin.leadsThisWeek}</dt>
            <dd>{total("thisWeek")}</dd>
          </div>
          <div>
            <dt>{admin.stillNewTotal}</dt>
            <dd>{total("stillNew")}</dd>
          </div>
        </dl>
      </div>
      {shown !== dealers && (
        <p>
          {fill(admin.showingOnly, { status: shown === active ? admin.active : admin.paused })}
        </p>
      )}
      <DealerDesk
        dealers={shown}
        show={shown === active ? "active" : shown === paused ? "paused" : "all"}
        signInAddress={signInAddress(language)}
        words={admin}
        language={language}
        languageNames={languageNames}
      />
    </Office>
  );
}
