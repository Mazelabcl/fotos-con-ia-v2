# Bravecto Version - Theme Configurations

This document contains pre-configured themes for the Bravecto Version interface, allowing quick deployment for different event types.

## Space/Futuristic Theme (Current Default)

### Visual Design
- **Color Scheme**: Blue/purple space gradients with cosmic backgrounds
- **Primary Colors**: Cyan (#00f5ff) for solo mode, Emerald (#10b981) for pet mode
- **Background**: Starfield with aurora effects, cosmic nebula patterns
- **Typography**: Futuristic, space-themed terminology

### Default Prompts Configuration

#### Solo Transformations (Cyan Theme)
1. "Transform the subject into a space explorer in a futuristic spacesuit, standing on an alien planet with multiple moons in the background. Maintain the subject's face and pose exactly as the original image."
2. "Insert the subject as an astronaut commander on a space station overlooking Earth. Include high-tech control panels and cosmic views. Maintain the subject's face and pose exactly as the original image."
3. "Transform the subject into a cyberpunk space pilot in a sleek spacecraft cockpit with holographic displays. Maintain the subject's face and pose exactly as the original image."
4. "Depict the subject as a galactic warrior in advanced armor, standing on a crystalline alien world with twin suns. Maintain the subject's face and pose exactly as the original image."
5. "Transform the subject into a space colony commander in a futuristic city dome on Mars. Include red planet landscape and Earth in the sky. Maintain the subject's face and pose exactly as the original image."
6. "Insert the subject as an interstellar ambassador in elegant space-age attire, in a grand cosmic council chamber. Maintain the subject's face and pose exactly as the original image."

#### Pet Transformations (Emerald Theme)
1. "Transform the subject and their pet into space explorers in matching futuristic spacesuits, standing on an alien planet with multiple moons in the background. Maintain both the subject's and pet's appearance exactly as the original image."
2. "Insert the subject and their pet as astronaut crew members on a space station overlooking Earth. Include high-tech environment and cosmic views. Maintain both the subject's and pet's appearance exactly as the original image."
3. "Transform the subject and their pet into cyberpunk space pilots in a sleek spacecraft with holographic displays. Maintain both the subject's and pet's appearance exactly as the original image."
4. "Depict the subject and their pet as galactic explorers in advanced gear, on a crystalline alien world with twin suns. Maintain both the subject's and pet's appearance exactly as the original image."
5. "Transform the subject and their pet into space colony residents in a futuristic city dome on Mars. Include red planet landscape and Earth in the sky. Maintain both the subject's and pet's appearance exactly as the original image."
6. "Insert the subject and their pet as interstellar travelers in elegant space-age setting, in a grand cosmic environment. Maintain both the subject's and pet's appearance exactly as the original image."

### UI Text Labels (Spanish)
- **Method Selection**: "Selecciona tu Método"
- **Camera Button**: "Escáner Biométrico"
- **Upload Button**: "Transferencia de Datos"  
- **Mobile QR**: "Red Cuántica Móvil"
- **Pet Toggle**: "¿Viajas con Compañero?" (Solo: "Explorador Solitario", Con mascota: "Expedición Conjunta")
- **Processing Messages**: "Procesando en laboratorio cuántico...", "Moldeando realidades...", "Sincronizando dimensiones..."

### Technical Configuration
- **Model**: Flux Kontext Pro (default)
- **Aspect Ratio**: match_input_image
- **Safety Tolerance**: 1
- **Background Replacement**: Optional cosmic backgrounds
- **Theme Colors**: Blue/purple gradients, holographic effects

### CSS Custom Properties
```css
:root {
  --bravecto-primary: #00f5ff; /* Cyan for solo */
  --bravecto-secondary: #10b981; /* Emerald for pet */
  --bravecto-bg: radial-gradient(circle at center, #1e1b4b 0%, #0f0f23 100%);
  --bravecto-accent: #7c3aed; /* Purple accent */
  --bravecto-text: #ffffff;
  --bravecto-text-muted: #a1a1aa;
}
```

---

## Greek/Ancient Theme (To Be Implemented)

### Visual Design Concept
- **Color Scheme**: Gold/marble white with classical elements
- **Primary Colors**: Gold (#ffd700) for solo mode, Bronze (#cd7f32) for pet mode  
- **Background**: Ancient Greek architecture, marble columns, Mediterranean landscapes
- **Typography**: Classical, elegant serif fonts

### Proposed Prompts Configuration

#### Solo Transformations (Gold Theme)
1. "Transform the subject into a heroic figure from Ancient Greece wearing traditional armor, standing in a dramatic Greek battlefield. Maintain the subject's face and pose exactly as the original image."
2. "Insert the subject into Mount Olympus as a demigod or divine figure. Surround with ancient Greek architecture and glowing aura. Maintain the subject's face and pose exactly as the original image."
3. "Transform the subject into a marble statue displayed in an ancient Greek temple. Keep facial features and pose intact."
4. "Transform the subject into a Greek philosopher in the Athenian Agora, dressed in traditional toga, with scrolls and marble columns. Maintain the subject's face and pose exactly as the original image."
5. "Depict the subject as a powerful Greek god or goddess, surrounded by clouds and lightning above a temple. Maintain the subject's face and pose exactly as the original image."
6. "Transform the subject into an ancient Greek athlete participating in Olympic games, with stadium and cheering crowds. Maintain the subject's face and pose exactly as the original image."

#### Pet Transformations (Bronze Theme)
1. "Transform the subject and their pet into heroic figures from Ancient Greece, both wearing traditional armor in a Greek battlefield. Maintain both appearances exactly as the original image."
2. "Insert the subject and their pet into Mount Olympus as divine companions. Surround with ancient Greek architecture. Maintain both appearances exactly as the original image."
3. "Transform the subject and their pet into marble statues displayed in an ancient Greek temple. Keep all features and poses intact."
4. "Transform the subject and their pet into Greek citizens in the Athenian Agora, with traditional clothing and marble columns. Maintain both appearances exactly as the original image."
5. "Depict the subject and their pet as mythological figures, surrounded by clouds above a Greek temple. Maintain both appearances exactly as the original image."
6. "Transform the subject and their pet into ancient Greek participants in ceremonial games. Maintain both appearances exactly as the original image."

### Proposed UI Text Labels (Spanish)
- **Method Selection**: "Selecciona tu Método"
- **Camera Button**: "Cámara del Oráculo"
- **Upload Button**: "Pergamino Digital"
- **Mobile QR**: "Tableta Antigua"
- **Pet Toggle**: "¿Viajas con Compañero?" (Solo: "Héroe Solitario", Con mascota: "Dúo Épico")
- **Processing Messages**: "Forjando en el Olimpo...", "Esculpiendo mármol divino...", "Invocando a las musas..."

### Proposed CSS Custom Properties
```css
:root {
  --bravecto-primary: #ffd700; /* Gold for solo */
  --bravecto-secondary: #cd7f32; /* Bronze for pet */
  --bravecto-bg: linear-gradient(135deg, #f4f1e8 0%, #e8dcc0 100%);
  --bravecto-accent: #8b4513; /* Saddle brown accent */
  --bravecto-text: #2c1810;
  --bravecto-text-muted: #8b7355;
}
```

---

## Implementation Notes

### Database Storage
All theme configurations are stored in the `bravectoConfigurations` table with the following structure:
- Solo/Pet prompts arrays
- Custom UI text labels
- Color schemes and visual settings  
- Background images and replacement options
- Model and processing settings

### Theme Switching Process
1. Save current configuration to database with descriptive name
2. Load new theme configuration
3. Update all UI elements and prompt sets
4. Test processing with sample images
5. Document any theme-specific optimizations

### Future Theme Ideas
- **Corporate/Professional**: Business attire, office environments
- **Fantasy/Medieval**: Knights, castles, magical elements
- **Retro/Vintage**: 1950s, vintage aesthetics, classic cars
- **Tropical/Beach**: Island paradise, summer themes
- **Winter/Holiday**: Snow scenes, festive elements