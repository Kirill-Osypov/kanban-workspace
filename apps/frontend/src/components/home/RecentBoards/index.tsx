'use client';

import Link from 'next/link';
import ErrorMessage from '@/components/ui/ErrorMessage';
import { formatDateTime } from '@/lib/format';
import { getApiErrorMessage } from '@/store/api/baseApi';
import { useListBoardsQuery } from '@/store/api/boardsApi';
import styles from './styles.module.scss';

const RECENT_BOARDS_LIMIT = 10;

function RecentBoards() {
  const { data: boards, isLoading, error } = useListBoardsQuery({ limit: RECENT_BOARDS_LIMIT });

  return (
    <section className={styles['recent-boards']} aria-labelledby="recent-boards-heading">
      <h2 className={styles['recent-boards__heading']} id="recent-boards-heading">
        Recent boards
      </h2>

      <ErrorMessage message={getApiErrorMessage(error)} />

      {isLoading ? (
        <ul className={styles['recent-boards__list']} aria-hidden>
          {Array.from({ length: 3 }, (_, index) => (
            <li className={styles['recent-boards__skeleton']} key={index} />
          ))}
        </ul>
      ) : null}

      {boards && boards.length === 0 ? (
        <p className={styles['recent-boards__empty']} data-testid="recent-boards-empty">
          No boards yet. Create the first one to get started.
        </p>
      ) : null}

      {boards && boards.length > 0 ? (
        <ul className={styles['recent-boards__list']} data-testid="recent-boards-list">
          {boards.map((board) => (
            <li key={board._id}>
              <Link
                className={styles['recent-boards__item']}
                href={`/board/${board._id}`}
                data-testid="recent-board-link"
              >
                <span className={styles['recent-boards__title']}>{board.title}</span>
                <span className={styles['recent-boards__meta']}>
                  <span className={styles['recent-boards__id']}>{board._id}</span>
                  <time dateTime={board.createdAt}>{formatDateTime(board.createdAt)}</time>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export default RecentBoards;
