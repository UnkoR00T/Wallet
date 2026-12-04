export class AppError extends Error {
  constructor(
    public code:
      | "EMAIL_TAKEN" | "INVALID_CREDENTIALS"
      | "SYMBOL_TAKEN" | "NOT_FOUND" | "ASSET_IN_USE"
      | "HOLDING_EXISTS",
    message: string
  ) {
    super(message);
    this.name = "AppError";
  }
}
