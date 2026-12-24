import {StyleSheet} from 'react-native';
import {colors} from '../../theme/colors';
import {useAppTheme} from '../../state/ThemeContext';

export const healthStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 32,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  headerActionButton: {
    alignItems: 'center',
    backgroundColor: colors.pink,
    borderRadius: 20,
    elevation: 4,
    flexDirection: 'row',
    height: 40,
    paddingHorizontal: 14,
    shadowColor: colors.pink,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  headerActionText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '800',
    marginLeft: 4,
  },
  title: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
    marginBottom: 14,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    elevation: 1,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
  },
  label: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    color: colors.ink,
    fontSize: 14,
    marginBottom: 12,
  },
  multiline: {
    minHeight: 82,
    paddingTop: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  column: {
    flex: 1,
    marginRight: 8,
  },
  lastColumn: {
    marginRight: 0,
  },
  button: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: colors.pink,
    marginTop: 4,
    marginBottom: 10,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '800',
  },
  secondaryButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.pink,
    paddingHorizontal: 12,
  },
  secondaryButtonText: {
    color: colors.pink,
    fontSize: 12,
    fontWeight: '700',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 8,
  },
  chip: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 11,
    paddingVertical: 8,
    marginRight: 7,
    marginBottom: 7,
    backgroundColor: colors.surface,
  },
  selectedChip: {
    borderColor: colors.pink,
    backgroundColor: colors.palePink,
  },
  chipText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '600',
  },
  selectedChipText: {
    color: colors.pink,
    fontWeight: '800',
  },
  infoText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
  },
  warningCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E1A237',
    padding: 13,
    backgroundColor: '#FFF8E9',
    marginBottom: 12,
  },
  urgentCard: {
    borderColor: '#B3261E',
    backgroundColor: '#FFF0EF',
  },
  warningTitle: {
    color: '#805000',
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 4,
  },
  urgentTitle: {
    color: '#B3261E',
  },
  warningText: {
    color: '#604A25',
    fontSize: 11,
    lineHeight: 16,
  },
  urgentText: {
    color: '#7C201A',
  },
  entry: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 9,
  },
  entryTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  entryDetails: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 5,
  },
  entryWarning: {
    color: '#B3261E',
    fontSize: 11,
    lineHeight: 16,
    fontWeight: '700',
    marginTop: 7,
  },
  entryActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  entryAction: {
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 7,
    backgroundColor: colors.lavender,
    marginLeft: 8,
  },
  deleteAction: {
    backgroundColor: '#FFF0EF',
  },
  entryActionText: {
    color: colors.pink,
    fontSize: 11,
    fontWeight: '700',
  },
  deleteActionText: {
    color: '#B3261E',
  },
  emptyState: {
    alignItems: 'center',
    borderRadius: 16,
    padding: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 6,
  },
  chart: {
    borderRadius: 16,
    padding: 14,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
  },
  chartTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 12,
  },
  chartBars: {
    height: 90,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
  },
  chartColumn: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginHorizontal: 2,
  },
  chartValue: {
    color: colors.muted,
    fontSize: 9,
    marginBottom: 4,
  },
  chartBar: {
    width: '70%',
    minHeight: 3,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    backgroundColor: colors.pink,
  },
  chartLabel: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 5,
  },
  summaryValue: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '800',
  },
});

