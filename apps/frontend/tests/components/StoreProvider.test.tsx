import { screen } from '@testing-library/react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StoreProvider } from '@/components/StoreProvider';
import { useListBoardsQuery } from '@/store/api/boardsApi';
import { mockJson } from '../helpers/api';

function Probe() {
  const { isSuccess, data } = useListBoardsQuery({ limit: 1 });
  return <div>{isSuccess ? `boards:${data?.length ?? 0}` : 'loading'}</div>;
}

describe('StoreProvider', () => {
  it('supplies a store that RTK Query hooks can talk through', async () => {
    mockJson('get', '/boards', []);

    render(
      <StoreProvider>
        <Probe />
      </StoreProvider>,
    );

    expect(await screen.findByText('boards:0')).toBeInTheDocument();
  });
});
