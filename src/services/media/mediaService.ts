import {
  launchCamera,
  launchImageLibrary,
  type Asset,
} from 'react-native-image-picker';
import Geolocation from '@react-native-community/geolocation';
import { PermissionsAndroid, Platform } from 'react-native';

export interface LocalImage {
  uri: string;
  name: string;
  type: string;
  width: number;
  height: number;
}

export class MediaError extends Error {
  constructor(
    public code:
      | 'permission-denied'
      | 'invalid-image'
      | 'location-unavailable'
      | 'picker-error'
      | 'upload-failed',
    message: string,
  ) {
    super(message);
    this.name = 'MediaError';
  }
}

export function imageFromAsset(asset: Asset): LocalImage {
  if (
    !asset.uri ||
    !asset.width ||
    !asset.height ||
    !Number.isFinite(asset.width) ||
    !Number.isFinite(asset.height) ||
    asset.width <= 0 ||
    asset.height <= 0 ||
    asset.width > 1024 ||
    asset.height > 1024 ||
    !asset.type?.startsWith('image/')
  ) {
    throw new MediaError(
      'invalid-image',
      'A resized image with a longest edge of at most 1024px is required',
    );
  }
  return {
    uri: asset.uri,
    name: asset.fileName ?? 'photo.jpg',
    type: asset.type,
    width: asset.width,
    height: asset.height,
  };
}

export const mediaService = {
  async pickImage(source: 'camera' | 'library'): Promise<LocalImage | null> {
    if (source === 'camera' && Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
      );
      if (granted !== PermissionsAndroid.RESULTS.GRANTED)
        throw new MediaError('permission-denied', 'Camera permission denied');
    }
    // Android Photo Picker grants URI access; no broad storage permission is needed.
    const result = await (source === 'camera'
      ? launchCamera
      : launchImageLibrary)({
      mediaType: 'photo',
      selectionLimit: 1,
      maxWidth: 1024,
      maxHeight: 1024,
      quality: 0.8,
      includeBase64: false,
      assetRepresentationMode: 'compatible',
    });
    if (result.didCancel) return null;
    if (result.errorCode)
      throw new MediaError(
        result.errorCode === 'permission'
          ? 'permission-denied'
          : 'picker-error',
        result.errorMessage ?? result.errorCode,
      );
    if (!result.assets?.[0])
      throw new MediaError('invalid-image', 'No image returned');
    return imageFromAsset(result.assets[0]);
  },
  async getCurrentLocation(): Promise<{ lat: number; lng: number }> {
    if (Platform.OS === 'android') {
      const permissions = PermissionsAndroid.PERMISSIONS;
      const results = await PermissionsAndroid.requestMultiple([
        permissions.ACCESS_FINE_LOCATION,
        permissions.ACCESS_COARSE_LOCATION,
      ]);
      if (
        results[permissions.ACCESS_FINE_LOCATION] !==
          PermissionsAndroid.RESULTS.GRANTED &&
        results[permissions.ACCESS_COARSE_LOCATION] !==
          PermissionsAndroid.RESULTS.GRANTED
      ) {
        throw new MediaError('permission-denied', 'Location permission denied');
      }
    }
    return new Promise((resolve, reject) =>
      Geolocation.getCurrentPosition(
        position => {
          const { latitude: lat, longitude: lng } = position.coords;
          if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lng) ||
            Math.abs(lat) > 90 ||
            Math.abs(lng) > 180
          ) {
            reject(
              new MediaError(
                'location-unavailable',
                'Invalid device coordinates',
              ),
            );
          } else resolve({ lat, lng });
        },
        error =>
          reject(
            new MediaError(
              error.code === 1 ? 'permission-denied' : 'location-unavailable',
              error.message,
            ),
          ),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      ),
    );
  },
};
