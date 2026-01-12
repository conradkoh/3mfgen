/**
 * Preview server state
 */
export interface PreviewServerState {
  /** Whether the server is running */
  running: boolean;
  /** The port the server is listening on */
  port: number;
  /** The URL to access the preview */
  url: string;
  /** Currently loaded model ID */
  modelId: string | null;
}

/**
 * Service interface for the preview server
 * Abstracts the web server implementation
 */
export interface PreviewService {
  /**
   * Start the preview server
   * @param port the port to listen on
   * @throws if the server is already running or port is in use
   */
  start(port: number): Promise<void>;

  /**
   * Stop the preview server
   */
  stop(): Promise<void>;

  /**
   * Load a model for preview
   * @param modelId the model ID to load
   * @throws if the model doesn't exist or geometry hasn't been generated
   */
  loadModel(modelId: string): Promise<void>;

  /**
   * Notify connected clients that the model has been updated
   * Used for live reload when spec.json changes
   */
  notifyModelUpdated(modelId: string): void;

  /**
   * Get the current server state
   */
  getState(): PreviewServerState;

  /**
   * Get the URL to access the preview
   * @throws if the server is not running
   */
  getUrl(): string;
}
