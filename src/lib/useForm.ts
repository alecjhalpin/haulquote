import { useRef, useState } from 'react';

/**
 * A form with a Save button. Edits build on `latest`, and Save must read it too: a slow phone can deliver
 * typing, a closing keyboard and a tap on Save before the screen redraws, when `form` is still the old copy.
 */
export function useForm<T extends object>(start: () => T) {
  const [form, setForm] = useState(start);
  const latest = useRef(form);
  const edit = (patch: Partial<T>) => {
    latest.current = { ...latest.current, ...patch };
    setForm(latest.current);
  };
  return { form, latest, edit };
}
