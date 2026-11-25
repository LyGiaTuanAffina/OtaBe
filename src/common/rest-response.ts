export class RestResponse<T> {
  private code: number;
  private data?: T;
  private message: String;

  constructor(code: number, message: String, data?: T) {
    this.code = code;
    this.data = data;
    this.message = message;
  }

  public setCode(code: number): void {
    this.code = code;
  }

  public setData(data: T): void {
    this.data = data;
  }

  public setMessage(message: String): void {
    this.message = message;
  }

  public getCode() {
    return this.code;
  }

  public getData() {
    return this.data;
  }

  public getMessage() {
    return this.message;
  }
}
