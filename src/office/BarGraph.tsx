import Link from "next/link";
import styles from "./graphs.module.css";

type Bar = { label: string; count: number };

const FIRST = 8;

type GraphProps = { title: string; bars: Bar[]; showAll: string; showFewer: string };

/** A bar for each label, longest for the highest count. The first eight, then the rest on a tap. */
export function BarGraph({ title, bars, showAll, showFewer }: GraphProps) {
  const most = Math.max(...bars.map(({ count }) => count));
  const list = (some: Bar[]) => (
    <ul>
      {some.map((bar) => (
        <li key={bar.label} className={styles.bar}>
          <BarContent {...bar} most={most} />
        </li>
      ))}
    </ul>
  );
  return (
    <section className={styles.graph}>
      <h2 className={styles.title}>{title}</h2>
      {list(bars.slice(0, FIRST))}
      {bars.length > FIRST && (
        <details className={styles.rest}>
          <summary>
            <span className={styles.closed}>{showAll}</span>
            <span className={styles.open}>{showFewer}</span>
          </summary>
          {list(bars.slice(FIRST))}
        </details>
      )}
    </section>
  );
}

type Choice = Bar & { href: string; current: boolean };

/** A bar graph that also picks what the list shows. The total picks everything. */
export function BarGraphChoices({
  title,
  total,
  bars,
}: {
  title: string;
  total: Choice;
  bars: Choice[];
}) {
  const most = Math.max(...bars.map(({ count }) => count));
  return (
    <nav className={styles.graph} aria-label={title}>
      <Link href={total.href} aria-current={total.current ? "true" : undefined} className={styles.total}>
        {total.label} <strong>{total.count}</strong>
      </Link>
      {bars.map(({ href, current, ...bar }) => (
        <Link
          key={href}
          href={href}
          aria-current={current ? "true" : undefined}
          className={styles.bar}
        >
          <BarContent {...bar} most={most} />
        </Link>
      ))}
    </nav>
  );
}

function BarContent({ label, count, most }: Bar & { most: number }) {
  return (
    <>
      <span className={styles.name}>
        {label} <strong>{count}</strong>
      </span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.fill} style={{ width: `${most && (count / most) * 100}%` }} />
      </span>
    </>
  );
}
