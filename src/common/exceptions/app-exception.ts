export class AppException extends Error {
  constructor(
    message: string,
    private readonly code: number,
    private readonly status: number,
  ) {
    super(message);
  }

  public getCode() {
    return this.code;
  }

  public getStatus() {
    return this.status;
  }
}
