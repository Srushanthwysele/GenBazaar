import { useEffect, useRef, useState } from "react";

export function Button({ children, variant = "primary", className = "", type = "button", ...props }) {
  return <button className={`button ${variant} ${className}`.trim()} type={type} {...props}>{children}</button>;
}

export function Input({ id, label, hint, error, className = "", ...props }) {
  return (
    <div className={`ui-field ${className}`.trim()}>
      {label && <label htmlFor={id}>{label}{props.required && <span className="ui-required">Required</span>}</label>}
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined} {...props} />
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && <small id={`${id}-error`} className="ui-error" role="alert">{error}</small>}
    </div>
  );
}

export function PasswordVisibilityToggle({ visible, onToggle }) {
  return (
    <button
      type="button"
      className="auth-password-toggle"
      aria-label={visible ? "Hide password" : "Show password"}
      aria-pressed={visible}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 12s3.2-7 9.5-7 9.5 7 9.5 7-3.2 7-9.5 7-9.5-7-9.5-7Z" />
        <circle cx="12" cy="12" r="3" />
        {!visible && <path d="m4 4 16 16" />}
      </svg>
    </button>
  );
}

export function Select({ id, label, options, hint, error, className = "", ...props }) {
  return (
    <div className={`ui-field ${className}`.trim()}>
      {label && <label htmlFor={id}>{label}{props.required && <span className="ui-required">Required</span>}</label>}
      <select id={id} aria-invalid={Boolean(error)} aria-describedby={[hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined} {...props}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {hint && <small id={`${id}-hint`}>{hint}</small>}
      {error && <small id={`${id}-error`} className="ui-error" role="alert">{error}</small>}
    </div>
  );
}

export function Badge({ children, tone = "neutral" }) {
  return <span className={`ui-badge ui-badge-${tone}`}>{children}</span>;
}

function useDialog(open, onClose, ref) {
  const closeHandler = useRef(onClose);
  useEffect(() => {
    closeHandler.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    const closeOnCancel = (event) => {
      event.preventDefault();
      closeHandler.current();
    };
    dialog.addEventListener("cancel", closeOnCancel);
    return () => {
      dialog.removeEventListener("cancel", closeOnCancel);
      if (dialog.open) dialog.close();
    };
  }, [open, ref]);
}

function useDialogPresence(open, duration = 220) {
  const [present, setPresent] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setPresent(true);
      setClosing(false);
      return undefined;
    }
    if (!present) return undefined;

    setClosing(true);
    const closeDelay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : duration;
    const timer = window.setTimeout(() => {
      setPresent(false);
      setClosing(false);
    }, closeDelay);
    return () => window.clearTimeout(timer);
  }, [open, present, duration]);

  return { present, closing };
}

export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  const { present, closing } = useDialogPresence(open);
  useDialog(present, onClose, ref);
  if (!present) return null;
  return (
    <dialog
      ref={ref}
      className={`ui-modal ${closing ? "is-closing" : ""}`}
      aria-labelledby="ui-modal-title"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section className="ui-modal-panel">
        <header><h2 id="ui-modal-title">{title}</h2><Button variant="secondary" aria-label="Close dialog" onClick={onClose}>Close</Button></header>
        {children}
      </section>
    </dialog>
  );
}

export function Drawer({ open, onClose, title, children, className = "" }) {
  const ref = useRef(null);
  const { present, closing } = useDialogPresence(open, 240);
  useDialog(present, onClose, ref);
  if (!present) return null;
  return (
    <dialog
      ref={ref}
      className={`ui-drawer ${className} ${closing ? "is-closing" : ""}`.trim()}
      aria-labelledby="ui-drawer-title"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <section className="ui-drawer-panel">
        <header><h2 id="ui-drawer-title">{title}</h2><Button variant="secondary" aria-label="Close details" onClick={onClose}>Close</Button></header>
        {children}
      </section>
    </dialog>
  );
}
