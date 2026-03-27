import { useState, useCallback, RefObject } from "react";

interface UseCameraReturn {
  stream: MediaStream | null;
  isActive: boolean;
  startCamera: () => Promise<void>;
  stopCamera: () => void;
  capturePhoto: (canvasRef: RefObject<HTMLCanvasElement>) => string | null;
  switchCamera: () => Promise<void>;
  facingMode: 'user' | 'environment';
  error: string | null;
}

export function useCamera(videoRef: RefObject<HTMLVideoElement>): UseCameraReturn {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async (mode?: 'user' | 'environment') => {
    try {
      setError(null);
      const targetMode = mode || facingMode;
      console.log("Starting camera with facingMode:", targetMode);
      
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { 
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: targetMode
        },
        audio: false
      });

      console.log("Camera stream obtained:", mediaStream);
      
      if (videoRef.current) {
        console.log("Setting video source...");
        const video = videoRef.current;
        video.srcObject = mediaStream;
        
        // Wait for video metadata to load and then play
        const handleLoadedMetadata = () => {
          console.log("Video metadata loaded");
          video.play().then(() => {
            console.log("Video playing successfully");
            setIsActive(true);
          }).catch(err => {
            console.error("Error playing video:", err);
            setError("Failed to play video stream");
          });
        };
        
        video.onloadedmetadata = handleLoadedMetadata;
        
        // Force play attempt after a short delay
        setTimeout(() => {
          if (video.readyState >= 1) {
            handleLoadedMetadata();
          }
        }, 500);
        
        setStream(mediaStream);
      } else {
        console.error("Video element not available, waiting for mount...");
        setError("Preparando vista previa...");
        // Store the stream temporarily and wait for the element
        setStream(mediaStream);
        
        // Retry more frequently with shorter intervals
        const retryInterval = setInterval(() => {
          if (videoRef.current) {
            console.log("Video element found, setting up stream...");
            clearInterval(retryInterval);
            videoRef.current.srcObject = mediaStream;
            
            const handleLoadedMetadata = () => {
              console.log("Video metadata loaded on retry");
              if (videoRef.current) {
                videoRef.current.play().then(() => {
                  console.log("Video playing successfully on retry");
                  setIsActive(true);
                  setError(null);
                }).catch(err => {
                  console.error("Error playing video on retry:", err);
                  setError("Error al reproducir video");
                });
              }
            };
            
            videoRef.current.onloadedmetadata = handleLoadedMetadata;
            
            setTimeout(() => {
              if (videoRef.current && videoRef.current.readyState >= 1) {
                handleLoadedMetadata();
              }
            }, 100);
          }
        }, 50); // Check every 50ms
        
        // Give up after 3 seconds
        setTimeout(() => {
          clearInterval(retryInterval);
          if (!isActive) {
            setError("No se pudo inicializar la cámara");
          }
        }, 3000);
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      if (err instanceof Error) {
        if (err.name === 'NotAllowedError') {
          setError("Camera access denied. Please allow camera permissions and try again.");
        } else if (err.name === 'NotFoundError') {
          setError("No camera found. Please connect a camera and try again.");
        } else {
          setError("Failed to access camera. Please check your device and try again.");
        }
      } else {
        setError("Failed to access camera. Please check your device and try again.");
      }
    }
  }, [videoRef, facingMode]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
      setIsActive(false);
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
    }
  }, [stream, videoRef]);

  const switchCamera = useCallback(async () => {
    console.log("Switching camera...");
    // Stop current stream
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
    }
    
    // Toggle facing mode
    const newMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(newMode);
    
    // Restart camera with new mode
    await startCamera(newMode);
  }, [stream, facingMode, startCamera]);

  const capturePhoto = useCallback((canvasRef: RefObject<HTMLCanvasElement>) => {
    if (!videoRef.current || !canvasRef.current || !isActive) {
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) {
      return null;
    }

    // Calculate crop dimensions to match vertical aspect ratio (9:16)
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    const targetAspectRatio = 9 / 16; // Width / Height
    
    let cropWidth, cropHeight, cropX, cropY;
    
    // Determine crop area to maintain 9:16 aspect ratio
    if (videoWidth / videoHeight > targetAspectRatio) {
      // Video is too wide, crop horizontally
      cropHeight = videoHeight;
      cropWidth = cropHeight * targetAspectRatio;
      cropX = (videoWidth - cropWidth) / 2;
      cropY = 0;
    } else {
      // Video is too tall, crop vertically  
      cropWidth = videoWidth;
      cropHeight = cropWidth / targetAspectRatio;
      cropX = 0;
      cropY = (videoHeight - cropHeight) / 2;
    }

    // Set canvas to output dimensions (maintain 9:16 ratio)
    canvas.width = 720; // 9:16 at reasonable resolution
    canvas.height = 1280;

    // Draw the cropped video frame to canvas
    context.drawImage(
      video,
      cropX, cropY, cropWidth, cropHeight, // Source crop area
      0, 0, canvas.width, canvas.height    // Destination canvas area
    );

    console.log(`Captured photo: ${canvas.width}x${canvas.height}, cropped from ${videoWidth}x${videoHeight}`);

    // Convert to data URL with high quality for better AI results
    return canvas.toDataURL('image/jpeg', 0.95);
  }, [videoRef, isActive]);

  return {
    stream,
    isActive,
    startCamera,
    stopCamera,
    capturePhoto,
    switchCamera,
    facingMode,
    error
  };
}
