// Which onboarding question comes next, after an answer is saved.
//
// The server's `next_step_id` is followed when it names a question (it may
// skip questions that do not apply to an answer). Once the required
// questions are answered the server reports `completed: true`, and at the
// end it sends no next question even though optional ones (weight, height,
// "mindful of", activity) may still follow in the list: those are shown
// too, in order. `index: -1` means every question has been shown.

const indexOfId = (steps, id) =>
  id ? steps.findIndex(item => item.id === id) : -1;

const pickIndex = (steps, currentId, targetId) => {
  const currentIndex = indexOfId(steps, currentId);
  const targetIndex = indexOfId(steps, targetId);
  if (targetIndex >= 0 && targetIndex !== currentIndex) {
    return targetIndex;
  }
  return currentIndex >= 0 && currentIndex + 1 < steps.length
    ? currentIndex + 1
    : -1;
};

// `reloadSteps` fetches the list again ({status, steps} in order). It is
// used when the next question is not in the current list (an answer such
// as "currently pregnant" adds questions) or when answers were removed
// (`listChanged`), since the list may then be different.
export const resolveNextStep = async ({
  steps,
  currentId,
  result,
  listChanged = false,
  reloadSteps,
}) => {
  const targetId = result?.next_step_id;
  const known = indexOfId(steps, targetId);
  if (!listChanged && known >= 0 && known !== indexOfId(steps, currentId)) {
    return {steps, index: known, reloaded: false};
  }
  const reloaded = await reloadSteps();
  const nextSteps = reloaded?.steps || [];
  return {
    steps: nextSteps,
    index: pickIndex(
      nextSteps,
      currentId,
      targetId || reloaded?.status?.next_step_id,
    ),
    reloaded: true,
  };
};
