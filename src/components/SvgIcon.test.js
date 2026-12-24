import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {SvgXml} from 'react-native-svg';
import QuickActionGrid from './dashboard/QuickActionGrid';
import MedicalQuickAction from './medical/MedicalQuickAction';
import SvgIcon from './SvgIcon';
import {FEATURE_ICON_INK} from '../assets/icons/featureIcons';
import {careIcons} from '../assets/icons/careIcons';

jest.mock('../state/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: require('../theme/colors').colors,
    isDark: false,
  }),
}));

const render = element => {
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(element);
  });
  return renderer;
};

test('all 18 care icons are present', () => {
  expect(Object.keys(careIcons)).toHaveLength(18);
});

test('the health quick actions draw their care icons', () => {
  const xmls = render(<QuickActionGrid onPress={jest.fn()} />)
    .root.findAllByType(SvgXml)
    .map(svg => svg.props.xml);
  expect(xmls).toEqual([
    careIcons.kickCounter,
    careIcons.appointments,
    careIcons.journal,
    careIcons.nutrition,
    careIcons.medicalRecords,
  ]);
});

test('a medical quick action draws its SVG icon when given one', () => {
  const props = {title: 'Appointments', subtitle: 'Visits', icon: 'appointment'};
  const withSvg = render(
    <MedicalQuickAction {...props} svgIcon={careIcons.appointments} />,
  );
  expect(withSvg.root.findByType(SvgXml).props.xml).toBe(careIcons.appointments);
  expect(
    render(<MedicalQuickAction {...props} />).root.findAllByType(SvgXml),
  ).toHaveLength(0);
});

test('onDark draws the outline in the theme ink', () => {
  const xmlOf = props =>
    render(<SvgIcon xml={careIcons.healthReport} {...props} />).root.findByType(
      SvgXml,
    ).props.xml;
  expect(xmlOf({})).toContain(FEATURE_ICON_INK);
  expect(xmlOf({onDark: true})).not.toContain(FEATURE_ICON_INK);
});
