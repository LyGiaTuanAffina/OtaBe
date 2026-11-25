import { IsString } from 'class-validator';

export class AdminLoginRequest {
  @IsString()
  private readonly username: string;
  @IsString()
  private readonly password: string;
  
  constructor(username: string, password: string) {
    this.username = username;
    this.password = password;
  }
  public getUsername() {
    return this.username;
  }

  public getPassword() {
    return this.password;
  }
}
