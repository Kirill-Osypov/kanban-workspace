'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { useZodForm } from '@/lib/useZodForm';
import { boardTitleSchema, type BoardTitleValues } from '@/lib/validation';
import { getApiErrorMessage } from '@/store/api/baseApi';
import { useRenameBoardMutation } from '@/store/api/boardsApi';
import styles from './BoardTitleForm.module.scss';

export interface BoardTitleFormProps {
  boardId: string;
  title: string;
}

export function BoardTitleForm({ boardId, title }: BoardTitleFormProps) {
  const [editing, setEditing] = useState(false);
  const [renameBoard, { isLoading, error, reset: resetMutation }] = useRenameBoardMutation();

  const form = useZodForm(boardTitleSchema, { defaultValues: { title } });

  // Keeps the input in sync when the board is renamed elsewhere or refetched.
  useEffect(() => {
    if (!editing) {
      form.reset({ title });
    }
  }, [editing, form, title]);

  const stopEditing = () => {
    setEditing(false);
    resetMutation();
    form.reset({ title });
  };

  const onSubmit = async (values: BoardTitleValues) => {
    if (values.title === title) {
      stopEditing();
      return;
    }

    try {
      await renameBoard({ id: boardId, title: values.title }).unwrap();
      setEditing(false);
      resetMutation();
    } catch {
      // Surfaced through the `error` field of the mutation.
    }
  };

  if (!editing) {
    return (
      <div className={styles['board-title']}>
        <h1 className={styles['board-title__heading']} data-testid="board-title">
          {title}
        </h1>
        <Button size="sm" onClick={() => setEditing(true)} data-testid="rename-board-button">
          Rename
        </Button>
      </div>
    );
  }

  return (
    <form
      className={styles['board-title']}
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      data-testid="board-title-form"
    >
      <div className={styles['board-title__field']}>
        {/* Focus follows the heading the user just activated. */}
        <input
          className={styles['board-title__input']}
          aria-label="Board name"
          autoFocus
          autoComplete="off"
          disabled={isLoading}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              stopEditing();
            }
          }}
          data-testid="board-title-input"
          {...form.register('title')}
        />
        <ErrorMessage message={form.formState.errors.title?.message ?? getApiErrorMessage(error)} />
      </div>
      <Button type="submit" variant="primary" size="sm" disabled={isLoading}>
        {isLoading ? 'Saving…' : 'Save'}
      </Button>
      <Button size="sm" onClick={stopEditing} disabled={isLoading}>
        Cancel
      </Button>
    </form>
  );
}
