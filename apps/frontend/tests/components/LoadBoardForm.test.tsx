import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LoadBoardForm } from '@/components/home/LoadBoardForm';
import { renderWithStore } from '../helpers/render';
import { routerMock } from '../helpers/router';

const VALID_ID = 'a1b2c3d4e5f6a1b2c3d4e5f6';

describe('LoadBoardForm', () => {
  it('renders a labelled input and a submit button', () => {
    renderWithStore(<LoadBoardForm />);

    expect(screen.getByLabelText('Board ID')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Load' })).toBeInTheDocument();
  });

  it('navigates to the board when the id is valid', async () => {
    const user = userEvent.setup();
    renderWithStore(<LoadBoardForm />);

    await user.type(screen.getByLabelText('Board ID'), VALID_ID);
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(routerMock.push).toHaveBeenCalledWith(`/board/${VALID_ID}`);
  });

  it('navigates with the trimmed id', async () => {
    const user = userEvent.setup();
    renderWithStore(<LoadBoardForm />);

    await user.type(screen.getByLabelText('Board ID'), `  ${VALID_ID}  `);
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(routerMock.push).toHaveBeenCalledWith(`/board/${VALID_ID}`);
  });

  it('shows a validation error and stays put when the id is malformed', async () => {
    const user = userEvent.setup();
    renderWithStore(<LoadBoardForm />);

    await user.type(screen.getByLabelText('Board ID'), 'not-an-id');
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A board ID is 24 hexadecimal characters',
    );
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it('reports the empty field instead of navigating', async () => {
    const user = userEvent.setup();
    renderWithStore(<LoadBoardForm />);

    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it('marks the input invalid for assistive tech once it fails', async () => {
    const user = userEvent.setup();
    renderWithStore(<LoadBoardForm />);

    await user.type(screen.getByLabelText('Board ID'), 'nope');
    await user.click(screen.getByRole('button', { name: 'Load' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText('Board ID')).toHaveAttribute('aria-invalid', 'true');
  });
});
