/**
 * Generic polling utility for Replicate predictions.
 * Replaces all the duplicated while-loops across the codebase.
 */

export interface PollOptions {
  /** Replicate API token */
  token: string;
  /** Maximum number of poll attempts */
  maxAttempts?: number;
  /** Milliseconds between polls */
  intervalMs?: number;
  /** Optional label for logging */
  label?: string;
}

export interface PollResult {
  status: "succeeded" | "failed" | "canceled" | "timeout";
  output?: any;
  error?: string;
  id: string;
}

/**
 * Poll a Replicate prediction until it completes or times out.
 */
export async function pollPrediction(
  predictionId: string,
  options: PollOptions
): Promise<PollResult> {
  const {
    token,
    maxAttempts = 120,
    intervalMs = 3000,
    label = "prediction"
  } = options;

  let attempts = 0;

  while (attempts < maxAttempts) {
    await new Promise(resolve => setTimeout(resolve, intervalMs));

    try {
      const response = await fetch(
        `https://api.replicate.com/v1/predictions/${predictionId}`,
        { headers: { "Authorization": `Token ${token}` } }
      );

      if (!response.ok) {
        console.error(`Poll failed for ${label} ${predictionId}: HTTP ${response.status}`);
        attempts++;
        continue;
      }

      const result = await response.json();
      console.log(`Poll ${label} ${attempts + 1}/${maxAttempts}: ${result.status}`);

      if (result.status === "succeeded") {
        return { status: "succeeded", output: result.output, id: result.id };
      }

      if (result.status === "failed" || result.status === "canceled") {
        return {
          status: result.status,
          error: result.error || `${label} ${result.status}`,
          id: result.id
        };
      }
    } catch (err) {
      console.error(`Poll error for ${label}:`, err);
    }

    attempts++;
  }

  return {
    status: "timeout",
    error: `${label} timed out after ${maxAttempts} attempts`,
    id: predictionId
  };
}

/**
 * Start a Replicate prediction and poll until completion in one call.
 */
export async function runReplicatePrediction(
  url: string,
  body: any,
  options: PollOptions
): Promise<PollResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Token ${options.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: "Unknown error" }));

    if (response.status === 402) {
      throw Object.assign(
        new Error("Billing required: Please set up billing at https://replicate.com/account/billing"),
        { status: 402, requiresBilling: true }
      );
    }

    throw Object.assign(
      new Error(errorData.detail || errorData.message || "Replicate API error"),
      { status: response.status }
    );
  }

  const prediction = await response.json();
  console.log(`${options.label || "Prediction"} started: ${prediction.id}`);

  // If already completed (rare but possible)
  if (prediction.status === "succeeded") {
    return { status: "succeeded", output: prediction.output, id: prediction.id };
  }

  return pollPrediction(prediction.id, options);
}
