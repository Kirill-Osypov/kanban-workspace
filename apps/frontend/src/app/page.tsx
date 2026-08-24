import { CreateBoardButton } from '@/components/home/CreateBoardButton';
import { LoadBoardForm } from '@/components/home/LoadBoardForm';
import { RecentBoards } from '@/components/home/RecentBoards';
import styles from './page.module.scss';

export default function HomePage() {
  return (
    <main className={styles.home}>
      <div className={styles.home__content}>
        <header className={styles.home__header}>
          <h1 className={styles.home__title}>Kanban Workspace</h1>
          <p className={styles.home__subtitle}>
            Open a board by its ID, pick one of the recent boards, or start a new one. No sign-up
            needed.
          </p>
        </header>

        <div className={styles.home__actions}>
          <LoadBoardForm />
          <CreateBoardButton />
        </div>

        <RecentBoards />
      </div>
    </main>
  );
}
