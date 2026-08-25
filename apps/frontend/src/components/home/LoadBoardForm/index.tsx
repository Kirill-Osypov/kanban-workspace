'use client';

import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { loadBoardSchema, type LoadBoardValues } from '@/lib/validation';
import { useZodForm } from '@/lib/useZodForm';
import styles from './styles.module.scss';

function LoadBoardForm() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useZodForm(loadBoardSchema, {
    defaultValues: { boardId: '' },
  });

  const onSubmit = ({ boardId }: LoadBoardValues) => {
    router.push(`/board/${boardId}`);
  };

  return (
    <form
      className={styles['load-board']}
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      data-testid="load-board-form"
    >
      <div className={styles['load-board__field']}>
        <TextField
          id="board-id"
          label="Board ID"
          placeholder="Enter a board ID here..."
          autoComplete="off"
          spellCheck={false}
          error={errors.boardId?.message}
          data-testid="board-id-input"
          {...register('boardId')}
        />
      </div>
      <Button type="submit" variant="primary" data-testid="load-board-button">
        Load
      </Button>
    </form>
  );
}

export default LoadBoardForm;
