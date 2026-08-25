import { COLUMNS } from '@/lib/columns';
import styles from './styles.module.scss';

function BoardSkeleton() {
  return (
    <div className={styles.skeleton} aria-busy data-testid="board-skeleton">
      <div className={styles.skeleton__header} />
      <div className={styles.skeleton__columns}>
        {COLUMNS.map((column) => (
          <div className={styles.skeleton__column} key={column.status}>
            <div className={styles.skeleton__card} />
            <div className={styles.skeleton__card} />
          </div>
        ))}
      </div>
      <span className={styles.skeleton__label}>Loading board…</span>
    </div>
  );
}

export default BoardSkeleton;
