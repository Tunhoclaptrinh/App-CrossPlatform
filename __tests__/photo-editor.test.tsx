import React from 'react';
import { Image, PanResponder, Text, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { Polyline } from 'react-native-svg';
import i18n from '@/i18n';
import { Colors } from '@/constants';
import { RadiusPresets } from '@/constants/theme';
import { editImage, recognizeText } from '@/services/device/captureTools';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import { PhotoEditor } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/PhotoEditor';
import type { ImageAttachment } from '@/services/evesense/media';

jest.mock('@/services/device/captureTools', () => ({
  editImage: jest.fn(),
  recognizeText: jest.fn(),
}));
const mockEdit = editImage as jest.Mock;
const mockOcr = recognizeText as jest.Mock;

const styles = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });
const t = (key: string) => i18n.t(key);
const PHOTO: ImageAttachment = { base64: 'A'.repeat(4096), mimeType: 'image/png', uri: 'file:///photo.png' };

type Config = Parameters<typeof PanResponder.create>[0];
let pan: Config;

const mounted: TestRenderer.ReactTestRenderer[] = [];
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(PanResponder, 'create').mockImplementation(config => {
    pan = config;
    return { panHandlers: {} } as any;
  });
  // A 600 x 300 picture.
  jest.spyOn(Image, 'getSize').mockImplementation((_uri, success) => success(600, 300));
  mockEdit.mockImplementation(async (base64: string, edits: object) => ({ base64: `edited(${JSON.stringify(edits).length})${base64.length}` }));
});
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  jest.restoreAllMocks();
});

const render = () => {
  const handlers = { onApply: jest.fn(), onText: jest.fn(), onClose: jest.fn() };
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<PhotoEditor styles={styles} image={PHOTO} {...handlers} />);
  });
  mounted.push(tree);
  // The stage is 300 x 300, so the picture is drawn at 300 x 150.
  const stage = tree.root.findAll(node => typeof node.props.onLayout === 'function')[0];
  act(() => stage.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 300 } } }));
  return { tree, ...handlers };
};

const texts = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const byId = (tree: TestRenderer.ReactTestRenderer, testID: string) =>
  tree.root.findAll(node => node.props.testID === testID && typeof node.props.onPress === 'function')[0];
const tap = (tree: TestRenderer.ReactTestRenderer, testID: string) =>
  act(() => {
    byId(tree, testID).props.onPress();
  });
const tapAsync = async (tree: TestRenderer.ReactTestRenderer, testID: string) => {
  await act(async () => {
    await byId(tree, testID).props.onPress();
  });
};

/** Drags on the picture from (x, y) by (dx, dy) in pixels, optionally through extra points. */
const drag = (x: number, y: number, moves: Array<[number, number]>) => {
  act(() => {
    pan.onPanResponderGrant!({ nativeEvent: { locationX: x, locationY: y } } as any, {} as any);
  });
  for (const [dx, dy] of moves) {
    act(() => {
      pan.onPanResponderMove!({} as any, { dx, dy } as any);
    });
  }
  act(() => {
    pan.onPanResponderRelease!({} as any, {} as any);
  });
};
/** Marks are stored as fractions, so pixel values come back with float noise. */
const round = (box: Record<string, number>) =>
  Object.fromEntries(Object.entries(box).map(([key, value]) => [key, Math.round(value * 1000) / 1000]));
const covers = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root
    .findAllByType(View)
    .filter(node => Array.isArray(node.props.style) && node.props.style[0] === styles.cover)
    .map(node => round(node.props.style[1]));
const cropBoxes = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(View).filter(node => Array.isArray(node.props.style) && node.props.style[0] === styles.cropBox);

