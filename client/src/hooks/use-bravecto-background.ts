import { useState, useEffect } from 'react';

export function useBravectoBackground() {
  const [interfaceBackgroundImage, setInterfaceBackgroundImage] = useState<string>("");
  const [customTexts, setCustomTexts] = useState({
    heroTitle: "⚡ AI Image Transformation",
    heroSubtitle: "Transform your images with powerful AI technology",
    methodSelectionTitle: "📸 Select Your Input Method",
    cameraOptionTitle: "📸 Camera Capture",
    cameraOptionDesc: "Take a photo instantly",
    uploadOptionTitle: "📁 File Upload",
    uploadOptionDesc: "Import image from your device",
    mobileOptionTitle: "📱 Mobile Upload",
    mobileOptionDesc: "Direct connection via QR code"
  });
  const [customColors, setCustomColors] = useState({
    cameraColor: "#ffd700", // gold
    uploadColor: "#cd7f32", // bronze  
    mobileColor: "#b8860b"  // dark goldenrod
  });

  useEffect(() => {
    // Load texts and colors from database, backgrounds from localStorage
    const loadConfiguration = async () => {
      try {
        // Load texts and colors from database
        const response = await fetch('/api/bravecto-config');
        if (response.ok) {
          const config = await response.json();
          if (config) {
            setCustomTexts(config.customTexts || {
              heroTitle: "⚡ AI Image Transformation",
              heroSubtitle: "Transform your images with powerful AI technology",
              methodSelectionTitle: "📸 Select Your Input Method",
              cameraOptionTitle: "📸 Camera Capture",
              cameraOptionDesc: "Take a photo instantly",
              uploadOptionTitle: "📁 File Upload",
              uploadOptionDesc: "Import image from your device",
              mobileOptionTitle: "📱 Mobile Upload",
              mobileOptionDesc: "Direct connection via QR code"
            });
            setCustomColors(config.customColors || {
              cameraColor: "#ffd700",
              uploadColor: "#cd7f32", 
              mobileColor: "#b8860b"
            });
          }
        }
      } catch (error) {
        console.log('Database config unavailable for texts/colors');
      }
      
      // Load background from separate localStorage item
      try {
        const interfaceImg = localStorage.getItem('interface-background-image');
        if (interfaceImg) {
          setInterfaceBackgroundImage(interfaceImg);
        }
      } catch (error) {
        console.error('Error loading interface background:', error);
      }
    };
    
    loadConfiguration();

    // Listen for config changes
    const handleStorageChange = async () => {
      try {
        // Load texts and colors from database
        const response = await fetch('/api/bravecto-config');
        if (response.ok) {
          const config = await response.json();
          if (config) {
            setCustomTexts(config.customTexts || {
              heroTitle: "⚡ AI Image Transformation",
              heroSubtitle: "Transform your images with powerful AI technology",
              methodSelectionTitle: "📸 Select Your Input Method",
              cameraOptionTitle: "📸 Camera Capture",
              cameraOptionDesc: "Take a photo instantly",
              uploadOptionTitle: "📁 File Upload",
              uploadOptionDesc: "Import image from your device",
              mobileOptionTitle: "📱 Mobile Upload",
              mobileOptionDesc: "Direct connection via QR code"
            });
            setCustomColors(config.customColors || {
              cameraColor: "#ffd700",
              uploadColor: "#cd7f32", 
              mobileColor: "#b8860b"
            });
          }
        }
      } catch (error) {
        console.log('Database config unavailable for texts/colors');
      }
      
      // Load background from separate localStorage item
      try {
        const interfaceImg = localStorage.getItem('interface-background-image');
        if (interfaceImg) {
          setInterfaceBackgroundImage(interfaceImg);
        }
      } catch (error) {
        console.error('Error loading interface background:', error);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom events when config is updated in the same tab
    window.addEventListener('bravecto-config-updated', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('bravecto-config-updated', handleStorageChange);
    };
  }, []);

  const getBackgroundStyle = () => {
    if (interfaceBackgroundImage) {
      return {
        backgroundImage: `url(${interfaceBackgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      };
    }
    
    // Default Greek marble/gold gradient background
    return {
      background: 'linear-gradient(135deg, #f4f1e8 0%, #d4af37 20%, #cd7f32 40%, #b8860b 60%, #8b4513 80%, #654321 100%)',
      backgroundImage: `radial-gradient(circle at 20% 50%, rgba(212, 175, 55, 0.2) 0%, transparent 50%), 
                        radial-gradient(circle at 80% 20%, rgba(205, 127, 50, 0.2) 0%, transparent 50%), 
                        radial-gradient(circle at 40% 80%, rgba(184, 134, 11, 0.2) 0%, transparent 50%)`,
    };
  };

  return {
    interfaceBackgroundImage,
    customTexts,
    customColors,
    getBackgroundStyle,
  };
}