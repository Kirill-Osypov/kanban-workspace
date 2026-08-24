import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

function setup(props: Partial<React.ComponentProps<typeof ConfirmDialog>> = {}) {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();

  render(
    <ConfirmDialog
      open
      onOpenChange={onOpenChange}
      title="Delete this board?"
      description="This cannot be undone."
      onConfirm={onConfirm}
      testId="confirm"
      {...props}
    />,
  );

  return { onConfirm, onOpenChange };
}

describe('ConfirmDialog', () => {
  it('shows the title and description while open', () => {
    setup();

    expect(screen.getByTestId('confirm')).toBeInTheDocument();
    expect(screen.getByText('Delete this board?')).toBeInTheDocument();
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
  });

  it('renders nothing while closed', () => {
    setup({ open: false });

    expect(screen.queryByTestId('confirm')).not.toBeInTheDocument();
  });

  it('defaults the confirm label to Delete', () => {
    setup();

    expect(screen.getByTestId('confirm-button')).toHaveTextContent('Delete');
  });

  it('accepts a custom confirm label', () => {
    setup({ confirmLabel: 'Delete card' });

    expect(screen.getByTestId('confirm-button')).toHaveTextContent('Delete card');
  });

  it('calls onConfirm when confirmed', async () => {
    const user = userEvent.setup();
    const { onConfirm } = setup();

    await user.click(screen.getByTestId('confirm-button'));

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('closes on Cancel without confirming', async () => {
    const user = userEvent.setup();
    const { onConfirm, onOpenChange } = setup();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('closes on Escape', async () => {
    const user = userEvent.setup();
    const { onOpenChange } = setup();

    await user.keyboard('{Escape}');

    // Base UI reports why it closed as a second argument.
    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: 'escape-key' }),
    );
  });

  it('swaps the label and blocks both buttons while pending', () => {
    setup({ pending: true });

    expect(screen.getByTestId('confirm-button')).toHaveTextContent('Deleting…');
    expect(screen.getByTestId('confirm-button')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });

  it('shows an error inside the dialog', () => {
    setup({ error: 'Board not found' });

    expect(screen.getByRole('alert')).toHaveTextContent('Board not found');
  });

  it('shows no alert when there is no error', () => {
    setup();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
