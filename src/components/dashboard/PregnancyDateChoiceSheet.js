// Asks which pregnancy date the user wants to set (LMP or due date) before
// opening that field in Profile > Edit Profile.
import React from 'react';
import {Baby, CalendarDays, CalendarHeart} from 'lucide-react-native';
import {
  CenteredDialog,
  DIALOG_ACCENTS,
  DialogOption,
} from '../CenteredDialog';

// Each choice has its own accent so the two are easy to tell apart.
export const PREGNANCY_DATE_CHOICES = [
  {
    value: 'lmp',
    title: 'Last menstrual period (LMP)',
    subtitle: 'First day of your last period',
    Icon: CalendarDays,
    ...DIALOG_ACCENTS.purple,
  },
  {
    value: 'dueDate',
    title: 'Due date',
    subtitle: 'Given by your doctor or ultrasound',
    Icon: CalendarHeart,
    ...DIALOG_ACCENTS.pink,
  },
];

const PregnancyDateChoiceSheet = ({visible, onClose, onChoose}) => (
  <CenteredDialog
    visible={visible}
    onClose={onClose}
    BadgeIcon={Baby}
    title="Set pregnancy dates"
    subtitle="Pick the date you know. We use it to work out your week and due date.">
    {PREGNANCY_DATE_CHOICES.map(({value, title, ...option}) => (
      <DialogOption
        key={value}
        {...option}
        title={title}
        accessibilityLabel={`Set ${title}`}
        onPress={() => onChoose(value)}
      />
    ))}
  </CenteredDialog>
);

export default PregnancyDateChoiceSheet;
