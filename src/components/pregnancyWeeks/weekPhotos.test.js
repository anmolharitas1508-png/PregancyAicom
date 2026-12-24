import {weekPhotoFor} from './weekPhotos';

const ALL_WEEKS = Array.from({length: 40}, (_, index) => index + 1);

test('every week from 1 to 40 has a 3D photo', () => {
  ALL_WEEKS.forEach(week => expect(weekPhotoFor(week)).toBeTruthy());
});

test('weeks outside 1-40 fall back to the drawing', () => {
  [0, 41, 42].forEach(week => expect(weekPhotoFor(week)).toBeNull());
});
