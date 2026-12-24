// A random key for POST requests, so a retried save is not added twice.
// Keep one key per thing being saved and send the same key when retrying.
export const newIdempotencyKey = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const random = Math.floor(Math.random() * 16);
    return (char === 'x' ? random : 8 + (random % 4)).toString(16);
  });
