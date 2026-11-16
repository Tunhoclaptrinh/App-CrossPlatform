// Optional module bundle smoke entry: exports only, no Firebase app initialization.
export {
  createFirebaseClient,
  createAuthService,
  createChatService,
  createPresenceService,
} from '../src/services/firebase';
export { mediaService, createCloudinaryService } from '../src/services/media';