export const useHealthStyles = () => {
  const {colors: theme, isDark} = useAppTheme();
  const themed = (style, overrides) => [style, overrides];

  return {
    ...healthStyles,
    screen: themed(healthStyles.screen, {backgroundColor: theme.background}),
    backButton: themed(healthStyles.backButton, {
      backgroundColor: theme.surface,
    }),
    headerActionButton: themed(healthStyles.headerActionButton, {
      backgroundColor: theme.pink,
      shadowColor: theme.pink,
    }),
    headerActionText: themed(healthStyles.headerActionText, {color: '#FFFFFF'}),
    title: themed(healthStyles.title, {color: theme.ink}),
    subtitle: themed(healthStyles.subtitle, {color: theme.muted}),
    card: themed(healthStyles.card, {
      backgroundColor: theme.surface,
      borderColor: theme.border,
    }),
    sectionTitle: themed(healthStyles.sectionTitle, {color: theme.ink}),
    label: themed(healthStyles.label, {color: theme.ink}),
    input: themed(healthStyles.input, {
      backgroundColor: theme.surface,
      borderColor: theme.border,
      color: theme.ink,
    }),
    button: themed(healthStyles.button, {
      backgroundColor: theme.pink,
    }),
    buttonText: themed(healthStyles.buttonText, {color: '#FFFFFF'}),
    secondaryButton: themed(healthStyles.secondaryButton, {
      borderColor: theme.pink,
    }),
    secondaryButtonText: themed(healthStyles.secondaryButtonText, {
      color: theme.pink,
    }),
    chip: themed(healthStyles.chip, {
      backgroundColor: theme.surface,
      borderColor: theme.border,
    }),
    selectedChip: themed(healthStyles.selectedChip, {
      backgroundColor: theme.palePink,
      borderColor: theme.pink,
    }),
    chipText: themed(healthStyles.chipText, {color: theme.muted}),
    selectedChipText: themed(healthStyles.selectedChipText, {
      color: theme.pink,
    }),
    infoText: themed(healthStyles.infoText, {color: theme.muted}),
    warningCard: themed(healthStyles.warningCard, {
      backgroundColor: isDark ? '#342B20' : '#FFF8E9',
      borderColor: isDark ? '#8A6328' : '#E1A237',
    }),
    urgentCard: themed(healthStyles.urgentCard, {
      backgroundColor: isDark ? '#3A2429' : '#FFF0EF',
      borderColor: theme.error,
    }),
    warningTitle: themed(healthStyles.warningTitle, {
      color: isDark ? '#FFD58A' : '#805000',
    }),
    urgentTitle: themed(healthStyles.urgentTitle, {color: theme.error}),
    warningText: themed(healthStyles.warningText, {
      color: isDark ? '#E6D0A7' : '#604A25',
    }),
    urgentText: themed(healthStyles.urgentText, {
      color: isDark ? '#FFB7B0' : '#7C201A',
    }),
    entry: themed(healthStyles.entry, {
      backgroundColor: theme.surface,
      borderColor: theme.border,
    }),
    entryTitle: themed(healthStyles.entryTitle, {color: theme.ink}),
    entryDetails: themed(healthStyles.entryDetails, {color: theme.muted}),
    entryWarning: themed(healthStyles.entryWarning, {color: theme.error}),
    entryAction: themed(healthStyles.entryAction, {
      backgroundColor: theme.lavender,
    }),
    deleteAction: themed(healthStyles.deleteAction, {
      backgroundColor: isDark ? '#3A2429' : '#FFF0EF',
    }),
    entryActionText: themed(healthStyles.entryActionText, {
      color: theme.pink,
    }),
    deleteActionText: themed(healthStyles.deleteActionText, {
      color: theme.error,
    }),
    emptyState: themed(healthStyles.emptyState, {
      backgroundColor: theme.surface,
      borderColor: theme.border,
    }),
    emptyTitle: themed(healthStyles.emptyTitle, {color: theme.ink}),
    emptyText: themed(healthStyles.emptyText, {color: theme.muted}),
    chart: themed(healthStyles.chart, {
      backgroundColor: theme.surface,
      borderColor: theme.border,
    }),
    chartTitle: themed(healthStyles.chartTitle, {color: theme.ink}),
    chartValue: themed(healthStyles.chartValue, {color: theme.muted}),
    chartBar: themed(healthStyles.chartBar, {backgroundColor: theme.pink}),
    chartLabel: themed(healthStyles.chartLabel, {color: theme.muted}),
    summaryValue: themed(healthStyles.summaryValue, {color: theme.ink}),
  };
};
