import type { Language } from "@/language/language";
import graphs from "@/office/graphs.module.css";
import type { Words } from "@/words/words";
import type { leadsPerWeek } from "./leadsPerWeek";

type Props = {
  weeks: ReturnType<typeof leadsPerWeek>;
  language: Language;
  words: Words["dealerHome"];
};

/** A column for each week, this week last. */
export function WeekGraph({ weeks, language, words }: Props) {
  const most = Math.max(...weeks.map(({ count }) => count));
  const day = new Intl.DateTimeFormat(`${language}-US`, {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
  const inWords = weeks.map(({ monday, count }) => `${words.weekOf} ${day.format(monday)}: ${count}`);

  return (
    <section className={graphs.weeks}>
      <h2 className={graphs.title}>{words.perWeek}</h2>
      <div className={graphs.columns} role="img" aria-label={inWords.join(", ")}>
        {weeks.map(({ count }, index) => (
          <div key={inWords[index]} className={graphs.column} title={inWords[index]}>
            <span>{count}</span>
            <div className={graphs.columnFill} style={{ flexGrow: most && count / most }} />
          </div>
        ))}
      </div>
      <p className={graphs.ends} aria-hidden="true">
        <span>{day.format(weeks[0].monday)}</span>
        <span>{words.thisWeek}</span>
      </p>
    </section>
  );
}
