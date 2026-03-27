// Retry helper with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries: number = 2,
  initialDelay: number = 1000
): Promise<T> {
  let lastError: Error | null = null;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      const errorWithRetry = error as Error & { shouldRetry?: boolean };
      
      // Don't retry if error is marked as non-retryable (e.g., 408 timeout, 400 bad request)
      if (errorWithRetry.shouldRetry === false) {
        console.error(`❌ Non-retryable error, failing immediately`);
        throw lastError;
      }
      
      if (attempt < maxRetries) {
        const delay = initialDelay * Math.pow(2, attempt);
        console.log(`⚠️ Attempt ${attempt + 1} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  console.error(`❌ All ${maxRetries + 1} attempts failed`);
  throw lastError;
}

interface ProcessImageRequest {
  prompt: string;
  input_image: string;
  reference_image?: string;
  reference_images?: string[];
  model: string;
  aspect_ratio: string;
  safety_tolerance: number;
  output_format: string;
  num_outputs?: number;
  // Advanced Nano Banana parameters
  systemInstruction?: string;
  temperature?: number;
  topP?: number;
  maxOutputTokens?: number;
  stopSequences?: string[];
}

interface ProcessImageResponse {
  processedImageUrl: string;
  processedImageUrls?: string[];
  predictionId: string;
}

interface ProcessBravectoRequest {
  prompts: string[];
  input_image: string;
  aspect_ratio: string;
  safety_tolerance: number;
  background_images?: string[];
  model?: string;
  onProgress?: (progress: { [key: number]: boolean }) => void;
}

interface ProcessBravectoResponse {
  processedImageUrls: string[];
  predictionIds: string[];
}

interface RemoveBackgroundRequest {
  input_image: string;
}

interface RemoveBackgroundResponse {
  processedImageUrl: string;
  predictionId: string;
}

export async function processImage(request: ProcessImageRequest): Promise<ProcessImageResponse> {
  // Don't retry for deterministic errors (timeout, client errors)
  const shouldRetry = (status: number) => {
    return status >= 500 || status === 429; // Only retry server errors and rate limits
  };

  return retryWithBackoff(async () => {
    const response = await fetch('/api/process', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: 'Network error' }));
      const errorMessage = error.message || `HTTP ${response.status}: ${response.statusText}`;
      
      // Create error with status code for retry decision
      const err = new Error(errorMessage) as Error & { status: number; shouldRetry: boolean };
      err.status = response.status;
      err.shouldRetry = shouldRetry(response.status);
      
      throw err;
    }

    return response.json();
  }, 2, 1000); // Retry up to 2 times with 1s initial delay
}

export async function removeBackground(request: RemoveBackgroundRequest): Promise<RemoveBackgroundResponse> {
  const response = await fetch('/api/remove-background', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Network error' }));
    throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

export async function processBravectoImages(request: ProcessBravectoRequest): Promise<ProcessBravectoResponse> {
  // Extract the onProgress callback and remove it from the request
  const { onProgress, ...apiRequest } = request;

  const response = await fetch('/api/process-bravecto', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(apiRequest),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Network error' }));
    throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

interface CompositeBackgroundRequest {
  subject_image: string;
  background_image: string;
}

interface CompositeBackgroundResponse {
  processedImageUrl: string;
  predictionId: string;
}

export async function compositeBackground(request: CompositeBackgroundRequest): Promise<CompositeBackgroundResponse> {
  const response = await fetch('/api/composite-background', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Network error' }));
    throw new Error(error.message || `HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}
