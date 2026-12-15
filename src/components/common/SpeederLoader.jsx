import { GraduationCap } from "lucide-react";
import styles from "./SpeederLoader.module.css";

export function SpeederLoader({
  label = "Preparing your workspace...",
  sublabel = "Study Planner",
  fullScreen = false,
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`${styles.stage} flex flex-col items-center justify-center px-4 text-center ${
        fullScreen
          ? "min-h-screen w-full bg-[var(--background)] text-[var(--text-primary)]"
          : "min-h-[340px] w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-[var(--card-shadow)] py-12"
      }`}
    >
      <div className={styles.longFazers} aria-hidden="true">
        <span className={`${styles.streak} ${styles.streak1}`} />
        <span className={`${styles.streak} ${styles.streak2}`} />
        <span className={`${styles.streak} ${styles.streak3}`} />
        <span className={`${styles.streak} ${styles.streak4}`} />
      </div>

      <div className={styles.scene} aria-hidden="true">
        <div className={styles.speeder}>
          <span className={styles.fin}>
            <span className={`${styles.exhaust} ${styles.exhaust1}`} />
            <span className={`${styles.exhaust} ${styles.exhaust2}`} />
            <span className={`${styles.exhaust} ${styles.exhaust3}`} />
            <span className={`${styles.exhaust} ${styles.exhaust4}`} />
          </span>
          <div className={styles.base}>
            <span className={styles.hull} />
            <div className={styles.canopy} />
          </div>
        </div>
      </div>

      <div className="relative z-10 mt-3 flex flex-col items-center gap-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent-blue)]">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>{sublabel}</span>
        </div>
        <p className="text-sm font-medium text-[var(--text-secondary)]">
          {label}
        </p>
      </div>
    </div>
  );
}
