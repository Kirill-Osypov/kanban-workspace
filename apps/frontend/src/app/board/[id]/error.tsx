'use client';

import Link from 'next/link';
import styles from './states.module.scss';

interface BoardErrorProps {
  reset: () => void;
}

function BoardError({ reset }: BoardErrorProps) {
  return (
    <main className={styles.state} data-testid="board-error">
      <h1 className={styles.state__title}>Something broke</h1>
      <p className={styles.state__text}>
        The board could not be rendered. Retrying usually helps; if it does not, the API may be
        unreachable.
      </p>
      <div className={styles.state__actions}>
        <button className={styles.state__button} type="button" onClick={reset}>
          Try again
        </button>
        <Link className={styles.state__link} href="/">
          Back to boards
        </Link>
      </div>
    </main>
  );
}

export default BoardError;
