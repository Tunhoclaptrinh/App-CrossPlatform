export type MicrophoneOwner = 'recording' | 'dictation' | 'hands-free' | 'speaker';
export interface MicrophoneLease {
  owner: MicrophoneOwner;
  current(): boolean;
  release(): void;
}

// A transient native-resource lock, not a settings/UI store. Never persisted.
let held: { owner: MicrophoneOwner; token: symbol } | undefined;

export const microphoneOwner = () => held?.owner;

export function acquireMicrophone(owner: MicrophoneOwner): MicrophoneLease | undefined {
  if (held) return undefined;
  const token = Symbol(owner);
  held = { owner, token };
  return {
    owner,
    current: () => held?.token === token,
    release: () => { if (held?.token === token) held = undefined; },
  };
}
