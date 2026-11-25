export class LoginResponse {
  constructor(private readonly token: string) {}

  public getToken() {
    return this.token;
  }
}
