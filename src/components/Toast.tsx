export const Toast = ({ message }: { message: string }): JSX.Element => <div className={`toast ${message ? 'toast-visible' : ''}`} role="status" aria-live="polite">{message}</div>;
