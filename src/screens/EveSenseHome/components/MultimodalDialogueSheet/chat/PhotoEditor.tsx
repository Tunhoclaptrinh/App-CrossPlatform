import React, { useMemo, useRef, useState } from 'react';
import { Image, PanResponder, TouchableOpacity, View, type LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import Svg, { Polyline } from 'react-native-svg';
import { Crop, EyeOff, PenLine, RotateCw, ScanText, Undo2 } from 'lucide-react-native';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { editImage, recognizeText, type ImageBox, type ImageEdits } from '@/services/device/captureTools';
import type { ImageAttachment } from '@/services/evesense/media';
import { Panel } from './parts';
import type { ChatStyles } from './styles';

type Tool = 'crop' | 'cover' | 'draw';
type Point = { x: number; y: number };

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const toBox = (from: Point, to: Point): ImageBox => ({
  x: Math.min(from.x, to.x),
  y: Math.min(from.y, to.y),
  width: Math.abs(to.x - from.x),
  height: Math.abs(to.y - from.y),
});

/** Rotate, crop, cover and draw. Marks are fractions of the shown picture. */
export const PhotoEditor: React.FC<{
  styles: ChatStyles;
  image: ImageAttachment;
  onApply: (image: ImageAttachment) => void;
  onText: (text: string) => void;
  onClose: () => void;
}> = ({ styles, image, onApply, onText, onClose }) => {
  const { t } = useTranslation();
  const [working, setWorking] = useState(image);
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [tool, setTool] = useState<Tool>('cover');
  const [covers, setCovers] = useState<ImageBox[]>([]);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [crop, setCrop] = useState<ImageBox>();
  const [live, setLive] = useState<Point[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  React.useEffect(() => {
    Image.getSize(working.uri, (width, height) => setSize({ width, height }), () => undefined);
  }, [working.uri]);

  // The picture as drawn with "contain" inside the stage.
  const scale = Math.min(stage.width / size.width, stage.height / size.height) || 0;
  const frame = { width: size.width * scale, height: size.height * scale };
  const state = useRef({ frame, tool, live });
  state.current = { frame, tool, live };
  const start = useRef<Point>({ x: 0, y: 0 });

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: event => {
          const { frame: box } = state.current;
          start.current = { x: clamp(event.nativeEvent.locationX / box.width), y: clamp(event.nativeEvent.locationY / box.height) };
          setLive([start.current]);
        },
        onPanResponderMove: (_, gesture) => {
          const { frame: box, tool: current } = state.current;
          const next = { x: clamp(start.current.x + gesture.dx / box.width), y: clamp(start.current.y + gesture.dy / box.height) };
          setLive(points => (current === 'draw' ? [...points, next] : [start.current, next]));
        },
        onPanResponderRelease: () => {
          const { tool: current, live: points } = state.current;
          if (points.length > 1) {
            if (current === 'draw') setStrokes(list => [...list, points]);
            else {
              const box = toBox(points[0], points[points.length - 1]);
              if (box.width > 0.02 && box.height > 0.02) {
                if (current === 'crop') setCrop(box);
                else setCovers(list => [...list, box]);
              }
            }
          }
          setLive([]);
        },
      }),
    [],
  );

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await work();
    } catch {
      setMessage(t('evesense.chat.photo.failed'));
    } finally {
      setBusy(false);
    }
  };
  const render = async (edits: ImageEdits): Promise<ImageAttachment> => {
    const result = await editImage(working.base64, edits);
    return { base64: result.base64, mimeType: 'image/jpeg', uri: `data:image/jpeg;base64,${result.base64}` };
  };
  const marks = (): ImageEdits => ({ covers, strokes, ...(crop ? { crop } : null) });
  const pending = covers.length > 0 || strokes.length > 0 || crop !== undefined;
  const reset = () => {
    setCovers([]);
    setStrokes([]);
    setCrop(undefined);
  };

  const boxes = [...covers, ...(tool === 'cover' && live.length > 1 ? [toBox(live[0], live[live.length - 1])] : [])];
  const cropBox = tool === 'crop' && live.length > 1 ? toBox(live[0], live[live.length - 1]) : crop;
  const px = (box: ImageBox) => ({ left: box.x * frame.width, top: box.y * frame.height, width: box.width * frame.width, height: box.height * frame.height });
  const lines = [...strokes, ...(tool === 'draw' && live.length > 1 ? [live] : [])];
  const tools = [
    { id: 'crop' as const, icon: Crop },
    { id: 'cover' as const, icon: EyeOff },
    { id: 'draw' as const, icon: PenLine },
  ];

  return (
    <Panel
      styles={styles}
      full
      fixed
      title={t('evesense.chat.photo.title')}
      subtitle={`${Math.ceil((working.base64.length * 3) / 4 / 1024)} KB · ${t(`evesense.chat.photo.hints.${tool}`)}`}
      closeLabel={t('evesense.chat.close')}
      onClose={onClose}
      testID="photo-editor"
    >
      <View
        style={styles.photoStage}
        onLayout={(event: LayoutChangeEvent) => setStage(event.nativeEvent.layout)}
      >
        <View style={frame} {...responder.panHandlers}>
          <Image source={{ uri: working.uri }} style={styles.stageImage} resizeMode="contain" />
          {boxes.map((box, index) => (
            <View key={index} pointerEvents="none" style={[styles.cover, px(box)]} />
          ))}
          <Svg style={styles.stageOverlay} pointerEvents="none">
            {lines.map((points, index) => (
              <Polyline
                key={index}
                points={points.map(point => `${point.x * frame.width},${point.y * frame.height}`).join(' ')}
                fill="none"
                stroke={styles.penColor}
                strokeWidth={3}
              />
            ))}
          </Svg>
          {cropBox && <View pointerEvents="none" style={[styles.cropBox, px(cropBox)]} />}
        </View>
      </View>
      {message ? <AppText style={styles.centerText} accessibilityRole="alert">{message}</AppText> : null}
      <View style={styles.toolBar}>
        <TouchableOpacity testID="photo-rotate" accessibilityRole="button" disabled={busy} style={styles.tool}
          onPress={() => run(async () => { const next = await render({ ...marks(), rotate: 0 }); reset(); const turned = await editImage(next.base64, { rotate: 90 }); setWorking({ base64: turned.base64, mimeType: 'image/jpeg', uri: `data:image/jpeg;base64,${turned.base64}` }); })}>
          <View style={styles.iconButton}>
            <RotateCw size={22} color={styles.accent} />
          </View>
          <AppText style={styles.muted}>{t('evesense.chat.photo.rotate')}</AppText>
        </TouchableOpacity>
        {tools.map(({ id, icon: Icon }) => (
          <TouchableOpacity key={id} testID={`photo-tool-${id}`} accessibilityRole="button" accessibilityState={{ selected: tool === id }} style={styles.tool} onPress={() => setTool(id)}>
            <View style={styles.iconButton}>
              <Icon size={22} color={tool === id ? styles.accent : styles.icon} />
            </View>
            <AppText style={[styles.muted, tool === id && styles.choiceLabelOn]}>{t(`evesense.chat.photo.${id}`)}</AppText>
          </TouchableOpacity>
        ))}
        <TouchableOpacity testID="photo-scan" accessibilityRole="button" disabled={busy} style={styles.tool}
          onPress={() => run(async () => {
            const text = (await recognizeText(working.base64)).trim();
            if (text) onText(text);
            setMessage(t(text ? 'evesense.chat.photo.scanned' : 'evesense.chat.photo.noText'));
          })}>
          <View style={styles.iconButton}>
            <ScanText size={22} color={styles.accent} />
          </View>
          <AppText style={styles.muted}>{t('evesense.chat.scan')}</AppText>
        </TouchableOpacity>
        <TouchableOpacity testID="photo-undo" accessibilityRole="button" disabled={!pending} style={[styles.tool, !pending && styles.disabled]} onPress={reset}>
          <View style={styles.iconButton}>
            <Undo2 size={22} color={styles.accent} />
          </View>
          <AppText style={styles.muted}>{t('evesense.chat.photo.undo')}</AppText>
        </TouchableOpacity>
      </View>
      <AppButton
        testID="photo-apply"
        borderRadius={BorderRadius.md}
        style={styles.primaryButton}
        title={t('evesense.chat.photo.use')}
        loading={busy}
        onPress={() => run(async () => onApply(pending ? await render(marks()) : working))}
      />
    </Panel>
  );
};
