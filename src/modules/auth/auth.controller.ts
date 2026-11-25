import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AppLoginRequest } from './dto/login/app-login-request.dto';
import { AdminLoginRequest } from './dto/login/admin-login-request.dto';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('auth/app/login')
  public appLogin(@Body() appLoginRequest: AppLoginRequest) {
    return this.authService.appLogin(appLoginRequest);
  }

  @Post('auth/admin/login')
  public adminLogin(@Body() adminLoginRequest: AdminLoginRequest) {
    return this.authService.adminLogin(adminLoginRequest);
  }
}
