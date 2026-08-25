import styles from './styles.module.scss';

export interface ErrorMessageProps {
  message: string | null | undefined;
}

function ErrorMessage({ message }: ErrorMessageProps) {
  if (!message) {
    return null;
  }

  return (
    <p className={styles['error-message']} role="alert" data-testid="error-message">
      {message}
    </p>
  );
}

export default ErrorMessage;
