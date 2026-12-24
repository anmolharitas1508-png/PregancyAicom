import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {ThemeProvider} from '../../state/ThemeContext';
import PregnancyDateChoiceSheet from './PregnancyDateChoiceSheet';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

const renderSheet = onChoose => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <PregnancyDateChoiceSheet visible onClose={jest.fn()} onChoose={onChoose} />
      </ThemeProvider>,
    );
  });
  return tree;
};

const pressByLabel = (tree, label) => {
  const [button] = tree.root.findAll(
    node => node.props.accessibilityLabel === label && node.props.onPress,
  );
  act(() => button.props.onPress());
};

describe('PregnancyDateChoiceSheet', () => {
  test('offers LMP and due date and reports the choice', () => {
    const onChoose = jest.fn();
    const tree = renderSheet(onChoose);

    pressByLabel(tree, 'Set Last menstrual period (LMP)');
    expect(onChoose).toHaveBeenLastCalledWith('lmp');

    pressByLabel(tree, 'Set Due date');
    expect(onChoose).toHaveBeenLastCalledWith('dueDate');
    act(() => tree.unmount());
  });
});
