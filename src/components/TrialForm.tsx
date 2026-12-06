import { useId, useRef, useState } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '../lib/motion';

interface TrialFormProps {
  id: string;
  summary?: string;
  note?: string;
  emailLabel: string;
  emailPlaceholder: string;
  ctaLabel: string;
  micro: string;
  invalidMessage: string;
  successMessage: string;
  solo?: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function TrialForm({
  id,
  summary,
  note,
  emailLabel,
  emailPlaceholder,
  ctaLabel,
  micro,
  invalidMessage,
  successMessage,
  solo = false,
}: TrialFormProps) {
  const inputId = useId();
  const msgId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const msgRef = useRef<HTMLParagraphElement>(null);

  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'submitting' | 'done'>('idle');
  const [message, setMessage] = useState('');

  const isValidEmail = (val: string) => EMAIL_RE.test(val.trim());

  const handleBlur = () => {
    if (email.trim() && !isValidEmail(email) && status !== 'done') {
      setStatus('error');
      setMessage(invalidMessage);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setEmail(val);
    if (status === 'error' && isValidEmail(val)) {
      setStatus('idle');
      setMessage('');
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isValidEmail(email)) {
      setStatus('error');
      setMessage(invalidMessage);
      inputRef.current?.focus();
      if (inputRef.current && !prefersReducedMotion()) {
        gsap.fromTo(
          inputRef.current,
          { x: -6 },
          { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.3)' }
        );
      }
      return;
    }

    setStatus('done');
    setMessage(successMessage);
    if (msgRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        msgRef.current,
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }
      );
    }
  };

  return (
    <form
      className={`trial${solo ? ' solo' : ''}${status === 'done' ? ' done' : ''}`}
      id={id}
      noValidate
      data-reveal
      aria-label="Start your free trial"
      onSubmit={handleSubmit}
    >
      {summary && note && (
        <div className="trial-sum">
          <p className="mono-sm" id="plan-sum">
            {summary}
          </p>
          <p className="note">{note}</p>
        </div>
      )}

      <div className="trial-row">
        <label className="sr" htmlFor={inputId}>
          {emailLabel}
        </label>
        <input
          ref={inputRef}
          type="email"
          id={inputId}
          name="email"
          autoComplete="email"
          placeholder={emailPlaceholder}
          value={email}
          onChange={handleChange}
          onBlur={handleBlur}
          aria-invalid={status === 'error' ? 'true' : undefined}
          aria-describedby={status === 'error' ? msgId : undefined}
          disabled={status === 'done'}
          required
        />
        <button className="btn" type="submit" disabled={status === 'done'}>
          <span>{ctaLabel}</span>
          <i className="arr" aria-hidden="true">
            &rarr;
          </i>
        </button>
      </div>

      <p className="micro">{micro}</p>
      <p
        ref={msgRef}
        id={msgId}
        className={`form-msg${status === 'done' ? ' ok' : status === 'error' ? ' err' : ''}`}
        role="status"
        aria-live="polite"
      >
        {message}
      </p>
    </form>
  );
}
