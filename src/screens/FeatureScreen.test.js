import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Image, Text } from 'react-native';
import { SvgXml } from 'react-native-svg';
import FeatureScreen from './FeatureScreen';
import { FEATURE_ICON_INK, featureIcons } from '../assets/icons/featureIcons';
import {
  acceptLegalDocument,
  getLegalAcceptances,
  getLegalDocument,
} from '../services/api/legalService';

let mockIsDark = false;
let mockIsAuthenticated = false;
jest.mock('../state/ThemeContext', () => ({
  useAppTheme: () => {
    const { colors } = require('../theme/colors');
    return { colors, isDark: mockIsDark };
  },
}));
jest.mock('../state/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: mockIsAuthenticated }),
}));
jest.mock('../services/api/legalService', () => ({
  acceptLegalDocument: jest.fn(),
  getLegalAcceptances: jest.fn(),
  getLegalDocument: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockIsAuthenticated = false;
});

const render = name => {
  let renderer;
  act(() => {
    renderer = ReactTestRenderer.create(<FeatureScreen route={{ name }} />);
  });
  return renderer;
};

test('each of the 13 feature screens shows its SVG icon', () => {
  expect(Object.keys(featureIcons)).toHaveLength(13);
  for (const name of Object.keys(featureIcons)) {
    const svg = render(name).root.findByType(SvgXml);
    expect(svg.props.xml).toBe(featureIcons[name]);
  }
});

test('screens without an SVG keep their picture', () => {
  const renderer = render('Mood');
  expect(renderer.root.findAllByType(SvgXml)).toHaveLength(0);
  expect(renderer.root.findAllByType(Image)).toHaveLength(1);
});

test('dark mode keeps the outline, as the icon tile stays light', () => {
  mockIsDark = true;
  try {
    const xml = render('Cycle').root.findByType(SvgXml).props.xml;
    expect(xml).toBe(featureIcons.Cycle);
    expect(xml).toContain(FEATURE_ICON_INK);
  } finally {
    mockIsDark = false;
  }
});

test('privacy page loads its public text before sign-in', async () => {
  getLegalDocument.mockResolvedValue({
    id: 'privacy',
    title: 'Privacy Policy',
    version: 'draft-2026-12-18',
    updated_at: '2026-12-18',
    sections: [
      {
        id: 'what_we_collect',
        heading: 'What we collect',
        body: 'This section is placeholder text.',
      },
    ],
    grievance_contact: null,
  });
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <FeatureScreen route={{ name: 'PrivacyPolicy' }} />,
    );
  });

  const text = renderer.root
    .findAllByType(Text)
    .map(node =>
      Array.isArray(node.props.children)
        ? node.props.children.join(' ')
        : node.props.children,
    )
    .join(' ');
  expect(getLegalDocument).toHaveBeenCalledWith('privacy');
  expect(getLegalAcceptances).not.toHaveBeenCalled();
  expect(text).toContain('What we collect');
  expect(text).toContain('This section is placeholder text.');
});

test('privacy page shows accepted and current document versions', async () => {
  mockIsAuthenticated = true;
  getLegalDocument.mockResolvedValue({
    title: 'Privacy Policy',
    version: 'draft-2026-12-18',
    sections: [],
  });
  getLegalAcceptances.mockResolvedValue([
    {
      document: 'privacy',
      current_version: 'draft-2026-12-18',
      accepted_version: null,
      accepted_at: null,
      up_to_date: false,
    },
  ]);
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <FeatureScreen route={{ name: 'PrivacyPolicy' }} />,
    );
  });

  const text = renderer.root
    .findAllByType(Text)
    .map(node =>
      Array.isArray(node.props.children)
        ? node.props.children.join(' ')
        : node.props.children,
    )
    .join(' ');
  expect(text).toContain('draft-2026-12-18');
  expect(text).toContain('Not accepted');
});

test('accepting a legal document submits its current version and refreshes acceptances', async () => {
  mockIsAuthenticated = true;
  getLegalDocument.mockResolvedValue({
    title: 'Privacy Policy',
    version: 'draft-current',
    sections: [],
  });
  getLegalAcceptances.mockResolvedValue([]);
  acceptLegalDocument.mockResolvedValue([
    {
      document: 'privacy',
      current_version: 'draft-current',
      accepted_version: 'draft-current',
      accepted_at: '2026-12-22T11:11:15.154611Z',
      up_to_date: true,
    },
  ]);
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <FeatureScreen route={{ name: 'PrivacyPolicy' }} />,
    );
  });

  const button = renderer.root.findByProps({
    accessibilityLabel: 'Accept current version',
  });
  await act(async () => {
    await button.props.onPress();
  });

  expect(acceptLegalDocument).toHaveBeenCalledWith(
    'privacy',
    'draft-current',
  );
  const text = renderer.root
    .findAllByType(Text)
    .map(node =>
      Array.isArray(node.props.children)
        ? node.props.children.join(' ')
        : node.props.children,
    )
    .join(' ');
  expect(text).toContain('Up to date');
});

test('terms page identifies an accepted version that is no longer current', async () => {
  mockIsAuthenticated = true;
  getLegalDocument.mockResolvedValue({
    title: 'Terms of Service',
    version: '2',
    sections: [],
  });
  getLegalAcceptances.mockResolvedValue([
    {
      document: 'terms',
      current_version: '2',
      accepted_version: '1',
      accepted_at: '2026-12-18T08:23:47.247Z',
      up_to_date: false,
    },
  ]);
  let renderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(
      <FeatureScreen route={{ name: 'TermsOfService' }} />,
    );
  });

  const text = renderer.root
    .findAllByType(Text)
    .map(node =>
      Array.isArray(node.props.children)
        ? node.props.children.join(' ')
        : node.props.children,
    )
    .join(' ');
  expect(text).toContain('A newer version is available');
  expect(text).toContain('1');
});
