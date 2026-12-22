import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { FileText, Mic } from 'lucide-react-native';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { FileRow } from '@/screens/Activity/components/LocalItemDetail/FileRow';
import { PaginationDots } from '@/components/common/PaginationDots/PaginationDots';
import type { AttachmentBytes } from '@/services/evesense/fileAttachments';

const mockPlayer = { play: jest.fn(), stop: jest.fn(), dispose: jest.fn() };
let mockOnEnded: (() => void) | undefined;
jest.mock('@/services/evesense/nativeMedia', () => ({
  createNativePlayer: jest.fn(async (onEnded: () => void) => {
    mockOnEnded = onEnded;
    return mockPlayer;
  }),
}));
const mockFileSystem = { writeFile: jest.fn(async () => undefined), unlink: jest.fn(async () => undefined) };
jest.mock('react-native-file-access', () => ({ Dirs: { CacheDir: '/cache' }, FileSystem: mockFileSystem }));

const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element);
  });
  mounted.push(tree);
  return tree;
};
beforeEach(() => {
  jest.clearAllMocks();
  mockPlayer.play.mockResolvedValue(undefined);
  mockPlayer.dispose.mockResolvedValue(undefined);
  mockOnEnded = undefined;
});
afterEach(() => {
  act(() => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  jest.restoreAllMocks();
});

const texts = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const flush = () => act(async () => {
  for (let i = 0; i < 6; i += 1) await Promise.resolve();
});

describe('FileRow', () => {
  const file = (overrides: Partial<AttachmentBytes> = {}): AttachmentBytes => ({
    id: 'f-1',
    name: 'receipt.pdf',
    mimeType: 'application/pdf',
    byteLength: 2048,
    base64: 'JVBERi0=',
    ...overrides,
  });
  const playButton = (tree: TestRenderer.ReactTestRenderer, id = 'f-1') =>
    tree.root.findAll(node => node.props.testID === `play-file-${id}` && typeof node.props.onPress === 'function')[0];

  it('shows a document with its name and size', () => {
    const tree = mount(<FileRow file={file()} />);
    expect(texts(tree)).toEqual(expect.arrayContaining(['receipt.pdf', expect.stringMatching(/^2 KiB$/)]));
    expect(tree.root.findAllByType(FileText)).toHaveLength(1);
    expect(playButton(tree)).toBeUndefined();
  });

  it('shows bytes for tiny files and MiB for big ones', () => {
    const small = mount(<FileRow file={file({ byteLength: 512 })} />);
    expect(texts(small)).toContain('512 B');
    const big = mount(<FileRow file={file({ byteLength: 3 * 1024 * 1024 })} />);
    expect(texts(big)).toContain('3 MiB');
  });

  it('names our own recordings in plain words', () => {
    const tree = mount(<FileRow file={file({ name: 'evesense-1234.m4a', mimeType: 'audio/mp4' })} />);
    expect(texts(tree)).toContain(i18n.t('evesense.localItem.recording'));
    expect(texts(tree)).not.toContain('evesense-1234.m4a');
    expect(tree.root.findAllByType(Mic)).toHaveLength(1);
  });

  it('keeps the name of audio the user attached', () => {
    const tree = mount(<FileRow file={file({ name: 'voice memo.mp3', mimeType: 'audio/mpeg' })} />);
    expect(texts(tree)).toContain('voice memo.mp3');
  });

  it('previews text content, cut at 2000 characters', () => {
    const long = 'a'.repeat(2500);
    const tree = mount(<FileRow file={file({ name: 'n.txt', mimeType: 'text/plain', textContent: long })} />);
    expect(texts(tree)).toContain('a'.repeat(2000));
  });

  it.each([
    ['audio/mpeg', 'mp3'],
    ['audio/wav', 'wav'],
    ['audio/aac', 'aac'],
    ['audio/mp4', 'm4a'],
  ] as const)('plays %s from a temporary .%s copy', async (mimeType, extension) => {
    const tree = mount(<FileRow file={file({ id: 'a/b:1', name: 'clip', mimeType })} />);
    await act(async () => {
      await playButton(tree, 'a/b:1').props.onPress();
    });
    const path = `/cache/evesense-play-ab1.${extension}`;
    expect(mockFileSystem.writeFile).toHaveBeenCalledWith(path, 'JVBERi0=', 'base64');
    expect(mockPlayer.play).toHaveBeenCalledWith(`file://${path}`);
    expect(playButton(tree, 'a/b:1').props.title).toBe(i18n.t('evesense.localItem.stop'));
  });

  it('stops, releases the player and deletes the copy', async () => {
    const tree = mount(<FileRow file={file({ mimeType: 'audio/mp4', name: 'clip' })} />);
    await act(async () => {
      await playButton(tree).props.onPress();
    });
    act(() => {
      playButton(tree).props.onPress();
    });
    await flush();
    expect(mockPlayer.dispose).toHaveBeenCalled();
    expect(mockFileSystem.unlink).toHaveBeenCalledWith('/cache/evesense-play-f-1.m4a');
    expect(playButton(tree).props.title).toBe(i18n.t('evesense.localItem.play'));
  });

  it('goes back to play when the recording ends', async () => {
    const tree = mount(<FileRow file={file({ mimeType: 'audio/mp4', name: 'clip' })} />);
    await act(async () => {
      await playButton(tree).props.onPress();
    });
    act(() => {
      mockOnEnded?.();
    });
    expect(playButton(tree).props.title).toBe(i18n.t('evesense.localItem.play'));
  });

  it('shows an error when playback fails', async () => {
    mockPlayer.play.mockRejectedValueOnce(new Error('codec'));
    const tree = mount(<FileRow file={file({ mimeType: 'audio/mp4', name: 'clip' })} />);
    await act(async () => {
      await playButton(tree).props.onPress();
    });
    await flush();
    expect(texts(tree)).toContain(i18n.t('evesense.localItem.playError'));
    expect(playButton(tree).props.title).toBe(i18n.t('evesense.localItem.play'));
  });

  it('clears the error on the next try', async () => {
    mockPlayer.play.mockRejectedValueOnce(new Error('codec'));
    const tree = mount(<FileRow file={file({ mimeType: 'audio/mp4', name: 'clip' })} />);
    await act(async () => {
      await playButton(tree).props.onPress();
    });
    await flush();
    await act(async () => {
      await playButton(tree).props.onPress();
    });
    expect(texts(tree)).not.toContain(i18n.t('evesense.localItem.playError'));
  });

  it('cleans up when the row goes away while playing', async () => {
    const tree = mount(<FileRow file={file({ mimeType: 'audio/mp4', name: 'clip' })} />);
    await act(async () => {
      await playButton(tree).props.onPress();
    });
    act(() => {
      tree.unmount();
    });
    mounted.splice(mounted.indexOf(tree), 1);
    await flush();
    expect(mockPlayer.dispose).toHaveBeenCalled();
    expect(mockFileSystem.unlink).toHaveBeenCalled();
  });
});

describe('PaginationDots', () => {
  beforeEach(() => {
    jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
    useAppStore.setState({ globalContrast: 'normal', themeMode: 'light' });
  });
  afterEach(() => {
    act(() => {
      useAppStore.setState({ themeMode: 'dark' });
    });
  });

  const dots = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root
      .findAllByType(View)
      .filter(node => Array.isArray(node.props.style) && node.props.style[1]?.height !== undefined)
      .map(node => node.props.style[1]);

  it('draws one dot per page with the active one wider', () => {
    const tree = mount(<PaginationDots count={4} activeIndex={1} />);
    const widths = dots(tree).map(style => style.width);
    expect(widths).toEqual([8, 24, 8, 8]);
  });

  it.each([
    ['sm', 5, 16],
    ['md', 8, 24],
    ['lg', 11, 32],
    [6, 6, 18],
  ] as const)('size %p gives height %p and active width %p', (size, height, active) => {
    const tree = mount(<PaginationDots count={2} activeIndex={0} size={size} />);
    expect(dots(tree)[0]).toMatchObject({ width: active, height, borderRadius: height / 2 });
    expect(dots(tree)[1]).toMatchObject({ width: height, height });
  });

  it('respects a custom active width and colours', () => {
    const tree = mount(<PaginationDots count={2} activeIndex={0} activeWidth={40} activeColor="#f00" inactiveColor="#0f0" />);
    expect(dots(tree)[0]).toMatchObject({ width: 40, backgroundColor: '#f00' });
    expect(dots(tree)[1]).toMatchObject({ backgroundColor: '#0f0' });
  });

  it('outlines inactive dots in high contrast', () => {
    const tree = mount(<PaginationDots count={2} activeIndex={0} contrast="high" />);
    expect(dots(tree)[0].borderWidth).toBe(0);
    expect(dots(tree)[1].borderWidth).toBe(1);
  });

  it('is not tappable without onDotPress', () => {
    const tree = mount(<PaginationDots count={3} activeIndex={0} />);
    expect(tree.root.findAllByType(TouchableOpacity)).toHaveLength(0);
  });

  it('jumps to a tapped page with a light haptic', () => {
    const onDotPress = jest.fn();
    const tree = mount(<PaginationDots count={3} activeIndex={0} onDotPress={onDotPress} />);
    const third = tree.root.findAll(node => node.props.accessibilityLabel === 'Trang 3' && node.props.onPress)[0];
    act(() => {
      third.props.onPress();
    });
    expect(onDotPress).toHaveBeenCalledWith(2);
    expect(haptics.light).toHaveBeenCalled();
  });

  it('ignores a tap on the current page', () => {
    const onDotPress = jest.fn();
    const tree = mount(<PaginationDots count={3} activeIndex={0} onDotPress={onDotPress} />);
    const first = tree.root.findAll(node => node.props.accessibilityLabel === 'Trang 1' && node.props.onPress)[0];
    act(() => {
      first.props.onPress();
    });
    expect(onDotPress).not.toHaveBeenCalled();
    expect(haptics.light).not.toHaveBeenCalled();
  });

  it('renders nothing inside for zero pages', () => {
    const tree = mount(<PaginationDots count={0} activeIndex={0} />);
    expect(dots(tree)).toHaveLength(0);
  });
});
