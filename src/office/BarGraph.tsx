import Link from "next/link";
import styles from "./graphs.module.css";

type Bar = { label: string; count: number };

/** A bar for each label, longest for the highest count. */
export function BarGraph({ title, bars }: { title: string; bars: Bar[] }) {
  const most = Math.max(...bars.map(({ count }) => count));
  return (
    <section className={styles.graph}>
      <h2 className={styles.title}>{title}</h2>
      <ul>
        {bars.map((bar) => (
          <li key={bar.label} className={styles.bar}>
            <BarContent {...bar} most={most} />
          </li>
        ))}
      </ul>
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
