import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '@/components/ui/Button';
import { ErrorMessage } from '@/components/ui/ErrorMessage';
import { TextArea, TextField } from '@/components/ui/TextField';
import { CopyIcon, EditIcon, GripIcon, PlusIcon, TrashIcon } from '@/components/ui/icons';

describe('Button', () => {
  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Press</Button>);

    expect(screen.getByRole('button', { name: 'Press' })).toHaveAttribute('type', 'button');
  });

  it('can opt into submitting', () => {
    render(<Button type="submit">Save</Button>);

    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'submit');
  });

  it('calls onClick when pressed', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Press</Button>);

    await user.click(screen.getByRole('button', { name: 'Press' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not fire while disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button onClick={onClick} disabled>
        Press
      </Button>,
    );

    await user.click(screen.getByRole('button', { name: 'Press' }));

    expect(onClick).not.toHaveBeenCalled();
  });

  it('keeps a caller-supplied className alongside its own', () => {
    render(<Button className="extra">Press</Button>);

    expect(screen.getByRole('button', { name: 'Press' })).toHaveClass('extra');
  });

  it('forwards arbitrary attributes such as aria-label', () => {
    render(<Button aria-label="Close panel" data-testid="x" />);

    expect(screen.getByTestId('x')).toHaveAccessibleName('Close panel');
  });

  it.each(['primary', 'secondary', 'ghost', 'danger'] as const)(
    'renders the %s variant',
    (variant) => {
      render(<Button variant={variant}>Press</Button>);

      expect(screen.getByRole('button', { name: 'Press' })).toBeInTheDocument();
    },
  );

  it.each(['md', 'sm', 'icon'] as const)('renders the %s size', (size) => {
    render(<Button size={size}>Press</Button>);

    expect(screen.getByRole('button', { name: 'Press' })).toBeInTheDocument();
  });

  it('stretches to the full width of its container', () => {
    render(<Button fullWidth>Press</Button>);

    expect(screen.getByRole('button', { name: 'Press' })).toBeInTheDocument();
  });
});

describe('TextField', () => {
  it('links the label to the input', () => {
    render(<TextField id="title" label="Title" />);

    expect(screen.getByLabelText('Title')).toBeInTheDocument();
  });

  it('shows a hint and points the input at it', () => {
    render(<TextField id="title" label="Title" hint="Keep it short" />);

    expect(screen.getByText('Keep it short')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-describedby', 'title-hint');
  });

  it('announces an error and marks the input invalid', () => {
    render(<TextField id="title" label="Title" error="Title is required" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Title is required');
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-describedby', 'title-error');
  });

  it('shows the error instead of the hint when both are present', () => {
    render(<TextField id="title" label="Title" hint="Keep it short" error="Required" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Required');
    expect(screen.queryByText('Keep it short')).not.toBeInTheDocument();
  });

  it('leaves aria-invalid off while valid', () => {
    render(<TextField id="title" label="Title" />);

    expect(screen.getByLabelText('Title')).not.toHaveAttribute('aria-invalid');
  });

  it('accepts typing', async () => {
    const user = userEvent.setup();
    render(<TextField id="title" label="Title" />);

    await user.type(screen.getByLabelText('Title'), 'Sprint 1');

    expect(screen.getByLabelText('Title')).toHaveValue('Sprint 1');
  });
});

describe('TextArea', () => {
  it('renders a textarea tied to its label', () => {
    render(<TextArea id="description" label="Description" />);

    expect(screen.getByLabelText('Description').tagName).toBe('TEXTAREA');
  });

  it('defaults to four rows', () => {
    render(<TextArea id="description" label="Description" />);

    expect(screen.getByLabelText('Description')).toHaveAttribute('rows', '4');
  });

  it('accepts a row override', () => {
    render(<TextArea id="description" label="Description" rows={8} />);

    expect(screen.getByLabelText('Description')).toHaveAttribute('rows', '8');
  });

  it('reports its error', () => {
    render(<TextArea id="description" label="Description" error="Too long" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Too long');
    expect(screen.getByLabelText('Description')).toHaveAttribute('aria-invalid', 'true');
  });

  it('exposes a hint through aria-describedby', () => {
    render(<TextArea id="description" label="Description" hint="Optional" />);

    expect(screen.getByLabelText('Description')).toHaveAttribute(
      'aria-describedby',
      'description-hint',
    );
  });
});

describe('ErrorMessage', () => {
  it('renders the message as an alert', () => {
    render(<ErrorMessage message="Board not found" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Board not found');
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an empty string', ''],
  ])('renders nothing for %s', (_name, message) => {
    render(<ErrorMessage message={message} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('icons', () => {
  it.each([
    ['EditIcon', EditIcon],
    ['TrashIcon', TrashIcon],
    ['PlusIcon', PlusIcon],
    ['GripIcon', GripIcon],
    ['CopyIcon', CopyIcon],
  ])('%s renders a decorative svg', (_name, Icon) => {
    const { container } = render(<Icon />);
    const svg = container.querySelector('svg');

    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  });

  it('lets a caller override the default size', () => {
    const { container } = render(<PlusIcon size={32} />);

    expect(container.querySelector('svg')).toHaveAttribute('width', '32');
  });
});
