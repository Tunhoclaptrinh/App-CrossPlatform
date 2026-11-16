import { launchImageLibrary } from 'react-native-image-picker';
import Geolocation from '@react-native-community/geolocation';
import {
  mediaService,
  imageFromAsset,
  createCloudinaryService,
} from '@/services/media';

afterEach(() => {
  jest.restoreAllMocks();
});

test('picker cancellation is a neutral result; invalid/unresized assets are rejected', async () => {
  jest.mocked(launchImageLibrary).mockResolvedValueOnce({ didCancel: true });
  expect(await mediaService.pickImage('library')).toBeNull();
  expect(() =>
    imageFromAsset({
      uri: 'file:///large.jpg',
      width: 2048,
      height: 1024,
      type: 'image/jpeg',
    }),
  ).toThrow();
  jest
    .mocked(launchImageLibrary)
    .mockResolvedValueOnce({
      assets: [
        {
          uri: 'file:///image.jpg',
          width: 1024,
          height: 512,
          type: 'image/jpeg',
        },
      ],
    });
  expect(await mediaService.pickImage('library')).toMatchObject({
    width: 1024,
    height: 512,
  });
  expect(launchImageLibrary).toHaveBeenLastCalledWith(
    expect.objectContaining({
      maxWidth: 1024,
      maxHeight: 1024,
      includeBase64: false,
    }),
  );
});

test('native location failure rejects rather than returning a fabricated coordinate', async () => {
  jest
    .mocked(Geolocation.getCurrentPosition)
    .mockImplementationOnce((_success, error) => {
      error?.({
        code: 2,
        message: 'GPS unavailable',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
    });
  await expect(mediaService.getCurrentLocation()).rejects.toMatchObject({
    code: 'location-unavailable',
  });
});

test('unsigned upload sends only file and preset; rejects HTTP errors and allows caller retry', async () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  const appendMock = jest.spyOn(FormData.prototype, 'append');
  const image = {
    uri: 'file:///photo.jpg',
    width: 512,
    height: 1024,
    name: 'photo.jpg',
    type: 'image/jpeg',
  };
  const service = createCloudinaryService({
    cloudName: 'test-cloud',
    unsignedPreset: 'test-preset',
  });
  fetchMock.mockResolvedValueOnce({
    ok: false,
    json: async () => ({ error: { message: 'denied' } }),
  } as Response);
  await expect(service.uploadImage(image)).rejects.toMatchObject({
    code: 'upload-failed',
  });
  fetchMock.mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      secure_url: 'https://res.cloudinary.com/test-cloud/image.jpg',
    }),
  } as Response);
  await expect(service.uploadImage(image)).resolves.toBe(
    'https://res.cloudinary.com/test-cloud/image.jpg',
  );
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(appendMock.mock.calls.map(([key]) => key)).toEqual([
    'file',
    'upload_preset',
    'file',
    'upload_preset',
  ]);
});
