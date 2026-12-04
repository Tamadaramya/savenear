import { useState } from 'react';

export default function useForm(initial) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  };
  const bind = (name) => ({ name, value: values[name] ?? '', onChange: (e) => set(name, e.target.value) });

  return { values, setValues, errors, setErrors, set, bind };
}
