'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Dialog from '@/components/ui/Dialog';
import ErrorMessage from '@/components/ui/ErrorMessage';
import { TextField } from '@/components/ui/Field';
import { PlusIcon } from '@/components/ui/icons';
import { useZodForm } from '@/lib/useZodForm';
import { boardTitleSchema, type BoardTitleValues } from '@/lib/validation';
import { getApiErrorMessage } from '@/store/api/baseApi';
import { useCreateBoardMutation } from '@/store/api/boardsApi';

function CreateBoardButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [createBoard, { isLoading, error, reset }] = useCreateBoardMutation();

  const form = useZodForm(boardTitleSchema, {
    defaultValues: { title: '' },
  });

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) {
      form.reset({ title: '' });
      reset();
    }
  };

  const onSubmit = async ({ title }: BoardTitleValues) => {
    try {
      const board = await createBoard({ title }).unwrap();
      setOpen(false);
      router.push(`/board/${board._id}`);
    } catch {
      // Surfaced through the `error` field of the mutation.
    }
  };

  return (
    <>
      <Button variant="primary" onClick={() => setOpen(true)} data-testid="create-board-button">
        <PlusIcon />
        New board
      </Button>

      <Dialog
        open={open}
        onOpenChange={handleOpenChange}
        title="Create a board"
        description="Pick a name. You will get a shareable board ID right after."
        testId="create-board-dialog"
        footer={
          <>
            <Button onClick={() => handleOpenChange(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="create-board-form"
              variant="primary"
              disabled={isLoading}
              data-testid="create-board-submit"
            >
              {isLoading ? 'Creating…' : 'Create'}
            </Button>
          </>
        }
      >
        <form id="create-board-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <TextField
            id="new-board-title"
            label="Board name"
            placeholder="Sprint 1"
            autoComplete="off"
            error={form.formState.errors.title?.message}
            data-testid="new-board-title-input"
            {...form.register('title')}
          />
        </form>
        <ErrorMessage message={getApiErrorMessage(error)} />
      </Dialog>
    </>
  );
}

export default CreateBoardButton;
