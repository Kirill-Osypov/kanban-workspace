import styles from './page.module.scss';

export default function Home() {
  return (
    <div className={styles.home}>
      <main className={styles.home__content}>
        <h1 className={styles.home__title}>Kanban Workspace</h1>
        <p className={styles.home__subtitle}>
          Anonymous boards and cards. Drag-and-drop columns powered by dnd-kit, state with Redux
          Toolkit, styles with Sass (BEM).
        </p>
        <span className={styles.home__meta}>apps/frontend · Next.js</span>
      </main>
    </div>
  );
}
