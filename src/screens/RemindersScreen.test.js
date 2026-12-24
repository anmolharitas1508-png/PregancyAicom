import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {act, create} from 'react-test-renderer';
import {PregnancyScreen, RemindersScreen} from './TrackingScreens';
import {addDays, formatUtcDate} from '../utils/healthDates';

const mockUpdateHealthData = jest.fn();
const mockHealthData = {
  appointments: [],
  dailyLogs: {},
  dailyTasks: {},
  medicines: [],
  pregnancyDatingMethod: 'doctor',
  pregnancyDueDate: '',
  pregnancyLmpDate: '',
};

jest.mock('../state/HealthDataContext', () => ({
  useHealthData: () => ({
    healthData: mockHealthData,
    updateHealthData: mockUpdateHealthData,
  }),
}));

jest.mock('../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: {
      background: '#101225',
      surface: '#1D203B',
      ink: '#FFFFFF',
      muted: '#C4C5DA',
      pink: '#F46BB5',
      palePink: '#34233F',
      border: '#383B5A',
      green: '#79C7A0',
      error: '#FF8A83',
    },
    isDark: true,
  }),
}));

describe('RemindersScreen dark theme', () => {
  it('keeps daily checklist labels and checkboxes visible in dark mode', () => {
    let tree;
    act(() => {
      tree = create(<RemindersScreen navigation={{navigate: jest.fn()}} />);
    });

    const taskLabels = tree.root
      .findAllByType(Text)
      .filter(node =>
        ['Drink water', 'Take a rest break'].includes(node.props.children),
      );
    const checkbox = tree.root
      .findAllByType(View)
      .find(node => StyleSheet.flatten(node.props.style || {}).width === 23);

    expect(taskLabels).toHaveLength(2);
    expect(StyleSheet.flatten(taskLabels[0].props.style).color).toBe('#FFFFFF');
    expect(StyleSheet.flatten(checkbox.props.style).borderColor).toBe('#383B5A');

    const waterCard = tree.root.findByProps({testID: 'water-check-in-card'});
    const waterInput = tree.root.find(
      node => node.props.accessibilityLabel === 'Water reminder time',
    );
    const addWaterButton = tree.root.find(
      node => node.props.accessibilityLabel === 'Log a glass of water',
    );

    expect(StyleSheet.flatten(waterCard.props.style).backgroundColor).toBe(
      '#1D203B',
    );
    expect(StyleSheet.flatten(waterInput.props.style)).toMatchObject({
      backgroundColor: '#101225',
      color: '#FFFFFF',
    });
    expect(
      tree.root.findAllByType(Text).some(node => node.props.children === 'Glasses logged today'),
    ).toBe(true);

    act(() => addWaterButton.props.onPress());
    expect(mockUpdateHealthData).toHaveBeenCalledWith(
      'dailyLogs',
      expect.any(Function),
    );

    act(() => {
      tree.unmount();
    });
  });

  it('shows estimated due date and both pregnancy checklists in dark mode', () => {
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
    );
    const lmpDate = addDays(todayUtc, -220);
    const expectedDueDate = formatUtcDate(addDays(lmpDate, 280));
    mockHealthData.pregnancyDatingMethod = 'lmp';
    mockHealthData.pregnancyLmpDate = formatUtcDate(lmpDate);
    mockHealthData.pregnancyDueDate = '';

    let pregnancyTree;
    act(() => {
      pregnancyTree = create(
        <PregnancyScreen navigation={{navigate: jest.fn()}} />,
      );
    });

    const textNodes = pregnancyTree.root.findAllByType(Text);
    const dueDateText = textNodes.find(node =>
      String(node.props.children).includes(
        `Estimated due date ${expectedDueDate}`,
      ),
    );
    expect(dueDateText).toBeDefined();
    expect(StyleSheet.flatten(dueDateText.props.style).color).toBe('#C4C5DA');

    ['Pregnancy checklist', 'Hospital bag checklist'].forEach(label => {
      const heading = textNodes.find(node => node.props.children === label);
      expect(heading).toBeDefined();
      expect(StyleSheet.flatten(heading.props.style).color).toBe('#FFFFFF');
    });

    ['Review prenatal care plan', 'Comfortable clothes for the hospital'].forEach(
      label => {
        const checklistItem = textNodes.find(
          node => node.props.children === label,
        );
        expect(checklistItem).toBeDefined();
        expect(StyleSheet.flatten(checklistItem.props.style).color).toBe(
          '#FFFFFF',
        );
      },
    );

    act(() => {
      pregnancyTree.unmount();
    });
  });
});
