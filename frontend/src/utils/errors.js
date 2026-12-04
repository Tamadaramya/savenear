export const getErrorMessage = (err) =>
  err?.response?.data?.message ||
  (err?.code === 'ECONNABORTED' ? 'The request timed out. Please try again.' : null) ||
  (err?.message === 'Network Error' ? 'Cannot reach the server. Check your connection.' : null) ||
  err?.message ||
  'Something went wrong';

/** Maps server validation errors [{field,message}] to {field: message} */
export const fieldErrors = (err) => {
  const out = {};
  (err?.response?.data?.errors || []).forEach((e) => {
    if (e.field && !out[e.field]) out[e.field] = e.message;
  });
  return out;
};
