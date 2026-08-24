import styles from './ErrorMessage.module.scss';

export interface ErrorMessageProps {
  message: string | null | undefined;
}

export function ErrorMessage({ message }: ErrorMessageProps) {
  if (!message) {
    return null;
  }

  return (
    <p className={styles['error-message']} role="alert" data-testid="error-message">
      {message}
    </p>
  );
}
