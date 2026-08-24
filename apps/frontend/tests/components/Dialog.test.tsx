import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dialog, DialogClose } from '@/components/ui/Dialog';

describe('Dialog', () => {
  it('renders the title, body and description while open', () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Create a board" description="Pick a name.">
        <p>Form goes here</p>
      </Dialog>,
    );

    expect(screen.getByRole('heading', { name: 'Create a board' })).toBeInTheDocument();
    expect(screen.getByText('Pick a name.')).toBeInTheDocument();
    expect(screen.getByText('Form goes here')).toBeInTheDocument();
  });

  it('omits the description and footer when they are not provided', () => {
    render(
      <Dialog open onOpenChange={() => {}} title="Edit card">
        <p>Body only</p>
      </Dialog>,
    );

    expect(screen.getByText('Body only')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders a footer next to the body', () => {
    render(
      <Dialog
        open
        onOpenChange={() => {}}
        title="Confirm"
        footer={<button type="button">Do it</button>}
      >
        <p>Sure?</p>
      </Dialog>,
    );

    expect(screen.getByRole('button', { name: 'Do it' })).toBeInTheDocument();
  });

  it('renders nothing while closed', () => {
    render(
      <Dialog open={false} onOpenChange={() => {}} title="Hidden" testId="dialog">
        <p>Secret</p>
      </Dialog>,
    );

    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
  });

  it('re-exports DialogClose from Base UI', () => {
    expect(DialogClose).toBeDefined();
  });
});
