'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { TextArea, TextField } from '@/components/ui/TextField';
import { useZodForm } from '@/lib/useZodForm';
import { cardSchema, type CardValues } from '@/lib/validation';
import { getApiErrorMessage } from '@/store/api/baseApi';
import { useCreateCardMutation, useUpdateCardMutation } from '@/store/api/cardsApi';
import type { Card, CardStatus } from '@/types/board';
import styles from './CardDialog.module.scss';

export type CardDialogTarget =
  { mode: 'create'; status: CardStatus } | { mode: 'edit'; card: Card };

export interface CardDialogProps {
  boardId: string;
  target: CardDialogTarget | null;
  onClose: () => void;
}

const EMPTY_VALUES: CardValues = { title: '', description: '' };

export function CardDialog({ boardId, target, onClose }: CardDialogProps) {
  const [createCard, createState] = useCreateCardMutation();
  const [updateCard, updateState] = useUpdateCardMutation();

  const isEdit = target?.mode === 'edit';
  const pending = createState.isLoading || updateState.isLoading;
  const apiError = getApiErrorMessage(isEdit ? updateState.error : createState.error);

  const form = useZodForm(cardSchema, { defaultValues: EMPTY_VALUES });

  // Reloads the form whenever a different card (or column) is targeted.
  useEffect(() => {
    if (!target) {
      return;
    }

    form.reset(
      target.mode === 'edit'
        ? { title: target.card.title, description: target.card.description }
        : EMPTY_VALUES,
    );
    createState.reset();
    updateState.reset();
    // The mutation `reset` helpers are stable, and `form` is a stable object.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const onSubmit = async (values: CardValues) => {
    if (!target) {
      return;
    }

    try {
      if (target.mode === 'edit') {
        await updateCard({
          id: target.card._id,
          boardId,
          title: values.title,
          description: values.description,
        }).unwrap();
      } else {
        await createCard({
          boardId,
          status: target.status,
          title: values.title,
          description: values.description,
        }).unwrap();
      }
      onClose();
    } catch {
      // Surfaced through `apiError`.
    }
  };

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={isEdit ? 'Edit card' : 'New card'}
      testId="card-dialog"
      footer={
        <>
          <Button onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="card-form"
            variant="primary"
            disabled={pending}
            data-testid="card-submit"
          >
            {pending ? 'Saving…' : isEdit ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      <form
        id="card-form"
        className={styles['card-form']}
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
      >
        <TextField
          id="card-title"
          label="Title"
          placeholder="What needs doing?"
          autoComplete="off"
          error={form.formState.errors.title?.message}
          data-testid="card-title-input"
          {...form.register('title')}
        />
        <TextArea
          id="card-description"
          label="Description"
          placeholder="Optional details…"
          error={form.formState.errors.description?.message}
          data-testid="card-description-input"
          {...form.register('description')}
        />
      </form>
      <ErrorMessage message={apiError} />
    </Dialog>
  );
}
