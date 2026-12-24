import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {Alert, Text, TextInput} from 'react-native';
import HospitalBagScreen from './HospitalBagScreen';
import {ThemeProvider} from '../../state/ThemeContext';
import * as bagService from '../../services/api/hospitalBagService';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(() => Promise.resolve(null)),
    setItem: jest.fn(() => Promise.resolve()),
  },
}));

jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('../../services/api/hospitalBagService', () => {
  const actual = jest.requireActual('../../services/api/hospitalBagService');
  return {
    ...actual,
    getHospitalBag: jest.fn(),
    setBagItemPacked: jest.fn(),
    setBagCategoryPacked: jest.fn(),
    addBagItem: jest.fn(),
    deleteBagItem: jest.fn(),
    restoreBagSuggestions: jest.fn(),
    useHospitalBag: jest.fn(),
  };
});

const makeBag = () => ({
  ready_by: 'Pack your bag well before your due date.',
  removed_suggestions: 0,
  packed: 1,
  total: 3,
  categories: [
    {
      id: 'mum',
      title: 'For you',
      symbol: 'tshirt',
      tint: 'rose',
      packed: 1,
      total: 2,
      items: [
        {id: 'a', category_id: 'mum', name: 'Nightwear', note: 'Front-opening', packed: true, custom: false},
        {id: 'b', category_id: 'mum', name: 'Slippers', note: null, packed: false, custom: false},
      ],
    },
    {
      id: 'new-kind',
      title: 'Extras',
      symbol: 'something.new',
      tint: 'unknown',
      packed: 0,
      total: 1,
      items: [
        {id: 'c', category_id: 'new-kind', name: 'Camera', note: null, packed: false, custom: true},
      ],
    },
  ],
});

const progressOf = (packed, mum, extras = 0) => ({
  packed,
  total: 3,
  categories: [
    {id: 'mum', packed: mum, total: 2},
    {id: 'new-kind', packed: extras, total: 1},
  ],
});

const renderScreen = async () => {
  let renderer;
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(
      <ThemeProvider>
        <HospitalBagScreen navigation={{goBack: jest.fn()}} />
      </ThemeProvider>,
    );
  });
  return renderer;
};

const allText = renderer =>
  renderer.root
    .findAllByType(Text)
    .map(text => [].concat(text.props.children).join(''));

const pressLabel = async (renderer, label) => {
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(n => n.props.accessibilityLabel === label && n.props.onPress)[0]
      .props.onPress();
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  bagService.getHospitalBag.mockResolvedValue(makeBag());
  bagService.useHospitalBag.mockImplementation(() => {
    const [bag, setBag] = React.useState(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState(null);
    const reload = React.useCallback(async () => {
      setLoading(true);
      setError(null);
      try {
        setBag(await bagService.getHospitalBag());
      } catch (loadError) {
        setError(loadError);
      } finally {
        setLoading(false);
      }
    }, []);

    React.useEffect(() => {
      reload();
    }, [reload]);

    return {bag, setBag, loading, error, reload};
  });
});

test('shows the bag from the server, with ready_by and notes', async () => {
  const renderer = await renderScreen();
  const text = allText(renderer);
  expect(text).toContain('1/3');
  expect(text).toContain('Pack your bag well before your due date.');
  expect(text).toContain('For you');
  expect(text).toContain('1/2 packed');
  expect(text).toContain('Front-opening');
  // A category the app does not know yet still shows.
  expect(text).toContain('Extras');
});

test('hides ready_by when it is null', async () => {
  bagService.getHospitalBag.mockResolvedValue({...makeBag(), ready_by: null});
  const renderer = await renderScreen();
  expect(allText(renderer)).not.toContain(
    'Pack your bag well before your due date.',
  );
});

test('opens the add-item form from the floating button', async () => {
  const renderer = await renderScreen();
  expect(allText(renderer)).not.toContain('Add your own item');

  await pressLabel(renderer, 'Add your own item');

  expect(allText(renderer)).toContain('Add your own item');
  expect(
    renderer.root.findAllByType(TextInput).some(
      input => input.props.accessibilityLabel === 'New item',
    ),
  ).toBe(true);
});

