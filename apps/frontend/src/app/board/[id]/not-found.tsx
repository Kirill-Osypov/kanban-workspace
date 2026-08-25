import Link from 'next/link';
import styles from './states.module.scss';

function BoardNotFound() {
  return (
    <main className={styles.state} data-testid="board-not-found">
      <h1 className={styles.state__title}>Board not found</h1>
      <p className={styles.state__text}>
        This board does not exist, or the ID is wrong. Double-check the ID and try again.
      </p>
      <Link className={styles.state__link} href="/">
        Back to boards
      </Link>
    </main>
  );
}

export default BoardNotFound;
