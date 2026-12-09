import { useEffect, useRef } from "react";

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

export function Modal({ open, onClose, title, children }) {
  const ref = useRef(null);
  useDialog(open, onClose, ref);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      className="ui-modal"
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

export function Drawer({ open, onClose, title, children }) {
  const ref = useRef(null);
  useDialog(open, onClose, ref);
  if (!open) return null;
  return (
    <dialog
      ref={ref}
      className="ui-drawer"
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
