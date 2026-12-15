import React from 'react';
import { Image } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { SchoolBadge, SchoolWatermark } from '../components/SchoolBadge';

type BadgeSchool = React.ComponentProps<typeof SchoolBadge>['school'];

const ksu: BadgeSchool = {
  name: 'Kennesaw State University',
  short_name: 'KSU',
  logo_url: null,
  primary_color: '#FFC629',
  secondary_color: '#000000',
};
const hidden = { includeHiddenElements: true };

describe.each([
  ['SchoolBadge', (school: BadgeSchool) => <SchoolBadge school={school} size={18} />],
  ['SchoolWatermark', (school: BadgeSchool) => <SchoolWatermark school={school} color="#8e6e17" />],
])('%s', (_name, element) => {
  it('shows initials when the school has no logo', () => {
    const screen = render(element(ksu));
    expect(screen.getByText('KSU', hidden)).toBeTruthy();
    expect(screen.UNSAFE_queryByType(Image)).toBeNull();
  });

  it('is skipped by screen readers', () => {
    expect(render(element(ksu)).queryByText('KSU')).toBeNull();
  });

  it('uses an https logo and falls back to initials if it fails to load', () => {
    const screen = render(element({ ...ksu, logo_url: 'https://example.edu/mark.png' }));
    const logo = screen.UNSAFE_getByType(Image);
    expect(logo.props.source).toEqual({ uri: 'https://example.edu/mark.png' });
    expect(screen.queryByText('KSU', hidden)).toBeNull();

    fireEvent(logo, 'error');
    expect(screen.getByText('KSU', hidden)).toBeTruthy();
  });

  it('ignores logos that are not https', () => {
    const screen = render(element({ ...ksu, logo_url: 'http://example.edu/mark.png' }));
    expect(screen.UNSAFE_queryByType(Image)).toBeNull();
  });
});

it('tints the watermark logo with the theme color', () => {
  const screen = render(<SchoolWatermark school={{ ...ksu, logo_url: 'https://example.edu/mark.png' }} color="#8e6e17" />);
  expect(screen.UNSAFE_getByType(Image).props.style).toMatchObject({ tintColor: '#8e6e17' });
});
