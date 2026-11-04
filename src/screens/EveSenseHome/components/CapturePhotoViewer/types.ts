export interface CapturePhotoViewerProps {
  uri: string;
  editable: boolean;
  onClose: () => void;
  onRetake: () => void;
  onReplace: () => void;
}
