'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { CopyIcon } from '@/components/ui/icons';
import { getApiErrorMessage } from '@/store/api/baseApi';
import { useDeleteBoardMutation } from '@/store/api/boardsApi';
import BoardTitleForm from '../BoardTitleForm';
import styles from './styles.module.scss';

export interface BoardHeaderProps {
  boardId: string;
  title: string;
}

function BoardHeader({ boardId, title }: BoardHeaderProps) {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [deleteBoard, { isLoading, error }] = useDeleteBoardMutation();

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(boardId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access can be denied; the ID stays visible for manual copying.
    }
  };

  const confirmDelete = async () => {
    try {
      await deleteBoard(boardId).unwrap();
      router.push('/');
    } catch {
      // Surfaced through the `error` field of the mutation.
    }
  };

  return (
    <header className={styles['board-header']}>
      <Link className={styles['board-header__back']} href="/">
        ← All boards
      </Link>

      <div className={styles['board-header__main']}>
        <BoardTitleForm boardId={boardId} title={title} />

        <div className={styles['board-header__tools']}>
          <Button
            size="sm"
            onClick={copyId}
            aria-label="Copy board ID"
            data-testid="copy-board-id-button"
          >
            <CopyIcon />
            {copied ? 'Copied' : 'Copy ID'}
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => setConfirmOpen(true)}
            data-testid="delete-board-button"
          >
            Delete board
          </Button>
        </div>
      </div>

      <p className={styles['board-header__id']} data-testid="board-id">
        <span className={styles['board-header__id-label']}>Board ID</span>
        <code>{boardId}</code>
      </p>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this board?"
        description={`"${title}" and all of its cards will be removed. This cannot be undone.`}
        confirmLabel="Delete board"
        pending={isLoading}
        error={getApiErrorMessage(error)}
        onConfirm={confirmDelete}
        testId="delete-board-dialog"
      />
    </header>
  );
}

export default BoardHeader;
