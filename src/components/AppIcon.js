import React from 'react';
import {
  Activity,
  Luggage,
  Baby,
  BookOpen,
  BriefcaseMedical,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  CircleAlert,
  CircleHelp,
  ClipboardList,
  CloudSun,
  Droplets,
  FileText,
  FlaskConical,
  Flower2,
  Frown,
  Heart,
  HeartPulse,
  House,
  Library,
  Mail,
  Meh,
  Moon,
  Pause,
  Play,
  ShieldCheck,
  Smile,
  Sprout,
  Sparkles,
  Stethoscope,
  Timer,
  Upload,
  UserRound,
  Zap,
} from 'lucide-react-native';

const icons = {
  activity: Activity,
  bag: Luggage,
  appointment: CalendarCheck,
  baby: Baby,
  book: BookOpen,
  calendar: CalendarDays,
  chevronDown: ChevronDown,
  doctor: Stethoscope,
  document: FileText,
  droplets: Droplets,
  email: Mail,
  fertile: Sprout,
  flower: Flower2,
  heart: Heart,
  heartPulse: HeartPulse,
  home: House,
  help: CircleHelp,
  insight: Sparkles,
  library: Library,
  moodAnxious: CircleAlert,
  moodCalm: CloudSun,
  moodHappy: Smile,
  moodIrritable: Zap,
  moodLow: Frown,
  moodOkay: Meh,
  moon: Moon,
  notes: ClipboardList,
  pause: Pause,
  period: Droplets,
  play: Play,
  privacy: ShieldCheck,
  profile: UserRound,
  recovery: HeartPulse,
  test: FlaskConical,
  timer: Timer,
  tools: BriefcaseMedical,
  upload: Upload,
};

const AppIcon = ({name, size = 24, color = '#D85A7F', strokeWidth = 2}) => {
  const Icon = icons[name];

  if (!Icon) {
    throw new Error(`Unknown app icon: ${name}`);
  }

  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
};

export default AppIcon;
