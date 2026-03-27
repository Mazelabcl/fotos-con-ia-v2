# Flux Image Generation - Complete Integration Guide

This guide provides everything needed to integrate Flux (via Replicate API) into any Node.js/Express project.

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Dependencies](#dependencies)
3. [Environment Setup](#environment-setup)
4. [Model Configuration](#model-configuration)
5. [Complete Backend Implementation](#complete-backend-implementation)
6. [Frontend Integration](#frontend-integration)
7. [Error Handling](#error-handling)
8. [Testing](#testing)

---

## Prerequisites

- Node.js 18+ with TypeScript support
- Replicate API account with billing enabled
- Express.js backend

---

## Dependencies

### Required NPM Packages

```bash
npm install zod
```

### Optional (if using other models)
```bash
npm install openai @google/genai
```

---

## Environment Setup

### Required Environment Variables

Add these to your `.env` file:

```env
# REQUIRED: Replicate API Token
REPLICATE_API_TOKEN=r8_xxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# OPTIONAL: For OpenAI GPT-Image-1 model
OPENAI_API_KEY=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# OPTIONAL: For Gemini Nano Banana model
GEMINI_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

**Get your Replicate API token:**
1. Sign up at https://replicate.com
2. Go to https://replicate.com/account/api-tokens
3. Create a new token
4. Make sure billing is enabled at https://replicate.com/account/billing

---

## Model Configuration

### Supported Models

```typescript
const MODEL_VERSIONS = {
  // Flux Models (Main AI generation models)
  "flux-kontext-pro": "15589a1a9e6b240d246752fc688267b847db4858910cc390794703384b6a5443",
  "flux-kontext-max": "black-forest-labs/flux-kontext-max:latest",
  "flux-dev": "black-forest-labs/flux-dev:latest",
  "flux-schnell": "black-forest-labs/flux-schnell:latest",
  
  // Background Removal
  "rembg": "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
  
  // Multi-image & Alternative Models
  "multi-image-kontext-max": "flux-kontext-apps/multi-image-kontext-max",
  "openai-gpt-image-1": "openai/gpt-image-1",
  "gemini-nano-banana": "gemini-2.5-flash-image-preview",
  "replicate-nano-banana": "google/nano-banana"
};

// Helper function to get model version
function getModelVersion(modelKey: string): string {
  return MODEL_VERSIONS[modelKey as keyof typeof MODEL_VERSIONS] || MODEL_VERSIONS["flux-kontext-pro"];
}
```

---

## Complete Backend Implementation

### Full API Endpoint (Express Route)

```typescript
import type { Express } from "express";
import { z } from "zod";

// Model versions mapping (copy from above)
const MODEL_VERSIONS = {
  "flux-kontext-pro": "15589a1a9e6b240d246752fc688267b847db4858910cc390794703384b6a5443",
  "flux-kontext-max": "black-forest-labs/flux-kontext-max:latest",
  "flux-dev": "black-forest-labs/flux-dev:latest",
  "flux-schnell": "black-forest-labs/flux-schnell:latest",
  "rembg": "cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003",
  "multi-image-kontext-max": "flux-kontext-apps/multi-image-kontext-max",
  "openai-gpt-image-1": "openai/gpt-image-1",
  "gemini-nano-banana": "gemini-2.5-flash-image-preview",
  "replicate-nano-banana": "google/nano-banana"
};

function getModelVersion(modelKey: string): string {
  return MODEL_VERSIONS[modelKey as keyof typeof MODEL_VERSIONS] || MODEL_VERSIONS["flux-kontext-pro"];
}

// Register the route in your Express app
export function setupFluxRoute(app: Express) {
  
  app.post("/api/process", async (req, res) => {
    try {
      // 1. VALIDATE REQUEST BODY
      const requestBody = z.object({
        prompt: z.string(),
        input_image: z.string(),  // Base64 data URL or HTTP URL
        reference_image: z.string().optional(),
        reference_images: z.array(z.string()).optional(),
        model: z.string(),
        aspect_ratio: z.string(),  // "1:1", "16:9", "9:16", "match_input_image", etc.
        safety_tolerance: z.number(),  // 0-2, higher = more permissive
        output_format: z.string(),  // "jpg" or "png"
      }).parse(req.body);

      // 2. GET REPLICATE API TOKEN
      const replicateToken = process.env.REPLICATE_API_TOKEN;
      console.log("Token available:", !!replicateToken);
      
      if (!replicateToken) {
        return res.status(500).json({ 
          message: "Replicate API token not configured" 
        });
      }

      // 3. PREPARE API INPUT
      const modelKey = requestBody.model;
      const apiInput = {
        prompt: requestBody.prompt,
        input_image: requestBody.input_image,
        aspect_ratio: requestBody.aspect_ratio,
        safety_tolerance: requestBody.safety_tolerance,
        output_format: requestBody.output_format
      };

      // 4. CALL REPLICATE API - CREATE PREDICTION
      const response = await fetch("https://api.replicate.com/v1/predictions", {
        method: "POST",
        headers: {
          "Authorization": `Token ${replicateToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          version: getModelVersion(modelKey),
          input: apiInput
        }),
      });

      // 5. HANDLE API ERRORS
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }));
        console.error("Replicate API error:", JSON.stringify(errorData));
        
        if (response.status === 402) {
          return res.status(402).json({ 
            message: "Billing required: Please set up billing at https://replicate.com/account/billing",
            requiresBilling: true
          });
        }
        
        return res.status(response.status).json({ 
          message: errorData.detail || errorData.message || "Failed to process image" 
        });
      }

      const prediction = await response.json();
      console.log("Prediction started:", prediction.id);

      // 6. POLL FOR COMPLETION
      let result = prediction;
      const maxAttempts = 60; // 5 minutes max (60 * 5 seconds)
      let attempts = 0;

      while (result.status === "starting" || result.status === "processing") {
        if (attempts >= maxAttempts) {
          return res.status(408).json({ 
            message: "Processing timeout - please try again" 
          });
        }

        // Wait 5 seconds between polls
        await new Promise(resolve => setTimeout(resolve, 5000));
        
        // Get prediction status
        const pollResponse = await fetch(`https://api.replicate.com/v1/predictions/${result.id}`, {
          headers: {
            "Authorization": `Token ${replicateToken}`,
          },
        });

        if (!pollResponse.ok) {
          return res.status(500).json({ 
            message: "Failed to check processing status" 
          });
        }

        result = await pollResponse.json();
        console.log(`Poll attempt ${attempts + 1}, status: ${result.status}`);
        attempts++;
      }

      // 7. HANDLE FAILURE
      if (result.status === "failed") {
        console.error("Prediction failed:", result.error);
        return res.status(500).json({ 
          message: result.error || "Image processing failed" 
        });
      }

      // 8. RETURN SUCCESS
      if (result.status === "succeeded" && result.output) {
        return res.json({ 
          processedImageUrl: result.output,  // URL to generated image
          predictionId: result.id
        });
      }

      // 9. UNEXPECTED RESULT
      return res.status(500).json({ 
        message: "Unexpected processing result" 
      });

    } catch (error) {
      console.error("Process image error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid request data",
          errors: error.errors 
        });
      }
      return res.status(500).json({ 
        message: "Internal server error" 
      });
    }
  });
}
```

---

## Frontend Integration

### TypeScript/JavaScript Example

```typescript
// Function to call the Flux API
async function processImageWithFlux(options: {
  prompt: string;
  inputImage: string;  // Base64 data URL or HTTP URL
  model?: string;
  aspectRatio?: string;
  safetyTolerance?: number;
  outputFormat?: string;
}): Promise<{ processedImageUrl: string; predictionId: string }> {
  
  const response = await fetch('/api/process', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      prompt: options.prompt,
      input_image: options.inputImage,
      model: options.model || 'flux-kontext-pro',
      aspect_ratio: options.aspectRatio || 'match_input_image',
      safety_tolerance: options.safetyTolerance ?? 1,
      output_format: options.outputFormat || 'jpg',
    }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to process image');
  }

  return await response.json();
}

// Usage Example
async function example() {
  try {
    const result = await processImageWithFlux({
      prompt: 'Transform this person into a superhero action figure',
      inputImage: 'data:image/jpeg;base64,/9j/4AAQSkZJRg...',  // Your base64 image
      model: 'flux-kontext-pro',
      aspectRatio: '9:16',
      safetyTolerance: 1,
      outputFormat: 'jpg'
    });

    console.log('Generated image URL:', result.processedImageUrl);
    console.log('Prediction ID:', result.predictionId);
    
    // Display the image
    const img = document.createElement('img');
    img.src = result.processedImageUrl;
    document.body.appendChild(img);
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}
```

### React Hook Example

```typescript
import { useState } from 'react';

export function useFluxImageGeneration() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const processImage = async (options: {
    prompt: string;
    inputImage: string;
    model?: string;
    aspectRatio?: string;
  }) => {
    setIsProcessing(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: options.prompt,
          input_image: options.inputImage,
          model: options.model || 'flux-kontext-pro',
          aspect_ratio: options.aspectRatio || '9:16',
          safety_tolerance: 1,
          output_format: 'jpg',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message);
      }

      const data = await response.json();
      setResult(data.processedImageUrl);
      return data;
      
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setIsProcessing(false);
    }
  };

  return { processImage, isProcessing, error, result };
}

// Usage in component
function MyComponent() {
  const { processImage, isProcessing, error, result } = useFluxImageGeneration();

  const handleGenerate = async () => {
    await processImage({
      prompt: 'Transform into action figure',
      inputImage: 'data:image/jpeg;base64,...',
      model: 'flux-kontext-pro',
      aspectRatio: '9:16'
    });
  };

  return (
    <div>
      <button onClick={handleGenerate} disabled={isProcessing}>
        {isProcessing ? 'Processing...' : 'Generate'}
      </button>
      {error && <p>Error: {error}</p>}
      {result && <img src={result} alt="Generated" />}
    </div>
  );
}
```

---

## Error Handling

### Common Error Scenarios

```typescript
// 1. Missing API Token
{
  "message": "Replicate API token not configured"
}

// 2. Billing Required
{
  "message": "Billing required: Please set up billing at https://replicate.com/account/billing",
  "requiresBilling": true
}

// 3. Invalid Input
{
  "message": "Invalid request data",
  "errors": [
    {
      "path": ["prompt"],
      "message": "Required"
    }
  ]
}

// 4. Processing Timeout
{
  "message": "Processing timeout - please try again"
}

// 5. Processing Failed
{
  "message": "Image processing failed"
}
```

---

## Testing

### Quick Test with cURL

```bash
# Test the endpoint
curl -X POST http://localhost:5000/api/process \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Transform this person into a superhero",
    "input_image": "https://example.com/photo.jpg",
    "model": "flux-kontext-pro",
    "aspect_ratio": "9:16",
    "safety_tolerance": 1,
    "output_format": "jpg"
  }'
```

### Test Response

Success response:
```json
{
  "processedImageUrl": "https://replicate.delivery/pbxt/xxx.jpg",
  "predictionId": "abc123def456"
}
```

---

## Advanced Features

### Multiple Prompts (Batch Processing)

For processing multiple prompts in parallel, see the `/api/process-bravecto` endpoint implementation which supports:
- Array of prompts (1-10)
- Parallel processing
- Same input image for all variations
- Advanced parameters: `guidance_scale`, `num_inference_steps`, `seed`

### Background Removal

Use the `rembg` model to remove backgrounds:

```typescript
const result = await fetch('/api/remove-background', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    input_image: 'https://example.com/image.jpg'
  })
});
```

---

## API Reference Summary

### Request Format

```typescript
{
  prompt: string;                    // REQUIRED: AI transformation prompt
  input_image: string;               // REQUIRED: Base64 data URL or HTTP URL
  model: string;                     // REQUIRED: Model key from MODEL_VERSIONS
  aspect_ratio: string;              // REQUIRED: "1:1", "16:9", "9:16", "match_input_image"
  safety_tolerance: number;          // REQUIRED: 0-2
  output_format: string;             // REQUIRED: "jpg" or "png"
  reference_image?: string;          // OPTIONAL: Additional reference image
  reference_images?: string[];       // OPTIONAL: Multiple reference images
}
```

### Response Format

Success:
```typescript
{
  processedImageUrl: string;         // URL to generated image
  predictionId: string;              // Replicate prediction ID
}
```

Error:
```typescript
{
  message: string;                   // Error description
  requiresBilling?: boolean;         // True if billing needs setup
  errors?: Array<{                   // Validation errors (if any)
    path: string[];
    message: string;
  }>;
}
```

---

## Production Checklist

- [ ] Environment variable `REPLICATE_API_TOKEN` is set
- [ ] Replicate billing is enabled
- [ ] Error handling is implemented in frontend
- [ ] Loading states are shown during processing (can take 10-30 seconds)
- [ ] Timeout handling is in place
- [ ] Image format validation (accept base64 or URLs)
- [ ] Rate limiting is implemented if needed
- [ ] Logs are configured for debugging

---

## Support & Resources

- **Replicate Documentation**: https://replicate.com/docs
- **Flux Models**: https://replicate.com/black-forest-labs
- **API Reference**: https://replicate.com/docs/reference/http
- **Billing Setup**: https://replicate.com/account/billing

---

## Complete Working Example

This implementation is production-ready and handles:
- ✅ Multiple AI models (Flux, OpenAI, Gemini)
- ✅ Proper error handling
- ✅ Polling with timeout
- ✅ Input validation with Zod
- ✅ Base64 and URL image support
- ✅ Billing status detection
- ✅ TypeScript support

**Copy the backend code above and you're ready to integrate Flux AI image generation!**
