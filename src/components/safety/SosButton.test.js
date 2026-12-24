import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {TextInput} from 'react-native';
import SosButton from './SosButton';
import {CenteredDialog} from '../CenteredDialog';
import {ThemeProvider} from '../../state/ThemeContext';
import {useHealthData} from '../../state/HealthDataContext';

jest.mock('../../state/HealthDataContext', () => ({
  useHealthData: jest.fn(),
}));

jest.mock('../../hooks/useSafetyEvents', () => ({
  useSafetyEvents: () => ({
    logSafetyEvent: jest.fn(),
    recordAction: jest.fn(),
  }),
}));

const pressByLabel = (tree, label) => {
  const [button] = tree.root.findAll(
    node => node.props.accessibilityLabel === label && node.props.onPress,
  );
  act(() => button.props.onPress());
};

const setField = (tree, label, value) => {
  const [field] = tree.root.findAll(
    node =>
      node.type === TextInput &&
      node.props.accessibilityLabel === label &&
      node.props.onChangeText,
  );
  act(() => field.props.onChangeText(value));
};

const renderSos = contacts => {
  let savedContacts;
  const updateHealthData = jest.fn((key, update) => {
    savedContacts = update(contacts);
  });
  useHealthData.mockReturnValue({
    healthData: {emergencyContacts: contacts},
    updateHealthData,
  });

  let tree;
  act(() => {
    tree = ReactTestRenderer.create(
      <ThemeProvider>
        <SosButton />
      </ThemeProvider>,
    );
  });

  return {tree, updateHealthData, getSavedContacts: () => savedContacts};
};

describe('SosButton contact popups', () => {
  test('opens the doctor form and saves the doctor number', () => {
    const contacts = {doctorName: '', doctorPhone: '', family: []};
    const {tree, updateHealthData, getSavedContacts} = renderSos(contacts);

    pressByLabel(tree, 'SOS emergency help');
    pressByLabel(tree, 'Add doctor number');
    expect(
      tree.root
        .findAllByType(CenteredDialog)
        .some(
          dialog =>
            dialog.props.visible && dialog.props.title === 'Add doctor number',
        ),
    ).toBe(true);

    setField(tree, 'Doctor name', 'Dr. Mehta');
    setField(tree, 'Phone number', '+919876543210');
    pressByLabel(tree, 'Save contact');

    expect(updateHealthData).toHaveBeenCalledWith(
      'emergencyContacts',
      expect.any(Function),
    );
    expect(getSavedContacts()).toMatchObject({
      doctorName: 'Dr. Mehta',
      doctorPhone: '+919876543210',
    });
    act(() => tree.unmount());
  });

  test('opens the family form and saves a family contact', () => {
    const contacts = {doctorName: '', doctorPhone: '', family: []};
    const {tree, getSavedContacts} = renderSos(contacts);

    pressByLabel(tree, 'SOS emergency help');
    pressByLabel(tree, 'Add family contact');
    expect(
      tree.root
        .findAllByType(CenteredDialog)
        .some(
          dialog =>
            dialog.props.visible && dialog.props.title === 'Add family contact',
        ),
    ).toBe(true);
    setField(tree, 'Name', 'Asha');
    setField(tree, 'Phone number', '+919876543210');
    setField(tree, 'Relation', 'Sister');
    pressByLabel(tree, 'Save contact');

    expect(getSavedContacts().family).toEqual([
      {name: 'Asha', phone: '+919876543210', relation: 'Sister'},
    ]);
    act(() => tree.unmount());
  });
});
