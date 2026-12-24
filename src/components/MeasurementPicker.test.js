import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {FlatList, Text} from 'react-native';
import MeasurementPicker, {MetricMeasurementField} from './MeasurementPicker';
import {HEIGHT_UNITS, WEIGHT_UNITS} from '../utils/measurement';

jest.mock('../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: require('../theme/colors').colors,
    isDark: false,
  }),
}));

const textOf = tree =>
  tree.root
    .findAllByType(Text)
    .map(node => [].concat(node.props.children).join(''))
    .join('\n');

const render = element => {
  let tree;
  act(() => {
    tree = ReactTestRenderer.create(element);
  });
  return tree;
};

const layoutRuler = tree => {
  const ruler = tree.root.find(
    node => typeof node.props.onLayout === 'function',
  );
  act(() => {
    ruler.props.onLayout({nativeEvent: {layout: {width: 320}}});
  });
};

const scrollTo = (tree, x) => {
  const list = tree.root.findByType(FlatList);
  act(() => {
    list.props.onScroll({nativeEvent: {contentOffset: {x, y: 0}}});
  });
};

test('shows the value in large type and moves with the ruler', () => {
  const onChange = jest.fn();
  const tree = render(
    <MeasurementPicker
      units={HEIGHT_UNITS}
      unit="cm"
      value="170"
      onChange={onChange}
    />,
  );
  expect(textOf(tree)).toContain('170');
  layoutRuler(tree);
  // One tick = 10 px; tick 96 is 100 + 96 = 196 cm.
  scrollTo(tree, 960);
  expect(onChange).toHaveBeenLastCalledWith({unit: 'cm', value: '196'});
  act(() => tree.unmount());
});

test('switching unit converts the value (kg -> lb)', () => {
  const onChange = jest.fn();
  const tree = render(
    <MeasurementPicker
      units={WEIGHT_UNITS}
      unit="kg"
      value="70.0"
      onChange={onChange}
    />,
  );
  const lbOption = tree.root.find(
    node => node.props.accessibilityRole === 'radio' && node.props.accessibilityLabel === 'lb' && typeof node.props.onPress === 'function',
  );
  act(() => lbOption.props.onPress());
  expect(onChange).toHaveBeenCalledWith({unit: 'lb', value: '154.3'});
  act(() => tree.unmount());
});

test('profile field stores kg even when the user picks lb', () => {
  const onChange = jest.fn();
  const Field = () => {
    const [value, setValue] = React.useState('70');
    return (
      <MetricMeasurementField
        kind="weight"
        value={value}
        onChange={next => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  };
  const tree = render(<Field />);
  const lbOption = tree.root.find(
    node => node.props.accessibilityRole === 'radio' && node.props.accessibilityLabel === 'lb' && typeof node.props.onPress === 'function',
  );
  act(() => lbOption.props.onPress());
  expect(onChange).toHaveBeenLastCalledWith('70');
  expect(textOf(tree)).toContain('154.3');
  act(() => tree.unmount());
});

test('an empty value is shown as "not set" until picked', () => {
  const onChange = jest.fn();
  const tree = render(
    <MetricMeasurementField kind="height" value="" onChange={onChange} />,
  );
  expect(textOf(tree)).toContain('Not set');
  const useIt = tree.root.find(
    node =>
      node.props.accessibilityRole === 'button' &&
      typeof node.props.onPress === 'function',
  );
  act(() => useIt.props.onPress());
  expect(onChange).toHaveBeenLastCalledWith('160');
  act(() => tree.unmount());
});
