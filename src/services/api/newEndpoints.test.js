import {apiRequest} from './apiClient';
import * as kegel from './kegelService';
import * as kick from './kickService';
import * as media from './mediaService';
import * as notifications from './notificationService';
import * as partner from './partnerService';
import {createPregnancy} from './pregnancyService';
import {updateProfile} from './profileService';
import * as weight from './weightService';

jest.mock('./apiClient', () => ({
  API_BASE_URL: 'https://api.test',
  ApiError: class ApiError extends Error {},
  apiRequest: jest.fn(),
  devBypassHeaders: () => ({}),
}));
jest.mock('../firebaseToken', () => ({
  getFirebaseToken: jest.fn(async () => 'token'),
}));

beforeEach(() => {
  apiRequest.mockReset();
  apiRequest.mockResolvedValue({});
});

const KEY = {'Idempotency-Key': 'k'};

test.each([
  ['GET', '/kegels/dashboard', () => kegel.getKegelDashboard()],
  ['GET', '/kegels/history?month=2026-12', () => kegel.getKegelHistory('2026-12')],
  ['POST', '/kegels/sets', () => kegel.saveKegelSet({kind: 'full'}, 'k'), {kind: 'full'}, KEY],
  ['DELETE', '/kegels/sets/a', () => kegel.deleteKegelSet('a')],
  ['GET', '/kicks/today', () => kick.getKickToday()],
  ['GET', '/kicks/best-time', () => kick.getKickBestTime()],
  ['DELETE', '/kicks/sessions/a', () => kick.deleteKickSession('a')],
  [
    'PATCH',
    '/kicks/sessions/a',
    () => kick.updateKickSession('a', {contextIds: ['resting'], note: ' hi '}),
    {context_ids: ['resting'], note: 'hi'},
  ],
  ['PATCH', '/kicks/sessions/a', () => kick.updateKickSession('a', {note: ''}), {note: null}],
  ['GET', '/media/a', () => media.getMedia('a')],
  ['DELETE', '/media/a', () => media.deleteMedia('a')],
  ['DELETE', '/notifications/a', () => notifications.deleteNotification('a')],
  ['GET', '/weights/a', () => weight.getWeight('a')],
  ['GET', '/weights/expected-ranges', () => weight.getExpectedWeightRanges()],
  [
    'GET',
    '/weights?sort=newest&limit=20&week_from=0&week_to=12',
    () => weight.listWeights({weekFrom: 0, weekTo: 12}),
  ],
  ['PATCH', '/profile', () => updateProfile({height_cm: 160}), {height_cm: 160}],
  [
    'POST',
    '/pregnancies',
    () => createPregnancy({dueDate: '2027-06-01'}, 'k'),
    {due_date: '2027-06-01'},
    KEY,
  ],
  ['GET', '/partner', () => partner.getPartner()],
  ['DELETE', '/partner', () => partner.removePartner()],
  [
    'POST',
    '/partner/invite',
    () => partner.createPartnerInvite({kicks: true}, 'k'),
    {sharing: {kicks: true}},
    KEY,
  ],
  ['DELETE', '/partner/invite', () => partner.cancelPartnerInvite()],
  ['POST', '/partner/invite/new-code', () => partner.refreshPartnerInviteCode()],
  [
    'PATCH',
    '/partner/sharing/kicks',
    () => partner.setPartnerSharing('kicks', false),
    {shared: false},
  ],
  ['POST', '/partner/preview', () => partner.previewPartnerCode('ABC'), {code: 'ABC'}],
  ['POST', '/partner/join', () => partner.joinPartner('ABC', 'k'), {code: 'ABC'}, KEY],
  ['DELETE', '/partner/linked', () => partner.leavePartner()],
])('%s %s', async (...row) => {
  const [method, path, call, body, headers] = row;
  await call();
  const [calledPath, options = {}] = apiRequest.mock.calls[0];
  expect(calledPath).toBe(path);
  expect(options.method || 'GET').toBe(method);
  expect(options.body).toEqual(body);
  if (headers) {
    expect(options.headers).toEqual(headers);
  }
});

test('partner and Kegel calls are never logged', async () => {
  await partner.previewPartnerCode('ABC');
  await kegel.getKegelDashboard();
  apiRequest.mock.calls.forEach(([, options]) =>
    expect(options.private).toBe(true),
  );
});

test('a media file is an authorised image source', async () => {
  await expect(media.getMediaFileSource('a')).resolves.toEqual({
    uri: 'https://api.test/media/a/file',
    headers: {Authorization: 'Bearer token'},
  });
});

test('a set with long pauses stays within the 30 minute limit', () => {
  const endedAt = Date.UTC(2026, 11, 24, 10);
  const payload = kegel.kegelSetPayload({
    kind: 'full',
    startedAt: endedAt - 2 * 60 * 60 * 1000,
    endedAt,
    repetitions: 10,
    holdSeconds: 3,
    restSeconds: 3,
  });
  expect(Date.parse(payload.end) - Date.parse(payload.start)).toBe(
    kegel.MAX_SET_MS,
  );
});

test('unsaved sets: skips refused ones, stops when offline', async () => {
  const set = id => ({id, payload: {id}, idempotencyKey: id});
  apiRequest
    .mockRejectedValueOnce({status: 422})
    .mockResolvedValueOnce({})
    .mockRejectedValueOnce({status: 0});
  await expect(
    kegel.sendUnsavedKegelSets([{id: 'old'}, set('a'), set('b'), set('c'), set('d')]),
  ).resolves.toEqual(['b']);
  expect(apiRequest).toHaveBeenCalledTimes(3);
});

test('forgets what the phone kept about a deleted kick session', () => {
  expect(
    kick.withoutKickSession(
      {hospitalBag: [1], kickContexts: {a: ['x'], b: ['y']}, kickNotes: {a: 'n'}},
      'a',
    ),
  ).toEqual({hospitalBag: [1], kickContexts: {b: ['y']}, kickNotes: {}});
});
