'use client';

import type { ReactNode } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import styles from './styles.module.scss';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Rendered in the footer, typically Cancel plus a submit button. */
  footer?: ReactNode;
  testId?: string;
}

function Dialog({ open, onOpenChange, title, description, children, footer, testId }: DialogProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.dialog__backdrop} />
        <BaseDialog.Viewport className={styles.dialog__viewport}>
          <BaseDialog.Popup className={styles.dialog__popup} data-testid={testId}>
            <BaseDialog.Title className={styles.dialog__title}>{title}</BaseDialog.Title>
            {description ? (
              <BaseDialog.Description className={styles.dialog__description}>
                {description}
              </BaseDialog.Description>
            ) : null}
            <div className={styles.dialog__body}>{children}</div>
            {footer ? <div className={styles.dialog__footer}>{footer}</div> : null}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}

export default Dialog;

export const DialogClose = BaseDialog.Close;
