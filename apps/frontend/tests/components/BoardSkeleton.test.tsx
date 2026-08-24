import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BoardSkeleton } from '@/components/board/BoardSkeleton';

describe('BoardSkeleton', () => {
  it('announces that the board is loading', () => {
    render(<BoardSkeleton />);

    const skeleton = screen.getByTestId('board-skeleton');
    expect(skeleton).toHaveAttribute('aria-busy');
    expect(screen.getByText('Loading board…')).toBeInTheDocument();
  });
});
