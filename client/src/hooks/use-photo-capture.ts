/**
 * usePhotoCapture - Unified photo input from camera, file upload, or mobile.
 *
 * Combines the logic that was duplicated across all experience pages
 * for handling the three input methods.
 */

import { useState, useCallback, useRef, RefObject } from 'react';
import { useCamera } from './use-camera';
import { useMobileUploads } from './use-mobile-uploads';

export interface UsePhotoCaptureReturn {
  // Camera
  videoRef: RefObject<HTMLVideoElement>;
  canvasRef: RefObject<HTMLCanvasElement>;
  cameraStream: MediaStream | null;
  isCameraActive: boolean;
  cameraError: string | null;
  facingMode: 'user' | 'environment';
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  switchCamera: () => Promise<void>;
  captureFromCamera: () => string | null;

  // File upload
  fileInputRef: RefObject<HTMLInputElement>;
  triggerFileUpload: () => void;
  handleFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;

  // Mobile uploads
  mobileUploads: Array<{ id: string; imageData: string; timestamp: number; deviceInfo: string }>;
  isMobileConnected: boolean;
  selectMobileUpload: (imageData: string) => void;
  deleteMobileUpload: (id: string) => void;
  selectedMobileUploadId: string | null;

  // Unified
  capturedImage: string | null;
  setCapturedImage: (img: string | null) => void;
  clearCapture: () => void;
  /** The method used to capture: 'camera' | 'upload' | 'mobile' | null */
  captureMethod: 'camera' | 'upload' | 'mobile' | null;
}

export function usePhotoCapture(): UsePhotoCaptureReturn {
  const videoRef = useRef<HTMLVideoElement>(null!);
  const canvasRef = useRef<HTMLCanvasElement>(null!);
  const fileInputRef = useRef<HTMLInputElement>(null!);

  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [captureMethod, setCaptureMethod] = useState<'camera' | 'upload' | 'mobile' | null>(null);
  const [selectedMobileUploadId, setSelectedMobileUploadId] = useState<string | null>(null);

  // Camera hook
  const camera = useCamera(videoRef);

  // Mobile uploads hook
  const mobile = useMobileUploads(true);

  // Camera capture
  const captureFromCamera = useCallback((): string | null => {
    const imageData = camera.capturePhoto(canvasRef);
    if (imageData) {
      setCapturedImage(imageData);
      setCaptureMethod('camera');
    }
    return imageData;
  }, [camera]);

  // File upload
  const triggerFileUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) return;
    if (file.size > 10 * 1024 * 1024) return; // 10MB limit

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setCapturedImage(dataUrl);
      setCaptureMethod('upload');
    };
    reader.readAsDataURL(file);
  }, []);

  // Mobile selection
  const selectMobileUpload = useCallback((imageData: string) => {
    setCapturedImage(imageData);
    setCaptureMethod('mobile');
    // Find the upload ID
    const upload = mobile.uploads.find(u => u.imageData === imageData);
    if (upload) setSelectedMobileUploadId(upload.id);
  }, [mobile.uploads]);

  // Clear
  const clearCapture = useCallback(() => {
    setCapturedImage(null);
    setCaptureMethod(null);
    setSelectedMobileUploadId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  return {
    // Camera
    videoRef,
    canvasRef,
    cameraStream: camera.stream,
    isCameraActive: camera.isActive,
    cameraError: camera.error,
    facingMode: camera.facingMode,
    startCamera: camera.startCamera,
    stopCamera: camera.stopCamera,
    switchCamera: camera.switchCamera,
    captureFromCamera,

    // File
    fileInputRef,
    triggerFileUpload,
    handleFileChange,

    // Mobile
    mobileUploads: mobile.uploads,
    isMobileConnected: mobile.isConnected,
    selectMobileUpload,
    deleteMobileUpload: mobile.deleteUpload,
    selectedMobileUploadId,

    // Unified
    capturedImage,
    setCapturedImage,
    clearCapture,
    captureMethod,
  };
}
