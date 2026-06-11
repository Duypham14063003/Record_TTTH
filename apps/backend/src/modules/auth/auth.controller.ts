import { Controller, Post, Body, UseGuards, Get, Req } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { JwtAuthGuard } from "./guards/jwt-auth.guard";
import { StartAuthDto, ExchangeCodeDto, RefreshTokenDto } from "./dto/auth.dto";

@ApiTags("Desktop Auth")
@Controller("desktop-auth")
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post("start")
  @ApiOperation({ summary: "Start OAuth flow for desktop app" })
  async startAuth(@Body() dto: StartAuthDto) {
    return this.authService.startDesktopAuth(dto.deviceId);
  }

  @Post("exchange")
  @ApiOperation({ summary: "Exchange authorization code for tokens" })
  async exchangeCode(@Body() dto: ExchangeCodeDto) {
    return this.authService.exchangeCode(
      dto.code,
      dto.state,
      dto.codeVerifier,
      dto.deviceId,
      dto.redirectUri,
    );
  }

  @Post("refresh")
  @ApiOperation({ summary: "Refresh access token" })
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshToken(dto.refreshToken, dto.deviceId);
  }

  @Post("logout")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Logout and revoke session" })
  async logout(@Req() req: any) {
    return this.authService.logout(req.user.sessionId);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "Get current user info" })
  async getMe(@Req() req: any) {
    return {
      teacherId: req.user.sub,
      sessionId: req.user.sessionId,
    };
  }
}