describe('PhotoEditor', () => {
  it('shows the size and the hint for the current tool', () => {
    const { tree } = render();
    const panel = tree.root.findAll(node => node.props.testID === 'photo-editor' && node.props.subtitle)[0];
    expect(panel.props.subtitle).toBe(`3 KB · ${t('evesense.chat.photo.hints.cover')}`);
    tap(tree, 'photo-tool-crop');
    const after = tree.root.findAll(node => node.props.testID === 'photo-editor' && node.props.subtitle)[0];
    expect(after.props.subtitle).toContain(t('evesense.chat.photo.hints.crop'));
  });

  it('fits the picture inside the stage', () => {
    const { tree } = render();
    const frame = tree.root.findAllByType(View).find(node => node.props.style?.width === 300 && node.props.style?.height === 150);
    expect(frame).toBeDefined();
  });

  it('marks the selected tool', () => {
    const { tree } = render();
    expect(byId(tree, 'photo-tool-cover').props.accessibilityState).toEqual({ selected: true });
    tap(tree, 'photo-tool-draw');
    expect(byId(tree, 'photo-tool-draw').props.accessibilityState).toEqual({ selected: true });
    expect(byId(tree, 'photo-tool-cover').props.accessibilityState).toEqual({ selected: false });
  });

  describe('cover', () => {
    it('adds a box where the user drags', () => {
      const { tree } = render();
      drag(30, 15, [[60, 30]]);
      expect(covers(tree)).toEqual([{ left: 30, top: 15, width: 60, height: 30 }]);
    });

    it('works when dragging up and to the left', () => {
      const { tree } = render();
      drag(90, 45, [[-60, -30]]);
      expect(covers(tree)).toEqual([{ left: 30, top: 15, width: 60, height: 30 }]);
    });

    it('keeps boxes inside the picture', () => {
      const { tree } = render();
      drag(270, 135, [[500, 500]]);
      expect(covers(tree)).toEqual([{ left: 270, top: 135, width: 30, height: 15 }]);
    });

    it('ignores taps and tiny drags', () => {
      const { tree } = render();
      drag(30, 30, []);
      drag(30, 30, [[3, 3]]);
      expect(covers(tree)).toEqual([]);
    });

    it('stacks several boxes', () => {
      const { tree } = render();
      drag(0, 0, [[30, 30]]);
      drag(150, 75, [[30, 30]]);
      expect(covers(tree)).toHaveLength(2);
    });

    it('previews the box while dragging', () => {
      const { tree } = render();
      act(() => {
        pan.onPanResponderGrant!({ nativeEvent: { locationX: 0, locationY: 0 } } as any, {} as any);
      });
      act(() => {
        pan.onPanResponderMove!({} as any, { dx: 60, dy: 30 } as any);
      });
      expect(covers(tree)).toEqual([{ left: 0, top: 0, width: 60, height: 30 }]);
    });
  });

  describe('crop', () => {
    it('keeps one crop box, replaced by the next drag', () => {
      const { tree } = render();
      tap(tree, 'photo-tool-crop');
      drag(0, 0, [[150, 75]]);
      drag(30, 15, [[60, 30]]);
      const boxes = cropBoxes(tree);
      expect(boxes).toHaveLength(1);
      expect(round(boxes[0].props.style[1])).toEqual({ left: 30, top: 15, width: 60, height: 30 });
      expect(covers(tree)).toEqual([]);
    });
  });

  describe('draw', () => {
    it('records every point of a stroke', () => {
      const { tree } = render();
      tap(tree, 'photo-tool-draw');
      drag(0, 0, [[30, 15], [60, 30], [90, 15]]);
      const lines = tree.root.findAllByType(Polyline);
      expect(lines).toHaveLength(1);
      expect(lines[0].props.points).toBe('0,0 30,15 60,30 90,15');
    });

    it('keeps separate strokes', () => {
      const { tree } = render();
      tap(tree, 'photo-tool-draw');
      drag(0, 0, [[30, 30]]);
      drag(100, 100, [[10, 10]]);
      expect(tree.root.findAllByType(Polyline)).toHaveLength(2);
    });
  });

  describe('undo', () => {
    it('is disabled with nothing to undo', () => {
      const { tree } = render();
      expect(byId(tree, 'photo-undo').props.disabled).toBe(true);
    });

    it('clears covers, strokes and crop', () => {
      const { tree } = render();
      drag(0, 0, [[60, 30]]);
      tap(tree, 'photo-tool-draw');
      drag(0, 0, [[60, 30]]);
      tap(tree, 'photo-tool-crop');
      drag(0, 0, [[60, 30]]);
      expect(byId(tree, 'photo-undo').props.disabled).toBe(false);
      tap(tree, 'photo-undo');
      expect(covers(tree)).toEqual([]);
      expect(tree.root.findAllByType(Polyline)).toHaveLength(0);
      expect(cropBoxes(tree)).toHaveLength(0);
      expect(byId(tree, 'photo-undo').props.disabled).toBe(true);
    });
  });

  describe('apply', () => {
    it('returns the original picture when nothing changed', async () => {
      const { tree, onApply } = render();
      await tapAsync(tree, 'photo-apply');
      expect(mockEdit).not.toHaveBeenCalled();
      expect(onApply).toHaveBeenCalledWith(PHOTO);
    });

    it('renders the marks into a new JPEG', async () => {
      const { tree, onApply } = render();
      drag(30, 15, [[60, 30]]);
      await tapAsync(tree, 'photo-apply');
      const [base64, edits] = mockEdit.mock.calls[0];
      expect(base64).toBe(PHOTO.base64);
      expect(edits.strokes).toEqual([]);
      expect(edits.covers.map(round)).toEqual([{ x: 0.1, y: 0.1, width: 0.2, height: 0.2 }]);
      const result = onApply.mock.calls[0][0];
      expect(result.mimeType).toBe('image/jpeg');
      expect(result.uri).toBe(`data:image/jpeg;base64,${result.base64}`);
    });

    it('includes the crop when set', async () => {
      const { tree } = render();
      tap(tree, 'photo-tool-crop');
      drag(0, 0, [[150, 75]]);
      await tapAsync(tree, 'photo-apply');
      expect(round(mockEdit.mock.calls[0][1].crop)).toEqual({ x: 0, y: 0, width: 0.5, height: 0.5 });
    });

    it('shows an error and stays open when editing fails', async () => {
      mockEdit.mockRejectedValueOnce(new Error('editFailed'));
      const { tree, onApply } = render();
      drag(30, 15, [[60, 30]]);
      await tapAsync(tree, 'photo-apply');
      expect(onApply).not.toHaveBeenCalled();
      expect(texts(tree)).toContain(t('evesense.chat.photo.failed'));
    });
  });

  describe('rotate', () => {
    it('bakes in the marks, then turns the picture 90°', async () => {
      const { tree } = render();
      drag(30, 15, [[60, 30]]);
      await tapAsync(tree, 'photo-rotate');
      expect(mockEdit).toHaveBeenCalledTimes(2);
      expect(mockEdit.mock.calls[0][1]).toMatchObject({ rotate: 0, covers: [expect.any(Object)] });
      expect(mockEdit.mock.calls[1][1]).toEqual({ rotate: 90 });
      // The turn works on the picture with the marks already drawn in.
      expect(mockEdit.mock.calls[1][0]).toMatch(/^edited/);
      expect(covers(tree)).toEqual([]);
    });

    it('measures the turned picture again', async () => {
      const { tree } = render();
      const calls = (Image.getSize as jest.Mock).mock.calls.length;
      await tapAsync(tree, 'photo-rotate');
      expect((Image.getSize as jest.Mock).mock.calls.length).toBe(calls + 1);
      expect((Image.getSize as jest.Mock).mock.calls[calls][0]).toMatch(/^data:image\/jpeg;base64,/);
    });

    it('applies the rotated picture', async () => {
      const { tree, onApply } = render();
      await tapAsync(tree, 'photo-rotate');
      await tapAsync(tree, 'photo-apply');
      expect(onApply.mock.calls[0][0].mimeType).toBe('image/jpeg');
    });
  });

  describe('scan', () => {
    it('passes recognised text on', async () => {
      mockOcr.mockResolvedValue('  Total 120.000  ');
      const { tree, onText } = render();
      await tapAsync(tree, 'photo-scan');
      expect(onText).toHaveBeenCalledWith('Total 120.000');
      expect(texts(tree)).toContain(t('evesense.chat.photo.scanned'));
    });

    it('says when there is no text', async () => {
      mockOcr.mockResolvedValue('   ');
      const { tree, onText } = render();
      await tapAsync(tree, 'photo-scan');
      expect(onText).not.toHaveBeenCalled();
      expect(texts(tree)).toContain(t('evesense.chat.photo.noText'));
    });

    it('reports a scan failure', async () => {
      mockOcr.mockRejectedValue(new Error('ocrUnavailable'));
      const { tree } = render();
      await tapAsync(tree, 'photo-scan');
      expect(texts(tree)).toContain(t('evesense.chat.photo.failed'));
    });

    it('disables tools while busy', async () => {
      let finish!: (text: string) => void;
      mockOcr.mockReturnValue(new Promise<string>(resolve => (finish = resolve)));
      const { tree } = render();
      let pending!: Promise<void>;
      act(() => {
        pending = byId(tree, 'photo-scan').props.onPress();
      });
      expect(byId(tree, 'photo-rotate').props.disabled).toBe(true);
      expect(byId(tree, 'photo-scan').props.disabled).toBe(true);
      await act(async () => {
        finish('');
        await pending;
      });
      expect(byId(tree, 'photo-scan').props.disabled).toBe(false);
    });
  });

  it('closes', () => {
    const { tree, onClose } = render();
    const close = tree.root.findAll(node => node.props.accessibilityLabel === t('evesense.chat.close') && node.props.onPress)[0];
    act(() => {
      close.props.onPress();
    });
    expect(onClose).toHaveBeenCalled();
  });
});