test('packing an item calls the server and updates progress', async () => {
  bagService.setBagItemPacked.mockResolvedValue({
    item: {id: 'b', category_id: 'mum', name: 'Slippers', note: null, packed: true, custom: false},
    progress: progressOf(2, 2),
  });
  const renderer = await renderScreen();
  await pressLabel(renderer, 'Slippers');
  expect(bagService.setBagItemPacked).toHaveBeenCalledWith('b', true);
  expect(allText(renderer)).toContain('2/3');
  expect(allText(renderer)).toContain('2/2 packed');
});

test('undoes the tick when the server fails', async () => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  bagService.setBagItemPacked.mockRejectedValue(new Error('Network error'));
  const renderer = await renderScreen();
  await pressLabel(renderer, 'Slippers');
  expect(allText(renderer)).toContain('1/3');
  expect(Alert.alert).toHaveBeenCalledWith('Could not update item', 'Network error');
});

test('pack all packs a whole category', async () => {
  bagService.setBagCategoryPacked.mockResolvedValue({
    category_id: 'mum',
    changed: 1,
    progress: progressOf(2, 2),
  });
  const renderer = await renderScreen();
  await pressLabel(renderer, 'Pack all in For you');
  expect(bagService.setBagCategoryPacked).toHaveBeenCalledWith('mum', true);
  expect(allText(renderer)).toContain('2/2 packed');
});

test('adds an item to the chosen category', async () => {
  bagService.addBagItem.mockResolvedValue({
    item: {id: 'd', category_id: 'new-kind', name: 'Car seat', note: null, packed: false, custom: true},
    progress: {packed: 1, total: 4, categories: [{id: 'mum', packed: 1, total: 2}, {id: 'new-kind', packed: 0, total: 2}]},
  });
  const renderer = await renderScreen();
  await pressLabel(renderer, 'Add your own item');
  await pressLabel(renderer, 'Add to Extras');
  await ReactTestRenderer.act(async () => {
    renderer.root
      .findAll(n => n.type === TextInput && n.props.accessibilityLabel === 'New item')[0]
      .props.onChangeText('  Car   seat ');
  });
  await pressLabel(renderer, 'Add item');
  expect(bagService.addBagItem).toHaveBeenCalledWith(
    {categoryId: 'new-kind', name: 'Car seat', note: null},
    expect.any(String),
  );
  expect(allText(renderer)).toContain('Car seat');
  expect(allText(renderer)).toContain('1/4');
});

test('removing an item asks first, then deletes it', async () => {
  jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
    buttons.find(button => button.text === 'Remove').onPress();
  });
  bagService.deleteBagItem.mockResolvedValue({item: null, progress: progressOf(1, 1)});
  const renderer = await renderScreen();
  await pressLabel(renderer, 'Remove Slippers');
  expect(Alert.alert).toHaveBeenCalledWith(
    'Remove Slippers?',
    expect.any(String),
    expect.any(Array),
  );
  expect(bagService.deleteBagItem).toHaveBeenCalledWith('b');
  expect(allText(renderer)).not.toContain('Slippers');
  expect(allText(renderer)).toContain('Bring back 1 suggested item');
});

test('shows an error and loads again on Try again', async () => {
  bagService.getHospitalBag.mockRejectedValueOnce(new Error('Server down'));
  const renderer = await renderScreen();
  expect(allText(renderer)).toContain('Server down');
  const retryText = renderer.root
    .findAllByType(Text)
    .find(text => text.props.children === 'Try again');
  let button = retryText.parent;
  while (!button.props.onPress) {
    button = button.parent;
  }
  await ReactTestRenderer.act(async () => {
    button.props.onPress();
  });
  expect(bagService.getHospitalBag).toHaveBeenCalledTimes(2);
  expect(allText(renderer)).toContain('1/3');
});
