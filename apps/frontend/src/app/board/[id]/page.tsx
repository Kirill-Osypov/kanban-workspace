import { notFound } from 'next/navigation';
import BoardView from '@/components/board/BoardView';
import { boardIdSchema } from '@/lib/validation';

async function BoardPage({ params }: PageProps<'/board/[id]'>) {
  const { id } = await params;

  // A malformed ID can never resolve to a board, so skip the request entirely.
  if (!boardIdSchema.safeParse(id).success) {
    notFound();
  }

  return <BoardView boardId={id} />;
}

export default BoardPage;
